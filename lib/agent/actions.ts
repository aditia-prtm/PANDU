import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/agent/audit";
import { getToolRisk, isValidToolName, type ToolName } from "@/lib/agent/risk";
import type { AgentAction } from "@/types/database";

const createActionSchema = z.object({
  userId: z.string().uuid(),
  applicationId: z.string().uuid().nullable().optional(),
  tipeAksi: z.string().min(1),
  payload: z.record(z.string(), z.unknown()).optional(),
  alasanAgen: z
    .string()
    .trim()
    .min(3, "Alasan agen wajib diisi untuk setiap aksi"),
});

export type ActionExecutor = (action: AgentAction) => Promise<void>;

const DEFAULT_EXECUTORS: Record<ToolName, ActionExecutor> = {
  match_scholarships: async () => {},
  check_documents: async () => {},
  build_checklist: async () => {},
  draft_essay: async () => {},
  schedule_reminder: async () => {},
  send_reminder: async () => {},
  mark_scholarship_expired: async () => {},
  finalize_essay: async () => {},
  finalize_application: async () => {},
  delete_user_data: async () => {},
};

export interface CreateActionResult {
  ok: boolean;
  action?: AgentAction;
  message?: string;
}

export interface ExecuteActionResult {
  ok: boolean;
  alreadyExecuted?: boolean;
  action?: AgentAction;
  message?: string;
}

/**
 * Creates a new agent action.
 * - `rendah` (low-risk): executes immediately and logs.
 * - `tinggi` (high-risk): created as `pending` and never executes until approved.
 */
export async function createAction(
  rawInput: z.input<typeof createActionSchema>,
  executors: Partial<Record<ToolName, ActionExecutor>> = {}
): Promise<CreateActionResult> {
  const parsed = createActionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Input aksi agen tidak valid.",
    };
  }

  const { userId, applicationId, tipeAksi, payload, alasanAgen } = parsed.data;
  const risk = getToolRisk(tipeAksi);
  const admin = createAdminClient();

  const { data: created, error } = await admin
    .from("agent_actions")
    .insert({
      user_id: userId,
      application_id: applicationId ?? null,
      tipe_aksi: tipeAksi,
      risk,
      payload: payload ?? {},
      alasan_agen: alasanAgen,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !created) {
    return {
      ok: false,
      message: `Gagal membuat aksi agen: ${error?.message ?? "unknown error"}`,
    };
  }

  const action = created as AgentAction;

  await writeAuditLog({
    userId,
    pelaku: "agen",
    aksi: risk === "tinggi" ? "action_proposed" : "action_created",
    detail: {
      action_id: action.id,
      tipe_aksi: action.tipe_aksi,
      risk: action.risk,
      application_id: action.application_id,
    },
  });

  if (risk === "tinggi") {
    return { ok: true, action };
  }

  // Low-risk actions execute immediately without human approval.
  const execRes = await runAndMarkAction(action, executors);
  return {
    ok: execRes.ok,
    action: execRes.action,
    message: execRes.message,
  };
}

/**
 * Records a user's decision (`approved` or `rejected`) on a `pending` action
 * belonging to `userId`. If approved, executes immediately (idempotently).
 */
export async function decideAction(
  params: {
    actionId: string;
    userId: string;
    decision: "approved" | "rejected";
  },
  executors: Partial<Record<ToolName, ActionExecutor>> = {}
): Promise<ExecuteActionResult> {
  const { actionId, userId, decision } = params;
  const admin = createAdminClient();

  const { data: updated, error } = await admin
    .from("agent_actions")
    .update({
      status: decision,
      decided_at: new Date().toISOString(),
    })
    .eq("id", actionId)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) {
    return { ok: false, message: `Gagal memperbarui status: ${error.message}` };
  }

  if (!updated) {
    return {
      ok: false,
      message: "Aksi tidak ditemukan, bukan milikmu, atau sudah diputuskan.",
    };
  }

  const decidedAction = updated as AgentAction;

  await writeAuditLog({
    userId,
    pelaku: "user",
    aksi: decision === "approved" ? "action_approved" : "action_rejected",
    detail: {
      action_id: decidedAction.id,
      tipe_aksi: decidedAction.tipe_aksi,
    },
  });

  if (decision === "rejected") {
    return { ok: true, action: decidedAction, message: "Aksi ditolak." };
  }

  return await executeAction({ actionId, userId }, executors);
}

