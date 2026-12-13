import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatTanggal } from "@/lib/format";
import { DOC_TYPE_LABELS } from "@/lib/validators/scholarship";
import type { DocType } from "@/types/database";

export async function GET(
  _request: Request,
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

  const [
    { data: app },
    { data: executedFinalization },
    { data: profile },
    { data: checklist },
    { data: finalEssay },
  ] = await Promise.all([
    supabase
      .from("applications")
      .select("id, scholarship_id, status, skor_kecocokan")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("agent_actions")
      .select("id")
      .eq("user_id", user.id)
      .eq("application_id", id)
      .eq("tipe_aksi", "finalize_application")
      .eq("status", "executed")
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("nama, kampus, jurusan, semester, ipk, daerah_asal, prestasi")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("application_checklist")
      .select("jenis_berkas, document_id, terpenuhi")
      .eq("application_id", id),
    supabase
      .from("essays")
      .select("versi, isi, status")
      .eq("application_id", id)
      .eq("status", "disetujui")
      .order("versi", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!app || !executedFinalization) {
    return NextResponse.json(
      {
        error:
          "Paket pengajuan belum tersedia. Setujui finalisasi pengajuan di Kotak Persetujuan terlebih dahulu.",
      },
      { status: 403 }
    );
  }

  const { data: scholarship } = await supabase
    .from("scholarships")
    .select("nama, penyelenggara, sumber_url, deadline")
    .eq("id", app.scholarship_id)
    .maybeSingle();

  const docIds = (checklist ?? [])
    .map((c) => c.document_id)
    .filter((d): d is string => Boolean(d));

  const docUrlMap = new Map<string, string>();
  if (docIds.length > 0) {
    const { data: docs } = await supabase
      .from("documents")
      .select("id, storage_path")
      .in("id", docIds)
      .eq("user_id", user.id);

    for (const doc of docs ?? []) {
      const { data: signed } = await supabase.storage
        .from("documents")
        .createSignedUrl(doc.storage_path, 3600);
      if (signed?.signedUrl) {
        docUrlMap.set(doc.id, signed.signedUrl);
      }
    }
  }

  const lines: string[] = [
    "====================================================",
    `PAKET PENGAJUAN BEASISWA — ${scholarship?.nama ?? "Beasiswa"}`,
    "====================================================",
    `Penyelenggara : ${scholarship?.penyelenggara ?? "-"}`,
    `Deadline      : ${formatTanggal(scholarship?.deadline ?? null)}`,
    `Portal Resmi  : ${scholarship?.sumber_url ?? "-"}`,
    "",
    "--- DATA PELAMAR ---",
    `Nama          : ${profile?.nama ?? "-"}`,
    `Email         : ${user.email ?? "-"}`,
    `Kampus        : ${profile?.kampus ?? "-"}`,
    `Jurusan       : ${profile?.jurusan ?? "-"}`,
    `Semester      : ${profile?.semester ?? "-"}`,
    `IPK           : ${profile?.ipk ?? "-"}`,
    `Daerah Asal   : ${profile?.daerah_asal ?? "-"}`,
    "",
    "--- DAFTAR BERKAS (TAUTAN SEMENTARA 1 JAM) ---",
  ];

  for (const item of checklist ?? []) {
    const label = DOC_TYPE_LABELS[item.jenis_berkas as DocType] ?? item.jenis_berkas;
    const url = item.document_id ? docUrlMap.get(item.document_id) : undefined;
    lines.push(
      `- [${item.terpenuhi ? "SIAP" : "BELUM"}] ${label}${url ? `\n  Unduh: ${url}` : ""}`
    );
  }

  lines.push(
    "",
    `--- ESAI FINAL (VERSI ${finalEssay?.versi ?? "-"}) ---`,
    finalEssay?.isi ?? "(Esai belum tersedia)",
    "",
    "--- LANGKAH SELANJUTNYA ---",
    "1. Buka portal resmi beasiswa di atas.",
    "2. Unggah berkas dan tempel esai final secara manual ke portal resmi.",
    '3. Kembali ke halaman pengajuan di Pandu lalu klik "Saya Sudah Mengirim ke Portal Resmi".',
    ""
  );

  const safeSlug = (scholarship?.nama ?? "beasiswa")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="paket-${safeSlug}.txt"`,
    },
  });
}
