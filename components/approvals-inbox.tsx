"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { decideApprovalAction } from "@/app/(app)/approvals/actions";
import { isValidToolName, TOOL_LABELS } from "@/lib/agent/risk";
import type { ActionStatus, AgentAction } from "@/types/database";
import { PanduMascot } from "@/components/pandu-mascot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ApprovalsInboxProps {
  userId: string;
  actions: AgentAction[];
}

const STATUS_META: Record<
  ActionStatus,
  { label: string; className: string }
> = {
  pending: {
    label: "Menunggu Persetujuan",
    className: "bg-amber-500/20 text-amber-300 hover:bg-amber-500/20",
  },
  approved: {
    label: "Disetujui",
    className: "bg-[#8FB4E3]/20 text-[#8FB4E3] hover:bg-[#8FB4E3]/20",
  },
  executed: {
    label: "Selesai Dijalankan",
    className: "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20",
  },
  rejected: {
    label: "Ditolak",
    className: "bg-[#0C1B33] text-[#8793A8] hover:bg-[#0C1B33]",
  },
  failed: {
    label: "Gagal",
    className: "bg-rose-500/20 text-rose-300 hover:bg-rose-500/20",
  },
};

function getToolLabel(tipeAksi: string): string {
  return isValidToolName(tipeAksi) ? TOOL_LABELS[tipeAksi] : tipeAksi;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function ApprovalsInbox({ userId, actions }: ApprovalsInboxProps) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`agent-actions-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "agent_actions",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, userId]);

  async function handleDecision(
    actionId: string,
    decision: "approved" | "rejected"
  ) {
    setFeedback(null);
    setBusyId(actionId);
    const result = await decideApprovalAction({ actionId, decision });
    setBusyId(null);
    setFeedback(result);
    router.refresh();
  }

  const pendingActions = actions.filter((a) => a.status === "pending");
  const historyActions = actions.filter((a) => a.status !== "pending");

  return (
    <div className="space-y-6">
      {feedback && (
        <p
          role={feedback.ok ? "status" : "alert"}
          className={`rounded-2xl border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {feedback.message}
        </p>
      )}

      {/* Pending High-Risk Actions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight sm:text-lg">
            Menunggu Persetujuan ({pendingActions.length})
          </h2>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            Kedaluwarsa otomatis setelah 7 hari
          </span>
        </div>

        {pendingActions.length === 0 ? (
          <PanduMascot
            mood="happy"
            title="Tidak Ada Persetujuan Tertunda"
            description="Semua aksi berisiko tinggi (seperti finalisasi esai atau pengajuan) akan muncul di sini untuk meminta izinmu terlebih dahulu."
          />
        ) : (
          <div className="space-y-3">
            {pendingActions.map((action) => {
              const isBusy = busyId === action.id;
              const payloadKeys = Object.keys(action.payload ?? {});

              return (
                <Card
                  key={action.id}
                  className="rounded-2xl border-[#8FB4E3]/35 bg-[#16294A]"
                >
                  <CardContent className="space-y-4 pt-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#8FB4E3]/20 text-[#8FB4E3]">
                          <ShieldAlert className="size-5" />
                        </span>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-[#EEF1F6]">
                              {getToolLabel(action.tipe_aksi)}
                            </h3>
                            <Badge className="bg-rose-500/20 text-rose-300 hover:bg-rose-500/20">
                              Risiko Tinggi
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Diajukan pada {formatDateTime(action.created_at)}
                          </p>
                        </div>
                      </div>

                      <Badge className={STATUS_META[action.status].className}>
                        {STATUS_META[action.status].label}
                      </Badge>
                    </div>

                    {action.alasan_agen && (
                      <div className="rounded-xl border bg-background/80 p-3 text-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Alasan Agen
                        </p>
                        <p className="mt-1">{action.alasan_agen}</p>
                      </div>
                    )}

                    {payloadKeys.length > 0 && (
                      <div className="rounded-xl border bg-muted/40 p-3 text-xs">
                        <p className="mb-1 font-semibold uppercase tracking-wide text-muted-foreground">
                          Detail Rencana Aksi
                        </p>
                        <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[11px] text-foreground/85">
                          {JSON.stringify(action.payload, null, 2)}
                        </pre>
                      </div>
                    )}

                    <div className="flex flex-wrap justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        disabled={isBusy}
                        onClick={() => handleDecision(action.id, "rejected")}
                      >
                        <XCircle className="size-4" />
                        Tolak
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-xl bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#A6C5EB]"
                        disabled={isBusy}
                        onClick={() => handleDecision(action.id, "approved")}
                      >
                        <CheckCircle2 className="size-4" />
                        {isBusy ? "Memproses..." : "Setujui & Jalankan"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Action History */}
      <section className="space-y-3">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">
          Riwayat Aksi Agen ({historyActions.length})
        </h2>

        {historyActions.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Belum ada riwayat aksi agen.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {historyActions.map((action) => (
              <Card key={action.id} className="rounded-2xl">
                <CardContent className="flex flex-col gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold">
                        {getToolLabel(action.tipe_aksi)}
                      </p>
                      <Badge variant="outline" className="text-[11px]">
                        Risiko {action.risk}
                      </Badge>
                    </div>
                    {action.alasan_agen && (
                      <p className="text-xs text-muted-foreground">
                        {action.alasan_agen}
                      </p>
                    )}
                    {action.error && (
                      <p className="text-xs text-destructive">
                        Error: {action.error}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                    <Badge className={STATUS_META[action.status].className}>
                      {STATUS_META[action.status].label}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {formatDateTime(action.created_at)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
