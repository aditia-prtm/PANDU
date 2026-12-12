import { z } from "zod";
import type { DocType, ScholarshipStatus } from "@/types/database";

export const DOC_TYPE_OPTIONS: readonly DocType[] = [
  "ktp",
  "kk",
  "transkrip",
  "ktm",
  "sertifikat",
  "sktm",
  "lainnya",
] as const;

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  ktp: "KTP",
  kk: "Kartu Keluarga (KK)",
  transkrip: "Transkrip Nilai",
  ktm: "Kartu Tanda Mahasiswa (KTM)",
  sertifikat: "Sertifikat Prestasi",
  sktm: "SKTM / Surat Keterangan Tidak Mampu",
  lainnya: "Dokumen Lainnya",
};

export const SCHOLARSHIP_STATUS_OPTIONS: readonly ScholarshipStatus[] = [
  "pending_review",
  "published",
  "expired",
] as const;

export const SCHOLARSHIP_STATUS_LABELS: Record<ScholarshipStatus, string> = {
  pending_review: "Menunggu Review",
  published: "Terbit",
  expired: "Kedaluwarsa",
};

const emptyToNull = (val: unknown) => {
  if (val === "" || val === undefined || val === null) {
    return null;
  }
  return val;
};

const emptyToUndefined = (val: unknown) => {
  if (val === "" || val === undefined || val === null) {
    return undefined;
  }
  return val;
};

export const scholarshipSyaratSchema = z.object({
  min_ipk: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ error: "Minimal IPK harus berupa angka" })
      .min(0, "Minimal IPK tidak boleh kurang dari 0")
      .max(4, "Minimal IPK maksimal 4.00")
      .optional()
  ),
  max_semester: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({ error: "Maksimal semester harus berupa angka" })
      .int("Maksimal semester harus bilangan bulat")
      .min(1, "Maksimal semester minimal 1")
      .max(14, "Maksimal semester maksimal 14")
      .optional()
  ),
  daerah: z
    .array(z.string().trim().min(1).max(100))
    .max(50, "Maksimal 50 daerah")
    .optional(),
  berkas: z.array(z.enum(DOC_TYPE_OPTIONS)).optional(),
});

export const scholarshipSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(3, "Nama beasiswa minimal 3 karakter")
    .max(200, "Nama beasiswa maksimal 200 karakter"),
  penyelenggara: z
    .string()
    .trim()
    .min(2, "Nama penyelenggara minimal 2 karakter")
    .max(200, "Nama penyelenggara maksimal 200 karakter"),
  deskripsi: z
    .string()
    .trim()
    .max(5000, "Deskripsi maksimal 5000 karakter")
    .transform((v) => (v === "" ? null : v))
    .nullable(),
  sumber_url: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .url("URL sumber harus berupa tautan yang valid (https://...)")
      .nullable()
  ),
  deadline: z.preprocess(
    emptyToNull,
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal deadline harus YYYY-MM-DD")
      .nullable()
  ),
  status: z.enum(SCHOLARSHIP_STATUS_OPTIONS, {
    error: "Status beasiswa tidak valid",
  }),
  terakhir_diverifikasi: z.preprocess(
    emptyToNull,
    z
      .string()
      .regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Format tanggal verifikasi harus YYYY-MM-DD"
      )
      .nullable()
  ),
  syarat: scholarshipSyaratSchema,
});

export type ScholarshipInput = z.infer<typeof scholarshipSchema>;
export type ScholarshipSyaratInput = z.infer<typeof scholarshipSyaratSchema>;
