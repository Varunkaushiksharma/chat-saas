// Runs the REAL widget routes (chat, poll, lead) in-process against your real Supabase project, with temporary businesses.
// No dev server is needed. Needs supabase/leads.sql to have been run.      Run with:  npm run test:api
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { GET as pollGET } from "@/app/api/widget/poll/route";
import { POST as chatPOST } from "@/app/api/widget/chat/route";
import { POST as leadPOST } from "@/app/api/widget/lead/route";
import { runTurn } from "@/lib/engine/turn";
import { DEFAULT_LEAD_FIELDS, normalizeLeadFields } from "@/lib/leads/config";
import { admin, cleanup, makeBusiness, newConversation, randomIp, requireLeadTables, type Biz } from "../helpers/business";

// Never send a real email from a test
for (const k of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"]) delete process.env[k];

let A: Biz;
let B: Biz;

type Res = { status: number; body: Record<string, unknown> };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call(handler: (r: Request) => Promise<Response>, url: string, init: { body?: unknown; ip?: string; origin?: string; method?: string }): Promise<Res> {
  const res = await handler(
    new Request(url, {
      method: init.method ?? "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": init.ip ?? randomIp(), ...(init.origin ? { origin: init.origin } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    }),
  );
  return { status: res.status, body: (await res.json().catch(() => ({}))) as Record<string, unknown> };
}

const chat = (key: string, message: string, conversationId?: string | null, extra: { ip?: string; origin?: string } = {}) =>
  call(chatPOST, "http://test/api/widget/chat", { body: { key, message, conversationId }, ...extra });
const submit = (key: string, conversationId: string, fields: Record<string, unknown>, extra: { ip?: string; origin?: string } = {}) =>
  call(leadPOST, "http://test/api/widget/lead", { body: { key, conversationId, action: "submit", ...fields }, ...extra });
const decline = (key: string, conversationId: string) => call(leadPOST, "http://test/api/widget/lead", { body: { key, conversationId, action: "decline" } });
const poll = (key: string, conversationId: string) =>
  call(pollGET as unknown as (r: Request) => Promise<Response>, `http://test/api/widget/poll?key=${key}&conversationId=${conversationId}`, { method: "GET" });

const conv = async (id: string) => (await admin.from("conversations").select("*").eq("id", id).single()).data!;
const leadsFor = async (tenantId: string) => (await admin.from("leads").select("*").eq("tenant_id", tenantId)).data ?? [];
const GOOD = { name: "Rahul Sharma", phone: "98765 43210", requirement: "I need pricing for 100 units." };

describe("lead capture through the real widget routes", () => {
  before(async () => {
    await requireLeadTables();
    A = await makeBusiness("a");
    B = await makeBusiness("b");
    await admin.from("bot_rules").insert({ tenant_id: A.tenantId, bot_id: A.botId, type: "always_handoff", value: "legal" });
  });
  after(cleanup);

  describe("when the offer is made", () => {
    it("a greeting does not trigger it", async () => {
      const r = await chat(A.publicKey, "hello");
      assert.equal(r.status, 200);
      assert.equal(r.body.leadOffer, null);
    });

    it("a request for a person triggers it, with the default fields, and only once", async () => {
      const first = await chat(A.publicKey, "I want to talk to someone");
      assert.equal(first.status, 200);
      const offer = first.body.leadOffer as { message: string; fields: { key: string; required: boolean }[] };
      assert.ok(offer, "the offer is shown");
      assert.match(offer.message, /contact you/);
      assert.deepEqual(offer.fields.map((f) => f.key), ["name", "phone", "requirement"]);
      assert.equal((await conv(first.body.conversationId as string)).lead_state, "offered");

      const again = await chat(A.publicKey, "please call me back", first.body.conversationId as string);
      assert.equal(again.body.leadOffer, null, "not offered a second time");
    });

    it("two messages at the same moment make exactly one offer", async () => {
      const start = await chat(A.publicKey, "hello");
      const id = start.body.conversationId as string;
      const [x, y] = await Promise.all([chat(A.publicKey, "I want to talk to someone", id), chat(A.publicKey, "I want to talk to a human", id)]);
      assert.equal([x, y].filter((r) => r.body.leadOffer).length, 1);
    });

    it("an owner's hand-off word triggers it, and the existing hand-off still happens", async () => {
      const r = await chat(A.publicKey, "I have a legal question");
      assert.equal(r.body.handoff, true);
      assert.ok(r.body.leadOffer);
      assert.equal((await conv(r.body.conversationId as string)).status, "human");
    });

    it("the dashboard Test chat never shows the form", async () => {
      const bot = { id: A.botId, tenant_id: A.tenantId };
      const r = await runTurn(admin, bot, { message: "I want to talk to someone", channel: "test", customerRef: "Dashboard test" });
      assert.equal(r.leadOffer, undefined);
      assert.equal((await conv(r.conversationId)).lead_state, "none");
    });

    it("an offer that was not answered is shown again after a reload", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      const p = await poll(A.publicKey, id);
      assert.equal(p.status, 200);
      assert.ok(p.body.leadOffer);
    });

    it("lead capture can be turned off per bot", async () => {
      await admin.from("bots").update({ lead_enabled: false }).eq("id", A.botId);
      try {
        const r = await chat(A.publicKey, "I want to talk to someone");
        assert.equal(r.body.leadOffer, null);
        const s = await submit(A.publicKey, r.body.conversationId as string, GOOD);
        assert.equal(s.status, 403);
      } finally {
        await admin.from("bots").update({ lead_enabled: true }).eq("id", A.botId);
      }
    });
  });

  describe("submitting the form", () => {
    it("rejects a bad phone number and saves nothing", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      const before = (await leadsFor(A.tenantId)).length;
      const s = await submit(A.publicKey, id, { ...GOOD, phone: "12345" });
      assert.equal(s.status, 400);
      assert.ok((s.body.errors as Record<string, string>).phone);
      assert.equal((await leadsFor(A.tenantId)).length, before);
      assert.equal((await conv(id)).lead_state, "offered", "still offered, so they can try again");
    });

    it("rejects missing required fields with a message for each", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const s = await submit(A.publicKey, r.body.conversationId as string, { phone: "9876543210" });
      assert.equal(s.status, 400);
      const errors = s.body.errors as Record<string, string>;
      assert.ok(errors.name && errors.requirement);
      assert.ok(!errors.phone);
    });

    it("saves a valid lead: linked to business, bot, contact and chat, handed to a person, and the offer stops", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      const s = await submit(A.publicKey, id, GOOD);
      assert.equal(s.status, 200);
      assert.deepEqual(s.body, { ok: true }, "nothing internal is sent back to the visitor");

      const c = await conv(id);
      assert.equal(c.lead_state, "captured");
      assert.equal(c.status, "human");
      assert.ok(c.lead_id && c.contact_id);
      const lead = (await admin.from("leads").select("*").eq("id", c.lead_id).single()).data!;
      assert.equal(lead.tenant_id, A.tenantId);
      assert.equal(lead.bot_id, A.botId);
      assert.equal(lead.status, "new");
      assert.equal(lead.source, "website_widget");
      assert.equal(lead.requirement, GOOD.requirement);
      const contact = (await admin.from("contacts").select("*").eq("id", c.contact_id).single()).data!;
      assert.equal(contact.phone, "+919876543210", "stored in one format");
      assert.equal(contact.name, "Rahul Sharma");

      assert.equal((await poll(A.publicKey, id)).body.leadOffer, null);
    });

    it("pressing Submit twice makes one lead", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      const phoneNumber = "9" + Math.floor(100000000 + Math.random() * 899999999);
      const [x, y] = await Promise.all([submit(A.publicKey, id, { ...GOOD, phone: phoneNumber }), submit(A.publicKey, id, { ...GOOD, phone: phoneNumber })]);
      assert.equal(x.status, 200);
      assert.equal(y.status, 200);
      const contact = (await admin.from("contacts").select("id").eq("tenant_id", A.tenantId).eq("phone", `+91${phoneNumber}`)).data ?? [];
      assert.equal(contact.length, 1, "one contact");
      const { count } = await admin.from("leads").select("id", { count: "exact", head: true }).eq("contact_id", contact[0].id);
      assert.equal(count, 1, "one lead, not two");
      assert.ok((await conv(id)).lead_id);
    });

    it("a returning customer with an open lead keeps one lead", async () => {
      const p = "9" + Math.floor(100000000 + Math.random() * 899999999);
      const c1 = (await chat(A.publicKey, "I want to talk to someone")).body.conversationId as string;
      await submit(A.publicKey, c1, { ...GOOD, phone: p });
      const c2 = (await chat(A.publicKey, "I want to talk to someone")).body.conversationId as string;
      await submit(A.publicKey, c2, { ...GOOD, phone: p, requirement: "Also need delivery to Pune" });
      assert.equal((await conv(c1)).lead_id, (await conv(c2)).lead_id);
    });

    it("an email failure never loses the lead (email is not set up in this test)", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      const s = await submit(A.publicKey, id, GOOD);
      assert.equal(s.status, 200, "the visitor is told it worked");
      await wait(500);
      const c = await conv(id);
      const lead = (await admin.from("leads").select("*").eq("id", c.lead_id).single()).data!;
      assert.ok(lead, "the lead exists");
      assert.equal(lead.notified_at, null, "and was not marked as emailed");
    });
  });

  describe("Continue chatting", () => {
    it("declining remembers the choice and the offer never comes back", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      const d = await decline(A.publicKey, id);
      assert.equal(d.status, 200);
      assert.equal((await conv(id)).lead_state, "declined");
      const next = await chat(A.publicKey, "can someone call me?", id);
      assert.equal(next.body.leadOffer, null);
      assert.equal((await poll(A.publicKey, id)).body.leadOffer, null);
    });

    it("declining cannot undo a lead that was already saved", async () => {
      const r = await chat(A.publicKey, "I want to talk to someone");
      const id = r.body.conversationId as string;
      await submit(A.publicKey, id, GOOD);
      await decline(A.publicKey, id);
      assert.equal((await conv(id)).lead_state, "captured");
    });
  });

  describe("security of the public route", () => {
    it("an unknown bot key is refused", async () => {
      const s = await submit("not-a-real-key-123", "00000000-0000-0000-0000-000000000000", GOOD);
      assert.equal(s.status, 404);
    });

    it("a chat that belongs to another business cannot be used with this bot's key", async () => {
      const bChat = await newConversation(B);
      const s = await submit(A.publicKey, bChat, GOOD);
      assert.equal(s.status, 404);
      assert.equal((await conv(bChat)).lead_id, null, "business B was not touched");
      assert.equal((await leadsFor(B.tenantId)).length, 0);
    });

    it("a malformed request is refused", async () => {
      assert.equal((await call(leadPOST, "http://test/api/widget/lead", { body: { key: "x" } })).status, 400);
      assert.equal((await call(leadPOST, "http://test/api/widget/lead", { body: { key: A.publicKey, conversationId: "nope" } })).status, 400);
    });

    it("the website lock applies to the form too", async () => {
      await admin.from("bots").update({ allowed_domains: ["shop.example"] }).eq("id", A.botId);
      try {
        const id = await newConversation(A);
        assert.equal((await submit(A.publicKey, id, GOOD, { origin: "https://evil.test" })).status, 403);
        assert.equal((await submit(A.publicKey, id, GOOD, {})).status, 403, "no origin at all is also refused");
        assert.equal((await submit(A.publicKey, id, GOOD, { origin: "https://www.shop.example" })).status, 200);
      } finally {
        await admin.from("bots").update({ allowed_domains: [] }).eq("id", A.botId);
      }
    });

    it("too many tries from one connection are slowed down", async () => {
      const ip = randomIp();
      const id = await newConversation(A);
      const codes: number[] = [];
      for (let i = 0; i < 10; i++) codes.push((await submit(A.publicKey, id, { phone: "bad" }, { ip })).status);
      assert.ok(codes.includes(429), `expected a 429 in ${codes.join(",")}`);
    });
  });

  describe("owner's field choices", () => {
    it("a field the owner hid is ignored, and a hidden requirement uses the customer's last message", async () => {
      await admin.from("bots").update({ lead_fields: normalizeLeadFields({ requirement: { show: false }, email: { show: true, required: false } }) }).eq("id", A.botId);
      try {
        const r = await chat(A.publicKey, "I need pricing for 100 units");
        const id = r.body.conversationId as string;
        const offer = r.body.leadOffer as { fields: { key: string }[] } | null;
        if (offer) assert.ok(!offer.fields.some((f) => f.key === "requirement"));
        const s = await submit(A.publicKey, id, { name: "Aman", phone: "9123456780", requirement: "ignored", email: "aman@example.com" });
        assert.equal(s.status, 200);
        const lead = (await admin.from("leads").select("requirement").eq("id", (await conv(id)).lead_id).single()).data!;
        assert.match(lead.requirement, /pricing for 100 units/);
        const contact = (await admin.from("contacts").select("email").eq("id", (await conv(id)).contact_id).single()).data!;
        assert.equal(contact.email, "aman@example.com");
      } finally {
        await admin.from("bots").update({ lead_fields: DEFAULT_LEAD_FIELDS }).eq("id", A.botId);
      }
    });
  });
});
