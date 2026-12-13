import { createAdminClient } from "@/lib/supabase/admin";
import type { DocType } from "@/types/database";

/**
 * Builds `application_checklist` rows from `syarat.berkas` and matches
 * them against the user's existing documents in the vault.
 */
export async function buildChecklistForApplication(params: {
  applicationId: string;
  userId: string;
  requiredDocs: DocType[];
}): Promise<{ total: number; fulfilled: number }> {
  const { applicationId, userId, requiredDocs } = params;
  const admin = createAdminClient();

  if (requiredDocs.length === 0) {
    return { total: 0, fulfilled: 0 };
  }

  const [{ data: existingRows }, { data: userDocs }] = await Promise.all([
    admin
      .from("application_checklist")
      .select("id, jenis_berkas, document_id, terpenuhi")
      .eq("application_id", applicationId),
    admin
      .from("documents")
      .select("id, jenis, status_verifikasi, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const existingByType = new Map(
    (existingRows ?? []).map((r) => [r.jenis_berkas as DocType, r])
  );

  // Prefer 'valid' documents over 'belum'; never auto-pick 'tidak_valid'
  const bestDocByType = new Map<DocType, string>();
  for (const doc of userDocs ?? []) {
    if (doc.status_verifikasi === "tidak_valid") continue;
    const jenis = doc.jenis as DocType;
    const current = bestDocByType.get(jenis);
    if (!current || doc.status_verifikasi === "valid") {
      bestDocByType.set(jenis, doc.id);
    }
  }

  const toInsert: Array<{
    application_id: string;
    jenis_berkas: DocType;
    document_id: string | null;
    terpenuhi: boolean;
  }> = [];

  for (const docType of requiredDocs) {
    const matchedDocId = bestDocByType.get(docType) ?? null;
    const existing = existingByType.get(docType);

    if (!existing) {
      toInsert.push({
        application_id: applicationId,
        jenis_berkas: docType,
        document_id: matchedDocId,
        terpenuhi: Boolean(matchedDocId),
      });
    } else if (!existing.terpenuhi && matchedDocId) {
      await admin
        .from("application_checklist")
        .update({
          document_id: matchedDocId,
          terpenuhi: true,
        })
        .eq("id", existing.id)
        .eq("application_id", applicationId);
    }
  }

  if (toInsert.length > 0) {
    await admin.from("application_checklist").insert(toInsert);
  }

  const { data: finalRows } = await admin
    .from("application_checklist")
    .select("terpenuhi")
    .eq("application_id", applicationId);

  const total = finalRows?.length ?? 0;
  const fulfilled = (finalRows ?? []).filter((r) => r.terpenuhi).length;
  return { total, fulfilled };
}

/**
 * Promotes application status between `draft` and `siap` based on
 * checklist completion (100%) and approved essay (`disetujui`).
 */
export async function syncApplicationReadiness(
  applicationId: string,
  userId: string
): Promise<void> {
  const admin = createAdminClient();

  const [{ data: app }, { data: checklist }, { data: latestEssay }] =
    await Promise.all([
      admin
        .from("applications")
        .select("id, status")
        .eq("id", applicationId)
        .eq("user_id", userId)
        .maybeSingle(),
      admin
        .from("application_checklist")
        .select("terpenuhi")
        .eq("application_id", applicationId),
      admin
        .from("essays")
        .select("status")
        .eq("application_id", applicationId)
        .order("versi", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  if (!app || (app.status !== "draft" && app.status !== "siap")) {
    return;
  }

  const checklistComplete =
    !checklist ||
    checklist.length === 0 ||
    checklist.every((item) => item.terpenuhi);
  const essayApproved = latestEssay?.status === "disetujui";

  const targetStatus = checklistComplete && essayApproved ? "siap" : "draft";
  if (app.status !== targetStatus) {
    await admin
      .from("applications")
      .update({ status: targetStatus })
      .eq("id", applicationId)
      .eq("user_id", userId);
  }
}
