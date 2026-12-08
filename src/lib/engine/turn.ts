import type { SupabaseClient } from "@supabase/supabase-js";
import { answerQuestion } from "@/lib/engine/answer";
import type { LeadSettings } from "@/lib/leads/config";
import { detectLeadIntent } from "@/lib/leads/intent";
import { buildLeadOffer, shouldOfferLead, type LeadOffer, type LeadState } from "@/lib/leads/offer";

export type TurnResult = { reply: string; conversationId: string; handoff: boolean; confidence: number | null; leadOffer?: LeadOffer };

/**
 * One customer message -> saved conversation -> bot reply (or silence if a human has taken over).
 * Shared by the public website widget and the dashboard "Test" chat so they behave identically.
 * `db` decides who is acting: the service role (widget) or the signed-in user (dashboard, RLS applies).
 */
export async function runTurn(
  db: SupabaseClient,
  bot: { id: string; tenant_id: string },
  opts: {
    message: string;
    conversationId?: string | null;
    channel: "web" | "test";
    customerRef: string;
    /** Lead-capture settings. Only the public widget passes this, so the dashboard Test chat never shows the form. */
    lead?: LeadSettings;
  },
): Promise<TurnResult> {
  // Find the conversation (it must belong to this bot) or start a new one
  let convId = opts.conversationId ?? null;
  let status = "bot";
  let leadState: LeadState = "none";
  let hasLead = false;
  if (convId) {
    const { data: conv } = await db.from("conversations").select("id,status,lead_state,lead_id").eq("id", convId).eq("bot_id", bot.id).maybeSingle();
    if (conv) {
      status = conv.status;
      leadState = (conv.lead_state ?? "none") as LeadState;
      hasLead = Boolean(conv.lead_id);
    } else convId = null;
  }
  if (!convId) {
    const { data: conv, error } = await db
      .from("conversations")
      .insert({ tenant_id: bot.tenant_id, bot_id: bot.id, channel: opts.channel, customer_ref: opts.customerRef })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    convId = conv.id as string;
  }

  // History comes from the database, never from the browser
  const { data: past } = await db
    .from("messages")
    .select("role,content")
    .eq("conversation_id", convId)
    .order("created_at", { ascending: false })
    .limit(8);
  const history = (past ?? [])
    .reverse()
    .map((m) => ({
      role: (m.role === "customer" ? "user" : "assistant") as "user" | "assistant",
      content: m.content as string,
    }));

  await db.from("messages").insert({ conversation_id: convId, tenant_id: bot.tenant_id, role: "customer", content: opts.message });

  // Offer to take the customer's details. At most once per chat, and it never blocks the chat.
  const maybeOffer = async (handoffReason?: "rule" | "unsure"): Promise<LeadOffer | undefined> => {
    if (!opts.lead) return undefined;
    const ok = shouldOfferLead({ settings: opts.lead, leadState, hasLead, handoffReason, intentDetected: detectLeadIntent(opts.message) });
    if (!ok) return undefined;
    // Claim the offer in the database, so two quick messages can never both make it
    const { data } = await db.from("conversations").update({ lead_state: "offered" }).eq("id", convId).eq("lead_state", "none").select("id");
    return data?.length ? buildLeadOffer(opts.lead) : undefined;
  };

  // Already handed to a human: the bot stays quiet
  if (status === "human") {
    const leadOffer = await maybeOffer();
    return { reply: "A team member will reply to you here soon.", conversationId: convId, handoff: true, confidence: null, leadOffer };
  }

  const result = await answerQuestion({ botId: bot.id, message: opts.message, history });

  await Promise.all([
    db.from("messages").insert({
      conversation_id: convId,
      tenant_id: bot.tenant_id,
      role: "bot",
      content: result.reply,
      confidence: result.confidence,
      flags: result.handoff ? ["handoff"] : [],
    }),
    result.handoff ? db.from("conversations").update({ status: "human" }).eq("id", convId) : Promise.resolve(),
  ]);

  const leadOffer = await maybeOffer(result.handoff ? result.reason : undefined);
  return { reply: result.reply, conversationId: convId, handoff: result.handoff, confidence: result.confidence, leadOffer };
}
