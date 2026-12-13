import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Notifikasi",
  description:
    "Pengingat tenggat beasiswa dan pembaruan penting terkait pengajuanmu.",
};
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, CalendarClock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, getWibDateWindow } from "@/lib/format";
import type { Reminder } from "@/types/database";
import { PageHeader } from "@/components/page-header";
import { PanduMascot } from "@/components/pandu-mascot";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

async function NotificationsContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { today, future: sevenDaysLater } = getWibDateWindow(7);

  const [{ data: reminders, error }, { data: urgentApps }] = await Promise.all([
    supabase
      .from("reminders")
      .select("id, user_id, application_id, pesan, waktu_kirim, kanal, status")
      .eq("user_id", user.id)
      .order("waktu_kirim", { ascending: false })
      .limit(50),
    supabase
      .from("applications")
      .select("id, status, scholarships(id, nama, deadline, status)")
      .eq("user_id", user.id)
      .in("status", ["draft", "siap", "menunggu_persetujuan"]),
  ]);

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat notifikasi: {error.message}
      </div>
    );
  }

  const upcomingDeadlines = (urgentApps ?? []).filter((app) => {
    const s = Array.isArray(app.scholarships)
      ? app.scholarships[0]
      : app.scholarships;
    return (
      s &&
      s.status === "published" &&
      s.deadline &&
      s.deadline >= today &&
      s.deadline <= sevenDaysLater
    );
  });

  const reminderList = (reminders ?? []) as Reminder[];

  return (
    <div className="space-y-6">
      {upcomingDeadlines.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold tracking-tight sm:text-lg">
            Tenggat Dalam 7 Hari ({upcomingDeadlines.length})
          </h2>
          <div className="space-y-2.5">
            {upcomingDeadlines.map((app) => {
              const s = Array.isArray(app.scholarships)
                ? app.scholarships[0]
                : app.scholarships;
              return (
                <Link
                  key={app.id}
                  href={`/applications/${app.id}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[#8FB4E3]/30 bg-[#16294A] p-4 transition-colors hover:border-[#8FB4E3]/60 hover:bg-[#1A3158]"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#8FB4E3]/20 text-[#8FB4E3]">
                      <CalendarClock className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#EEF1F6] group-hover:text-[#8FB4E3]">
                        {s?.nama}
                      </p>
                      <p className="text-xs text-[#8793A8]">
                        Deadline: {formatTanggal(s?.deadline ?? null)}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-[#8FB4E3]" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">
          Riwayat Pengingat ({reminderList.length})
        </h2>

        {reminderList.length === 0 ? (
          <PanduMascot
            mood={upcomingDeadlines.length > 0 ? "panic" : "happy"}
            title="Belum Ada Pengingat Terjadwal"
            description="Pengingat otomatis akan dikirim di sini pada H-7, H-3, dan H-1 sebelum batas pendaftaran pengajuan aktifmu."
            ctaHref="/applications"
            ctaLabel="Lihat Pengajuan"
          />
        ) : (
          <div className="space-y-2.5">
            {reminderList.map((item) => (
              <Card key={item.id} className="rounded-2xl">
                <CardContent className="flex flex-col gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{item.pesan}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(item.waktu_kirim)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="secondary" className="text-[11px]">
                      In-App
                    </Badge>
                    {item.application_id && (
                      <Link
                        href={`/applications/${item.application_id}`}
                        className="text-xs font-semibold text-[#8FB4E3] hover:underline"
                      >
                        Buka Pengajuan
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Jadwal & Pengingat"
        title="Notifikasi & Pengingat"
        description="Pengingat otomatis H-7, H-3, dan H-1 untuk setiap pengajuan beasiswa yang belum dikirim."
      />

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat notifikasi...
          </div>
        }
      >
        <NotificationsContent />
      </Suspense>
    </div>
  );
}
