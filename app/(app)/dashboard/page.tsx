import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowUpRight,
  Bell,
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
import { PanduMascot } from "@/components/pandu-mascot";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
  const initial = displayName.trim().charAt(0).toUpperCase() || "P";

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
    <div className="space-y-7">
      {/* Warm Hero Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFBE78] via-[#FFAE5E] to-[#FF9B42] p-5 text-zinc-950 shadow-sm sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-full bg-white/90 text-base font-bold text-orange-600 shadow-xs">
              {initial}
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-800/80">
                Selamat datang,
              </p>
              <p className="text-base font-bold tracking-tight sm:text-lg">
                {displayName}
              </p>
            </div>
          </div>

          <Link
            href="/notifications"
            aria-label="Notifikasi dan pengingat"
            className="relative flex size-10 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-xs transition-transform hover:scale-105"
          >
            <Bell className="size-4" />
            {!isProfileComplete && (
              <span className="absolute top-2 right-2.5 size-2 rounded-full bg-orange-500" />
            )}
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-800/80">
                Progres Kesiapan
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-white">
                <span
                  className={`size-1.5 rounded-full ${
                    isProfileComplete ? "bg-emerald-400" : "bg-orange-400"
                  }`}
                />
                {filledCount}/{requiredFields.length} Data
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {isProfileComplete
                ? `${eligibleMatches.length} Beasiswa Cocok Untukmu`
                : "Lengkapi Profil Akademik"}
            </h1>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <PanduMascot
              compact
              mood={
                (pendingActionsCount ?? 0) > 0
                  ? "approval"
                  : isProfileComplete
                    ? "proud"
                    : "happy"
              }
              title={
                (pendingActionsCount ?? 0) > 0
                  ? `${pendingActionsCount} butuh izinmu`
                  : isProfileComplete
                    ? "Profil lengkap"
                    : "Ayo lengkapi profil"
              }
            />
            <Link
              href="/profile"
              aria-label="Buka halaman profil"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm transition-transform hover:scale-105"
            >
              <ArrowUpRight className="size-5" />
            </Link>
          </div>
        </div>

        {/* Step Tracker */}
        <div className="mt-5 grid grid-cols-4 gap-2">
          {steps.map((step, idx) => (
            <div key={step.label} className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    step.done
                      ? "bg-zinc-900 text-white"
                      : "border border-zinc-900/25 bg-white/60 text-zinc-700"
                  }`}
                >
                  {step.done ? <Check className="size-3.5" /> : idx + 1}
                </span>
                {idx < steps.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 rounded-full ${
                      step.done ? "bg-zinc-900/70" : "bg-zinc-900/15"
                    }`}
                  />
                )}
              </div>
              <p className="text-[11px] font-semibold text-zinc-900/80">
                {step.label}
              </p>
            </div>
          ))}
        </div>

        {/* Pill Search Bar */}
        <form
          action="/scholarships"
          method="GET"
          className="mt-5 flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            name="q"
            placeholder='Coba cari "LPDP", "KIP", atau "Djarum"...'
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-zinc-900 px-3.5 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Cari
          </button>
        </form>
      </section>

      {/* Quick Actions / Layanan */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">
          Layanan Pandu
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/scholarships?filter=recommended"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border bg-card p-4 text-center shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 transition-transform group-hover:scale-105">
              <GraduationCap className="size-5" />
            </span>
            <span className="text-xs font-semibold sm:text-sm">
              Rekomendasi
            </span>
          </Link>

          <Link
            href="/documents"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border bg-card p-4 text-center shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 transition-transform group-hover:scale-105">
              <FileText className="size-5" />
            </span>
            <span className="text-xs font-semibold sm:text-sm">
              Brankas Berkas
            </span>
          </Link>

          <Link
            href="/profile"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border bg-card p-4 text-center shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-800 transition-transform group-hover:scale-105">
              <UserCheck className="size-5" />
            </span>
            <span className="text-xs font-semibold sm:text-sm">
              Profil Akademik
            </span>
          </Link>

          <Link
            href="/approvals"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border bg-card p-4 text-center shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 transition-transform group-hover:scale-105">
              <Sparkles className="size-5" />
            </span>
            <span className="text-xs font-semibold sm:text-sm">
              Kotak Persetujuan
            </span>
          </Link>
        </div>
      </section>

      {/* Matched Recommendations Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight sm:text-lg">
            Rekomendasi Beasiswa Untukmu
          </h2>
          <Link
            href="/scholarships?filter=recommended"
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-orange-600 hover:underline sm:text-sm"
          >
            Lihat semua
            <ChevronRight className="size-4" />
          </Link>
        </div>

        {topRecommendations.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {scholarships.length === 0
                ? "Belum ada beasiswa yang diterbitkan."
                : "Belum ada beasiswa yang memenuhi syarat profilmu saat ini. Periksa kelengkapan IPK, semester, atau daerah asal di Profil."}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {topRecommendations.map((match) => {
              const item = match.scholarship;
              const syarat = normalizeSyarat(item.syarat);
              return (
                <Link
                  key={item.id}
                  href={`/scholarships/${item.id}`}
                  className="group flex flex-col justify-between rounded-2xl border bg-card p-4 shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-bold group-hover:text-orange-600 sm:text-base">
                          {item.nama}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.penyelenggara}
                        </p>
                      </div>
                      <Badge className="shrink-0 bg-emerald-100 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100">
                        {match.score}% Cocok
                      </Badge>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {match.alasanKecocokan}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-2.5">
                    <Badge variant="secondary" className="text-[11px]">
                      {formatTanggal(item.deadline)}
                    </Badge>
                    {syarat.min_ipk !== undefined && (
                      <Badge variant="outline" className="text-[11px]">
                        Min. IPK {syarat.min_ipk.toFixed(2)}
                      </Badge>
                    )}
                    {match.missingDocs.length > 0 && (
                      <Badge variant="outline" className="text-[11px]">
                        Kurang {match.missingDocs.length} berkas
                      </Badge>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Summary Bento */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">
          Ringkasan Akun
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="rounded-2xl bg-gradient-to-br from-orange-50/80 to-card">
            <CardHeader className="pb-2">
              <CardDescription>Beasiswa Cocok / Total Aktif</CardDescription>
              <CardTitle className="text-3xl font-bold">
                {eligibleMatches.length}{" "}
                <span className="text-lg font-medium text-muted-foreground">
                  / {scholarships.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Disaring otomatis dari IPK, semester, daerah, dan berkasmu.
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>Kelengkapan Profil</CardDescription>
              <CardTitle className="text-3xl font-bold">
                {percentComplete}%
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              {filledCount} dari {requiredFields.length} data utama terisi
              {profile?.role === "admin" ? " • Mode Admin aktif" : ""}.
            </CardContent>
          </Card>
        </div>
      </section>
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
