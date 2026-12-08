import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { captureLead, LeadError } from "@/lib/leads/service";

const args = { tenantId: "t", botId: "b", conversationId: "c", name: "Rahul", phone: "+919876543210", email: null, requirement: "Pricing" };

function fakeDb(result: { data?: unknown; error?: { message: string } | null }) {
  const calls: { fn: string; params: Record<string, unknown> }[] = [];
  const db = {
    rpc: async (fn: string, params: Record<string, unknown>) => {
      calls.push({ fn, params });
      return { data: result.data ?? null, error: result.error ?? null };
    },
  } as unknown as SupabaseClient;
  return { db, calls };
}

describe("captureLead", () => {
  it("calls the database function with the server's tenant and bot, and maps the answer", async () => {
    const { db, calls } = fakeDb({ data: [{ r_lead_id: "L", r_contact_id: "C", r_created: true, r_returning: false }] });
    const r = await captureLead(db, args);
    assert.deepEqual(r, { leadId: "L", contactId: "C", created: true, returning: false });
    assert.equal(calls[0].fn, "capture_lead");
    assert.equal(calls[0].params.p_tenant, "t");
    assert.equal(calls[0].params.p_bot, "b");
    assert.equal(calls[0].params.p_source, "website_widget");
  });

  it("uses a neutral requirement when none was asked", async () => {
    const { db, calls } = fakeDb({ data: [{ r_lead_id: "L", r_contact_id: "C", r_created: true, r_returning: false }] });
    await captureLead(db, { ...args, requirement: null });
    assert.equal(calls[0].params.p_requirement, "Asked to be contacted");
  });

  it("turns a missing conversation into a clear error", async () => {
    const { db } = fakeDb({ error: { message: "conversation_not_found" } });
    await assert.rejects(captureLead(db, args), (e: unknown) => e instanceof LeadError && e.code === "conversation_not_found");
  });

  it("never reports success when the database failed", async () => {
    const { db } = fakeDb({ error: { message: "connection reset" } });
    await assert.rejects(captureLead(db, args), (e: unknown) => e instanceof LeadError && e.code === "failed");
    const empty = fakeDb({ data: [] });
    await assert.rejects(captureLead(empty.db, args), (e: unknown) => e instanceof LeadError);
  });
});
