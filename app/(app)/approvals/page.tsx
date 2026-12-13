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
      <section className="rounded-3xl bg-gradient-to-br from-[#FFBE78]/75 via-[#FFD6AC]/70 to-orange-50 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              Kotak Persetujuan
            </h1>
            <p className="mt-1 text-sm text-zinc-800/80">
              Aksi berisiko tinggi tidak pernah dijalankan tanpa persetujuan
              eksplisit darimu.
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
            Memuat kotak persetujuan...
          </div>
        }
      >
        <ApprovalsContent />
      </Suspense>
    </div>
  );
}
