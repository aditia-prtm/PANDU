import { createAdminClient } from "@/lib/supabase/admin";
import { expireTimedOutActions } from "@/lib/agent/actions";
import { writeAuditLog } from "@/lib/agent/audit";
import { formatTanggal } from "@/lib/format";

export interface DailyMaintenanceResult {
  todayWib: string;
  expiredScholarshipsCount: number;
  expiredActionsCount: number;
  remindersSentCount: number;
}

function getTodayWibDateString(now = new Date()): string {
  // Asia/Jakarta is UTC+7 with no DST
  const wibMs = now.getTime() + 7 * 60 * 60 * 1000;
  return new Date(wibMs).toISOString().slice(0, 10);
}

function diffDays(targetDateStr: string, todayDateStr: string): number {
  const target = new Date(`${targetDateStr}T00:00:00Z`).getTime();
  const today = new Date(`${todayDateStr}T00:00:00Z`).getTime();
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

/**
 * Runs daily background maintenance:
 * 1. Auto-expires `published` scholarships past their deadline.
 * 2. Expires `pending` high-risk actions older than 7 days.
 * 3. Creates & delivers in-app reminders for applications 7, 3, or 1 days before deadline.
 */
export async function runDailyMaintenance(
  now = new Date()
): Promise<DailyMaintenanceResult> {
  const admin = createAdminClient();
  const todayWib = getTodayWibDateString(now);

  // 1. Auto-expire scholarships past deadline
  const { data: expiredScholarships, error: expErr } = await admin
    .from("scholarships")
    .update({ status: "expired" })
    .eq("status", "published")
    .lt("deadline", todayWib)
    .select("id, nama");

  if (expErr) {
    throw new Error(`Gagal menandai beasiswa kedaluwarsa: ${expErr.message}`);
  }

  if (expiredScholarships && expiredScholarships.length > 0) {
    await writeAuditLog({
      userId: null,
      pelaku: "agen",
      aksi: "scholarships_expired",
      detail: {
        count: expiredScholarships.length,
        scholarship_ids: expiredScholarships.map((s) => s.id),
      },
    });
  }

  // 2. Expire pending agent actions older than 7 days
  const { expiredCount: expiredActionsCount } = await expireTimedOutActions(
    7,
    now
  );

  // 3. Send 7/3/1-day in-app reminders for active (non-submitted) applications
  const { data: activeApps, error: appsErr } = await admin
    .from("applications")
    .select(
      "id, user_id, status, scholarships(id, nama, deadline, status)"
    )
    .in("status", ["draft", "siap", "menunggu_persetujuan"]);

  if (appsErr) {
    throw new Error(`Gagal memuat pengajuan aktif: ${appsErr.message}`);
  }

  let remindersSentCount = 0;

  for (const app of activeApps ?? []) {
    const scholarship = Array.isArray(app.scholarships)
      ? app.scholarships[0]
      : app.scholarships;

    if (
      !scholarship ||
      scholarship.status !== "published" ||
      !scholarship.deadline
    ) {
      continue;
    }

    const daysLeft = diffDays(scholarship.deadline, todayWib);
    if (daysLeft < 0 || daysLeft > 7) {
      continue;
    }

    const message =
      daysLeft === 0
        ? `Pengingat Hari H: Batas pendaftaran ${scholarship.nama} adalah HARI INI (${formatTanggal(scholarship.deadline)}).`
        : `Pengingat H-${daysLeft}: Batas pendaftaran ${scholarship.nama} tinggal ${daysLeft} hari (${formatTanggal(scholarship.deadline)}).`;

    // Deduplicate: skip if identical reminder already exists for this application
    const { data: existing } = await admin
      .from("reminders")
      .select("id")
      .eq("user_id", app.user_id)
      .eq("application_id", app.id)
      .eq("pesan", message)
      .maybeSingle();

    if (existing) {
      continue;
    }

    const { error: insertErr } = await admin.from("reminders").insert({
      user_id: app.user_id,
      application_id: app.id,
      pesan: message,
      waktu_kirim: now.toISOString(),
      kanal: "in_app",
      status: "terkirim",
    });

    if (!insertErr) {
      remindersSentCount += 1;
      await writeAuditLog({
        userId: app.user_id,
        pelaku: "agen",
        aksi: "reminder_sent",
        detail: {
          application_id: app.id,
          days_left: daysLeft,
          kanal: "in_app",
        },
      });
    }
  }

  return {
    todayWib,
    expiredScholarshipsCount: expiredScholarships?.length ?? 0,
    expiredActionsCount,
    remindersSentCount,
  };
}
