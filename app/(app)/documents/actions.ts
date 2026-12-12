"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
  updateDocumentOcrSchema,
  uploadDocumentSchema,
} from "@/lib/validators/document";

export interface DocumentActionResult {
  ok: boolean;
  message: string;
  documentId?: string;
  url?: string;
}

export async function uploadDocumentAction(
  formData: FormData
): Promise<DocumentActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      message: "Sesi kamu telah berakhir. Silakan masuk kembali.",
    };
  }

  const jenisRaw = formData.get("jenis");
  const file = formData.get("file");

  const parsedMeta = uploadDocumentSchema.safeParse({ jenis: jenisRaw });
  if (!parsedMeta.success) {
    return {
      ok: false,
      message:
        parsedMeta.error.issues[0]?.message ?? "Jenis dokumen tidak valid.",
    };
  }

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Pilih berkas terlebih dahulu." };
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return {
      ok: false,
      message: "Ukuran berkas maksimal 5 MB.",
    };
  }

  if (
    !ALLOWED_DOCUMENT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
    )
  ) {
    return {
      ok: false,
      message: "Format berkas harus JPG, PNG, WEBP, atau PDF.",
    };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const storagePath = `${user.id}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      message: `Gagal mengunggah berkas: ${uploadError.message}`,
    };
  }

  const { data: inserted, error: insertError } = await supabase
    .from("documents")
    .insert({
      user_id: user.id,
      jenis: parsedMeta.data.jenis,
      storage_path: storagePath,
      status_verifikasi: "belum",
    })
    .select("id")
    .single();

  if (insertError) {
    await supabase.storage.from("documents").remove([storagePath]);
    return {
      ok: false,
      message: `Gagal menyimpan data berkas: ${insertError.message}`,
    };
  }

  revalidatePath("/documents");

  return {
    ok: true,
    message: "Berkas berhasil diunggah. Memproses OCR di latar belakang...",
    documentId: inserted.id,
  };
}

export async function getDocumentSignedUrlAction(
  documentId: string
): Promise<DocumentActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data: doc, error } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !doc) {
    return { ok: false, message: "Berkas tidak ditemukan." };
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("documents")
    .createSignedUrl(doc.storage_path, 300);

  if (signError || !signed?.signedUrl) {
    return {
      ok: false,
      message: "Gagal membuat tautan sementara berkas.",
    };
  }

  return {
    ok: true,
    message: "Tautan siap.",
    url: signed.signedUrl,
  };
}

export async function updateDocumentOcrAction(
  documentId: string,
  input: { hasil_ocr: string }
): Promise<DocumentActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const parsed = updateDocumentOcrSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Teks OCR tidak valid.",
    };
  }

  const nextStatus = parsed.data.hasil_ocr.length > 0 ? "valid" : "belum";

  const { error } = await supabase
    .from("documents")
    .update({
      hasil_ocr: parsed.data.hasil_ocr || null,
      status_verifikasi: nextStatus,
    })
    .eq("id", documentId)
    .eq("user_id", user.id);

  if (error) {
    return {
      ok: false,
      message: `Gagal memperbarui hasil OCR: ${error.message}`,
    };
  }

  revalidatePath("/documents");

  return {
    ok: true,
    message: "Catatan OCR berhasil disimpan.",
  };
}

export async function deleteDocumentAction(
  documentId: string
): Promise<DocumentActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const { data: doc, error: fetchError } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError || !doc) {
    return { ok: false, message: "Berkas tidak ditemukan." };
  }

  await supabase.storage.from("documents").remove([doc.storage_path]);

  const { error: deleteError } = await supabase
    .from("documents")
    .delete()
    .eq("id", documentId)
    .eq("user_id", user.id);

  if (deleteError) {
    return {
      ok: false,
      message: `Gagal menghapus berkas: ${deleteError.message}`,
    };
  }

  revalidatePath("/documents");

  return {
    ok: true,
    message: "Berkas berhasil dihapus.",
  };
}
