import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ANONYMOUS_NAME, DEFAULT_LEAD_FIELDS, leadSettingsFromBot, normalizeLeadFields, validateLeadInput } from "@/lib/leads/config";

const good = { name: "Rahul Sharma", phone: "98765 43210", requirement: "I need pricing for 100 units." };

describe("lead form validation", () => {
  it("accepts a valid lead and normalises the phone", () => {
    const r = validateLeadInput(DEFAULT_LEAD_FIELDS, good);
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.equal(r.value.phone, "+919876543210");
      assert.equal(r.value.name, "Rahul Sharma");
      assert.equal(r.value.email, null);
    }
  });

  it("reports every missing required field at once", () => {
    const r = validateLeadInput(DEFAULT_LEAD_FIELDS, {});
    assert.equal(r.ok, false);
    if (!r.ok) assert.deepEqual(Object.keys(r.errors).sort(), ["name", "phone", "requirement"]);
  });

  it("rejects an invalid phone with a readable message", () => {
    const r = validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, phone: "12345" });
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.errors.phone ?? "", /Indian mobile/);
  });

  it("email is optional by default and ignored when not shown", () => {
    const r = validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, email: "not-an-email" });
    assert.equal(r.ok, true);
    if (r.ok) assert.equal(r.value.email, null);
  });

  it("when email is shown but optional, a bad one is rejected and an empty one is fine", () => {
    const fields = normalizeLeadFields({ email: { show: true, required: false } });
    assert.equal(validateLeadInput(fields, { ...good, email: "" }).ok, true);
    const bad = validateLeadInput(fields, { ...good, email: "rahul@" });
    assert.equal(bad.ok, false);
    const ok = validateLeadInput(fields, { ...good, email: "  Rahul@Example.COM " });
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.value.email, "rahul@example.com");
  });

  it("when email is required, leaving it empty fails", () => {
    const fields = normalizeLeadFields({ email: { show: true, required: true } });
    const r = validateLeadInput(fields, good);
    assert.equal(r.ok, false);
    if (!r.ok) assert.ok(r.errors.email);
  });

  it("a hidden name falls back to a neutral one, and a hidden requirement stays empty for the server to fill", () => {
    const fields = normalizeLeadFields({ name: { show: false }, requirement: { show: false } });
    const r = validateLeadInput(fields, { phone: "9876543210", name: "Ignored", requirement: "ignored" });
    assert.equal(r.ok, true);
    if (r.ok) {
      assert.equal(r.value.name, ANONYMOUS_NAME);
      assert.equal(r.value.requirement, null);
    }
  });

  it("phone can never be turned off or made optional", () => {
    const fields = normalizeLeadFields({ phone: { show: false, required: false } });
    assert.deepEqual(fields.phone, { show: true, required: true });
  });

  it("a field that is not shown cannot be required", () => {
    const fields = normalizeLeadFields({ email: { show: false, required: true } });
    assert.deepEqual(fields.email, { show: false, required: false });
  });

  it("cleans names and rejects junk", () => {
    const messy = validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, name: "  Rahul \n  Sharma\u0007 " });
    assert.equal(messy.ok, true);
    if (messy.ok) assert.equal(messy.value.name, "Rahul Sharma");
    assert.equal(validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, name: "12345" }).ok, false);
    assert.equal(validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, name: "A" }).ok, false);
    assert.equal(validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, name: "x".repeat(81) }).ok, false);
  });

  it("limits the requirement length", () => {
    assert.equal(validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, requirement: "hi" }).ok, false);
    assert.equal(validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, requirement: "x".repeat(1001) }).ok, false);
    assert.equal(validateLeadInput(DEFAULT_LEAD_FIELDS, { ...good, requirement: "x".repeat(1000) }).ok, true);
  });

  it("does not crash on odd input types", () => {
    const r = validateLeadInput(DEFAULT_LEAD_FIELDS, { name: 42, phone: { a: 1 }, requirement: ["x"], email: null });
    assert.equal(r.ok, false);
  });
});

describe("lead settings", () => {
  it("fills defaults when columns are missing (before the SQL has been run)", () => {
    const s = leadSettingsFromBot({});
    assert.equal(s.enabled, true);
    assert.equal(s.trigger, "both");
    assert.deepEqual(s.fields, DEFAULT_LEAD_FIELDS);
    assert.match(s.message, /contact you/);
  });

  it("respects what the owner chose and repairs broken stored values", () => {
    const s = leadSettingsFromBot({ lead_enabled: false, lead_trigger: "unsure", lead_fields: "garbage", lead_message: "  Want a call?  " });
    assert.equal(s.enabled, false);
    assert.equal(s.trigger, "unsure");
    assert.deepEqual(s.fields, DEFAULT_LEAD_FIELDS);
    assert.equal(s.message, "Want a call?");
    assert.equal(leadSettingsFromBot({ lead_trigger: "nonsense" }).trigger, "both");
  });
});
