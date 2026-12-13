import { createAdminClient } from "@/lib/supabase/admin";
import { syncApplicationReadiness } from "@/lib/agent/checklist";
import type { ToolName } from "@/lib/agent/risk";
import type { AgentAction } from "@/types/database";

export type ActionExecutor = (action: AgentAction) => Promise<void>;

/**
 * Default production executors for all registered agent tools.
 * Every query explicitly scopes by `action.user_id`.
 */
export const DEFAULT_EXECUTORS: Record<ToolName, ActionExecutor> = {
  match_scholarships: async () => {},
  check_documents: async () => {},
  build_checklist: async () => {},
  draft_essay: async () => {},
  schedule_reminder: async () => {},
  send_reminder: async () => {},
  mark_scholarship_expired: async () => {},

  finalize_essay: async (action: AgentAction) => {
    const applicationId =
      action.application_id ??
      (typeof action.payload.application_id === "string"
        ? action.payload.application_id
        : null);
    const essayId =
      typeof action.payload.essay_id === "string"
        ? action.payload.essay_id
        : null;

    if (!applicationId || !essayId) {
      throw new Error("Payload finalize_essay tidak lengkap.");
    }

    const admin = createAdminClient();

    const { data: app } = await admin
      .from("applications")
      .select("id")
      .eq("id", applicationId)
      .eq("user_id", action.user_id)
      .maybeSingle();

    if (!app) {
      throw new Error("Pengajuan tidak ditemukan untuk user ini.");
    }

    const { error: updateErr } = await admin
      .from("essays")
      .update({ status: "disetujui" })
      .eq("id", essayId)
      .eq("application_id", applicationId);

    if (updateErr) {
      throw new Error(`Gagal menyetujui esai: ${updateErr.message}`);
    }

    await syncApplicationReadiness(applicationId, action.user_id);
  },

  finalize_application: async (action: AgentAction) => {
    const applicationId =
      action.application_id ??
      (typeof action.payload.application_id === "string"
        ? action.payload.application_id
        : null);

    if (!applicationId) {
      throw new Error("Payload finalize_application tidak lengkap.");
    }

    const admin = createAdminClient();
    const { data: app } = await admin
      .from("applications")
      .select("id, status")
      .eq("id", applicationId)
      .eq("user_id", action.user_id)
      .maybeSingle();

    if (!app) {
      throw new Error("Pengajuan tidak ditemukan untuk user ini.");
    }

    // Never auto-mark 'terkirim'; user confirms after submitting to official portal.
    if (app.status === "draft" || app.status === "siap") {
      await admin
        .from("applications")
        .update({ status: "menunggu_persetujuan" })
        .eq("id", applicationId)
        .eq("user_id", action.user_id);
    }
  },

  delete_user_data: async () => {},
};
