"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  attachChecklistDocumentAction,
  confirmSubmittedAction,
  draftEssayAction,
  requestFinalizeApplicationAction,
  requestFinalizeEssayAction,
  saveEssayEditAction,
  syncChecklistAction,
  updateApplicationOutcomeAction,
} from "@/app/(app)/applications/actions";
import { formatTanggal } from "@/lib/format";
import { DOC_TYPE_LABELS } from "@/lib/validators/scholarship";
import type {
  Application,
  ApplicationChecklistItem,
  ApplicationStatus,
  DocumentItem,
  Essay,
  EssayStatus,
  Scholarship,
} from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ApplicationWorkspaceProps {
  application: Application;
  scholarship: Scholarship;
  checklist: ApplicationChecklistItem[];
  documents: DocumentItem[];
  essays: Essay[];
  hasPendingEssayFinalization: boolean;
  hasPendingAppFinalization: boolean;
  hasExecutedAppFinalization: boolean;
}

const APP_STATUS_LABEL: Record<ApplicationStatus, string> = {
  draft: "Draf",
  siap: "Siap Difinalisasi",
  menunggu_persetujuan: "Menunggu Persetujuan / Paket Siap",
  terkirim: "Terkirim",
  diterima: "Diterima",
  ditolak: "Ditolak",
};

const ESSAY_STATUS_LABEL: Record<EssayStatus, string> = {
  draf_agen: "Draf Agen",
  diedit_user: "Diedit User",
  disetujui: "Final Disetujui",
};

function getDocFilename(storagePath: string): string {
  const parts = storagePath.split("/");
  return (parts[parts.length - 1] ?? storagePath).replace(/^\d+-/, "");
}

