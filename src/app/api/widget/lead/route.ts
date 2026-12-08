import { NextResponse } from "next/server";
import { after } from "next/server";
import { z } from "zod";
import { leadSettingsFromBot, validateLeadInput } from "@/lib/leads/config";
import { notifyOwnersOfLead } from "@/lib/leads/notify";
import { captureLead, LeadError } from "@/lib/leads/service";
import { rateLimit } from "@/lib/ratelimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { originAllowed, widgetCors } from "@/lib/widget-http";

// Public endpoint used by the widget's contact form. The visitor sends only what they typed:
// the business, the bot and every id that matters come from the bot's public key, never from the visitor.

const MAX_LEADS_PER_BUSINESS_PER_HOUR = 100;
const field = z.string().max(2000).optional();
const schema = z.object({
  key: z.string().min(8).max(64),
  conversationId: z.string().uuid(),
  action: z.enum(["submit", "decline"]).default("submit"),
  name: field,
  phone: field,
  requirement: field,
  email: field,
});

const cors = (origin: string | null) => widgetCors(origin, "POST, OPTIONS");

export async function OPTIONS(req: Request) {
  return new NextResponse(null, { status: 204, headers: cors(req.headers.get("origin")) });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const headers = cors(origin);
  const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    if (!rateLimit(`lead:${ip}`, 8, 60_000)) return json({ error: "Too many tries. Please wait a minute and try again." }, 429);

    const body = schema.safeParse(await req.json().catch(() => null));
    if (!body.success) return json({ error: "Invalid request" }, 400);
    const input = body.data;

    const db = createAdminClient();
    const { data: bot } = await db
      .from("bots")
      .select("id,tenant_id,name,allowed_domains,lead_enabled,lead_trigger,lead_fields,lead_message")
      .eq("public_key", input.key)
      .maybeSingle();
    if (!bot) return json({ error: "Unknown bot" }, 404);
    if (!originAllowed(bot.allowed_domains, origin)) return json({ error: "This website is not allowed" }, 403);

    // "Continue chatting": remember the choice so the offer is not made again
    if (input.action === "decline") {
      await db.from("conversations").update({ lead_state: "declined" }).eq("id", input.conversationId).eq("bot_id", bot.id).eq("lead_state", "offered");
      return json({ ok: true });
    }

    const settings = leadSettingsFromBot(bot);
    if (!settings.enabled) return json({ error: "This assistant is not taking contact details right now." }, 403);

    const checked = validateLeadInput(settings.fields, input);
    if (!checked.ok) return json({ error: "Please check the highlighted fields.", errors: checked.errors }, 400);

    // A cap per business, kept in the database so it holds on every server
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const { count } = await db.from("leads").select("id", { count: "exact", head: true }).eq("tenant_id", bot.tenant_id).gte("created_at", hourAgo);
    if ((count ?? 0) >= MAX_LEADS_PER_BUSINESS_PER_HOUR) return json({ error: "We are getting a lot of requests. Please try again later." }, 429);

    // If the form did not ask what they need, use their last message so the owner has some context
    let requirement = checked.value.requirement;
    if (!requirement) {
      const { data: last } = await db
        .from("messages")
        .select("content")
        .eq("conversation_id", input.conversationId)
        .eq("tenant_id", bot.tenant_id)
        .eq("role", "customer")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      requirement = last?.content?.slice(0, 1000) ?? null;
    }

    let result;
    try {
      result = await captureLead(db, {
        tenantId: bot.tenant_id,
        botId: bot.id,
        conversationId: input.conversationId,
        name: checked.value.name,
        phone: checked.value.phone,
        email: checked.value.email,
        requirement,
      });
    } catch (e) {
      if (e instanceof LeadError && e.code === "conversation_not_found") return json({ error: "This chat was not found. Please refresh and try again." }, 404);
      console.error("lead save failed:", e instanceof Error ? e.message : "unknown");
      // Nothing was saved, so we do NOT say it was. The visitor can try again and keeps what they typed.
      return json({ error: "We couldn't save your details. Please try again." }, 500);
    }

    // The lead is saved. Email the owner after the reply is sent. A failed email never undoes the lead.
    if (result.created || result.returning) {
      const notice = {
        kind: result.created ? ("new" as const) : ("returning" as const),
        leadId: result.leadId,
        tenantId: bot.tenant_id,
        botName: bot.name as string,
        name: checked.value.name,
        phone: checked.value.phone,
        email: checked.value.email,
        requirement: requirement ?? "Asked to be contacted",
        source: "website_widget",
      };
      try {
        after(() => notifyOwnersOfLead(db, notice));
      } catch {
        void notifyOwnersOfLead(db, notice);
      }
    }

    return json({ ok: true });
  } catch (e) {
    console.error("widget lead error:", e instanceof Error ? e.message : "unknown");
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
}
