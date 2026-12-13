"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { runDailyMaintenance } from "@/lib/agent/reminders";
import {
  scholarshipSchema,
  type ScholarshipInput,
} from "@/lib/validators/scholarship";

export interface ScholarshipActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sesi berakhir. Silakan masuk kembali." as const };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return { error: "Akses ditolak: hanya admin yang diizinkan." as const };
  }

  return { supabase };
}

function buildSyaratPayload(syarat: ScholarshipInput["syarat"]) {
  const payload: Record<string, unknown> = {};
  if (syarat.min_ipk !== undefined) payload.min_ipk = syarat.min_ipk;
  if (syarat.max_semester !== undefined)
    payload.max_semester = syarat.max_semester;
  if (syarat.daerah && syarat.daerah.length > 0) payload.daerah = syarat.daerah;
  if (syarat.berkas && syarat.berkas.length > 0) payload.berkas = syarat.berkas;
  return payload;
}

export async function createScholarshipAction(
  input: ScholarshipInput
): Promise<ScholarshipActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "Akses ditolak." };
  }

  const parsed = scholarshipSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data beasiswa tidak valid.",
    };
  }

  const { data, error } = await auth.supabase
    .from("scholarships")
    .insert({
      nama: parsed.data.nama,
      penyelenggara: parsed.data.penyelenggara,
      deskripsi: parsed.data.deskripsi,
      sumber_url: parsed.data.sumber_url,
      deadline: parsed.data.deadline,
      status: parsed.data.status,
      terakhir_diverifikasi: parsed.data.terakhir_diverifikasi,
      syarat: buildSyaratPayload(parsed.data.syarat),
    })
    .select("id")
    .single();

  if (error) {
    return {
      ok: false,
      message: `Gagal menambahkan beasiswa: ${error.message}`,
    };
  }

  revalidatePath("/admin/scholarships");
  revalidatePath("/scholarships");

  return {
    ok: true,
    message: "Beasiswa berhasil ditambahkan.",
    id: data.id,
  };
}

export async function updateScholarshipAction(
  id: string,
  input: ScholarshipInput
): Promise<ScholarshipActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "Akses ditolak." };
  }

  const parsed = scholarshipSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Data beasiswa tidak valid.",
    };
  }

  const { error } = await auth.supabase
    .from("scholarships")
    .update({
      nama: parsed.data.nama,
      penyelenggara: parsed.data.penyelenggara,
      deskripsi: parsed.data.deskripsi,
      sumber_url: parsed.data.sumber_url,
      deadline: parsed.data.deadline,
      status: parsed.data.status,
      terakhir_diverifikasi: parsed.data.terakhir_diverifikasi,
      syarat: buildSyaratPayload(parsed.data.syarat),
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      message: `Gagal memperbarui beasiswa: ${error.message}`,
    };
  }

  revalidatePath("/admin/scholarships");
  revalidatePath("/scholarships");
  revalidatePath(`/scholarships/${id}`);

  return {
    ok: true,
    message: "Beasiswa berhasil diperbarui.",
    id,
  };
}

export async function deleteScholarshipAction(
  id: string
): Promise<ScholarshipActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "Akses ditolak." };
  }

  const { error } = await auth.supabase
    .from("scholarships")
    .delete()
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      message: `Gagal menghapus beasiswa: ${error.message}`,
    };
  }

  revalidatePath("/admin/scholarships");
  revalidatePath("/scholarships");

  return {
    ok: true,
    message: "Beasiswa berhasil dihapus.",
  };
}

export async function runDailyMaintenanceAdminAction(): Promise<ScholarshipActionResult> {
  const auth = await requireAdmin();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "Akses ditolak." };
  }

  try {
    const res = await runDailyMaintenance();
    revalidatePath("/admin/scholarships");
    revalidatePath("/scholarships");
    revalidatePath("/notifications");

    return {
      ok: true,
      message: `Selesai (${res.todayWib}): ${res.expiredScholarshipsCount} beasiswa kedaluwarsa, ${res.expiredActionsCount} aksi timeout, ${res.remindersSentCount} pengingat dikirim.`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Gagal menjalankan pemeliharaan.",
    };
  }
}
