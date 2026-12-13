"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { decideAction } from "@/lib/agent/actions";

const decideInputSchema = z.object({
  actionId: z.string().uuid("ID aksi tidak valid"),
  decision: z.enum(["approved", "rejected"]),
});

export interface ApprovalActionResult {
  ok: boolean;
  message: string;
}

export async function decideApprovalAction(
  input: z.input<typeof decideInputSchema>
): Promise<ApprovalActionResult> {
  const parsed = decideInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Permintaan tidak valid.",
    };
  }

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

  const result = await decideAction({
    actionId: parsed.data.actionId,
    userId: user.id,
    decision: parsed.data.decision,
  });

  revalidatePath("/approvals");
  revalidatePath("/dashboard");

  return {
    ok: result.ok,
    message:
      result.message ??
      (result.ok ? "Keputusan berhasil diproses." : "Gagal memproses aksi."),
  };
}
