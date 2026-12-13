import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { extractText } from "unpdf";
import type { DocType, VerifyStatus } from "@/types/database";

const GROQ_TEXT_MODEL = "openai/gpt-oss-20b";

export interface OcrResult {
  hasil_ocr: string;
  status_verifikasi: VerifyStatus;
}

function getGroqProvider() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GROQ_API_KEY in environment");
  }
  return createGroq({ apiKey });
}

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const msg = "message" in err ? String(err.message) : "";
  const status = "statusCode" in err ? Number(err.statusCode) : 0;
  return (
    status === 429 ||
    msg.includes("429") ||
    msg.toLowerCase().includes("rate limit")
  );
}

async function withRetry429<T>(
  fn: () => Promise<T>,
  maxRetries = 2
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !isRateLimitError(err)) {
        throw err;
      }
      const delayMs = 1500 * Math.pow(2, attempt);
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

/**
 * Summarizes and cleans extracted OCR/PDF text using Groq.
 * Falls back to raw cleaned text if Groq is temporarily unavailable.
 * Never logs document contents or extracted OCR text.
 */
export async function summarizeExtractedText(
  rawText: string,
  jenis: DocType
): Promise<OcrResult> {
  const cleaned = rawText.replace(/\s+\n/g, "\n").trim();

  if (cleaned.length < 15) {
    return {
      hasil_ocr:
        "Teks dokumen tidak cukup terbaca. Silakan unggah foto yang lebih jelas atau isi ringkasan teks secara manual.",
      status_verifikasi: "belum",
    };
  }

  const snippet = cleaned.slice(0, 20000);

  try {
    const groq = getGroqProvider();
    const { text: summary } = await withRetry429(() =>
      generateText({
        model: groq(GROQ_TEXT_MODEL),
        temperature: 0.1,
        maxOutputTokens: 3500,
        prompt: [
          `Rapikan dan rangkum seluruh informasi penting dari semua halaman hasil OCR dokumen jenis "${jenis}" berikut dalam bahasa Indonesia secara terstruktur dan lengkap.`,
          "Sertakan semua bagian utama yang ada di dokumen (misalnya identitas, pendidikan/IPK, pengalaman, prestasi/sertifikat, keahlian) hingga bagian paling akhir tanpa memotong bagian mana pun.",
          "Perbaiki salah ketik OCR yang jelas tanpa mengarang data baru. Jika teks acak/tidak terbaca sama sekali, awali jawaban dengan: TIDAK_TERBACA:",
          `Teks:\n${snippet}`,
        ].join("\n\n"),
      })
    );

    const trimmed = summary.trim();
    const unreadable =
      trimmed.length < 10 || trimmed.toUpperCase().startsWith("TIDAK_TERBACA");

    return {
      hasil_ocr: trimmed || cleaned.slice(0, 10000),
      status_verifikasi: unreadable ? "belum" : "valid",
    };
  } catch {
    // Graceful fallback: keep extracted text so user still sees OCR output
    return {
      hasil_ocr: cleaned.slice(0, 10000),
      status_verifikasi: "valid",
    };
  }
}

/**
 * Extracts text from a PDF buffer with unpdf and summarizes it via Groq.
 * Never logs document contents or extracted OCR text.
 */
export async function extractPdfAndSummarize(
  buffer: ArrayBuffer,
  jenis: DocType
): Promise<OcrResult> {
  const { text } = await extractText(new Uint8Array(buffer), {
    mergePages: true,
  });
  const extracted = (text ?? "").trim();

  if (extracted.length < 20) {
    return {
      hasil_ocr:
        "PDF hasil pindai (scan) belum memiliki lapisan teks. Unggah versi gambar (JPG/PNG) atau isi ringkasan teks secara manual.",
      status_verifikasi: "belum",
    };
  }

  return summarizeExtractedText(extracted, jenis);
}
