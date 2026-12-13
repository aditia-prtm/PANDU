import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Briefcase, Calendar, CheckCircle2, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { startApplicationAction } from "@/app/(app)/applications/actions";
import { formatTanggal, normalizeSyarat } from "@/lib/format";
import { DOC_TYPE_LABELS } from "@/lib/validators/scholarship";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface ScholarshipDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ScholarshipDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("scholarships")
    .select("nama, penyelenggara")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (!data) {
    return {
      title: "Detail Beasiswa",
      description: "Informasi lengkap syarat dan tenggat pendaftaran beasiswa.",
    };
  }

  return {
    title: data.nama,
    description: `Detail syarat dan jadwal pendaftaran ${data.nama} oleh ${data.penyelenggara}.`,
  };
}

async function ScholarshipDetail({ params }: ScholarshipDetailPageProps) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: scholarship, error }, existingAppRes] = await Promise.all([
    supabase
      .from("scholarships")
      .select(
        "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi"
      )
      .eq("id", id)
      .eq("status", "published")
      .maybeSingle(),
    user
      ? supabase
          .from("applications")
          .select("id")
          .eq("user_id", user.id)
          .eq("scholarship_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  if (error || !scholarship) {
    notFound();
  }

  const existingAppId = existingAppRes.data?.id ?? null;

  const syarat = normalizeSyarat(scholarship.syarat);

  return (
    <div className="space-y-5">
      <Link
        href="/scholarships"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "rounded-full",
        })}
      >
        <ArrowLeft className="size-4" />
        Kembali ke Katalog
      </Link>

      {/* Navy Header Card */}
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1B33] px-3 py-1 text-xs font-semibold text-[#8FB4E3]">
            <Calendar className="size-3.5" />
            Deadline: {formatTanggal(scholarship.deadline)}
          </span>
          {scholarship.terakhir_diverifikasi && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#0C1B33]/80 px-3 py-1 text-xs font-medium text-[#EEF1F6]">
              <CheckCircle2 className="size-3.5 text-emerald-400" />
              Diverifikasi {formatTanggal(scholarship.terakhir_diverifikasi)}
            </span>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
          {scholarship.nama}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#8793A8] sm:text-base">
          Penyelenggara: {scholarship.penyelenggara}
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5">
          {existingAppId ? (
            <Link
              href={`/applications/${existingAppId}`}
              className={buttonVariants({
                className: "rounded-xl bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#A6C5EB]",
              })}
            >
              <Briefcase className="size-4" />
              Buka Workspace Pengajuan
            </Link>
          ) : (
            <form action={startApplicationAction.bind(null, scholarship.id)}>
              <Button
                type="submit"
                className="rounded-xl bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#A6C5EB]"
              >
                <Briefcase className="size-4" />
                Mulai Pengajuan
              </Button>
            </form>
          )}

          {scholarship.sumber_url && (
            <a
              href={scholarship.sumber_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                className:
                  "rounded-xl border-[#8FB4E3]/30 bg-[#0C1B33]/80 text-[#EEF1F6] hover:bg-[#1D355E]",
              })}
            >
              Buka Sumber Resmi
              <ExternalLink className="size-4" />
            </a>
          )}
        </div>
      </section>

      <Card className="rounded-2xl">
        <CardContent className="space-y-6 pt-6">
          {scholarship.deskripsi && (
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Deskripsi Program
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed">
                {scholarship.deskripsi}
              </p>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Syarat Terstruktur
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border bg-muted/30 p-3.5 text-sm">
                <p className="text-xs text-muted-foreground">Minimal IPK</p>
                <p className="mt-1 font-semibold">
                  {syarat.min_ipk !== undefined
                    ? syarat.min_ipk.toFixed(2)
                    : "Tidak dibatasi"}
                </p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3.5 text-sm">
                <p className="text-xs text-muted-foreground">
                  Maksimal Semester
                </p>
                <p className="mt-1 font-semibold">
                  {syarat.max_semester !== undefined
                    ? `Semester ${syarat.max_semester}`
                    : "Tidak dibatasi"}
                </p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3.5 text-sm sm:col-span-2">
                <p className="text-xs text-muted-foreground">Daerah Sasaran</p>
                <p className="mt-1 font-semibold">
                  {syarat.daerah && syarat.daerah.length > 0
                    ? syarat.daerah.join(", ")
                    : "Terbuka untuk seluruh Indonesia"}
                </p>
              </div>
              <div className="rounded-xl border bg-muted/30 p-3.5 text-sm sm:col-span-2">
                <p className="text-xs text-muted-foreground">Berkas Wajib</p>
                {syarat.berkas && syarat.berkas.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {syarat.berkas.map((doc) => (
                      <Badge key={doc} variant="secondary">
                        {DOC_TYPE_LABELS[doc] ?? doc}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 font-semibold">
                    Lihat informasi lengkap di situs resmi
                  </p>
                )}
              </div>
            </div>
          </div>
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
