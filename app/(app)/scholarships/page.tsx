import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, normalizeSyarat } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ScholarshipsPageProps {
  searchParams: Promise<{ q?: string }>;
}

async function ScholarshipsList({ searchParams }: ScholarshipsPageProps) {
  await connection();
  const { q } = await searchParams;
  const query = (q ?? "").trim();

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
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat katalog beasiswa: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form method="GET" className="flex flex-col gap-2 sm:flex-row">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Cari nama beasiswa atau penyelenggara..."
          className="sm:max-w-md"
        />
        <div className="flex gap-2">
          <button type="submit" className={buttonVariants()}>
            Cari
          </button>
          {query && (
            <Link
              href="/scholarships"
              className={buttonVariants({ variant: "outline" })}
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {!scholarships || scholarships.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {query
              ? `Tidak ada beasiswa yang cocok dengan "${query}".`
              : "Belum ada beasiswa yang diterbitkan saat ini."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {scholarships.map((item) => {
            const syarat = normalizeSyarat(item.syarat);
            return (
              <Card key={item.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg leading-snug">
                      {item.nama}
                    </CardTitle>
                  </div>
                  <CardDescription>{item.penyelenggara}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {item.deskripsi && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {item.deskripsi}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">
                      Deadline: {formatTanggal(item.deadline)}
                    </Badge>
                    {syarat.min_ipk !== undefined && (
                      <Badge variant="outline">
                        Min. IPK {syarat.min_ipk.toFixed(2)}
                      </Badge>
                    )}
                    {syarat.max_semester !== undefined && (
                      <Badge variant="outline">
                        Maks. Sem {syarat.max_semester}
                      </Badge>
                    )}
                    {syarat.daerah && syarat.daerah.length > 0 && (
                      <Badge variant="outline">
                        Daerah: {syarat.daerah.slice(0, 2).join(", ")}
                        {syarat.daerah.length > 2 ? "..." : ""}
                      </Badge>
                    )}
                  </div>
                </CardContent>

                <CardFooter>
                  <Link
                    href={`/scholarships/${item.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Lihat Detail
                  </Link>
                </CardFooter>
              </Card>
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Katalog Beasiswa
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Daftar beasiswa aktif yang telah dikurasi beserta syarat dan tenggat
          resminya.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat daftar beasiswa...
          </div>
        }
      >
        <ScholarshipsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
