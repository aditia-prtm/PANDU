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
    <div className="space-y-8">
      {/* Midnight Navy Hero Card */}
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 text-[#EEF1F6] shadow-[0_18px_48px_rgba(2,6,14,0.38)] sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-[#8FB4E3] text-base font-extrabold text-[#0C1B33]">
              {initial}
            </div>
            <div>
              <p className="text-xs font-medium text-[#8793A8]">
                Selamat datang,
              </p>
              <p className="text-base font-bold tracking-tight text-[#EEF1F6] sm:text-lg">
                {displayName}
              </p>
            </div>
          </div>

          <Link
            href="/notifications"
            aria-label="Notifikasi dan pengingat"
            className="relative flex size-10 items-center justify-center rounded-xl border border-[#8FB4E3]/25 bg-[#0C1B33]/80 text-[#EEF1F6] transition-colors hover:bg-[#1D355E]"
          >
            <Bell className="size-4" aria-hidden="true" />
            {!isProfileComplete && (
              <span className="absolute top-2 right-2.5 size-2 rounded-full bg-[#8FB4E3]" />
            )}
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#8FB4E3]">
                Progres Kesiapan
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1B33] px-2.5 py-0.5 text-xs font-semibold text-[#EEF1F6]">
                <span
                  className={`size-1.5 rounded-full ${
                    isProfileComplete ? "bg-emerald-400" : "bg-[#8FB4E3]"
                  }`}
                />
                {filledCount}/{requiredFields.length} Data
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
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
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#8FB4E3] text-[#0C1B33] transition-colors hover:bg-[#A6C5EB]"
            >
              <ArrowUpRight className="size-5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Step Tracker */}
        <div className="mt-5 grid grid-cols-4 gap-2">
          {steps.map((step, idx) => (
            <div key={step.label} className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                    step.done
                      ? "bg-[#8FB4E3] text-[#0C1B33]"
                      : "border border-[#8FB4E3]/30 bg-[#0C1B33]/70 text-[#8793A8]"
                  }`}
                >
                  {step.done ? <Check className="size-3.5" aria-hidden="true" /> : idx + 1}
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

        {/* Search Bar */}
        <form
          action="/scholarships"
          method="GET"
          className="mt-5 flex items-center gap-2 rounded-xl border border-[#8FB4E3]/25 bg-[#0C1B33]/90 px-4 py-2"
        >
          <Search className="size-4 shrink-0 text-[#8793A8]" aria-hidden="true" />
          <input
            type="search"
            name="q"
            placeholder='Coba cari "LPDP", "KIP", atau "Djarum"...'
            className="w-full bg-transparent text-sm text-[#EEF1F6] outline-none placeholder:text-[#8793A8]"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[#8FB4E3] px-3.5 py-1.5 text-xs font-bold text-[#0C1B33] transition-colors hover:bg-[#A6C5EB]"
          >
            Cari
          </button>
        </form>
      </section>

      {/* Quick Actions / Layanan */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-[#EEF1F6] sm:text-lg">
          Layanan Pandu
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link
            href="/scholarships?filter=recommended"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-4 text-center transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1A3158]"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#0C1B33] text-[#8FB4E3] transition-transform group-hover:scale-105">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold text-[#EEF1F6] sm:text-sm">
              Rekomendasi
            </span>
          </Link>

          <Link
            href="/documents"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-4 text-center transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1A3158]"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#0C1B33] text-[#8FB4E3] transition-transform group-hover:scale-105">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold text-[#EEF1F6] sm:text-sm">
              Brankas Berkas
            </span>
          </Link>

          <Link
            href="/profile"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-4 text-center transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1A3158]"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#0C1B33] text-[#8FB4E3] transition-transform group-hover:scale-105">
              <UserCheck className="size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold text-[#EEF1F6] sm:text-sm">
              Profil Akademik
            </span>
          </Link>

          <Link
            href="/approvals"
            className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-4 text-center transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1A3158]"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#0C1B33] text-[#8FB4E3] transition-transform group-hover:scale-105">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold text-[#EEF1F6] sm:text-sm">
              Kotak Persetujuan
            </span>
          </Link>
        </div>
      </section>

      {/* Matched Recommendations Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight text-[#EEF1F6] sm:text-lg">
            Rekomendasi Beasiswa Untukmu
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
          <Card className="rounded-2xl">
            <CardContent className="py-8 text-center text-sm text-[#8793A8]">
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
                  className="group flex flex-col justify-between rounded-2xl border border-[#8FB4E3]/20 bg-[#16294A] p-4 transition-colors hover:border-[#8FB4E3]/50 hover:bg-[#1A3158]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate text-sm font-bold text-[#EEF1F6] group-hover:text-[#8FB4E3] sm:text-base">
                          {item.nama}
                        </p>
                        <p className="truncate text-xs text-[#8793A8]">
                          {item.penyelenggara}
                        </p>
                      </div>
                      <Badge className="shrink-0 bg-[#8FB4E3] text-[11px] font-bold text-[#0C1B33] hover:bg-[#8FB4E3]">
                        {match.score}% Cocok
                      </Badge>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-[#8793A8]">
                      {match.alasanKecocokan}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#8FB4E3]/15 pt-2.5">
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

      {/* Summary Cards */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight text-[#EEF1F6] sm:text-lg">
          Ringkasan Akun
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="rounded-2xl border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] to-[#0C1B33]">
            <CardHeader className="pb-2">
              <CardDescription>Beasiswa Cocok / Total Aktif</CardDescription>
              <CardTitle className="text-3xl font-extrabold text-[#EEF1F6]">
                {eligibleMatches.length}{" "}
                <span className="text-lg font-medium text-[#8793A8]">
                  / {scholarships.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#8793A8]">
              Disaring otomatis dari IPK, semester, daerah, dan berkasmu.
            </CardContent>
          </Card>

          <Card className="rounded-2xl">
            <CardHeader className="pb-2">
              <CardDescription>Kelengkapan Profil</CardDescription>
              <CardTitle className="text-3xl font-extrabold text-[#EEF1F6]">
                {percentComplete}%
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#8793A8]">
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
