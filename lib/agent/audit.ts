import { createAdminClient } from "@/lib/supabase/admin";

export type AuditActor = "agen" | "user" | "admin";

export interface WriteAuditLogInput {
  userId: string | null;
  pelaku: AuditActor;
  aksi: string;
  detail?: Record<string, unknown>;
}

/**
 * Appends an immutable audit entry using the privileged admin client.
 * Never pass sensitive document contents or OCR text in `detail`.
 */
export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("audit_logs").insert({
    user_id: input.userId,
    pelaku: input.pelaku,
    aksi: input.aksi,
    detail: input.detail ?? {},
  });

  if (error) {
    throw new Error(`Failed to write audit_logs: ${error.message}`);
  }
}
