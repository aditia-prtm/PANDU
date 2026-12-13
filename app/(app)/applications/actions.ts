"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAction } from "@/lib/agent/actions";
import { writeAuditLog } from "@/lib/agent/audit";
import {
  buildChecklistForApplication,
  syncApplicationReadiness,
} from "@/lib/agent/checklist";
import { generateEssayDraft } from "@/lib/agent/essay";
import { evaluateScholarshipMatch } from "@/lib/agent/matching";
import { normalizeSyarat } from "@/lib/format";
import type { DocType, Profile, Scholarship } from "@/types/database";

export interface WorkspaceActionResult {
  ok: boolean;
  message: string;
}

const uuidSchema = z.string().uuid("ID tidak valid");

export async function startApplicationAction(scholarshipId: string) {
  const parsedId = uuidSchema.safeParse(scholarshipId);
  if (!parsedId.success) {
    redirect("/scholarships");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: existing } = await supabase
    .from("applications")
    .select("id")
    .eq("user_id", user.id)
    .eq("scholarship_id", parsedId.data)
    .maybeSingle();

  if (existing) {
    redirect(`/applications/${existing.id}`);
  }

  const [{ data: rawProfile }, { data: rawScholarship }, { data: rawDocs }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, role, nama, kampus, jurusan, semester, ipk, penghasilan_ortu, daerah_asal, prestasi, created_at, updated_at"
        )
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("scholarships")
        .select(
          "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi, created_at, updated_at"
        )
        .eq("id", parsedId.data)
        .eq("status", "published")
        .maybeSingle(),
      supabase.from("documents").select("jenis").eq("user_id", user.id),
    ]);

  if (!rawScholarship) {
    redirect("/scholarships");
  }

  const scholarship = rawScholarship as Scholarship;
  const profile: Profile | null = rawProfile
    ? {
        ...rawProfile,
        ipk: rawProfile.ipk !== null ? Number(rawProfile.ipk) : null,
        prestasi: Array.isArray(rawProfile.prestasi)
          ? rawProfile.prestasi.map(String)
          : [],
      }
    : null;

  const userDocTypes = new Set<DocType>(
    (rawDocs ?? []).map((d) => d.jenis as DocType)
  );

  const match = profile
    ? evaluateScholarshipMatch(profile, scholarship, userDocTypes)
    : null;

  const { data: inserted, error } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      scholarship_id: scholarship.id,
      skor_kecocokan: match ? match.score : null,
      alasan_kecocokan: match
        ? match.eligible
          ? "Memenuhi syarat utama beasiswa."
          : match.ineligibleReasons.join("; ")
        : null,
      status: "draft",
    })
    .select("id")
    .single();

  if (error || !inserted) {
    redirect(`/scholarships/${scholarship.id}`);
  }

  const syarat = normalizeSyarat(scholarship.syarat);
  const requiredDocs = syarat.berkas ?? [];

  await createAction(
    {
      userId: user.id,
      applicationId: inserted.id,
      tipeAksi: "build_checklist",
      payload: { required_docs: requiredDocs },
      alasanAgen: `Menyusun checklist ${requiredDocs.length} berkas wajib dari syarat ${scholarship.nama}.`,
    },
    {
      build_checklist: async () => {
        await buildChecklistForApplication({
          applicationId: inserted.id,
          userId: user.id,
          requiredDocs,
        });
      },
    }
  );

  revalidatePath("/applications");
  redirect(`/applications/${inserted.id}`);
}

