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
      <section className="rounded-3xl bg-gradient-to-br from-[#FFBE78]/75 via-[#FFD6AC]/70 to-orange-50 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              Brankas Berkas
            </h1>
            <p className="mt-1 text-sm text-zinc-800/80">
              Simpan dokumen sekali di penyimpanan privat dan gunakan ulang
              untuk setiap pendaftaran beasiswa.
            </p>
          </div>
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-orange-600 shadow-xs sm:flex">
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
