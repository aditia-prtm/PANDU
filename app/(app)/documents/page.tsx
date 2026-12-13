import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Brankas Berkas",
  description:
    "Unggah, kelola, dan periksa kelengkapan dokumen pendaftaran beasiswamu.",
};
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { DocumentVault } from "@/components/document-vault";
import type { DocumentItem } from "@/types/database";

async function DocumentsContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("documents")
    .select("id, user_id, jenis, storage_path, hasil_ocr, status_verifikasi, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat brankas berkas: {error.message}
      </div>
    );
  }

  return <DocumentVault documents={(data ?? []) as DocumentItem[]} />;
}

export default function DocumentsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Penyimpanan Privat"
        title="Brankas Berkas"
        description="Simpan dokumen sekali di ruang privat dan gunakan ulang untuk setiap pendaftaran beasiswa."
      />

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat brankas berkas...
          </div>
        }
      >
        <DocumentsContent />
      </Suspense>
    </div>
  );
}
