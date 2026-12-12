import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ExternalLink, ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal, normalizeSyarat } from "@/lib/format";
import { DOC_TYPE_LABELS } from "@/lib/validators/scholarship";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ScholarshipDetailPageProps {
  params: Promise<{ id: string }>;
}

async function ScholarshipDetail({ params }: ScholarshipDetailPageProps) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const { data: scholarship, error } = await supabase
    .from("scholarships")
    .select(
      "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi"
    )
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error || !scholarship) {
    notFound();
  }

  const syarat = normalizeSyarat(scholarship.syarat);

  return (
    <div className="space-y-6">
      <Link
        href="/scholarships"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="size-4" />
        Kembali ke Katalog
      </Link>

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              Deadline: {formatTanggal(scholarship.deadline)}
            </Badge>
            {scholarship.terakhir_diverifikasi && (
              <Badge variant="outline">
                Diverifikasi:{" "}
                {formatTanggal(scholarship.terakhir_diverifikasi)}
              </Badge>
            )}
          </div>
          <CardTitle className="text-2xl sm:text-3xl">
            {scholarship.nama}
          </CardTitle>
          <CardDescription className="text-base">
            Penyelenggara: {scholarship.penyelenggara}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {scholarship.deskripsi && (
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Deskripsi
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {scholarship.deskripsi}
              </p>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Syarat Terstruktur
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground">Minimal IPK</p>
                <p className="mt-0.5 font-medium">
                  {syarat.min_ipk !== undefined
                    ? syarat.min_ipk.toFixed(2)
                    : "Tidak dibatasi"}
                </p>
              </div>
              <div className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground">Maksimal Semester</p>
                <p className="mt-0.5 font-medium">
                  {syarat.max_semester !== undefined
                    ? `Semester ${syarat.max_semester}`
                    : "Tidak dibatasi"}
                </p>
              </div>
              <div className="rounded-lg border p-3 text-sm sm:col-span-2">
                <p className="text-muted-foreground">Daerah Sasaran</p>
                <p className="mt-0.5 font-medium">
                  {syarat.daerah && syarat.daerah.length > 0
                    ? syarat.daerah.join(", ")
                    : "Terbuka untuk seluruh Indonesia"}
                </p>
              </div>
              <div className="rounded-lg border p-3 text-sm sm:col-span-2">
                <p className="text-muted-foreground">Berkas Wajib</p>
                {syarat.berkas && syarat.berkas.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {syarat.berkas.map((doc) => (
                      <Badge key={doc} variant="secondary">
                        {DOC_TYPE_LABELS[doc] ?? doc}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-0.5 font-medium">
                    Lihat informasi lengkap di situs resmi
                  </p>
                )}
              </div>
            </div>
          </div>

          {scholarship.sumber_url && (
            <div className="pt-2">
              <a
                href={scholarship.sumber_url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants()}
              >
                Buka Sumber Resmi
                <ExternalLink className="size-4" />
              </a>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ScholarshipDetailPage({
  params,
}: ScholarshipDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Memuat detail beasiswa...
        </div>
      }
    >
      <ScholarshipDetail params={params} />
    </Suspense>
  );
}
