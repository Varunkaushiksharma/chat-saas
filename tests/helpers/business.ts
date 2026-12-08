// Helpers for tests that need real (temporary) businesses in your Supabase project.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
export const SVC = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const admin = createClient(URL_, SVC, { auth: { persistSession: false } });

export type Biz = { tenantId: string; userId: string; botId: string; publicKey: string; db: SupabaseClient };

const tenants: string[] = [];
const users: string[] = [];
const stamp = Date.now();

export const phone = () => `+919${Math.floor(100000000 + Math.random() * 899999999)}`;
export const randomIp = () => `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;

/** Creates a temporary user, business and bot, plus a client that acts AS that user (row-level security applies). */
export async function makeBusiness(label: string): Promise<Biz> {
  const email = `zz-leads-${label}-${stamp}@example.test`;
  const password = `Zz-${Math.random().toString(36).slice(2)}A1!`;
  const { data: u, error: ue } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (ue || !u.user) throw new Error(`could not create test user: ${ue?.message}`);
  users.push(u.user.id);

  const { data: t, error: te } = await admin.from("tenants").insert({ name: `ZZ ${label}` }).select("id").single();
  if (te || !t) throw new Error(`could not create test business: ${te?.message}`);
  tenants.push(t.id);
  await admin.from("tenant_members").insert({ tenant_id: t.id, user_id: u.user.id, role: "owner" });

  const publicKey = `zz${label}${stamp}${Math.random().toString(36).slice(2, 8)}`;
  const { data: b, error: be } = await admin.from("bots").insert({ tenant_id: t.id, name: `ZZ bot ${label}`, public_key: publicKey }).select("id").single();
  if (be || !b) throw new Error(`could not create test bot: ${be?.message}`);

  const db = createClient(URL_, ANON, { auth: { persistSession: false } });
  const { error: se } = await db.auth.signInWithPassword({ email, password });
  if (se) throw new Error(`could not sign in test user: ${se.message}`);
  return { tenantId: t.id, userId: u.user.id, botId: b.id, publicKey, db };
}

export async function newConversation(biz: Biz): Promise<string> {
  const { data, error } = await admin
    .from("conversations")
    .insert({ tenant_id: biz.tenantId, bot_id: biz.botId, channel: "web", customer_ref: "test-ip" })
    .select("id")
    .single();
  if (error || !data) throw new Error(`could not create conversation: ${error?.message}`);
  return data.id;
}

export async function requireLeadTables() {
  const probe = await admin.from("leads").select("id").limit(1);
  if (probe.error) throw new Error("The lead tables are missing. Run supabase/leads.sql in the Supabase SQL Editor first, then run this again.");
}

/** Deletes everything the test created (businesses cascade to bots, chats, contacts and leads). */
export async function cleanup() {
  for (const t of tenants) await admin.from("tenants").delete().eq("id", t);
  for (const u of users) await admin.auth.admin.deleteUser(u);
}
