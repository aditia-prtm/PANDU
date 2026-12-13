import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dasbor",
  description:
    "Ringkasan pengajuan beasiswa, kelengkapan berkas, dan persetujuan yang menunggu konfirmasimu.",
};
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  FileText,
  GraduationCap,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getScholarshipRecommendations } from "@/lib/agent/matching";
import { formatTanggal, normalizeSyarat } from "@/lib/format";
import type { DocType, Profile, Scholarship } from "@/types/database";
import { Badge } from "@/components/ui/badge";

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: rawProfile },
    { data: rawScholarships },
    { data: rawDocs },
    { count: pendingActionsCount },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, role, nama, kampus, jurusan, semester, ipk, penghasilan_ortu, daerah_asal, prestasi, created_at, updated_at"
      )
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("scholarships")
      .select(
        "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi, created_at, updated_at"
      )
      .eq("status", "published")
      .order("deadline", { ascending: true, nullsFirst: false }),
    supabase.from("documents").select("jenis").eq("user_id", user.id),
    supabase
      .from("agent_actions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "pending"),
  ]);

  const profile: Profile | null = rawProfile
    ? {
        ...rawProfile,
        ipk: rawProfile.ipk !== null ? Number(rawProfile.ipk) : null,
        prestasi: Array.isArray(rawProfile.prestasi)
          ? rawProfile.prestasi.map(String)
          : [],
      }
    : null;

  const scholarships = (rawScholarships ?? []) as Scholarship[];
  const userDocTypes = new Set<DocType>(
    (rawDocs ?? []).map((d) => d.jenis as DocType)
  );

  const recommendations = profile
    ? await getScholarshipRecommendations({
        profile,
        scholarships,
        userDocTypes,
        topNForLlm: 4,
      })
    : [];

  const eligibleMatches = recommendations.filter((r) => r.eligible);
  const topRecommendations = eligibleMatches.slice(0, 4);

  const displayName = profile?.nama || user.email || "Mahasiswa";

  const requiredFields = [
    profile?.nama,
    profile?.kampus,
    profile?.jurusan,
    profile?.semester,
    profile?.ipk,
    profile?.penghasilan_ortu,
    profile?.daerah_asal,
  ];
  const filledCount = requiredFields.filter(
    (v) => v !== null && v !== undefined && v !== ""
  ).length;
  const percentComplete = Math.round(
    (filledCount / requiredFields.length) * 100
  );
  const isProfileComplete = filledCount === requiredFields.length;

  const hasAcademic = Boolean(
    profile?.kampus &&
      profile?.jurusan &&
      profile?.semester &&
      profile?.ipk !== null &&
      profile?.ipk !== undefined
  );
  const hasBackground = Boolean(
    profile?.penghasilan_ortu && profile?.daerah_asal
  );

  const steps = [
    { label: "Akun", done: true },
    { label: "Akademik", done: hasAcademic },
    { label: "Ekonomi", done: hasBackground },
    { label: "Siap", done: isProfileComplete },
  ];

  return (
    <div className="space-y-10">
      {/* Open Editorial Header (matches landing page) */}
      <section className="space-y-6 border-b border-[#8FB4E3]/18 pb-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#8FB4E3] sm:text-sm">
              Selamat datang, {displayName}
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-4xl">
              {isProfileComplete
                ? `${eligibleMatches.length} Beasiswa Cocok Untukmu`
                : "Lengkapi Profil Akademik"}
            </h1>
            <p className="text-sm text-[#8793A8]">
              {filledCount} dari {requiredFields.length} data profil terisi
              {(pendingActionsCount ?? 0) > 0
                ? ` • ${pendingActionsCount} aksi menunggu izinmu`
                : ""}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/profile"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#8FB4E3] px-4 text-sm font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB]"
            >
              <span>{isProfileComplete ? "Lihat Profil" : "Lengkapi Profil"}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Compact 4-Step Progress + Search */}
        <div className="grid gap-4 lg:grid-cols-12 lg:items-center">
          <div className="grid grid-cols-4 gap-2.5 lg:col-span-6">
            {steps.map((step, idx) => (
              <div key={step.label} className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      step.done
                        ? "bg-[#8FB4E3] text-[#0C1B33]"
                        : "border border-[#8FB4E3]/30 bg-[#16294A] text-[#8793A8]"
                    }`}
                  >
                    {step.done ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  {idx < steps.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 rounded-full ${
                        step.done ? "bg-[#8FB4E3]/70" : "bg-[#8FB4E3]/20"
                      }`}
                    />
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[#8793A8]">
                  {step.label}
                </p>
              </div>
            ))}
          </div>

          <form
            action="/scholarships"
            method="GET"
            className="flex items-center gap-2 rounded-xl border border-[#8FB4E3]/25 bg-[#16294A]/75 px-3.5 py-2 lg:col-span-6"
          >
            <Search className="size-4 shrink-0 text-[#8793A8]" aria-hidden="true" />
            <input
              type="search"
              name="q"
              placeholder='Cari beasiswa ("LPDP", "KIP", "Djarum")...'
              className="w-full bg-transparent text-sm text-[#EEF1F6] outline-none placeholder:text-[#8793A8]"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-[#8FB4E3] px-3.5 py-1 text-xs font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB]"
            >
              Cari
            </button>
          </form>
        </div>
      </section>

      {/* Asymmetric Main Grid: 8 cols Recommendations list + 4 cols Summary & Quick Links */}
      <div className="grid gap-10 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-[#EEF1F6]">
              Rekomendasi Untukmu
            </h2>
            <Link
              href="/scholarships?filter=recommended"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#8FB4E3] hover:underline sm:text-sm"
            >
              Lihat semua
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {topRecommendations.length === 0 ? (
            <div className="rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A]/60 p-8 text-center text-sm text-[#8793A8]">
              {scholarships.length === 0
                ? "Belum ada beasiswa yang diterbitkan."
                : "Belum ada beasiswa yang memenuhi syarat profilmu saat ini. Periksa kelengkapan IPK, semester, atau daerah asal di Profil."}
            </div>
          ) : (
            <div className="divide-y divide-[#8FB4E3]/15 border-y border-[#8FB4E3]/15">
              {topRecommendations.map((match) => {
                const item = match.scholarship;
                const syarat = normalizeSyarat(item.syarat);
                return (
                  <Link
                    key={item.id}
                    href={`/scholarships/${item.id}`}
                    className="group flex flex-col gap-3 py-5 transition-colors hover:bg-[#16294A]/35 sm:flex-row sm:items-center sm:justify-between sm:px-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-bold text-[#EEF1F6] group-hover:text-[#8FB4E3]">
                          {item.nama}
                        </p>
                        <Badge className="bg-[#8FB4E3] text-[11px] font-bold text-[#0C1B33] hover:bg-[#8FB4E3]">
                          {match.score}% Cocok
                        </Badge>
                      </div>
                      <p className="text-xs font-medium text-[#8793A8]">
                        {item.penyelenggara} • Tutup {formatTanggal(item.deadline)}
                        {syarat.min_ipk !== undefined
                          ? ` • Min. IPK ${syarat.min_ipk.toFixed(2)}`
                          : ""}
                      </p>
                      <p className="line-clamp-2 text-sm text-[#8793A8]">
                        {match.alasanKecocokan}
                      </p>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#8FB4E3]">
                      Detail
                      <ChevronRight
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A]/70 p-5">
            <p className="text-xs font-semibold text-[#8793A8]">
              Kesiapan Profil
            </p>
            <p className="mt-1 text-3xl font-extrabold text-[#EEF1F6]">
              {percentComplete}%
            </p>
            <p className="mt-1 text-xs text-[#8793A8]">
              {eligibleMatches.length} dari {scholarships.length} beasiswa aktif
              cocok dengan profilmu.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-[#8793A8]">Akses Cepat</h2>
            <div className="divide-y divide-[#8FB4E3]/15 border-y border-[#8FB4E3]/15">
              {[
                {
                  href: "/scholarships?filter=recommended",
                  label: "Katalog Rekomendasi",
                  icon: GraduationCap,
                },
                {
                  href: "/documents",
                  label: "Brankas Berkas",
                  icon: FileText,
                },
                {
                  href: "/approvals",
                  label: "Kotak Persetujuan",
                  icon: Sparkles,
                },
                {
                  href: "/profile",
                  label: "Profil Akademik",
                  icon: UserCheck,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex items-center justify-between py-3 text-sm font-semibold text-[#EEF1F6] transition-colors hover:text-[#8FB4E3]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="size-4 text-[#8FB4E3]" aria-hidden="true" />
                      {action.label}
                    </span>
                    <ChevronRight
                      className="size-4 text-[#8793A8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#8FB4E3]"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">Memuat dasbor...</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
