import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
              Kotak Persetujuan
            </h1>
            <p className="mt-1 text-sm text-[#8793A8]">
              Aksi berisiko tinggi tidak pernah dijalankan tanpa persetujuan
              eksplisit darimu.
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
            Memuat kotak persetujuan...
          </div>
        }
      >
        <ApprovalsContent />
      </Suspense>
    </div>
  );
}