export async function syncChecklistAction(
  applicationId: string
): Promise<WorkspaceActionResult> {
  if (!uuidSchema.safeParse(applicationId).success) {
    return { ok: false, message: "ID pengajuan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const { data: app } = await supabase
    .from("applications")
    .select("id, scholarship_id")
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };

  const { data: scholarship } = await supabase
    .from("scholarships")
    .select("syarat")
    .eq("id", app.scholarship_id)
    .maybeSingle();

  const requiredDocs = normalizeSyarat(scholarship?.syarat).berkas ?? [];
  const { total, fulfilled } = await buildChecklistForApplication({
    applicationId,
    userId: user.id,
    requiredDocs,
  });

  await syncApplicationReadiness(applicationId, user.id);
  revalidatePath(`/applications/${applicationId}`);

  return {
    ok: true,
    message: `Checklist disinkronkan (${fulfilled}/${total} berkas terpenuhi).`,
  };
}

const attachDocSchema = z.object({
  applicationId: z.string().uuid(),
  checklistId: z.string().uuid(),
  documentId: z.string().uuid().nullable(),
});

export async function attachChecklistDocumentAction(
  input: z.input<typeof attachDocSchema>
): Promise<WorkspaceActionResult> {
  const parsed = attachDocSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Input checklist tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const { applicationId, checklistId, documentId } = parsed.data;

  const { data: app } = await supabase
    .from("applications")
    .select("id")
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };

  if (documentId) {
    const { data: doc } = await supabase
      .from("documents")
      .select("id")
      .eq("id", documentId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!doc) return { ok: false, message: "Dokumen tidak ditemukan." };
  }

  const { error } = await supabase
    .from("application_checklist")
    .update({
      document_id: documentId,
      terpenuhi: Boolean(documentId),
    })
    .eq("id", checklistId)
    .eq("application_id", applicationId);

  if (error) {
    return { ok: false, message: `Gagal memperbarui checklist: ${error.message}` };
  }

  await syncApplicationReadiness(applicationId, user.id);
  revalidatePath(`/applications/${applicationId}`);

  return { ok: true, message: "Checklist berkas diperbarui." };
}

