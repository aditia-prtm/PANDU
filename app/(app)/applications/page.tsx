import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pengajuan Beasiswa",
  description:
    "Pantau seluruh pengajuan beasiswa, progres daftar periksa, dan status pendaftaranmu.",
};
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Calendar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal } from "@/lib/format";
import type { ApplicationStatus } from "@/types/database";
import { PageHeader } from "@/components/page-header";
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
    <div className="divide-y divide-[#8FB4E3]/15 border-y border-[#8FB4E3]/15">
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
            className="group flex flex-col gap-3 py-5 transition-colors hover:bg-[#16294A]/35 sm:flex-row sm:items-center sm:justify-between sm:px-3"
          >
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="truncate text-base font-bold text-[#EEF1F6] group-hover:text-[#8FB4E3] sm:text-lg">
                  {scholarship?.nama ?? "Beasiswa"}
                </h2>
                <Badge className={`shrink-0 text-[11px] ${meta.className}`}>
                  {meta.label}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#8793A8] sm:text-sm">
                <span>{scholarship?.penyelenggara ?? "-"}</span>
                <span className="inline-flex items-center gap-1 text-[#8FB4E3]">
                  <Calendar className="size-3.5" aria-hidden="true" />
                  {formatTanggal(scholarship?.deadline ?? null)}
                </span>
                {app.skor_kecocokan !== null && (
                  <span>{Number(app.skor_kecocokan).toFixed(0)}% Cocok</span>
                )}
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#8FB4E3] sm:text-sm">
              Buka Workspace
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export default function ApplicationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Workspace"
        title="Pengajuan Beasiswa"
        description="Kelola checklist berkas, draf esai, dan paket pengiriman untuk setiap beasiswa yang kamu lamar."
      />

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
