import type { ScholarshipSyarat } from "@/types/database";

/**
 * Formats an ISO date string (YYYY-MM-DD) into Indonesian long date format.
 */
export function formatTanggal(dateStr: string | null): string {
  if (!dateStr) return "Belum ditentukan";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

/**
 * Returns today's date and a future date (YYYY-MM-DD) in Asia/Jakarta (UTC+7).
 */
export function getWibDateWindow(daysAhead = 7): {
  today: string;
  future: string;
} {
  const now = new Date();
  const wibToday = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const wibFuture = new Date(
    wibToday.getTime() + daysAhead * 24 * 60 * 60 * 1000
  );
  return {
    today: wibToday.toISOString().slice(0, 10),
    future: wibFuture.toISOString().slice(0, 10),
  };
}

/**
 * Safely normalizes a JSONB `syarat` value into a typed ScholarshipSyarat object.
 */
export function normalizeSyarat(raw: unknown): ScholarshipSyarat {
  if (!raw || typeof raw !== "object") return {};
  const obj = raw as Record<string, unknown>;
  const result: ScholarshipSyarat = {};

  if (typeof obj.min_ipk === "number" && !Number.isNaN(obj.min_ipk)) {
    result.min_ipk = obj.min_ipk;
  }
  if (typeof obj.max_semester === "number" && !Number.isNaN(obj.max_semester)) {
    result.max_semester = obj.max_semester;
  }
  if (Array.isArray(obj.daerah)) {
    result.daerah = obj.daerah.map(String).filter(Boolean);
  }
  if (Array.isArray(obj.berkas)) {
    result.berkas = obj.berkas as ScholarshipSyarat["berkas"];
  }
  return result;
}