export function ApplicationWorkspace({
  application,
  scholarship,
  checklist,
  documents,
  essays,
  hasPendingEssayFinalization,
  hasPendingAppFinalization,
  hasExecutedAppFinalization,
}: ApplicationWorkspaceProps) {
  const router = useRouter();
  const latestEssay = essays[0] ?? null;

  const [selectedEssayId, setSelectedEssayId] = useState<string | null>(
    latestEssay?.id ?? null
  );
  const selectedEssay =
    essays.find((e) => e.id === selectedEssayId) ?? latestEssay;

  const [essayText, setEssayText] = useState(selectedEssay?.isi ?? "");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const checklistComplete =
    checklist.length === 0 || checklist.every((c) => c.terpenuhi);
  const essayApproved = latestEssay?.status === "disetujui";
  const canFinalizeApp =
    checklistComplete &&
    essayApproved &&
    !hasPendingAppFinalization &&
    !hasExecutedAppFinalization &&
    (application.status === "draft" || application.status === "siap");

  function handleSelectVersion(essay: Essay) {
    setSelectedEssayId(essay.id);
    setEssayText(essay.isi);
  }

  async function runAction(
    key: string,
    fn: () => Promise<{ ok: boolean; message: string }>
  ) {
    setFeedback(null);
    setBusyAction(key);
    const res = await fn();
    setBusyAction(null);
    setFeedback(res);
    router.refresh();
  }

  async function handleDraftEssay() {
    setFeedback(null);
    setBusyAction("draft_essay");
    const res = await draftEssayAction(application.id);
    setBusyAction(null);
    setFeedback(res);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-3xl border border-[#8FB4E3]/25 bg-gradient-to-br from-[#16294A] via-[#122340] to-[#0C1B33] p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#8FB4E3]">
            {APP_STATUS_LABEL[application.status]}
          </Badge>
          <Badge variant="secondary" className="bg-[#0C1B33] text-[#EEF1F6]">
            Deadline: {formatTanggal(scholarship.deadline)}
          </Badge>
          {application.skor_kecocokan !== null && (
            <Badge className="bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20">
              {Number(application.skor_kecocokan).toFixed(0)}% Cocok
            </Badge>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#EEF1F6] sm:text-3xl">
          {scholarship.nama}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#8793A8]">
          {scholarship.penyelenggara}
        </p>

        {scholarship.sumber_url && (
          <div className="mt-4">
            <a
              href={scholarship.sumber_url}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className:
                  "rounded-xl border-[#8FB4E3]/30 bg-[#0C1B33]/80 text-[#EEF1F6] hover:bg-[#1D355E]",
              })}
            >
              Portal Resmi
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        )}
      </section>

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

      {/* 1. Checklist Berkas */}
      <Card className="rounded-2xl">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileCheck2 className="size-5 text-[#8FB4E3]" />
              Checklist Berkas Wajib
            </CardTitle>
            <CardDescription>
              {checklist.filter((c) => c.terpenuhi).length} dari{" "}
              {checklist.length} berkas terpenuhi dari Brankas Berkas.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/documents"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "rounded-full",
              })}
            >
              Unggah di Brankas
            </Link>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={busyAction === "sync_checklist"}
              onClick={() =>
                void runAction("sync_checklist", () =>
                  syncChecklistAction(application.id)
                )
              }
            >
              <RefreshCw
                className={`size-3.5 ${
                  busyAction === "sync_checklist" ? "animate-spin" : ""
                }`}
              />
              Sinkronkan
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {checklist.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Beasiswa ini tidak mencantumkan daftar berkas khusus pada syarat
              terstruktur.
            </p>
          ) : (
            checklist.map((item) => {
              const matchingDocs = documents.filter(
                (d) => d.jenis === item.jenis_berkas
              );
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`size-2.5 rounded-full ${
                        item.terpenuhi ? "bg-emerald-500" : "bg-amber-400"
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold">
                        {DOC_TYPE_LABELS[item.jenis_berkas] ?? item.jenis_berkas}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.terpenuhi ? "Berkas terpasang" : "Belum tersedia"}
                      </p>
                    </div>
                  </div>

                  <select
                    value={item.document_id ?? ""}
                    disabled={busyAction === `attach-${item.id}`}
                    onChange={(e) =>
                      void runAction(`attach-${item.id}`, () =>
                        attachChecklistDocumentAction({
                          applicationId: application.id,
                          checklistId: item.id,
                          documentId: e.target.value || null,
                        })
                      )
                    }
                    className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs outline-none sm:max-w-[260px]"
                  >
                    <option value="">-- Pilih dari Brankas --</option>
                    {matchingDocs.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {getDocFilename(doc.storage_path)} ({doc.status_verifikasi})
                      </option>
                    ))}
                  </select>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* 2. Essay Drafting & Editor */}
      <Card className="rounded-2xl">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="size-5 text-[#8FB4E3]" />
              Esai Motivasi
            </CardTitle>
            <CardDescription>
              Draf disusun hanya dari fakta profilmu. Edit seperlunya lalu
              ajukan finalisasi.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={busyAction === "draft_essay"}
            onClick={() => void handleDraftEssay()}
          >
            {busyAction === "draft_essay" ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Menyusun Draf...
              </>
            ) : (
              <>
                <Sparkles className="size-3.5" />
                {essays.length === 0 ? "Buat Draf Esai" : "Buat Draf Baru"}
              </>
            )}
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {essays.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {essays.map((essay) => {
                const active = selectedEssay?.id === essay.id;
                return (
                  <button
                    key={essay.id}
                    type="button"
                    onClick={() => handleSelectVersion(essay)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#8FB4E3] bg-[#8FB4E3] font-bold text-[#0C1B33]"
                        : "bg-card text-foreground hover:bg-muted"
                    }`}
                  >
                    <span>v{essay.versi}</span>
                    <span className="opacity-75">
                      • {ESSAY_STATUS_LABEL[essay.status]}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <textarea
            rows={10}
            value={essayText}
            onChange={(e) => setEssayText(e.target.value)}
            placeholder="Klik 'Buat Draf Esai' untuk membuat draf otomatis dari profilmu, atau tulis langsung di sini..."
            className="w-full rounded-xl border border-input bg-background p-3.5 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground">
              {hasPendingEssayFinalization ? (
                <span className="inline-flex items-center gap-1 font-medium text-amber-300">
                  <ShieldAlert className="size-3.5" />
                  Menunggu persetujuan finalisasi di{" "}
                  <Link href="/approvals" className="underline">
                    Kotak Persetujuan
                  </Link>
                  .
                </span>
              ) : latestEssay?.status === "disetujui" ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-300">
                  <CheckCircle2 className="size-3.5" />
                  Esai v{latestEssay.versi} sudah final dan disetujui.
                </span>
              ) : (
                <span>Simpan perubahan sebelum mengajukan finalisasi esai.</span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={busyAction === "save_essay" || !essayText.trim()}
                onClick={() =>
                  void runAction("save_essay", () =>
                    saveEssayEditAction({
                      applicationId: application.id,
                      isi: essayText,
                    })
                  )
                }
              >
                {busyAction === "save_essay" ? "Menyimpan..." : "Simpan Draf"}
              </Button>

              {latestEssay &&
                latestEssay.status !== "disetujui" &&
                !hasPendingEssayFinalization && (
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-xl bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#A6C5EB]"
                    disabled={busyAction === "finalize_essay"}
                    onClick={() =>
                      void runAction("finalize_essay", () =>
                        requestFinalizeEssayAction({
                          applicationId: application.id,
                          essayId: latestEssay.id,
                        })
                      )
                    }
                  >
                    <ShieldAlert className="size-3.5" />
                    Ajukan Finalisasi Esai
                  </Button>
                )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Finalisasi & Paket Pengajuan */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">
            Finalisasi & Pengiriman ke Portal Resmi
          </CardTitle>
          <CardDescription>
            Pandu tidak pernah mengirim ke portal eksternal secara otomatis.
            Setelah finalisasi disetujui, unduh paket pengajuan dan konfirmasi
            setelah kamu mengunggahnya.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!hasExecutedAppFinalization && (
            <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1 text-sm">
                <p className="font-semibold">
                  {hasPendingAppFinalization
                    ? "Menunggu persetujuan finalisasi pengajuan"
                    : canFinalizeApp
                      ? "Semua syarat siap difinalisasi"
                      : "Syarat finalisasi belum lengkap"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {hasPendingAppFinalization
                    ? "Buka Kotak Persetujuan untuk menyetujui pembuatan paket pengajuan."
                    : !checklistComplete
                      ? "Pastikan seluruh berkas pada checklist sudah terpasang."
                      : !essayApproved
                        ? "Finalisasi dan setujui esai terlebih dahulu."
                        : "Klik tombol di samping untuk membuat proposal finalisasi (risiko tinggi)."}
                </p>
              </div>

              {hasPendingAppFinalization ? (
                <Link
                  href="/approvals"
                  className={buttonVariants({
                    size: "sm",
                    className: "shrink-0 rounded-full",
                  })}
                >
                  Buka Persetujuan
                </Link>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  className="shrink-0 rounded-xl bg-[#8FB4E3] font-bold text-[#0C1B33] hover:bg-[#A6C5EB]"
                  disabled={!canFinalizeApp || busyAction === "finalize_app"}
                  onClick={() =>
                    void runAction("finalize_app", () =>
                      requestFinalizeApplicationAction(application.id)
                    )
                  }
                >
                  <ShieldAlert className="size-3.5" />
                  Ajukan Finalisasi Pengajuan
                </Button>
              )}
            </div>
          )}

          {hasExecutedAppFinalization && (
            <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-300">
                    Paket Pengajuan Siap Diunduh
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Unduh ringkasan data, tautan berkas, dan esai final, lalu
                    unggah ke portal resmi penyelenggara.
                  </p>
                </div>

                <a
                  href={`/api/applications/${application.id}/package`}
                  className={buttonVariants({
                    variant: "outline",
                    size: "sm",
                    className: "shrink-0 rounded-xl border-[#8FB4E3]/30 bg-[#0C1B33] text-[#EEF1F6] hover:bg-[#16294A]",
                  })}
                >
                  <Download className="size-3.5" />
                  Unduh Paket Pengajuan
                </a>
              </div>

              {application.status === "menunggu_persetujuan" ||
              application.status === "siap" ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <span className="text-xs text-muted-foreground">
                    Sudah selesai mengunggah di portal resmi?
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                    disabled={busyAction === "confirm_submitted"}
                    onClick={() =>
                      void runAction("confirm_submitted", () =>
                        confirmSubmittedAction(application.id)
                      )
                    }
                  >
                    <Send className="size-3.5" />
                    Saya Sudah Mengirim ke Portal Resmi
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <span className="text-xs font-medium text-emerald-300">
                    Status saat ini: {APP_STATUS_LABEL[application.status]}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      disabled={busyAction === "outcome_diterima"}
                      onClick={() =>
                        void runAction("outcome_diterima", () =>
                          updateApplicationOutcomeAction({
                            applicationId: application.id,
                            outcome: "diterima",
                          })
                        )
                      }
                    >
                      Tandai Diterima
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      disabled={busyAction === "outcome_ditolak"}
                      onClick={() =>
                        void runAction("outcome_ditolak", () =>
                          updateApplicationOutcomeAction({
                            applicationId: application.id,
                            outcome: "ditolak",
                          })
                        )
                      }
                    >
                      Tandai Ditolak
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
