import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  extractPdfAndSummarize,
  summarizeExtractedText,
} from "@/lib/ai/ocr";
import type { DocType } from "@/types/database";

const ocrBodySchema = z
  .object({
    extractedText: z.string().max(20000).optional(),
  })
  .optional();

function isPdfDocument(storagePath: string, blobType: string): boolean {
  return (
    blobType === "application/pdf" ||
    storagePath.toLowerCase().endsWith(".pdf")
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown = undefined;
  try {
    const text = await request.text();
    if (text.trim()) {
      rawBody = JSON.parse(text);
    }
  } catch {
    return NextResponse.json(
      { error: "Format permintaan OCR tidak valid" },
      { status: 400 }
    );
  }

  const parsedBody = ocrBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Data teks OCR tidak valid" },
      { status: 400 }
    );
  }

  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("id, user_id, jenis, storage_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (docError || !doc) {
    return NextResponse.json(
      { error: "Berkas tidak ditemukan" },
      { status: 404 }
    );
  }

  try {
    let result;

    if (parsedBody.data?.extractedText !== undefined) {
      result = await summarizeExtractedText(
        parsedBody.data.extractedText,
        doc.jenis as DocType
      );
    } else {
      const { data: fileBlob, error: downloadError } = await supabase.storage
        .from("documents")
        .download(doc.storage_path);

      if (downloadError || !fileBlob) {
        return NextResponse.json(
          { error: "Gagal mengunduh berkas dari penyimpanan privat" },
          { status: 500 }
        );
      }

      if (!isPdfDocument(doc.storage_path, fileBlob.type)) {
        return NextResponse.json(
          {
            error:
              "OCR gambar dijalankan dari browser. Silakan klik 'OCR Ulang' pada berkas.",
          },
          { status: 400 }
        );
      }

      const buffer = await fileBlob.arrayBuffer();
      result = await extractPdfAndSummarize(buffer, doc.jenis as DocType);
    }

    const { error: updateError } = await supabase
      .from("documents")
      .update({
        hasil_ocr: result.hasil_ocr,
        status_verifikasi: result.status_verifikasi,
      })
      .eq("id", doc.id)
      .eq("user_id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: "Gagal menyimpan hasil OCR" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      hasil_ocr: result.hasil_ocr,
      status_verifikasi: result.status_verifikasi,
    });
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : "Terjadi kesalahan saat memproses OCR";
    return NextResponse.json(
      {
        error: `Gagal memproses OCR otomatis: ${reason}`,
      },
      { status: 502 }
    );
  }
}
