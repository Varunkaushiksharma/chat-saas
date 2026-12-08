import { z } from "zod";
import { normalizePhone } from "@/lib/phone";

/* ---------- Per-bot lead settings ---------- */

export const LEAD_FIELD_KEYS = ["name", "phone", "requirement", "email"] as const;
export type LeadFieldKey = (typeof LEAD_FIELD_KEYS)[number];
export type LeadFieldSetting = { show: boolean; required: boolean };
export type LeadFields = Record<LeadFieldKey, LeadFieldSetting>;
export type LeadTrigger = "unsure" | "human_request" | "both";

export type LeadSettings = { enabled: boolean; trigger: LeadTrigger; fields: LeadFields; message: string };

export const DEFAULT_LEAD_MESSAGE = "Would you like someone from our team to contact you?";

export const DEFAULT_LEAD_FIELDS: LeadFields = {
  name: { show: true, required: true },
  phone: { show: true, required: true },
  requirement: { show: true, required: true },
  email: { show: false, required: false },
};

/**
 * Makes any stored value safe to use.
 * - Phone is always asked and always required: it is how a business reaches the customer, and how contacts are matched.
 * - A field that is not shown cannot be required.
 */
export function normalizeLeadFields(raw: unknown): LeadFields {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out = {} as LeadFields;
  for (const key of LEAD_FIELD_KEYS) {
    const f = src[key] && typeof src[key] === "object" ? (src[key] as Record<string, unknown>) : {};
    const d = DEFAULT_LEAD_FIELDS[key];
    const show = typeof f.show === "boolean" ? f.show : d.show;
    const required = typeof f.required === "boolean" ? f.required : d.required;
    out[key] = { show, required: show && required };
  }
  out.phone = { show: true, required: true };
  return out;
}

/** Reads the lead settings from a bot row (columns may be missing before the SQL has been run). */
export function leadSettingsFromBot(bot: {
  lead_enabled?: boolean | null;
  lead_trigger?: string | null;
  lead_fields?: unknown;
  lead_message?: string | null;
}): LeadSettings {
  const trigger: LeadTrigger = bot.lead_trigger === "unsure" || bot.lead_trigger === "human_request" ? bot.lead_trigger : "both";
  return {
    enabled: bot.lead_enabled ?? true,
    trigger,
    fields: normalizeLeadFields(bot.lead_fields),
    message: bot.lead_message?.trim() || DEFAULT_LEAD_MESSAGE,
  };
}

/** What the dashboard may change. Used by PATCH /api/bots/[id]. */
export const leadSettingsPatchSchema = z.object({
  lead_enabled: z.boolean().optional(),
  lead_trigger: z.enum(["unsure", "human_request", "both"]).optional(),
  lead_fields: z.unknown().transform((v) => normalizeLeadFields(v)).optional(),
  lead_message: z.string().trim().min(5, "Write at least a few words").max(200, "Keep it under 200 characters").optional(),
});

/* ---------- What a visitor submits ---------- */

export type LeadInput = { name?: unknown; phone?: unknown; requirement?: unknown; email?: unknown };
export type LeadValues = { name: string; phone: string; requirement: string | null; email: string | null };
export type LeadErrors = Partial<Record<LeadFieldKey, string>>;
export type LeadValidation = { ok: true; value: LeadValues } | { ok: false; errors: LeadErrors };

export const ANONYMOUS_NAME = "Website visitor";

const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim() : "");
const oneLine = (v: string) => v.replace(/\s+/g, " ");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Checks what the visitor typed against the bot's field settings. Fields the bot does not show are ignored. */
export function validateLeadInput(fields: LeadFields, input: LeadInput): LeadValidation {
  const errors: LeadErrors = {};

  let name = ANONYMOUS_NAME;
  if (fields.name.show) {
    const n = oneLine(clean(input.name));
    if (!n) {
      if (fields.name.required) errors.name = "Please enter your name.";
    } else if (n.length < 2 || n.length > 80 || !/\p{L}/u.test(n)) {
      errors.name = "Please enter your name (2 to 80 characters).";
    } else {
      name = n;
    }
  }

  let phone = "";
  const p = normalizePhone(clean(input.phone));
  if (p.ok) phone = p.e164;
  else errors.phone = p.reason;

  let requirement: string | null = null;
  if (fields.requirement.show) {
    const r = clean(input.requirement);
    if (!r) {
      if (fields.requirement.required) errors.requirement = "Please tell us what you need.";
    } else if (r.length < 3 || r.length > 1000) {
      errors.requirement = "Please write between 3 and 1000 characters.";
    } else {
      requirement = r;
    }
  }

  let email: string | null = null;
  if (fields.email.show) {
    const e = oneLine(clean(input.email)).toLowerCase();
    if (!e) {
      if (fields.email.required) errors.email = "Please enter your email.";
    } else if (e.length > 120 || !EMAIL.test(e)) {
      errors.email = "That email address does not look right.";
    } else {
      email = e;
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, phone, requirement, email } };
}