export async function draftEssayAction(
  applicationId: string
): Promise<WorkspaceActionResult> {
  if (!uuidSchema.safeParse(applicationId).success) {
    return { ok: false, message: "ID pengajuan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const [{ data: app }, { data: rawProfile }] = await Promise.all([
    supabase
      .from("applications")
      .select("id, scholarship_id")
      .eq("id", applicationId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select(
        "id, role, nama, kampus, jurusan, semester, ipk, penghasilan_ortu, daerah_asal, prestasi, created_at, updated_at"
      )
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!app || !rawProfile) {
    return { ok: false, message: "Pengajuan atau profil tidak ditemukan." };
  }

  const { data: rawScholarship } = await supabase
    .from("scholarships")
    .select(
      "id, nama, penyelenggara, deskripsi, sumber_url, deadline, syarat, status, terakhir_diverifikasi, created_at, updated_at"
    )
    .eq("id", app.scholarship_id)
    .maybeSingle();

  if (!rawScholarship) {
    return { ok: false, message: "Beasiswa tidak ditemukan." };
  }

  const profile: Profile = {
    ...rawProfile,
    ipk: rawProfile.ipk !== null ? Number(rawProfile.ipk) : null,
    prestasi: Array.isArray(rawProfile.prestasi)
      ? rawProfile.prestasi.map(String)
      : [],
  };

  const { data: latestEssay } = await supabase
    .from("essays")
    .select("versi")
    .eq("application_id", applicationId)
    .order("versi", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextVersion = (latestEssay?.versi ?? 0) + 1;
  const draftContent = await generateEssayDraft({
    profile,
    scholarship: rawScholarship as Scholarship,
  });

  const exec = await createAction(
    {
      userId: user.id,
      applicationId,
      tipeAksi: "draft_essay",
      payload: { versi: nextVersion },
      alasanAgen: `Menyusun draf esai versi ${nextVersion} berdasarkan profil dan deskripsi ${rawScholarship.nama}.`,
    },
    {
      draft_essay: async () => {
        const { error } = await supabase.from("essays").insert({
          application_id: applicationId,
          versi: nextVersion,
          isi: draftContent,
          status: "draf_agen",
        });
        if (error) throw new Error(error.message);
      },
    }
  );

  if (!exec.ok) {
    return { ok: false, message: exec.message ?? "Gagal membuat draf esai." };
  }

  await syncApplicationReadiness(applicationId, user.id);
  revalidatePath(`/applications/${applicationId}`);

  return {
    ok: true,
    message: `Draf esai versi ${nextVersion} berhasil dibuat.`,
  };
}

const saveEssaySchema = z.object({
  applicationId: z.string().uuid(),
  isi: z
    .string()
    .trim()
    .min(20, "Isi esai minimal 20 karakter")
    .max(15000, "Isi esai maksimal 15.000 karakter"),
});

export async function saveEssayEditAction(
  input: z.input<typeof saveEssaySchema>
): Promise<WorkspaceActionResult> {
  const parsed = saveEssaySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Isi esai tidak valid.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const { applicationId, isi } = parsed.data;
  const { data: app } = await supabase
    .from("applications")
    .select("id")
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };

  const { data: latest } = await supabase
    .from("essays")
    .select("id, versi, status")
    .eq("application_id", applicationId)
    .order("versi", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latest && latest.status === "diedit_user") {
    const { error } = await supabase
      .from("essays")
      .update({ isi })
      .eq("id", latest.id)
      .eq("application_id", applicationId);
    if (error) {
      return { ok: false, message: `Gagal menyimpan esai: ${error.message}` };
    }
  } else {
    const nextVersion = (latest?.versi ?? 0) + 1;
    const { error } = await supabase.from("essays").insert({
      application_id: applicationId,
      versi: nextVersion,
      isi,
      status: "diedit_user",
    });
    if (error) {
      return { ok: false, message: `Gagal menyimpan versi baru: ${error.message}` };
    }
  }

  await syncApplicationReadiness(applicationId, user.id);
  revalidatePath(`/applications/${applicationId}`);

  return { ok: true, message: "Perubahan esai disimpan." };
}

const finalizeEssayReqSchema = z.object({
  applicationId: z.string().uuid(),
  essayId: z.string().uuid(),
});

export async function requestFinalizeEssayAction(
  input: z.input<typeof finalizeEssayReqSchema>
): Promise<WorkspaceActionResult> {
  const parsed = finalizeEssayReqSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Data finalisasi esai tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const { applicationId, essayId } = parsed.data;

  const { data: app } = await supabase
    .from("applications")
    .select("id")
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };

  const { data: essay } = await supabase
    .from("essays")
    .select("id, versi, isi, status")
    .eq("id", essayId)
    .eq("application_id", applicationId)
    .maybeSingle();
  if (!essay) return { ok: false, message: "Esai tidak ditemukan." };

  if (essay.status === "disetujui") {
    return { ok: false, message: "Esai versi ini sudah berstatus disetujui." };
  }

  const { data: existingPending } = await supabase
    .from("agent_actions")
    .select("id")
    .eq("user_id", user.id)
    .eq("application_id", applicationId)
    .eq("tipe_aksi", "finalize_essay")
    .eq("status", "pending")
    .maybeSingle();

  if (existingPending) {
    return {
      ok: false,
      message:
        "Sudah ada permintaan finalisasi esai yang menunggu persetujuan di Kotak Persetujuan.",
    };
  }

  const created = await createAction({
    userId: user.id,
    applicationId,
    tipeAksi: "finalize_essay",
    payload: {
      application_id: applicationId,
      essay_id: essay.id,
      versi: essay.versi,
      cuplikan_esai: essay.isi.slice(0, 400),
    },
    alasanAgen: `Mengunci esai versi ${essay.versi} sebagai versi final untuk pengajuan ini.`,
  });

  if (!created.ok) {
    return { ok: false, message: created.message ?? "Gagal mengajukan finalisasi esai." };
  }

  revalidatePath(`/applications/${applicationId}`);
  revalidatePath("/approvals");

  return {
    ok: true,
    message:
      "Permintaan finalisasi esai dikirim ke Kotak Persetujuan. Setujui di menu Persetujuan untuk mengunci esai.",
  };
}

export async function requestFinalizeApplicationAction(
  applicationId: string
): Promise<WorkspaceActionResult> {
  if (!uuidSchema.safeParse(applicationId).success) {
    return { ok: false, message: "ID pengajuan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const [{ data: app }, { data: checklist }, { data: latestEssay }] =
    await Promise.all([
      supabase
        .from("applications")
        .select("id, status, scholarship_id")
        .eq("id", applicationId)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("application_checklist")
        .select("terpenuhi")
        .eq("application_id", applicationId),
      supabase
        .from("essays")
        .select("id, versi, status")
        .eq("application_id", applicationId)
        .order("versi", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };

  const checklistComplete =
    !checklist ||
    checklist.length === 0 ||
    checklist.every((item) => item.terpenuhi);

  if (!checklistComplete) {
    return {
      ok: false,
      message: "Lengkapi seluruh berkas pada checklist terlebih dahulu.",
    };
  }

  if (latestEssay?.status !== "disetujui") {
    return {
      ok: false,
      message: "Esai harus difinalisasi dan disetujui terlebih dahulu.",
    };
  }

  const { data: existingPending } = await supabase
    .from("agent_actions")
    .select("id")
    .eq("user_id", user.id)
    .eq("application_id", applicationId)
    .eq("tipe_aksi", "finalize_application")
    .eq("status", "pending")
    .maybeSingle();

  if (existingPending) {
    return {
      ok: false,
      message:
        "Permintaan finalisasi pengajuan sudah ada di Kotak Persetujuan.",
    };
  }

  const { data: scholarship } = await supabase
    .from("scholarships")
    .select("nama, sumber_url")
    .eq("id", app.scholarship_id)
    .maybeSingle();

  const created = await createAction({
    userId: user.id,
    applicationId,
    tipeAksi: "finalize_application",
    payload: {
      application_id: applicationId,
      nama_beasiswa: scholarship?.nama ?? "Beasiswa",
      sumber_url: scholarship?.sumber_url ?? null,
      jumlah_berkas: checklist?.length ?? 0,
      versi_esai: latestEssay.versi,
    },
    alasanAgen: `Menyiapkan paket final pengajuan ${scholarship?.nama ?? "beasiswa"} (${checklist?.length ?? 0} berkas, esai v${latestEssay.versi}).`,
  });

  if (!created.ok) {
    return {
      ok: false,
      message: created.message ?? "Gagal mengajukan finalisasi pengajuan.",
    };
  }

  await supabase
    .from("applications")
    .update({ status: "menunggu_persetujuan" })
    .eq("id", applicationId)
    .eq("user_id", user.id);

  revalidatePath(`/applications/${applicationId}`);
  revalidatePath("/applications");
  revalidatePath("/approvals");

  return {
    ok: true,
    message:
      "Permintaan finalisasi pengajuan dikirim ke Kotak Persetujuan.",
  };
}

export async function confirmSubmittedAction(
  applicationId: string
): Promise<WorkspaceActionResult> {
  if (!uuidSchema.safeParse(applicationId).success) {
    return { ok: false, message: "ID pengajuan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const [{ data: app }, { data: executedAction }] = await Promise.all([
    supabase
      .from("applications")
      .select("id, status")
      .eq("id", applicationId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("agent_actions")
      .select("id")
      .eq("user_id", user.id)
      .eq("application_id", applicationId)
      .eq("tipe_aksi", "finalize_application")
      .eq("status", "executed")
      .maybeSingle(),
  ]);

  if (!app) return { ok: false, message: "Pengajuan tidak ditemukan." };
  if (!executedAction) {
    return {
      ok: false,
      message:
        "Finalisasi pengajuan harus disetujui terlebih dahulu sebelum konfirmasi pengiriman.",
    };
  }

  const { error } = await supabase
    .from("applications")
    .update({ status: "terkirim" })
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) {
    return { ok: false, message: `Gagal memperbarui status: ${error.message}` };
  }

  await writeAuditLog({
    userId: user.id,
    pelaku: "user",
    aksi: "application_submitted",
    detail: { application_id: applicationId },
  });

  revalidatePath(`/applications/${applicationId}`);
  revalidatePath("/applications");

  return {
    ok: true,
    message: "Status pengajuan diperbarui menjadi Terkirim.",
  };
}

const outcomeSchema = z.object({
  applicationId: z.string().uuid(),
  outcome: z.enum(["diterima", "ditolak"]),
});

export async function updateApplicationOutcomeAction(
  input: z.input<typeof outcomeSchema>
): Promise<WorkspaceActionResult> {
  const parsed = outcomeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Input hasil pengajuan tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Sesi berakhir." };

  const { applicationId, outcome } = parsed.data;

  const { error } = await supabase
    .from("applications")
    .update({ status: outcome })
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .in("status", ["terkirim", "diterima", "ditolak"]);

  if (error) {
    return { ok: false, message: `Gagal memperbarui hasil: ${error.message}` };
  }

  await writeAuditLog({
    userId: user.id,
    pelaku: "user",
    aksi: "application_outcome_updated",
    detail: { application_id: applicationId, outcome },
  });

  revalidatePath(`/applications/${applicationId}`);
  revalidatePath("/applications");

  return {
    ok: true,
    message: `Status pengajuan diperbarui menjadi ${outcome === "diterima" ? "Diterima" : "Ditolak"}.`,
  };
}
