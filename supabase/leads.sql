-- Lead capture. Run in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run more than once. It only ADDS tables, columns, indexes and one function. It deletes nothing.
-- Needs the main schema.sql to have been run first.

-- ---------- Contacts: one row per customer per business, found by phone number ----------
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  phone text not null,          -- normalised, for example +919876543210
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, phone),    -- the same phone in two businesses stays two separate contacts
  unique (tenant_id, id)        -- lets leads prove they belong to the same business as their contact
);

-- ---------- Leads ----------
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  bot_id uuid not null references bots(id) on delete cascade,
  contact_id uuid not null,
  requirement text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'converted', 'lost')),
  source text not null default 'website_widget',   -- later: whatsapp, instagram, telegram
  notified_at timestamptz,                         -- set after the owner's email was sent
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- a lead can only point at a contact of its own business
  foreign key (tenant_id, contact_id) references contacts (tenant_id, id) on delete cascade
);
create index if not exists leads_tenant_status_idx on leads (tenant_id, status, created_at desc);
create index if not exists leads_contact_idx on leads (contact_id);
-- A contact has at most one OPEN lead, so a returning customer never gets a duplicate
create unique index if not exists leads_one_open_per_contact on leads (contact_id) where status not in ('converted', 'lost');

-- ---------- Link conversations to contacts and leads ----------
alter table conversations add column if not exists contact_id uuid references contacts(id) on delete set null;
alter table conversations add column if not exists lead_id uuid references leads(id) on delete set null;
alter table conversations add column if not exists lead_state text not null default 'none'
  check (lead_state in ('none', 'offered', 'declined', 'captured'));
create index if not exists conversations_lead_idx on conversations (lead_id);
create index if not exists conversations_contact_idx on conversations (contact_id);

-- ---------- Per-bot lead settings ----------
alter table bots add column if not exists lead_enabled boolean not null default true;
alter table bots add column if not exists lead_trigger text not null default 'both'
  check (lead_trigger in ('unsure', 'human_request', 'both'));
alter table bots add column if not exists lead_fields jsonb not null default
  '{"name":{"show":true,"required":true},"phone":{"show":true,"required":true},"requirement":{"show":true,"required":true},"email":{"show":false,"required":false}}'::jsonb;
alter table bots add column if not exists lead_message text not null default 'Would you like someone from our team to contact you?';

-- ---------- Row Level Security: same rule as every other table ----------
alter table contacts enable row level security;
alter table leads enable row level security;

drop policy if exists "tenant isolation" on contacts;
create policy "tenant isolation" on contacts for all
  using (tenant_id in (select my_tenant_ids()))
  with check (tenant_id in (select my_tenant_ids()));

drop policy if exists "tenant isolation" on leads;
create policy "tenant isolation" on leads for all
  using (tenant_id in (select my_tenant_ids()))
  with check (tenant_id in (select my_tenant_ids()));

-- ---------- Saving a lead: everything in ONE transaction ----------
-- Called only from our server (service role). The server works out tenant and bot from the bot's public key,
-- never from the visitor. If anything fails, nothing is saved, so "submitted" is never shown for a lost lead.
create or replace function capture_lead(
  p_tenant uuid,
  p_bot uuid,
  p_conversation uuid,
  p_name text,
  p_phone text,
  p_email text,
  p_requirement text,
  p_source text default 'website_widget'
)
returns table (r_lead_id uuid, r_contact_id uuid, r_created boolean, r_returning boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_conv conversations%rowtype;
  v_contact uuid;
  v_lead uuid;
  v_created boolean := false;
  v_returning boolean := false;
  v_line text;
begin
  -- Lock this conversation, so two submissions for the same chat run one after the other
  select * into v_conv from conversations c
   where c.id = p_conversation and c.tenant_id = p_tenant and c.bot_id = p_bot
   for update;
  if not found then
    raise exception 'conversation_not_found';
  end if;

  -- Already captured (double click, retry): return the same lead and create nothing
  if v_conv.lead_id is not null then
    return query select v_conv.lead_id, v_conv.contact_id, false, false;
    return;
  end if;

  -- Same phone in the same business is the same contact. The first name is kept.
  insert into contacts as ct (tenant_id, name, phone, email)
  values (p_tenant, p_name, p_phone, p_email)
  on conflict (tenant_id, phone) do update
    set email = coalesce(ct.email, excluded.email), updated_at = now()
  returning ct.id into v_contact;

  v_line := to_char(now() at time zone 'Asia/Kolkata', 'DD Mon') || ': ' || p_requirement;

  -- A returning customer with an open lead keeps that lead
  select l.id into v_lead from leads l
   where l.tenant_id = p_tenant and l.contact_id = v_contact and l.status not in ('converted', 'lost')
   order by l.created_at desc limit 1;

  if v_lead is not null then
    v_returning := true;
    update leads l set requirement = left(l.requirement || E'\n' || v_line, 4000), updated_at = now() where l.id = v_lead;
  else
    begin
      insert into leads (tenant_id, bot_id, contact_id, requirement, source)
      values (p_tenant, p_bot, v_contact, left(p_requirement, 4000), p_source)
      returning id into v_lead;
      v_created := true;
    exception when unique_violation then
      -- another chat from the same customer created the open lead a moment ago: use it
      select l.id into v_lead from leads l
       where l.contact_id = v_contact and l.status not in ('converted', 'lost')
       order by l.created_at desc limit 1;
      v_returning := true;
      update leads l set requirement = left(l.requirement || E'\n' || v_line, 4000), updated_at = now() where l.id = v_lead;
    end;
  end if;

  -- Link the chat and hand it to a person (the existing "human" status the inbox already uses)
  update conversations set contact_id = v_contact, lead_id = v_lead, lead_state = 'captured', status = 'human'
   where id = p_conversation;

  return query select v_lead, v_contact, v_created, v_returning;
end;
$$;

-- Logged-in users and visitors must not be able to call it with a tenant of their choice
revoke all on function capture_lead(uuid, uuid, uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function capture_lead(uuid, uuid, uuid, text, text, text, text, text) to service_role;
