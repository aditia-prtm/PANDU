import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Kotak Persetujuan",
  description:
    "Tinjau dan setujui atau tolak usulan aksi penting dari agen sebelum dijalankan.",
};
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { ApprovalsInbox } from "@/components/approvals-inbox";
import type { AgentAction } from "@/types/database";

async function ApprovalsContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("agent_actions")
    .select(
      "id, user_id, application_id, tipe_aksi, risk, payload, alasan_agen, status, created_at, decided_at, executed_at, error"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat kotak persetujuan: {error.message}
      </div>
    );
  }

  return (
    <ApprovalsInbox
      userId={user.id}
      actions={(data ?? []) as AgentAction[]}
    />
  );
}

export default function ApprovalsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Kendali Pengguna"
        title="Kotak Persetujuan"
        description="Aksi penting tidak pernah dijalankan tanpa persetujuan langsung darimu."
      />

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat kotak persetujuan...
          </div>
        }
      >
        <ApprovalsContent />
      </Suspense>
    </div>
  );
}
