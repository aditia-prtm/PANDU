import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import {
  createAction,
  decideAction,
  executeAction,
  expireTimedOutActions,
} from "@/lib/agent/actions";
import { createAdminClient } from "@/lib/supabase/admin";

describe("Pandu Agent Core (Scenarios 1-6)", () => {
  const admin = createAdminClient();
  let userAId = "";
  let userBId = "";

  before(async () => {
    const suffix = Date.now();
    const { data: userA, error: errA } = await admin.auth.admin.createUser({
      email: `pandu-test-a-${suffix}@example.com`,
      password: "TestPassword123!",
      email_confirm: true,
      user_metadata: { full_name: "Test User A" },
    });
    if (errA || !userA.user) {
      throw new Error(`Failed to create test user A: ${errA?.message}`);
    }
    userAId = userA.user.id;

    const { data: userB, error: errB } = await admin.auth.admin.createUser({
      email: `pandu-test-b-${suffix}@example.com`,
      password: "TestPassword123!",
      email_confirm: true,
      user_metadata: { full_name: "Test User B" },
    });
    if (errB || !userB.user) {
      throw new Error(`Failed to create test user B: ${errB?.message}`);
    }
    userBId = userB.user.id;
  });

  after(async () => {
    if (userAId) {
      await admin.from("audit_logs").delete().eq("user_id", userAId);
      await admin.auth.admin.deleteUser(userAId);
    }
    if (userBId) {
      await admin.from("audit_logs").delete().eq("user_id", userBId);
      await admin.auth.admin.deleteUser(userBId);
    }
  });

  it("1. Low-risk action runs without approval and is logged", async () => {
    let executed = false;
    const res = await createAction(
      {
        userId: userAId,
        tipeAksi: "check_documents",
        payload: { test: 1 },
        alasanAgen: "Memeriksa kelengkapan berkas mahasiswa secara otomatis.",
      },
      {
        check_documents: async () => {
          executed = true;
        },
      }
    );

    assert.equal(res.ok, true);
    assert.equal(executed, true);
    assert.equal(res.action?.status, "executed");

    const { data: logs } = await admin
      .from("audit_logs")
      .select("aksi")
      .eq("user_id", userAId)
      .contains("detail", { action_id: res.action?.id });

    const actions = (logs ?? []).map((l) => l.aksi);
    assert.ok(actions.includes("action_created"));
    assert.ok(actions.includes("action_executed"));
  });

  it("2. High-risk action stays pending and nothing executes", async () => {
    let executed = false;
    const res = await createAction(
      {
        userId: userAId,
        tipeAksi: "finalize_essay",
        payload: { essayId: "demo-1" },
        alasanAgen: "Mengunci draf esai sebagai versi final setelah persetujuan.",
      },
      {
        finalize_essay: async () => {
          executed = true;
        },
      }
    );

    assert.equal(res.ok, true);
    assert.equal(executed, false);
    assert.equal(res.action?.status, "pending");
  });

  it("3. Rejecting an action stops the workflow; nothing executes", async () => {
    let executed = false;
    const created = await createAction({
      userId: userAId,
      tipeAksi: "finalize_application",
      payload: { scholarship: "LPDP" },
      alasanAgen: "Menyiapkan paket pengajuan final beasiswa.",
    });
    assert.ok(created.action);

    const decided = await decideAction(
      {
        actionId: created.action.id,
        userId: userAId,
        decision: "rejected",
      },
      {
        finalize_application: async () => {
          executed = true;
        },
      }
    );

    assert.equal(decided.ok, true);
    assert.equal(executed, false);
    assert.equal(decided.action?.status, "rejected");
  });

  it("4. Approving twice does not execute twice (idempotency)", async () => {
    let execCount = 0;
    const executors = {
      finalize_essay: async () => {
        execCount += 1;
      },
    };

    const created = await createAction({
      userId: userAId,
      tipeAksi: "finalize_essay",
      payload: { essayId: "demo-idempotent" },
      alasanAgen: "Uji idempotensi persetujuan ganda.",
    });
    assert.ok(created.action);

    const first = await decideAction(
      {
        actionId: created.action.id,
        userId: userAId,
        decision: "approved",
      },
      executors
    );
    assert.equal(first.ok, true);
    assert.equal(first.action?.status, "executed");
    assert.equal(execCount, 1);

    // Second decideAction attempt should be rejected because it's no longer pending
    const secondDecide = await decideAction(
      {
        actionId: created.action.id,
        userId: userAId,
        decision: "approved",
      },
      executors
    );
    assert.equal(secondDecide.ok, false);
    assert.equal(execCount, 1);

    // Direct executeAction retry must also be a no-op
    const secondExec = await executeAction(
      {
        actionId: created.action.id,
        userId: userAId,
      },
      executors
    );
    assert.equal(secondExec.ok, true);
    assert.equal(secondExec.alreadyExecuted, true);
    assert.equal(execCount, 1);
  });

  it("5. User A cannot approve User B's action", async () => {
    let executed = false;
    const createdForB = await createAction({
      userId: userBId,
      tipeAksi: "delete_user_data",
      payload: { target: "demo" },
      alasanAgen: "Menghapus data percobaan milik User B.",
    });
    assert.ok(createdForB.action);

    const hijackAttempt = await decideAction(
      {
        actionId: createdForB.action.id,
        userId: userAId,
        decision: "approved",
      },
      {
        delete_user_data: async () => {
          executed = true;
        },
      }
    );

    assert.equal(hijackAttempt.ok, false);
    assert.equal(executed, false);

    const { data: stillPending } = await admin
      .from("agent_actions")
      .select("status")
      .eq("id", createdForB.action.id)
      .single();
    assert.equal(stillPending?.status, "pending");
  });

  it("6. Timeout marks pending action older than 7 days as failed and logs it", async () => {
    const created = await createAction({
      userId: userAId,
      tipeAksi: "finalize_application",
      payload: { test: "timeout" },
      alasanAgen: "Uji timeout 7 hari.",
    });
    assert.ok(created.action);

    // Backdate created_at by 8 days
    const eightDaysAgo = new Date(
      Date.now() - 8 * 24 * 60 * 60 * 1000
    ).toISOString();
    await admin
      .from("agent_actions")
      .update({ created_at: eightDaysAgo })
      .eq("id", created.action.id);

    const expired = await expireTimedOutActions(7);
    assert.ok(expired.expiredIds.includes(created.action.id));

    const { data: row } = await admin
      .from("agent_actions")
      .select("status, error")
      .eq("id", created.action.id)
      .single();
    assert.equal(row?.status, "failed");
    assert.equal(row?.error, "timeout");
  });
});
