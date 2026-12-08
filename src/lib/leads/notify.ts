import type { SupabaseClient } from "@supabase/supabase-js";
import { sendMail, type Mailer } from "@/lib/email";
import { formatPhone } from "@/lib/phone";
import { SITE_URL } from "@/lib/site";

export type LeadNotice = {
  /** "new": a first lead from this customer. "returning": the customer already had an open lead. */
  kind: "new" | "returning";
  leadId: string;
  tenantId: string;
  botName: string;
  name: string;
  phone: string; // +91XXXXXXXXXX
  email: string | null;
  requirement: string;
  source: string;
};

const SOURCE_LABEL: Record<string, string> = {
  website_widget: "Website chat",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  telegram: "Telegram",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The email text. Everything the customer typed is escaped, so it can never inject markup or links. */
export function buildLeadEmail(n: LeadNotice, baseUrl: string = SITE_URL) {
  const link = `${baseUrl}/dashboard/leads?lead=${encodeURIComponent(n.leadId)}`;
  const source = SOURCE_LABEL[n.source] ?? n.source;
  const phone = formatPhone(n.phone);
  const subject = n.kind === "new" ? "New lead from Replyly" : "A lead came back on Replyly";
  const heading = n.kind === "new" ? "New lead" : "This customer wrote in again";

  const text = [
    heading,
    "",
    `Name: ${n.name}`,
    `Phone: ${phone}`,
    n.email ? `Email: ${n.email}` : null,
    "",
    "Requirement:",
    n.requirement,
    "",
    `Source: ${source}`,
    `Assistant: ${n.botName}`,
    "",
    `View lead: ${link}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const row = (k: string, v: string) => `<tr><td style="padding:4px 14px 4px 0;color:#667085">${k}</td><td style="padding:4px 0;font-weight:600">${v}</td></tr>`;
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;color:#101828;max-width:520px">
<h2 style="margin:0 0 12px;font-size:20px">${esc(heading)}</h2>
<table style="border-collapse:collapse;margin-bottom:14px">${row("Name", esc(n.name))}${row("Phone", esc(phone))}${n.email ? row("Email", esc(n.email)) : ""}${row("Source", esc(source))}${row("Assistant", esc(n.botName))}</table>
<div style="margin:0 0 6px;color:#667085">Requirement</div>
<div style="white-space:pre-wrap;border-left:3px solid #2b50ff;padding:4px 0 4px 12px;margin-bottom:18px">${esc(n.requirement)}</div>
<a href="${esc(link)}" style="display:inline-block;background:#2b50ff;color:#fff;text-decoration:none;font-weight:600;padding:10px 18px;border-radius:8px">View lead</a>
</div>`;

  return { subject, text, html };
}

/** The addresses of the business's owners and admins. */
async function recipientsFor(db: SupabaseClient, tenantId: string): Promise<string[]> {
  const { data: members } = await db.from("tenant_members").select("user_id").eq("tenant_id", tenantId).in("role", ["owner", "admin"]);
  const emails = new Set<string>();
  for (const m of members ?? []) {
    const { data } = await db.auth.admin.getUserById(m.user_id as string);
    const e = data?.user?.email;
    if (e) emails.add(e);
  }
  return [...emails];
}

/**
 * Emails the business owner about a lead. It NEVER throws, and a failure never touches the lead:
 * the lead is already saved before this runs. Failures are logged without the customer's details.
 */
export async function notifyOwnersOfLead(db: SupabaseClient, n: LeadNotice, mailer: Mailer = sendMail): Promise<{ sent: boolean; reason?: string }> {
  try {
    const to = await recipientsFor(db, n.tenantId);
    if (!to.length) {
      console.error(`lead ${n.leadId}: no owner email to notify`);
      return { sent: false, reason: "no recipients" };
    }
    const mail = buildLeadEmail(n);
    const result = await mailer({ to, ...mail });
    if (!result.ok) {
      console.error(`lead ${n.leadId}: email failed: ${result.error}`);
      return { sent: false, reason: result.error };
    }
    await db.from("leads").update({ notified_at: new Date().toISOString() }).eq("id", n.leadId);
    return { sent: true };
  } catch (e) {
    console.error(`lead ${n.leadId}: notification error: ${e instanceof Error ? e.message : "unknown"}`);
    return { sent: false, reason: "error" };
  }
}
