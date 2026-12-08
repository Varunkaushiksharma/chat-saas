import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPhone, normalizePhone } from "@/lib/phone";

const e164 = (input: string) => {
  const r = normalizePhone(input);
  return r.ok ? r.e164 : null;
};

describe("Indian phone numbers", () => {
  it("accepts the three normal formats and stores one format", () => {
    assert.equal(e164("9876543210"), "+919876543210");
    assert.equal(e164("+919876543210"), "+919876543210");
    assert.equal(e164("919876543210"), "+919876543210");
  });

  it("accepts spaces, dashes, brackets and a leading 0 or 0091", () => {
    assert.equal(e164("98765 43210"), "+919876543210");
    assert.equal(e164("+91 98765-43210"), "+919876543210");
    assert.equal(e164("(98765) 43210"), "+919876543210");
    assert.equal(e164("09876543210"), "+919876543210");
    assert.equal(e164("00919876543210"), "+919876543210");
    assert.equal(e164("  9876543210  "), "+919876543210");
  });

  it("accepts mobile numbers that start with 6, 7, 8 and 9", () => {
    for (const first of ["6", "7", "8", "9"]) assert.equal(e164(`${first}123456789`), `+91${first}123456789`);
  });

  it("rejects numbers that cannot be Indian mobiles", () => {
    for (const bad of ["", "   ", "abc", "hello 9876543210", "12345", "987654321", "98765432101", "5876543210", "0123456789", "+14155552671", "+449876543210", "+91 98765", "9876543210x", "98765#43210"]) {
      assert.equal(e164(bad), null, `should reject "${bad}"`);
    }
  });

  it("rejects obviously fake numbers", () => {
    for (const bad of ["9999999999", "8888888888", "7777777777", "+916666666666"]) assert.equal(e164(bad), null, bad);
  });

  it("does not treat a landline or a wrong country code as valid", () => {
    assert.equal(e164("01123456789"), null);
    assert.equal(e164("+92 300 1234567"), null);
  });

  it("explains what is wrong, in words", () => {
    const r = normalizePhone("123");
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.reason, /10-digit Indian mobile/);
  });

  it("survives non-string input", () => {
    assert.equal(normalizePhone(undefined as unknown as string).ok, false);
    assert.equal(normalizePhone(null as unknown as string).ok, false);
    assert.equal(normalizePhone(9876543210 as unknown as string).ok, true);
  });

  it("formats for screens and emails", () => {
    assert.equal(formatPhone("+919876543210"), "+91 98765 43210");
    assert.equal(formatPhone("weird"), "weird");
  });
});
