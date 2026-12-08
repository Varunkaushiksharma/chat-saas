// Phone numbers. V1 supports Indian mobile numbers only. Each country has its own small rule,
// so adding another country later means adding one entry to RULES, with no change elsewhere.

export type PhoneResult = { ok: true; e164: string } | { ok: false; reason: string };
export type CountryCode = "IN";

const INVALID_IN = "Enter a valid 10-digit Indian mobile number, like 98765 43210.";

function normalizeIndia(input: string): PhoneResult {
  const s = input.trim();
  if (!s) return { ok: false, reason: INVALID_IN };

  // Only digits and the usual separators are allowed. Letters and symbols are rejected, not ignored.
  if (!/^\+?[\d\s\-().]+$/.test(s)) return { ok: false, reason: INVALID_IN };
  const plus = s.startsWith("+");
  let digits = s.replace(/\D/g, "");

  if (plus || digits.startsWith("00")) {
    // International form: must be +91 or 0091
    if (digits.startsWith("00")) digits = digits.slice(2);
    if (!digits.startsWith("91") || digits.length !== 12) return { ok: false, reason: INVALID_IN };
    digits = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  // Indian mobile numbers are 10 digits and start with 6, 7, 8 or 9
  if (!/^[6-9]\d{9}$/.test(digits)) return { ok: false, reason: INVALID_IN };
  // 9999999999 and similar are never real numbers
  if (/^(\d)\1{9}$/.test(digits)) return { ok: false, reason: INVALID_IN };

  return { ok: true, e164: `+91${digits}` };
}

const RULES: Record<CountryCode, (input: string) => PhoneResult> = { IN: normalizeIndia };

/** Cleans a phone number typed by a person and returns it in one stored format, such as +919876543210. */
export function normalizePhone(input: string, country: CountryCode = "IN"): PhoneResult {
  return RULES[country](String(input ?? ""));
}

/** +919876543210 -> "+91 98765 43210" (for screens and emails) */
export function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}
