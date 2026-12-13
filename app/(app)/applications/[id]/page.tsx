import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Detail Pengajuan",
  description:
    "Ruang kerja persiapan berkas, daftar periksa, dan draf esai untuk pengajuan beasiswa.",
};
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { normalizeSyarat } from "@/lib/format";
import { ApplicationWorkspace } from "@/components/application-workspace";
import { buttonVariants } from "@/components/ui/button";
import type {
  Application,
  ApplicationChecklistItem,
  DocumentItem,
  Essay,
  Scholarship,
} from "@/types/database";

interface ApplicationDetailPageProps {
  params: Promise<{ id: string }>;
}

async function ApplicationWorkspaceLoader({
  params,
}: ApplicationDetailPageProps) {
  await connection();
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: app, error } = await supabase
    .from("applications")
    .select(
      "id, user_id, scholarship_id, skor_kecocokan, alasan_kecocokan, status, created_at, updated_at"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !app) {
    notFound();
  }

  const [
    { data: rawScholarship },
    { data: rawChecklist },
    { data: rawDocs },
    { data: rawEssays },
    { data: rawActions },
  ] = await Promise.all([
    supabase
      .from("scholarships")
      .select(
        "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi, created_at, updated_at"
      )
      .eq("id", app.scholarship_id)
      .maybeSingle(),
    supabase
      .from("application_checklist")
      .select("id, application_id, jenis_berkas, document_id, terpenuhi")
      .eq("application_id", app.id),
    supabase
      .from("documents")
      .select(
        "id, user_id, jenis, storage_path, hasil_ocr, status_verifikasi, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("essays")
      .select("id, application_id, versi, isi, status, created_at")
      .eq("application_id", app.id)
      .order("versi", { ascending: false }),
    supabase
      .from("agent_actions")
      .select("tipe_aksi, status")
      .eq("user_id", user.id)
      .eq("application_id", app.id)
      .in("tipe_aksi", ["finalize_essay", "finalize_application"]),
  ]);

  if (!rawScholarship) {
    notFound();
  }

  const scholarship: Scholarship = {
    ...rawScholarship,
    syarat: normalizeSyarat(rawScholarship.syarat),
  };

  const hasPendingEssayFinalization = (rawActions ?? []).some(
    (a) => a.tipe_aksi === "finalize_essay" && a.status === "pending"
  );
  const hasPendingAppFinalization = (rawActions ?? []).some(
    (a) => a.tipe_aksi === "finalize_application" && a.status === "pending"
  );
  const hasExecutedAppFinalization = (rawActions ?? []).some(
    (a) => a.tipe_aksi === "finalize_application" && a.status === "executed"
  );

  return (
    <div className="space-y-5">
      <Link
        href="/applications"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "rounded-full",
        })}
      >
        <ArrowLeft className="size-4" />
        Daftar Pengajuan
      </Link>

      <ApplicationWorkspace
        application={{
          ...(app as Application),
          skor_kecocokan:
            app.skor_kecocokan !== null ? Number(app.skor_kecocokan) : null,
        }}
        scholarship={scholarship}
        checklist={(rawChecklist ?? []) as ApplicationChecklistItem[]}
        documents={(rawDocs ?? []) as DocumentItem[]}
        essays={(rawEssays ?? []) as Essay[]}
        hasPendingEssayFinalization={hasPendingEssayFinalization}
        hasPendingAppFinalization={hasPendingAppFinalization}
        hasExecutedAppFinalization={hasExecutedAppFinalization}
      />
    </div>
  );
}

export default function ApplicationDetailPage({
  params,
}: ApplicationDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground">
          Memuat workspace pengajuan...
        </div>
      }
    >
      <ApplicationWorkspaceLoader params={params} />
    </Suspense>
  );
}
