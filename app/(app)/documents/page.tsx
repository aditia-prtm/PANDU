import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
              Brankas Berkas
            </h1>
            <p className="mt-1 text-sm text-[#8793A8]">
              Simpan dokumen sekali di penyimpanan privat dan gunakan ulang
              untuk setiap pendaftaran beasiswa.
            </p>
          </div>
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#8FB4E3] text-[#0C1B33] sm:flex">
            <ShieldCheck className="size-5" />
          </span>
        </div>
      </section>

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
