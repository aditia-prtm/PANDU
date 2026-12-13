import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, Briefcase, Calendar } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal } from "@/lib/format";
import type { ApplicationStatus } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const APP_STATUS_META: Record<
  ApplicationStatus,
  { label: string; className: string }
> = {
  draft: {
    label: "Draf",
    className: "bg-zinc-100 text-zinc-800 hover:bg-zinc-100",
  },
  siap: {
    label: "Siap Difinalisasi",
    className: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  },
  menunggu_persetujuan: {
    label: "Menunggu Persetujuan / Paket Siap",
    className: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  },
  terkirim: {
    label: "Terkirim",
    className: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  },
  diterima: {
    label: "Diterima",
    className: "bg-emerald-600 text-white hover:bg-emerald-600",
  },
  ditolak: {
    label: "Ditolak",
    className: "bg-red-100 text-red-800 hover:bg-red-100",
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
      <Card className="rounded-2xl">
        <CardContent className="space-y-4 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            Kamu belum memulai pengajuan beasiswa apa pun. Pilih beasiswa dari
            katalog untuk membuat checklist berkas dan draf esai.
          </p>
          <Link
            href="/scholarships?filter=recommended"
            className={buttonVariants({ className: "rounded-full" })}
          >
            Lihat Rekomendasi Beasiswa
          </Link>
        </CardContent>
      </Card>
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
            className="group flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <h2 className="truncate text-base font-bold group-hover:text-orange-600 sm:text-lg">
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
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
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

              <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600">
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
      <section className="rounded-3xl bg-gradient-to-br from-[#FFBE78]/75 via-[#FFD6AC]/70 to-orange-50 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              Pengajuan Beasiswa
            </h1>
            <p className="mt-1 text-sm text-zinc-800/80">
              Kelola checklist berkas, draf esai, dan paket pengiriman untuk
              setiap beasiswa yang kamu lamar.
            </p>
          </div>
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-orange-600 shadow-xs sm:flex">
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
