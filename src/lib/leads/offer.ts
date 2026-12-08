import { LEAD_FIELD_KEYS, type LeadFieldKey, type LeadSettings } from "./config";

export type LeadState = "none" | "offered" | "declined" | "captured";

export type OfferContext = {
  settings: LeadSettings;
  leadState: LeadState;
  /** the conversation is already linked to a lead */
  hasLead: boolean;
  /** why the bot handed over, if it did: "unsure" = could not answer, "rule" = one of the owner's hand-off words */
  handoffReason?: "rule" | "unsure";
  /** the customer's message asked for a person or showed buying intent */
  intentDetected: boolean;
};

/**
 * Should the widget offer to take the customer's details now?
 * Offered at most once per conversation. Never after a decline, and never once a lead exists.
 */
export function shouldOfferLead(c: OfferContext): boolean {
  if (!c.settings.enabled) return false;
  if (c.hasLead || c.leadState !== "none") return false;

  const unsure = c.handoffReason === "unsure";
  const wantsPerson = c.intentDetected || c.handoffReason === "rule";

  switch (c.settings.trigger) {
    case "unsure":
      return unsure;
    case "human_request":
      return wantsPerson;
    default:
      return unsure || wantsPerson;
  }
}

/** What the widget is told when it should show the offer. Only the fields to ask, never internal settings. */
export type LeadOffer = { message: string; fields: { key: LeadFieldKey; required: boolean }[] };

export function buildLeadOffer(settings: LeadSettings): LeadOffer {
  return {
    message: settings.message,
    fields: LEAD_FIELD_KEYS.filter((k) => settings.fields[k].show).map((k) => ({ key: k, required: settings.fields[k].required })),
  };
}
