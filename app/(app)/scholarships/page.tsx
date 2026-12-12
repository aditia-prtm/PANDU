import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Calendar, GraduationCap, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, normalizeSyarat } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

type FilterKey = "all" | "national" | "regional" | "ipk3";

interface ScholarshipsPageProps {
  searchParams: Promise<{ q?: string; filter?: string }>;
}

async function ScholarshipsList({ searchParams }: ScholarshipsPageProps) {
  await connection();
  const { q, filter: rawFilter } = await searchParams;
  const query = (q ?? "").trim();
  const activeFilter: FilterKey =
    rawFilter === "national" || rawFilter === "regional" || rawFilter === "ipk3"
      ? rawFilter
      : "all";

  const supabase = await createClient();
  let dbQuery = supabase
    .from("scholarships")
    .select(
      "id, nama, penyelenggara, deskripsi, deadline, syarat, terakhir_diverifikasi"
    )
    .eq("status", "published")
    .order("deadline", { ascending: true, nullsFirst: false });

  if (query) {
    dbQuery = dbQuery.or(
      `nama.ilike.%${query}%,penyelenggara.ilike.%${query}%`
    );
  }

  const { data: scholarships, error } = await dbQuery;

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat katalog beasiswa: {error.message}
      </div>
    );
  }

  const allItems = (scholarships ?? []).map((item) => ({
    ...item,
    parsedSyarat: normalizeSyarat(item.syarat),
  }));

  const nationalItems = allItems.filter(
    (item) =>
      !item.parsedSyarat.daerah || item.parsedSyarat.daerah.length === 0
  );
  const regionalItems = allItems.filter(
    (item) => item.parsedSyarat.daerah && item.parsedSyarat.daerah.length > 0
  );
  const ipk3Items = allItems.filter(
    (item) =>
      item.parsedSyarat.min_ipk === undefined ||
      item.parsedSyarat.min_ipk <= 3.0
  );

  const visibleItems =
    activeFilter === "national"
      ? nationalItems
      : activeFilter === "regional"
        ? regionalItems
        : activeFilter === "ipk3"
          ? ipk3Items
          : allItems;

  const filterChips: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: "all", label: "Semua", count: allItems.length },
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
              Temukan program aktif lengkap dengan syarat terstruktur dan sumber
              resmi.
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
              : "Belum ada beasiswa pada kategori ini."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleItems.map((item) => {
            const syarat = item.parsedSyarat;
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
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-700">
                      <Calendar className="size-3" />
                      {formatTanggal(item.deadline)}
                    </span>
                  </div>

                  {item.deskripsi && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {item.deskripsi}
                    </p>
                  )}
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
