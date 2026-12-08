import type { SupabaseClient } from "@supabase/supabase-js";

export class LeadError extends Error {
  constructor(
    public code: "conversation_not_found" | "failed",
    message: string,
  ) {
    super(message);
  }
}

export type CaptureArgs = {
  tenantId: string;
  botId: string;
  conversationId: string;
  name: string;
  phone: string;
  email: string | null;
  requirement: string | null;
  source?: string;
};

export type CaptureResult = {
  leadId: string;
  contactId: string;
  /** a brand new lead was created */
  created: boolean;
  /** the customer already had an open lead, and this chat was added to it */
  returning: boolean;
};

const FALLBACK_REQUIREMENT = "Asked to be contacted";

/**
 * Saves a lead in one database transaction (contact, lead, link to the chat, hand-off to a person).
 * Call it with the service-role client only, and only with a tenant and bot taken from the bot's public key.
 */
export async function captureLead(db: SupabaseClient, a: CaptureArgs): Promise<CaptureResult> {
  const { data, error } = await db.rpc("capture_lead", {
    p_tenant: a.tenantId,
    p_bot: a.botId,
    p_conversation: a.conversationId,
    p_name: a.name,
    p_phone: a.phone,
    p_email: a.email,
    p_requirement: a.requirement?.trim() || FALLBACK_REQUIREMENT,
    p_source: a.source ?? "website_widget",
  });

  if (error) {
    if (error.message?.includes("conversation_not_found")) throw new LeadError("conversation_not_found", "Conversation not found");
    throw new LeadError("failed", error.message || "Could not save the lead");
  }
  const row = (Array.isArray(data) ? data[0] : data) as { r_lead_id: string; r_contact_id: string; r_created: boolean; r_returning: boolean } | undefined;
  if (!row?.r_lead_id) throw new LeadError("failed", "Could not save the lead");
  return { leadId: row.r_lead_id, contactId: row.r_contact_id, created: row.r_created, returning: row.r_returning };
}
