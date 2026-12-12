"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  deleteDocumentAction,
  getDocumentSignedUrlAction,
  updateDocumentOcrAction,
  uploadDocumentAction,
} from "@/app/(app)/documents/actions";
import { VERIFY_STATUS_LABELS } from "@/lib/validators/document";
import { DOC_TYPE_LABELS, DOC_TYPE_OPTIONS } from "@/lib/validators/scholarship";
import type { DocType, DocumentItem, VerifyStatus } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DocumentVaultProps {
  documents: DocumentItem[];
}

const STATUS_BADGE_CLASS: Record<VerifyStatus, string> = {
  valid: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  belum: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  tidak_valid: "bg-red-100 text-red-800 hover:bg-red-100",
};

function getDisplayFilename(storagePath: string): string {
  const parts = storagePath.split("/");
  const last = parts[parts.length - 1] ?? storagePath;
  return last.replace(/^\d+-/, "");
}

export function DocumentVault({ documents }: DocumentVaultProps) {
  const router = useRouter();
  const [jenis, setJenis] = useState<DocType>("ktp");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [ocrLoadingIds, setOcrLoadingIds] = useState<Record<string, boolean>>(
    {}
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  async function triggerOcr(documentId: string, sourceFile?: File | null, storagePath?: string) {
    setOcrLoadingIds((prev) => ({ ...prev, [documentId]: true }));
    try {
      let extractedText: string | undefined;

      const isImageFile = sourceFile
        ? sourceFile.type.startsWith("image/")
        : Boolean(
            storagePath && /\.(png|jpe?g|webp)$/i.test(storagePath)
          );

      if (isImageFile) {
        let ocrTarget: File | string | null = sourceFile ?? null;

        if (!ocrTarget) {
          const signed = await getDocumentSignedUrlAction(documentId);
          if (!signed.ok || !signed.url) {
            throw new Error(signed.message);
          }
          ocrTarget = signed.url;
        }

        const { recognize } = await import("tesseract.js");
        const ocrOutput = await recognize(ocrTarget, "ind+eng");
        extractedText = ocrOutput.data.text ?? "";
      }

      const res = await fetch(`/api/documents/${documentId}/ocr`, {
        method: "POST",
        headers:
          extractedText !== undefined
            ? { "Content-Type": "application/json" }
            : undefined,
        body:
          extractedText !== undefined
            ? JSON.stringify({ extractedText })
            : undefined,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setFeedback({
          ok: false,
          message:
            body.error ??
            "OCR otomatis gagal. Anda dapat mencoba ulang atau mengisi teks manual.",
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error
            ? `Gagal memproses OCR: ${err.message}`
            : "Gagal menghubungi layanan OCR.",
      });
    } finally {
      setOcrLoadingIds((prev) => ({ ...prev, [documentId]: false }));
      router.refresh();
    }
  }

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    if (!file) {
      setFeedback({ ok: false, message: "Pilih berkas terlebih dahulu." });
      return;
    }

    const uploadedFile = file;
    const formData = new FormData();
    formData.set("jenis", jenis);
    formData.set("file", uploadedFile);

    setUploading(true);
    const result = await uploadDocumentAction(formData);
    setUploading(false);

    setFeedback({ ok: result.ok, message: result.message });

    if (!result.ok || !result.documentId) {
      return;
    }

    setFile(null);
    const fileInput = document.getElementById(
      "document-file-input"
    ) as HTMLInputElement | null;
    if (fileInput) fileInput.value = "";

    router.refresh();
    void triggerOcr(result.documentId, uploadedFile);
  }

  async function handleOpenSignedUrl(docId: string) {
    setFeedback(null);
    setOpeningId(docId);
    const result = await getDocumentSignedUrlAction(docId);
    setOpeningId(null);

    if (!result.ok || !result.url) {
      setFeedback({ ok: false, message: result.message });
      return;
    }

    window.open(result.url, "_blank", "noopener,noreferrer");
  }

  async function handleDelete(doc: DocumentItem) {
    const confirmed = window.confirm(
      `Hapus berkas ${DOC_TYPE_LABELS[doc.jenis]} (${getDisplayFilename(doc.storage_path)})?`
    );
    if (!confirmed) return;

    setFeedback(null);
    setDeletingId(doc.id);
    const result = await deleteDocumentAction(doc.id);
    setDeletingId(null);

    setFeedback({ ok: result.ok, message: result.message });
    if (result.ok) {
      router.refresh();
    }
  }

  function startEdit(doc: DocumentItem) {
    setEditingId(doc.id);
    setEditText(doc.hasil_ocr ?? "");
    setFeedback(null);
  }

  async function handleSaveOcr(docId: string) {
    setSavingEdit(true);
    const result = await updateDocumentOcrAction(docId, {
      hasil_ocr: editText,
    });
    setSavingEdit(false);

    setFeedback({ ok: result.ok, message: result.message });
    if (result.ok) {
      setEditingId(null);
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Unggah Berkas Baru</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="jenis-dokumen">Jenis Dokumen</Label>
                <select
                  id="jenis-dokumen"
                  value={jenis}
                  onChange={(e) => setJenis(e.target.value as DocType)}
                  className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {DOC_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {DOC_TYPE_LABELS[opt]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="document-file-input">
                  Berkas (JPG, PNG, WEBP, PDF • Maks. 5 MB)
                </Label>
                <Input
                  id="document-file-input"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>

            {feedback && (
              <p
                role={feedback.ok ? "status" : "alert"}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  feedback.ok
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                {feedback.message}
              </p>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={uploading}
                className="rounded-full"
              >
                {uploading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="size-4" />
                    Unggah & Baca OCR
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Documents List */}
      <div className="space-y-3">
        <h2 className="text-base font-bold tracking-tight sm:text-lg">
          Berkas Tersimpan ({documents.length})
        </h2>

        {documents.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              Belum ada berkas di brankas. Unggah KTP, KK, KTM, atau transkrip
              untuk dipakai ulang di setiap pengajuan beasiswa.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => {
              const isOcrRunning = Boolean(ocrLoadingIds[doc.id]);
              const isEditing = editingId === doc.id;

              return (
                <Card key={doc.id} className="rounded-2xl">
                  <CardContent className="space-y-4 pt-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                          <FileText className="size-5" />
                        </span>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold sm:text-base">
                              {DOC_TYPE_LABELS[doc.jenis]}
                            </p>
                            {isOcrRunning ? (
                              <Badge variant="secondary" className="gap-1">
                                <Loader2 className="size-3 animate-spin" />
                                Memproses OCR...
                              </Badge>
                            ) : (
                              <Badge
                                className={
                                  STATUS_BADGE_CLASS[doc.status_verifikasi]
                                }
                              >
                                {VERIFY_STATUS_LABELS[doc.status_verifikasi]}
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {getDisplayFilename(doc.storage_path)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          disabled={openingId === doc.id}
                          onClick={() => handleOpenSignedUrl(doc.id)}
                        >
                          <ExternalLink className="size-3.5" />
                          {openingId === doc.id ? "Membuka..." : "Lihat"}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          disabled={isOcrRunning}
                          onClick={() =>
                            void triggerOcr(doc.id, null, doc.storage_path)
                          }
                        >
                          <RefreshCw
                            className={`size-3.5 ${
                              isOcrRunning ? "animate-spin" : ""
                            }`}
                          />
                          OCR Ulang
                        </Button>

                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="rounded-full"
                          disabled={deletingId === doc.id}
                          onClick={() => handleDelete(doc)}
                        >
                          <Trash2 className="size-3.5" />
                          {deletingId === doc.id ? "Menghapus..." : "Hapus"}
                        </Button>
                      </div>
                    </div>

                    {/* OCR Result & Manual Correction */}
                    <div className="rounded-xl border bg-muted/30 p-3.5">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Hasil Pembacaan OCR
                        </span>
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => startEdit(doc)}
                            className="text-xs font-semibold text-orange-600 hover:underline"
                          >
                            Koreksi Manual
                          </button>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={4}
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            placeholder="Tulis atau perbaiki ringkasan isi dokumen..."
                            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                          />
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingId(null)}
                            >
                              Batal
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={savingEdit}
                              onClick={() => handleSaveOcr(doc.id)}
                            >
                              <Save className="size-3.5" />
                              {savingEdit ? "Menyimpan..." : "Simpan"}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="whitespace-pre-line text-sm text-foreground/90">
                          {doc.hasil_ocr
                            ? doc.hasil_ocr
                            : isOcrRunning
                              ? "Sedang membaca isi dokumen..."
                              : "Belum ada hasil OCR. Klik 'OCR Ulang' atau 'Koreksi Manual'."}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
