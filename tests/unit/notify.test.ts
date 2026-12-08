import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Mail, Mailer } from "@/lib/email";
import { buildLeadEmail, notifyOwnersOfLead, type LeadNotice } from "@/lib/leads/notify";
import { DEFAULT_LEAD_FIELDS, type LeadSettings } from "@/lib/leads/config";
import { buildLeadOffer } from "@/lib/leads/offer";
import { originAllowed } from "@/lib/widget-http";

const notice: LeadNotice = {
  kind: "new",
  leadId: "lead-1",
  tenantId: "tenant-1",
  botName: "Varun Arts",
  name: "Rahul Sharma",
  phone: "+919876543210",
  email: "rahul@example.com",
  requirement: "I want pricing for your bulk order.",
  source: "website_widget",
};

/** A tiny stand-in for the database: two owners, and a record of what was updated. */
function fakeDb(opts: { members?: { user_id: string }[]; emails?: Record<string, string | null>; throwOn?: "members" } = {}) {
  const updates: { table: string; values: Record<string, unknown>; id: unknown }[] = [];
  const members = opts.members ?? [{ user_id: "u1" }];
  const emails = opts.emails ?? { u1: "owner@shop.in" };
  const db = {
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          in: async () => {
            if (opts.throwOn === "members") throw new Error("database is down");
            return { data: members };
          },
        }),
      }),
      update: (values: Record<string, unknown>) => ({
        eq: async (_c: string, id: unknown) => {
          updates.push({ table, values, id });
          return { error: null };
        },
      }),
    }),
    auth: { admin: { getUserById: async (id: string) => ({ data: { user: emails[id] ? { email: emails[id] } : null } }) } },
  } as unknown as SupabaseClient;
  return { db, updates };
}

describe("the owner's lead email", () => {
  it("has the details the owner needs, and a link to the lead", () => {
    const m = buildLeadEmail(notice, "https://app.example.com");
    assert.equal(m.subject, "New lead from Replyly");
    for (const must of ["Rahul Sharma", "+91 98765 43210", "rahul@example.com", "I want pricing for your bulk order.", "Website chat", "Varun Arts"]) {
      assert.ok(m.text.includes(must), `text has ${must}`);
      assert.ok(m.html.includes(must), `html has ${must}`);
    }
    assert.ok(m.text.includes("https://app.example.com/dashboard/leads?lead=lead-1"));
    assert.ok(m.html.includes("https://app.example.com/dashboard/leads?lead=lead-1"));
  });

  it("says when a returning customer wrote in again", () => {
    const m = buildLeadEmail({ ...notice, kind: "returning" }, "https://x.test");
    assert.match(m.subject, /came back/);
  });

  it("escapes everything the customer typed, so it cannot inject markup or links", () => {
    const evil = { ...notice, name: '<img src=x onerror="alert(1)">', requirement: '<script>alert(1)</script> <a href="http://evil.test">click</a>', email: 'a"b@x.com' };
    const m = buildLeadEmail(evil, "https://x.test");
    assert.ok(!m.html.includes("<script>"));
    assert.ok(!m.html.includes("<img"));
    assert.ok(!m.html.includes('href="http://evil.test"'));
    assert.ok(m.html.includes("&lt;script&gt;"));
  });

  it("leaves out the email line when the customer gave none", () => {
    const m = buildLeadEmail({ ...notice, email: null }, "https://x.test");
    assert.ok(!m.text.includes("Email:"));
  });
});

describe("notifying the owner", () => {
  it("sends one email to the owner and records that it was sent", async () => {
    const sent: Mail[] = [];
    const mailer: Mailer = async (m) => (sent.push(m), { ok: true });
    const { db, updates } = fakeDb();
    const r = await notifyOwnersOfLead(db, notice, mailer);
    assert.equal(r.sent, true);
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0].to, ["owner@shop.in"]);
    assert.equal(updates.length, 1);
    assert.equal(updates[0].table, "leads");
    assert.ok(updates[0].values.notified_at);
  });

  it("emails every owner once, even when two accounts share an address", async () => {
    const sent: Mail[] = [];
    const mailer: Mailer = async (m) => (sent.push(m), { ok: true });
    const { db } = fakeDb({ members: [{ user_id: "u1" }, { user_id: "u2" }, { user_id: "u3" }], emails: { u1: "a@shop.in", u2: "a@shop.in", u3: "b@shop.in" } });
    await notifyOwnersOfLead(db, notice, mailer);
    assert.deepEqual(sent[0].to, ["a@shop.in", "b@shop.in"]);
  });

  it("a failed email does not throw, is reported, and the lead is left alone", async () => {
    const mailer: Mailer = async () => ({ ok: false, error: "SMTP connection refused" });
    const { db, updates } = fakeDb();
    const r = await notifyOwnersOfLead(db, notice, mailer);
    assert.equal(r.sent, false);
    assert.match(r.reason ?? "", /SMTP/);
    assert.equal(updates.length, 0, "nothing is changed or deleted");
  });

  it("a mailer that crashes does not throw either", async () => {
    const mailer: Mailer = async () => {
      throw new Error("boom");
    };
    const r = await notifyOwnersOfLead(fakeDb().db, notice, mailer);
    assert.equal(r.sent, false);
  });

  it("a database problem while finding the owner does not throw", async () => {
    const r = await notifyOwnersOfLead(fakeDb({ throwOn: "members" }).db, notice, async () => ({ ok: true }));
    assert.equal(r.sent, false);
  });

  it("does nothing when there is no owner address", async () => {
    let called = false;
    const mailer: Mailer = async () => ((called = true), { ok: true });
    const r = await notifyOwnersOfLead(fakeDb({ emails: { u1: null } }).db, notice, mailer);
    assert.equal(r.sent, false);
    assert.equal(called, false);
  });
});

describe("what the widget is told", () => {
  const settings: LeadSettings = { enabled: true, trigger: "both", fields: DEFAULT_LEAD_FIELDS, message: "Want a call?" };

  it("lists only the fields to ask, with whether each is required", () => {
    const offer = buildLeadOffer(settings);
    assert.equal(offer.message, "Want a call?");
    assert.deepEqual(offer.fields.map((f) => f.key), ["name", "phone", "requirement"]);
    assert.ok(offer.fields.every((f) => f.required));
  });

  it("shows email when the owner turned it on, and exposes nothing else", () => {
    const offer = buildLeadOffer({ ...settings, fields: { ...DEFAULT_LEAD_FIELDS, email: { show: true, required: false } } });
    assert.deepEqual(offer.fields.find((f) => f.key === "email"), { key: "email", required: false });
    assert.deepEqual(Object.keys(offer).sort(), ["fields", "message"]);
  });
});

describe("which websites may use a bot", () => {
  it("allows any site when the list is empty", () => assert.equal(originAllowed([], "https://anything.com"), true));
  it("treats www and the bare name as the same site", () => {
    assert.equal(originAllowed(["shop.com"], "https://www.shop.com"), true);
    assert.equal(originAllowed(["www.shop.com"], "https://shop.com"), true);
  });
  it("blocks other sites and requests with no origin", () => {
    assert.equal(originAllowed(["shop.com"], "https://evil.com"), false);
    assert.equal(originAllowed(["shop.com"], "https://shop.com.evil.com"), false);
    assert.equal(originAllowed(["shop.com"], null), false);
    assert.equal(originAllowed(["shop.com"], "not a url"), false);
  });
});
