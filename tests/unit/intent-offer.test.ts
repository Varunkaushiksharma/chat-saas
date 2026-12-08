import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_LEAD_FIELDS, type LeadSettings, type LeadTrigger } from "@/lib/leads/config";
import { detectLeadIntent } from "@/lib/leads/intent";
import { shouldOfferLead, type OfferContext } from "@/lib/leads/offer";

describe("buying intent and requests for a person", () => {
  const yes = [
    "I want to buy this.",
    "Can someone contact me?",
    "I need pricing for 100 units.",
    "I want to talk to someone",
    "Can you arrange a callback?",
    "please call me",
    "Can I speak with a human?",
    "I'd like a callback tomorrow",
    "price for 500 pieces?",
    "50 units price please",
    "we want to place a bulk order",
    "I need a real person",
    "mujhe call karo",
    "kisi se baat karni hai",
    "mujhe kharidna hai",
    "WhatsApp me the details",
    "I want to order 20 notebooks",
  ];
  const no = [
    "What is your price?",
    "How much does it cost?",
    "Do you deliver to Pune?",
    "How do I order?",
    "What are your opening hours?",
    "hi",
    "thanks",
    "Tell me about your return policy",
    "Is there a bulk discount?",
    "",
    "x".repeat(500) + " call me",
  ];
  for (const m of yes) it(`detects: ${m.slice(0, 50)}`, () => assert.equal(detectLeadIntent(m), true));
  for (const m of no) it(`ignores: ${m.slice(0, 50) || "(empty)"}`, () => assert.equal(detectLeadIntent(m), false));
});

const settings = (trigger: LeadTrigger, enabled = true): LeadSettings => ({ enabled, trigger, fields: DEFAULT_LEAD_FIELDS, message: "x" });
const ctx = (o: Partial<OfferContext> & { trigger?: LeadTrigger; enabled?: boolean }): OfferContext => ({
  settings: settings(o.trigger ?? "both", o.enabled ?? true),
  leadState: "none",
  hasLead: false,
  intentDetected: false,
  ...o,
});

describe("when the widget offers to take details", () => {
  it("offers when the bot could not answer (both, and only-when-unsure)", () => {
    assert.equal(shouldOfferLead(ctx({ handoffReason: "unsure" })), true);
    assert.equal(shouldOfferLead(ctx({ trigger: "unsure", handoffReason: "unsure" })), true);
  });

  it("offers when the customer asks for a person (both, and only-human-request)", () => {
    assert.equal(shouldOfferLead(ctx({ intentDetected: true })), true);
    assert.equal(shouldOfferLead(ctx({ trigger: "human_request", intentDetected: true })), true);
    assert.equal(shouldOfferLead(ctx({ trigger: "human_request", handoffReason: "rule" })), true);
  });

  it("respects the trigger setting", () => {
    assert.equal(shouldOfferLead(ctx({ trigger: "unsure", intentDetected: true })), false);
    assert.equal(shouldOfferLead(ctx({ trigger: "human_request", handoffReason: "unsure" })), false);
  });

  it("stays quiet when lead capture is off", () => {
    assert.equal(shouldOfferLead(ctx({ enabled: false, handoffReason: "unsure", intentDetected: true })), false);
  });

  it("offers at most once, and never after a decline or a captured lead", () => {
    for (const leadState of ["offered", "declined", "captured"] as const) {
      assert.equal(shouldOfferLead(ctx({ leadState, handoffReason: "unsure", intentDetected: true })), false, leadState);
    }
    assert.equal(shouldOfferLead(ctx({ hasLead: true, intentDetected: true })), false);
  });

  it("does not offer on an ordinary answered message", () => {
    assert.equal(shouldOfferLead(ctx({})), false);
  });
});
