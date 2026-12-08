// Checks the lead tables and the capture_lead() function against your REAL Supabase project.
// It makes two temporary businesses (and users), tests them against each other, then deletes everything it made.
// Needs supabase/leads.sql to have been run first.     Run with:  npm run test:db
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createClient } from "@supabase/supabase-js";
import { captureLead, LeadError } from "@/lib/leads/service";
import { admin, ANON, cleanup, makeBusiness, newConversation, phone, requireLeadTables, URL_, type Biz } from "../helpers/business";

let A: Biz;
let B: Biz;

const capture = (biz: Biz, conversationId: string, p: string, requirement = "Need pricing", name = "Rahul") =>
  captureLead(admin, { tenantId: biz.tenantId, botId: biz.botId, conversationId, name, phone: p, email: null, requirement });

const leadRow = async (id: string) => (await admin.from("leads").select("*").eq("id", id).single()).data;

describe("lead capture against the real database", () => {
  before(async () => {
    await requireLeadTables();
    A = await makeBusiness("a");
    B = await makeBusiness("b");
  });

  after(cleanup);

  describe("creating a lead", () => {
    it("links tenant, bot, contact and conversation, and hands the chat to a person", async () => {
      const conv = await newConversation(A);
      const p = phone();
      const r = await capture(A, conv, p, "I need pricing for 100 units.");
      assert.equal(r.created, true);
      assert.equal(r.returning, false);

      const lead = await leadRow(r.leadId);
      assert.equal(lead.tenant_id, A.tenantId);
      assert.equal(lead.bot_id, A.botId);
      assert.equal(lead.contact_id, r.contactId);
      assert.equal(lead.status, "new");
      assert.equal(lead.source, "website_widget");
      assert.equal(lead.requirement, "I need pricing for 100 units.");

      const contact = (await admin.from("contacts").select("*").eq("id", r.contactId).single()).data;
      assert.equal(contact.tenant_id, A.tenantId);
      assert.equal(contact.phone, p);

      const c = (await admin.from("conversations").select("*").eq("id", conv).single()).data;
      assert.equal(c.lead_id, r.leadId);
      assert.equal(c.contact_id, r.contactId);
      assert.equal(c.lead_state, "captured");
      assert.equal(c.status, "human", "the existing hand-off status the inbox already uses");
    });

    it("a double submit returns the same lead and creates nothing new", async () => {
      const conv = await newConversation(A);
      const p = phone();
      const first = await capture(A, conv, p);
      const again = await capture(A, conv, p);
      assert.equal(again.leadId, first.leadId);
      assert.equal(again.created, false, "no second email would be sent");
      assert.equal(again.returning, false);
      const { count } = await admin.from("leads").select("id", { count: "exact", head: true }).eq("contact_id", first.contactId);
      assert.equal(count, 1);
    });

    it("two submissions at the same moment for one chat make exactly one lead", async () => {
      const conv = await newConversation(A);
      const p = phone();
      const [x, y] = await Promise.all([capture(A, conv, p), capture(A, conv, p)]);
      assert.equal(x.leadId, y.leadId);
      assert.equal([x, y].filter((r) => r.created).length, 1);
    });

    it("rejects a conversation that does not belong to that business and bot", async () => {
      const conv = await newConversation(A);
      await assert.rejects(
        captureLead(admin, { tenantId: B.tenantId, botId: B.botId, conversationId: conv, name: "x", phone: phone(), email: null, requirement: "x" }),
        (e: unknown) => e instanceof LeadError && e.code === "conversation_not_found",
      );
      await assert.rejects(
        captureLead(admin, { tenantId: A.tenantId, botId: B.botId, conversationId: conv, name: "x", phone: phone(), email: null, requirement: "x" }),
        (e: unknown) => e instanceof LeadError && e.code === "conversation_not_found",
      );
    });
  });

  describe("contacts and duplicate leads", () => {
    it("the same customer in a new chat keeps one contact and reuses the open lead", async () => {
      const p = phone();
      const first = await capture(A, await newConversation(A), p, "Pricing please", "Rahul");
      const conv2 = await newConversation(A);
      const second = await capture(A, conv2, p, "Also need delivery details", "Rahul K");

      assert.equal(second.contactId, first.contactId);
      assert.equal(second.leadId, first.leadId);
      assert.equal(second.created, false);
      assert.equal(second.returning, true);

      const lead = await leadRow(first.leadId);
      assert.match(lead.requirement, /Pricing please/);
      assert.match(lead.requirement, /Also need delivery details/);
      const contact = (await admin.from("contacts").select("name").eq("id", first.contactId).single()).data;
      assert.equal(contact?.name, "Rahul", "the first name is kept");

      const c2 = (await admin.from("conversations").select("lead_id,contact_id,status").eq("id", conv2).single()).data;
      assert.equal(c2?.lead_id, first.leadId);
      assert.equal(c2?.status, "human");
    });

    it("two chats from the same new customer at the same moment still make one lead", async () => {
      const p = phone();
      const [x, y] = await Promise.all([
        capture(A, await newConversation(A), p, "From chat one"),
        capture(A, await newConversation(A), p, "From chat two"),
      ]);
      assert.equal(x.contactId, y.contactId);
      assert.equal(x.leadId, y.leadId);
      assert.equal([x, y].filter((r) => r.created).length, 1);
      const { count } = await admin.from("leads").select("id", { count: "exact", head: true }).eq("contact_id", x.contactId);
      assert.equal(count, 1);
    });

    it("after a lead is converted or lost, a returning customer gets a fresh lead on the same contact", async () => {
      const p = phone();
      const first = await capture(A, await newConversation(A), p);
      await admin.from("leads").update({ status: "converted" }).eq("id", first.leadId);
      const second = await capture(A, await newConversation(A), p);
      assert.equal(second.contactId, first.contactId);
      assert.notEqual(second.leadId, first.leadId);
      assert.equal(second.created, true);

      await admin.from("leads").update({ status: "lost" }).eq("id", second.leadId);
      const third = await capture(A, await newConversation(A), p);
      assert.equal(third.created, true);
      assert.notEqual(third.leadId, second.leadId);
    });

    it("the same phone in two businesses stays two separate contacts", async () => {
      const p = phone();
      const a = await capture(A, await newConversation(A), p);
      const b = await capture(B, await newConversation(B), p);
      assert.notEqual(a.contactId, b.contactId);
      assert.notEqual(a.leadId, b.leadId);
    });
  });

  describe("tenant isolation", () => {
    it("each business sees its own leads and contacts, and none of the other's", async () => {
      const pa = phone();
      const pb = phone();
      const a = await capture(A, await newConversation(A), pa, "A's secret requirement");
      const b = await capture(B, await newConversation(B), pb, "B's secret requirement");

      const aLeads = (await A.db.from("leads").select("id")).data ?? [];
      assert.ok(aLeads.some((l) => l.id === a.leadId));
      assert.ok(!aLeads.some((l) => l.id === b.leadId), "A must not see B's lead");
      const aContacts = (await A.db.from("contacts").select("id,phone")).data ?? [];
      assert.ok(aContacts.some((c) => c.phone === pa));
      assert.ok(!aContacts.some((c) => c.phone === pb), "A must not see B's contact");

      const bLeads = (await B.db.from("leads").select("id")).data ?? [];
      assert.ok(bLeads.some((l) => l.id === b.leadId));
      assert.ok(!bLeads.some((l) => l.id === a.leadId));

      // asking for the other business's lead directly returns nothing
      const peek = await A.db.from("leads").select("*").eq("id", b.leadId);
      assert.deepEqual(peek.data, []);
    });

    it("a business cannot see the other business's conversations", async () => {
      const convB = await newConversation(B);
      const peek = await A.db.from("conversations").select("id").eq("id", convB);
      assert.deepEqual(peek.data, []);
    });

    it("a business cannot change or delete the other business's lead", async () => {
      const b = await capture(B, await newConversation(B), phone());
      await A.db.from("leads").update({ status: "lost" }).eq("id", b.leadId);
      assert.equal((await leadRow(b.leadId)).status, "new", "B's lead must be untouched");
      await A.db.from("leads").delete().eq("id", b.leadId);
      assert.ok(await leadRow(b.leadId), "B's lead must still exist");
    });

    it("a business cannot write a lead into the other business", async () => {
      const bContact = (await admin.from("contacts").insert({ tenant_id: B.tenantId, name: "x", phone: phone() }).select("id").single()).data!;
      const intoB = await A.db.from("leads").insert({ tenant_id: B.tenantId, bot_id: B.botId, contact_id: bContact.id, requirement: "sneaky" });
      assert.ok(intoB.error, "writing into another business must fail");
    });

    it("a lead cannot point at another business's contact, even inside its own business", async () => {
      const bContact = (await admin.from("contacts").insert({ tenant_id: B.tenantId, name: "x", phone: phone() }).select("id").single()).data!;
      const r = await A.db.from("leads").insert({ tenant_id: A.tenantId, bot_id: A.botId, contact_id: bContact.id, requirement: "sneaky" });
      assert.ok(r.error, "the contact must belong to the same business");
    });

    it("a logged-in user cannot call capture_lead themselves with a tenant of their choice", async () => {
      const convB = await newConversation(B);
      const r = await A.db.rpc("capture_lead", {
        p_tenant: B.tenantId,
        p_bot: B.botId,
        p_conversation: convB,
        p_name: "x",
        p_phone: phone(),
        p_email: null,
        p_requirement: "sneaky",
        p_source: "website_widget",
      });
      assert.ok(r.error, "only the server may call it");
    });

    it("a visitor with no login (the public key) sees no leads or contacts", async () => {
      const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
      assert.deepEqual((await anon.from("leads").select("id")).data ?? [], []);
      assert.deepEqual((await anon.from("contacts").select("id")).data ?? [], []);
      const r = await anon.rpc("capture_lead", { p_tenant: A.tenantId, p_bot: A.botId, p_conversation: await newConversation(A), p_name: "x", p_phone: phone(), p_email: null, p_requirement: "x", p_source: "website_widget" });
      assert.ok(r.error);
    });
  });

  describe("lead status", () => {
    it("the owner can move a lead new, contacted, qualified, converted", async () => {
      const r = await capture(A, await newConversation(A), phone());
      for (const status of ["contacted", "qualified", "converted"]) {
        const u = await A.db.from("leads").update({ status, updated_at: new Date().toISOString() }).eq("id", r.leadId).select("status").single();
        assert.equal(u.error, null, `moving to ${status}`);
        assert.equal(u.data?.status, status);
      }
    });

    it("the owner can mark a lead lost and reopen it", async () => {
      const r = await capture(A, await newConversation(A), phone());
      assert.equal((await A.db.from("leads").update({ status: "lost" }).eq("id", r.leadId).select("status").single()).data?.status, "lost");
      assert.equal((await A.db.from("leads").update({ status: "new" }).eq("id", r.leadId).select("status").single()).data?.status, "new");
    });

    it("an unknown status is refused", async () => {
      const r = await capture(A, await newConversation(A), phone());
      const u = await A.db.from("leads").update({ status: "bogus" }).eq("id", r.leadId);
      assert.ok(u.error);
    });
  });

  describe("bot settings", () => {
    it("new bots get sensible lead settings by default", async () => {
      const bot = (await admin.from("bots").select("lead_enabled,lead_trigger,lead_fields,lead_message").eq("id", A.botId).single()).data!;
      assert.equal(bot.lead_enabled, true);
      assert.equal(bot.lead_trigger, "both");
      assert.equal(bot.lead_fields.phone.required, true);
      assert.equal(bot.lead_fields.email.show, false);
      assert.match(bot.lead_message, /contact you/);
    });

    it("the owner can turn lead capture off for a bot, and only for their own bot", async () => {
      const own = await A.db.from("bots").update({ lead_enabled: false }).eq("id", A.botId).select("lead_enabled").single();
      assert.equal(own.data?.lead_enabled, false);
      await A.db.from("bots").update({ lead_enabled: true }).eq("id", A.botId);
      await A.db.from("bots").update({ lead_enabled: false }).eq("id", B.botId);
      assert.equal((await admin.from("bots").select("lead_enabled").eq("id", B.botId).single()).data?.lead_enabled, true, "B's bot untouched");
    });
  });
});
