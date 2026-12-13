import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Briefcase, Calendar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal } from "@/lib/format";
import type { ApplicationStatus } from "@/types/database";
import { PanduMascot } from "@/components/pandu-mascot";
import { Badge } from "@/components/ui/badge";

const APP_STATUS_META: Record<
  ApplicationStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Draf",
    className: "bg-[#0C1B33] text-[#8793A8] hover:bg-[#0C1B33]",
  },
  siap: {
    label: "Siap Difinalisasi",
    className: "bg-[#8FB4E3]/20 text-[#8FB4E3] hover:bg-[#8FB4E3]/20",
  },
  menunggu_persetujuan: {
    label: "Menunggu Persetujuan / Paket Siap",
    className: "bg-amber-500/20 text-amber-300 hover:bg-amber-500/20",
  },
  terkirim: {
    label: "Terkirim",
    className: "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20",
  },
  diterima: {
    label: "Diterima",
    className: "bg-emerald-500 text-[#0C1B33] hover:bg-emerald-500",
  },
  ditolak: {
    label: "Ditolak",
    className: "bg-rose-500/20 text-rose-300 hover:bg-rose-500/20",
  },
};

async function ApplicationsList() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: apps, error } = await supabase
    .from("applications")
    .select(
      "id, status, skor_kecocokan, updated_at, scholarships(id, nama, penyelenggara, deadline, status)"
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat daftar pengajuan: {error.message}
      </div>
    );
  }

  if (!apps || apps.length === 0) {
    return (
      <PanduMascot
        mood="empty"
        title="Belum Ada Pengajuan Beasiswa"
        description="Pilih beasiswa dari katalog untuk membuat checklist berkas dan draf esai pertamamu."
        ctaHref="/scholarships?filter=recommended"
        ctaLabel="Lihat Rekomendasi Beasiswa"
      />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {apps.map((app) => {
        const scholarship = Array.isArray(app.scholarships)
          ? app.scholarships[0]
          : app.scholarships;
        const status = app.status as ApplicationStatus;
        const meta = APP_STATUS_META[status];

        return (
          <Link
            key={app.id}
            href={`/applications/${app.id}`}
            className="group flex flex-col justify-between rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-5 transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1A3158]"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <h2 className="truncate text-base font-bold text-[#EEF1F6] group-hover:text-[#8FB4E3] sm:text-lg">
                    {scholarship?.nama ?? "Beasiswa"}
                  </h2>
                  <p className="truncate text-xs text-muted-foreground sm:text-sm">
                    {scholarship?.penyelenggara ?? "-"}
                  </p>
                </div>
                <Badge className={`shrink-0 text-[11px] ${meta.className}`}>
                  {meta.label}
                </Badge>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#0C1B33] px-2.5 py-0.5 text-[11px] font-semibold text-[#8FB4E3]">
                  <Calendar className="size-3" />
                  {formatTanggal(scholarship?.deadline ?? null)}
                </span>
                {scholarship?.status === "expired" && (
                  <Badge variant="outline" className="text-[11px] text-destructive">
                    Beasiswa Kedaluwarsa
                  </Badge>
                )}
                {app.skor_kecocokan !== null && (
                  <Badge variant="outline" className="text-[11px]">
                    {Number(app.skor_kecocokan).toFixed(0)}% Cocok
                  </Badge>
                )}
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8FB4E3]">
                Buka Workspace
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default function ApplicationsPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
              Pengajuan Beasiswa
            </h1>
            <p className="mt-1 text-sm text-[#8793A8]">
              Kelola checklist berkas, draf esai, dan paket pengiriman untuk
              setiap beasiswa yang kamu lamar.
            </p>
          </div>
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#8FB4E3] text-[#0C1B33] sm:flex">
            <Briefcase className="size-5" />
          </span>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat daftar pengajuan...
          </div>
        }
      >
        <ApplicationsList />
      </Suspense>
    </div>
  );
}
