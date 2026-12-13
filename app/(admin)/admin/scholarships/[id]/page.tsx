import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Edit Beasiswa",
  description:
    "Perbarui data beasiswa, syarat pendaftaran, dan jadwal penutupannya.",
};
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { normalizeSyarat } from "@/lib/format";
import { ScholarshipForm } from "@/components/scholarship-form";
import { buttonVariants } from "@/components/ui/button";
import type { Scholarship } from "@/types/database";

interface EditScholarshipPageProps {
  params: Promise<{ id: string }>;
}

async function EditScholarshipContent({ params }: EditScholarshipPageProps) {
  await connection();
  const { id } = await params;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("scholarships")
    .select(
      "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi, created_at, updated_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    notFound();
  }

  const scholarship: Scholarship = {
    ...data,
    syarat: normalizeSyarat(data.syarat),
  };

  return <ScholarshipForm initialData={scholarship} />;
}

export default function EditScholarshipPage({
  params,
}: EditScholarshipPageProps) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/scholarships"
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        <ArrowLeft className="size-4" />
        Kembali ke Daftar
      </Link>

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat data beasiswa...
          </div>
        }
      >
        <EditScholarshipContent params={params} />
      </Suspense>
    </div>
  );
}