/**
 * Idempotent executor for an approved high-risk action.
 * Exits early if status is already `executed` or not `approved`.
 */
export async function executeAction(
  params: { actionId: string; userId: string },
  executors: Partial<Record<ToolName, ActionExecutor>> = {}
): Promise<ExecuteActionResult> {
  const { actionId, userId } = params;
  const admin = createAdminClient();

  const { data: current, error } = await admin
    .from("agent_actions")
    .select("*")
    .eq("id", actionId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !current) {
    return { ok: false, message: "Aksi tidak ditemukan." };
  }

  const action = current as AgentAction;

  if (action.status === "executed") {
    return {
      ok: true,
      alreadyExecuted: true,
      action,
      message: "Aksi sudah pernah dijalankan.",
    };
  }

  if (action.status !== "approved") {
    return {
      ok: false,
      action,
      message: `Aksi tidak dapat dijalankan karena status saat ini "${action.status}".`,
    };
  }

  return await runAndMarkAction(action, executors);
}

async function runAndMarkAction(
  action: AgentAction,
  customExecutors: Partial<Record<ToolName, ActionExecutor>>
): Promise<ExecuteActionResult> {
  if (!isValidToolName(action.tipe_aksi)) {
    throw new Error(`Unregistered agent tool: "${action.tipe_aksi}"`);
  }

  const admin = createAdminClient();
  const executor =
    customExecutors[action.tipe_aksi] ?? DEFAULT_EXECUTORS[action.tipe_aksi];

  try {
    await executor(action);

    const { data: executedRow, error: updateError } = await admin
      .from("agent_actions")
      .update({
        status: "executed",
        executed_at: new Date().toISOString(),
        error: null,
      })
      .eq("id", action.id)
      .eq("user_id", action.user_id)
      .in("status", ["pending", "approved"])
      .select("*")
      .maybeSingle();

    if (updateError || !executedRow) {
      return {
        ok: false,
        message: `Gagal menandai aksi selesai: ${updateError?.message ?? "status berubah"}`,
      };
    }

    await writeAuditLog({
      userId: action.user_id,
      pelaku: "agen",
      aksi: "action_executed",
      detail: {
        action_id: action.id,
        tipe_aksi: action.tipe_aksi,
        risk: action.risk,
      },
    });

    return {
      ok: true,
      action: executedRow as AgentAction,
      message: "Aksi berhasil dijalankan.",
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Unknown executor error";

    const { data: failedRow } = await admin
      .from("agent_actions")
      .update({
        status: "failed",
        error: errMsg,
      })
      .eq("id", action.id)
      .eq("user_id", action.user_id)
      .select("*")
      .maybeSingle();

    await writeAuditLog({
      userId: action.user_id,
      pelaku: "agen",
      aksi: "action_failed",
      detail: {
        action_id: action.id,
        tipe_aksi: action.tipe_aksi,
        error: errMsg,
      },
    });

    return {
      ok: false,
      action: (failedRow as AgentAction | null) ?? action,
      message: errMsg,
    };
  }
}

/**
 * Expires `pending` actions older than `cutoffDays` (default 7 days) by setting
 * status = 'failed' and error = 'timeout'.
 */
export async function expireTimedOutActions(
  cutoffDays = 7,
  now = new Date()
): Promise<{ expiredCount: number; expiredIds: string[] }> {
  const admin = createAdminClient();
  const cutoffIso = new Date(
    now.getTime() - cutoffDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: expiredRows, error } = await admin
    .from("agent_actions")
    .update({
      status: "failed",
      error: "timeout",
    })
    .eq("status", "pending")
    .lt("created_at", cutoffIso)
    .select("id, user_id, tipe_aksi");

  if (error || !expiredRows) {
    throw new Error(`Failed to expire timed-out actions: ${error?.message}`);
  }

  for (const row of expiredRows) {
    await writeAuditLog({
      userId: row.user_id,
      pelaku: "agen",
      aksi: "action_timeout",
      detail: {
        action_id: row.id,
        tipe_aksi: row.tipe_aksi,
      },
    });
  }

  return {
    expiredCount: expiredRows.length,
    expiredIds: expiredRows.map((r) => r.id),
  };
}
