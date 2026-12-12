import { z } from "zod";
import { DOC_TYPE_OPTIONS } from "@/lib/validators/scholarship";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const VERIFY_STATUS_LABELS = {
  belum: "Perlu Dicek",
  valid: "Terbaca",
  tidak_valid: "Tidak Valid",
} as const;

export const uploadDocumentSchema = z.object({
  jenis: z.enum(DOC_TYPE_OPTIONS, {
    error: "Pilih jenis dokumen yang valid",
  }),
});

export const updateDocumentOcrSchema = z.object({
  hasil_ocr: z
    .string()
    .trim()
    .max(10000, "Teks OCR maksimal 10.000 karakter"),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
export type UpdateDocumentOcrInput = z.infer<typeof updateDocumentOcrSchema>;
