import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Calendar, GraduationCap, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  getScholarshipRecommendations,
  type MatchEvaluation,
} from "@/lib/agent/matching";
import { formatTanggal, normalizeSyarat } from "@/lib/format";
import type { DocType, Profile, Scholarship } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type FilterKey = "all" | "recommended" | "national" | "regional" | "ipk3";

interface ScholarshipsPageProps {
  searchParams: Promise<{ q?: string; filter?: string }>;
}

async function ScholarshipsList({ searchParams }: ScholarshipsPageProps) {
  await connection();
  const { q, filter: rawFilter } = await searchParams;
  const query = (q ?? "").trim();
  const activeFilter: FilterKey =
    rawFilter === "recommended" ||
    rawFilter === "national" ||
    rawFilter === "regional" ||
    rawFilter === "ipk3"
      ? rawFilter
      : "all";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let dbQuery = supabase
    .from("scholarships")
    .select(
      "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi, created_at, updated_at"
    )
    .eq("status", "published")
    .order("deadline", { ascending: true, nullsFirst: false });

  if (query) {
    dbQuery = dbQuery.or(
      `nama.ilike.%${query}%,penyelenggara.ilike.%${query}%`
    );
  }

  const [{ data: rawScholarships, error }, rawProfileRes, rawDocsRes] =
    await Promise.all([
      dbQuery,
      user
        ? supabase
            .from("profiles")
            .select(
              "id, role, nama, kampus, jurusan, semester, ipk, penghasilan_ortu, daerah_asal, prestasi, created_at, updated_at"
            )
            .eq("id", user.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      user
        ? supabase.from("documents").select("jenis").eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
    ]);

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat katalog beasiswa: {error.message}
      </div>
    );
  }

  const scholarships = (rawScholarships ?? []) as Scholarship[];

  const profile: Profile | null = rawProfileRes.data
    ? {
        ...rawProfileRes.data,
        ipk:
          rawProfileRes.data.ipk !== null
            ? Number(rawProfileRes.data.ipk)
            : null,
        prestasi: Array.isArray(rawProfileRes.data.prestasi)
          ? rawProfileRes.data.prestasi.map(String)
          : [],
      }
    : null;

  const userDocTypes = new Set<DocType>(
    (rawDocsRes.data ?? []).map((d) => d.jenis as DocType)
  );

  const evaluations = profile
    ? await getScholarshipRecommendations({
        profile,
        scholarships,
        userDocTypes,
        topNForLlm: 6,
      })
    : [];

  const evalMap = new Map<string, MatchEvaluation>(
    evaluations.map((e) => [e.scholarship.id, e])
  );

  const recommendedItems = evaluations
    .filter((e) => e.eligible)
    .map((e) => e.scholarship);

  const nationalItems = scholarships.filter((item) => {
    const s = normalizeSyarat(item.syarat);
    return !s.daerah || s.daerah.length === 0;
  });

  const regionalItems = scholarships.filter((item) => {
    const s = normalizeSyarat(item.syarat);
    return Boolean(s.daerah && s.daerah.length > 0);
  });

  const ipk3Items = scholarships.filter((item) => {
    const s = normalizeSyarat(item.syarat);
    return s.min_ipk === undefined || s.min_ipk <= 3.0;
  });

  const visibleItems =
    activeFilter === "recommended"
      ? recommendedItems
      : activeFilter === "national"
        ? nationalItems
        : activeFilter === "regional"
          ? regionalItems
          : activeFilter === "ipk3"
            ? ipk3Items
            : scholarships;

  const filterChips: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "all", label: "Semua", count: scholarships.length },
    ...(profile
      ? [
          {
            key: "recommended" as const,
            label: "Cocok Untukmu",
            count: recommendedItems.length,
          },
        ]
      : []),
    { key: "national", label: "Nasional", count: nationalItems.length },
    { key: "regional", label: "Daerah", count: regionalItems.length },
    { key: "ipk3", label: "IPK ≤ 3.00", count: ipk3Items.length },
  ];

  function buildHref(filterKey: FilterKey) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (filterKey !== "all") params.set("filter", filterKey);
    const qs = params.toString();
    return qs ? `/scholarships?${qs}` : "/scholarships";
  }

  return (
    <div className="space-y-5">
      {/* Warm Header + Pill Search */}
      <section className="rounded-3xl bg-gradient-to-br from-[#FFBE78]/75 via-[#FFD6AC]/70 to-orange-50 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              Katalog Beasiswa
            </h1>
            <p className="mt-1 text-sm text-zinc-800/80">
              Temukan program aktif lengkap dengan skor kecocokan, syarat
              terstruktur, dan sumber resmi.
            </p>
          </div>
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-orange-600 shadow-xs sm:flex">
            <GraduationCap className="size-5" />
          </span>
        </div>

        <form
          method="GET"
          className="mt-4 flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm"
        >
          {activeFilter !== "all" && (
            <input type="hidden" name="filter" value={activeFilter} />
          )}
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Cari nama beasiswa atau penyelenggara..."
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <Link
              href={buildHref(activeFilter).replace(
                `q=${encodeURIComponent(query)}`,
                ""
              )}
              className="shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Reset
            </Link>
          )}
          <button
            type="submit"
            className="shrink-0 rounded-full bg-zinc-900 px-3.5 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
          >
            Cari
          </button>
        </form>
      </section>

      {/* Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filterChips.map((chip) => {
          const active = activeFilter === chip.key;
          return (
            <Link
              key={chip.key}
              href={buildHref(chip.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              <span>{chip.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {chip.count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Results */}
      {visibleItems.length === 0 ? (
        <Card className="rounded-2xl">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {query
              ? `Tidak ada beasiswa yang cocok dengan "${query}".`
              : activeFilter === "recommended"
                ? "Belum ada beasiswa yang sesuai dengan profilmu. Lengkapi IPK, semester, dan daerah asal di halaman Profil."
                : "Belum ada beasiswa pada kategori ini."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleItems.map((item) => {
            const syarat = normalizeSyarat(item.syarat);
            const match = evalMap.get(item.id);
            return (
              <Link
                key={item.id}
                href={`/scholarships/${item.id}`}
                className="group flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-2xs transition-all hover:border-orange-300 hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-base font-bold leading-snug tracking-tight group-hover:text-orange-600 sm:text-lg">
                        {item.nama}
                      </h2>
                      <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                        {item.penyelenggara}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {match && match.eligible ? (
                        <Badge className="bg-emerald-100 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100">
                          {match.score}% Cocok
                        </Badge>
                      ) : match && !match.eligible ? (
                        <Badge variant="outline" className="text-[11px]">
                          Belum Sesuai
                        </Badge>
                      ) : null}

                      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
                        <Calendar className="size-3" />
                        {formatTanggal(item.deadline)}
                      </span>
                    </div>
                  </div>

                  {match ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {match.alasanKecocokan}
                    </p>
                  ) : item.deskripsi ? (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {item.deskripsi}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {syarat.min_ipk !== undefined && (
                      <Badge variant="outline" className="text-[11px]">
                        Min. IPK {syarat.min_ipk.toFixed(2)}
                      </Badge>
                    )}
                    {syarat.max_semester !== undefined && (
                      <Badge variant="outline" className="text-[11px]">
                        Maks. Sem {syarat.max_semester}
                      </Badge>
                    )}
                    {syarat.daerah && syarat.daerah.length > 0 && (
                      <Badge variant="secondary" className="text-[11px]">
                        {syarat.daerah.slice(0, 2).join(", ")}
                        {syarat.daerah.length > 2 ? "..." : ""}
                      </Badge>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600">
                    Detail
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ScholarshipsPage({
  searchParams,
}: ScholarshipsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Memuat daftar beasiswa...
        </div>
      }
    >
      <ScholarshipsList searchParams={searchParams} />
    </Suspense>
  );
}
