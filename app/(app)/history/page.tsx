import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { History } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PanduMascot } from "@/components/pandu-mascot";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const ACTION_LABELS: Record<string, string> = {
  action_created: "Agen Membuat Aksi",
  action_proposed: "Agen Mengajukan Persetujuan",
  action_approved: "User Menyetujui Aksi",
  action_rejected: "User Menolak Aksi",
  action_executed: "Aksi Selesai Dijalankan",
  action_failed: "Aksi Gagal",
  action_timeout: "Aksi Kedaluwarsa (7 Hari)",
  application_submitted: "Pengajuan Dikonfirmasi Terkirim",
  application_outcome_updated: "Hasil Pengajuan Diperbarui",
  reminder_sent: "Pengingat Tenggat Terkirim",
  scholarships_expired: "Beasiswa Ditandai Kedaluwarsa",
};

const ACTOR_BADGE: Record<string, { label: string; className: string }> = {
  agen: {
    label: "Agen",
    className: "bg-[#8FB4E3]/20 text-[#8FB4E3] hover:bg-[#8FB4E3]/20",
  },
  user: {
    label: "User",
    className: "bg-[#8FB4E3] text-[#0C1B33] hover:bg-[#8FB4E3]",
  },
  admin: {
    label: "Admin",
    className: "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20",
  },
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

async function HistoryContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: logs, error }, { data: profile }] = await Promise.all([
    supabase
      .from("audit_logs")
      .select("id, user_id, pelaku, aksi, detail, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        Gagal memuat riwayat aktivitas: {error.message}
      </div>
    );
  }

  const rows = logs ?? [];

  if (rows.length === 0) {
    return (
      <PanduMascot
        mood="empty"
        title="Belum Ada Riwayat Aktivitas"
        description="Setiap aksi agen, persetujuan, dan pengiriman pengajuanmu akan tercatat rapi di sini."
        ctaHref="/scholarships"
        ctaLabel="Jelajahi Beasiswa"
      />
    );
  }

  return (
    <div className="space-y-3">
      {profile?.role === "admin" && (
        <p className="text-xs text-muted-foreground">
          Mode Admin: menampilkan log audit terbaru di seluruh sistem (maks. 100
          entri).
        </p>
      )}

      {rows.map((log) => {
        const actor = ACTOR_BADGE[log.pelaku] ?? {
          label: log.pelaku,
          className: "bg-muted text-foreground",
        };
        const detailObj =
          log.detail && typeof log.detail === "object"
            ? (log.detail as Record<string, unknown>)
            : {};
        const detailKeys = Object.keys(detailObj);

        return (
          <Card key={log.id} className="rounded-2xl">
            <CardContent className="flex flex-col gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={`text-[11px] ${actor.className}`}>
                    {actor.label}
                  </Badge>
                  <p className="text-sm font-bold">
                    {ACTION_LABELS[log.aksi] ?? log.aksi}
                  </p>
                </div>

                {detailKeys.length > 0 && (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {detailKeys
                      .map((k) => `${k}: ${String(detailObj[k])}`)
                      .join(" • ")}
                  </p>
                )}
              </div>

              <span className="shrink-0 text-xs text-muted-foreground">
                {formatDateTime(log.created_at)}
              </span>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
              Riwayat & Audit Log
            </h1>
            <p className="mt-1 text-sm text-[#8793A8]">
              Catatan transparan setiap tindakan agen, keputusanmu, dan status
              pengajuan.
            </p>
          </div>
          <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-[#8FB4E3] text-[#0C1B33] sm:flex">
            <History className="size-5" />
          </span>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="text-sm text-muted-foreground">
            Memuat riwayat aktivitas...
          </div>
        }
      >
        <HistoryContent />
      </Suspense>
    </div>
  );
}
