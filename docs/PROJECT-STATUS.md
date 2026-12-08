# Replyly: project status (30 Nov 2026)

What the project can do today, how it is built, what is missing, and what to do next.
Keep this file up to date. It is the one place that answers "where are we?".

---

## 1. In one paragraph
Replyly is a multi-tenant AI customer-support chatbot. A business signs up, teaches a bot its prices, policies and FAQs (typing, uploading files, or importing from its website), and pastes one script tag on its site. Customers chat with the bot, which answers only from that knowledge and hands the chat to a person when it is unsure. The owner replies from an inbox, and the customer sees the reply live.

**Live demo:** https://chat-saas-seven.vercel.app (Vercel, Supabase, Gemini free tier)

## 2. Where things stand right now
| | |
|---|---|
| Last commit | `929c1cf` "Rewrite README and split architecture docs" |
| Uncommitted changes | **About 36 files.** The new landing page design, fonts, analytics, new auth side panel, and the cleanup that removed automation. |
| What is live on Vercel | Only what was pushed. **The redesign and analytics are not live yet.** |
| Automation work | **Removed from the project** (paused). The plan stays in `docs/AUTOMATION-PLAN.md` and `docs/automation-plan.html`. |
| Typecheck / lint | Clean (3 old lint warnings, 0 errors) |
| Automated tests in the repo | **None** (see section 7) |

---

## 3. What it can do today

### For the business owner (dashboard)
- **Sign up and log in** with email and password. Email confirmation links work in production.
- **Create bots.** Each bot has its own knowledge, rules, settings and website snippet.
- **Teach the bot (Knowledge tab):**
  - Four structured sections: Business profile, Products & services, Policies, FAQs. A completeness score shows what is missing.
  - Upload files: PDF, Word (.docx), Markdown, text, CSV, HTML. Limit 4 MB and 60,000 characters of text.
  - **Import from a website link:** crawls up to 30 pages (respects robots.txt, uses sitemaps), then AI drafts the profile. The owner reviews before saving.
  - **"Teach the bot this answer":** turns an owner's reply in the inbox into new knowledge.
- **Rules and settings:** topics the bot must refuse, words that always hand the chat to a human, confidence threshold, fallback message, tone and extra instructions, and an allowed-websites list for the widget.
- **Test chat:** talk to the bot inside the dashboard. Test chats are kept out of the numbers.
- **Add to website:** a one-line script tag with the bot's public key.
- **Inbox:** every conversation. Chats the bot handed over are on top, with a badge in the sidebar. The owner replies, and can hand the chat back to the bot.
- **Overview:** conversations, bot replies, handoffs, a 7-day chart, a setup checklist and knowledge scores per bot.
- **Settings:** business name, sign-in details, log out.

### For the customer (website widget)
- A chat bubble (plain JavaScript, in a Shadow DOM so the site's CSS cannot break it).
- Greetings, thanks and "ok" get instant replies without using the AI.
- Answers come only from the business's knowledge. If the bot is unsure it says so and hands off.
- Human replies appear in the chat automatically (the widget checks every few seconds).
- The conversation continues if the visitor moves between pages.

### Public website
Landing page (animated demo of how an answer is produced), Pricing, Use cases, Privacy, Terms, login and signup with an animated chat panel, favicon, share image, `robots.txt`, `sitemap.xml`, Vercel Analytics. An optional live demo bubble on the landing page appears when `NEXT_PUBLIC_DEMO_BOT_KEY` is set.

---

## 4. How it is built

### Stack
| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router, React 19, TypeScript, Cache Components, Turbopack) |
| Styling and motion | Tailwind CSS v4, Motion; fonts Plus Jakarta Sans (headings) and Geist (body) |
| Database and auth | Supabase: Postgres, pgvector, Auth, Row Level Security |
| AI | Google Gemini free tier. Chat model `gemini-3.1-flash-lite`, embeddings `gemini-embedding-001` (768 numbers per chunk) |
| Files | `unpdf` (PDF), `mammoth` (Word) |
| Hosting | Vercel (region Mumbai), free Hobby plan |
| Emails | Supabase Auth sends confirmation emails through Gmail SMTP (custom template) |

### Folder map
```
src/
  app/
    (site)/        public pages: home, pricing, use-cases, privacy, terms
    (auth)/        login, signup (+ the animated side panel)
    dashboard/     overview, bots (tabs), inbox, settings
    api/           routes (see below)
    auth/callback  finishes email confirmation
  components/      UI kit, landing sections, dashboard pieces
  lib/
    auth.ts        requireUser, requireBot, tenant lookup
    supabase/      browser, server (user) and admin (service role) clients
    llm/           provider interface + Gemini implementation
    engine/        answer.ts (how a reply is decided), turn.ts (one chat turn)
    knowledge/     ingest, crawl, autofill, file extraction, structured sections
    net/           safe-fetch.ts (blocks private addresses)
    rag/           text chunking
    abuse.ts       database-backed limits for the public widget
    ratelimit.ts   in-memory limiter (per server instance)
  proxy.ts         protects dashboard and API pages, refreshes the session
public/
  widget.js        the embeddable chat bubble
  demo.html        a pretend customer website for testing the widget
supabase/schema.sql  tables, security policies, vector search function
docs/              architecture, this file, the paused automation plan
```

### API routes
| Route | Used by |
|---|---|
| `/api/bots`, `/api/bots/[id]` | create, read, update bots |
| `/api/bots/[id]/knowledge` (+ `/import-pages`, `/[sourceId]`) | add, import, delete knowledge |
| `/api/bots/[id]/autofill`, `/faqs`, `/gaps`, `/rules` | AI autofill, FAQs, unanswered questions, rules |
| `/api/knowledge/crawl`, `/api/knowledge/extract` | website crawling, file text extraction |
| `/api/chat` | the dashboard Test chat |
| `/api/inbox`, `/api/inbox/[id]` | list chats, reply, hand back |
| `/api/overview`, `/api/account` | dashboard numbers, business settings |
| `/api/widget/chat`, `/api/widget/poll` | the public widget (no login) |
| `/api/ping` | keep-alive for an uptime monitor (touches the database only) |

### Login and security (the part to understand for interviews)
1. **Sign-in:** Supabase Auth, email and password. Passwords are hashed by Supabase and never stored by us. Confirmation links go to `/auth/callback`.
2. **Session:** Supabase issues a signed token (a JWT, ES256) kept in cookies by `@supabase/ssr`.
3. **Gate:** `proxy.ts` checks the token's signature **locally, with no network call** (`getClaims`), refreshes cookies, and redirects people who are not signed in.
4. **API routes:** each calls `requireUser()`, which verifies again and returns a database client that **acts as the user**.
5. **Isolation:** every table has a `tenant_id`. Postgres Row Level Security allows a row only when `tenant_id in (select my_tenant_ids())`. So even a bug in an API route cannot show another business's data.
6. **Service-role key** (bypasses security rules): used only on the server, for the public widget (visitors have no account) and for creating a workspace. Never sent to the browser.
7. **Workspace creation:** the first dashboard request creates the user's workspace. If several requests arrive at once, the oldest one is kept and the extras are deleted.
8. **Widget security:** bots are found by a public key; allowed-domains list; request limits.
9. **Website importer (SSRF protection):** only http/https on ports 80 and 443, no credentials in URLs, private, loopback and link-local addresses blocked **at connect time**, redirects re-checked, size and time capped.
10. **Prompt injection:** imported page text and customer messages are treated as data, never as instructions.

Known trade-off: because the token is verified locally, a copied cookie still works for up to about 60 minutes after logout.

### Database (Supabase)
| Table | What it holds |
|---|---|
| `tenants`, `tenant_members` | businesses, and which user belongs to which |
| `bots` | name, tone, instructions, fallback, confidence threshold, public key, allowed domains |
| `bot_rules` | `forbid_topic` and `always_handoff` words |
| `knowledge_sources`, `kb_chunks` | knowledge entries, and their text chunks with 768-number embeddings (HNSW index) |
| `conversations`, `messages` | chats (`bot` / `human` / `closed`), each message with its confidence and flags |

`match_kb_chunks` is the SQL function that finds the closest chunks to a question.

### How a customer message becomes an answer (`engine/answer.ts`, `engine/turn.ts`)
1. Save the customer's message in the conversation (history is read from the database, never from the browser).
2. If a person has taken over, stay silent.
3. **Small talk** ("hi", "thanks", "ok"): reply instantly, no AI.
4. **Rules:** "always hand off" words go to a human. "Forbidden" topics are refused.
5. Turn the question into an embedding (short follow-ups include the previous question) and fetch the **top 5** matching chunks.
6. **Confidence gate:** if the best match is below the bot's threshold (default 0.55), skip the AI, send the fallback message and hand off.
7. Otherwise Gemini answers under a strict prompt: use only the supplied knowledge, never invent prices or policies.
8. If the reply equals the fallback, the chat switches to "human" and the bot stays quiet until the owner replies or hands it back.

The widget and the dashboard Test chat share the same function, so what you test is what customers get.

### Abuse protection for the free AI quota
Per IP: 20 requests a minute. Per bot: 120 a minute. Stored in the database (so they hold across servers): 12 new chats per IP per hour, 40 messages per conversation, 300 customer messages per workspace per hour.

### Setup and environment
Environment variables (in `.env.local` and Vercel): `GEMINI_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_EMBED_MODEL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `NEXT_PUBLIC_DEMO_BOT_KEY`.
Supabase settings that matter: Site URL and Redirect URLs set to the Vercel address (and localhost), custom SMTP, the confirmation email template.
Run locally: `npm install`, run `supabase/schema.sql` in the SQL editor, fill `.env.local`, `npm run dev`.

---

## 5. What is not built yet (be honest about this)
- **WhatsApp, Instagram, Messenger.** Only the website widget works. Some landing text says "soon"; the pricing page marks them as roadmap.
- **Email alerts** when a chat needs a person. The owner only sees the inbox badge.
- **Lead capture** (name and phone before a handoff).
- **Billing and plans.** Pricing is display only. Real limits are just the abuse caps above.
- **Team members and roles.** The database has roles, but only the owner is used.
- **Analytics page** for top and unanswered questions (the "gaps" data exists, but there is no full page).
- **Widget customisation** (colours, welcome message, quick-reply buttons).
- **Hindi and Hinglish** handling has not been checked or tuned.
- **Answer sources and feedback** (thumbs up and down) are not shown anywhere.

## 6. Limits of the free setup
- Gemini free tier has request limits and can slow down or refuse at busy times.
- Supabase free projects **pause after about 7 days idle.** Point a free uptime monitor at `/api/ping`.
- Supabase's Gmail SMTP sending is limited to about 500 emails a day.
- Node.js 20 shows a deprecation warning from Supabase. Move to Node 22 when convenient.
- The in-memory rate limiter is per server instance; the database limits are the ones that hold everywhere.

## 7. Known issues and clean-up
- **No automated tests are in the repo.** The chatbot was tested by hand and with throwaway scripts that were not kept.
- **The dashboard still uses the older visual style** (heavier headings) while the marketing pages use the new one.
- `postgres` is listed as a dependency but nothing uses it. It can be removed.
- The automation tables still exist in Supabase and are unused. Drop them if you want (SQL below).
- An empty duplicate workspace (named "varun") exists on your account.
- **Keys:** your Gemini and Supabase secret keys were pasted into a chat earlier. Rotate them if you have not already.
- Decide whether the repo becomes public. It is private now. The README is written for public viewing, and nothing secret is committed.

```sql
-- optional: remove the unused automation tables
drop table if exists automation_fired, automation_run_steps, automation_runs, automation_flows cascade;
```

---

## 8. What to do next, in order

### A. This week: protect the work and make it show
1. **Commit and push** the 36 uncommitted files (check that `.env.local` and `INTERVIEW-NOTES.md` are not staged). Vercel will redeploy.
2. **Check the live site** after the deploy: sign up, create a bot, chat, hand off, reply from the inbox.
3. **Rotate the Gemini and Supabase secret keys** and update them in `.env.local` and Vercel.
4. **Create the demo bot** with sample knowledge and set `NEXT_PUBLIC_DEMO_BOT_KEY` so the landing page has a real chat bubble.
5. **Set up a free uptime monitor** on `/api/ping` so Supabase does not pause.
6. **Update the resume and LinkedIn** with Replyly (live demo link; code on request). Use `INTERVIEW-NOTES.md` to prepare.
7. Optional: drop the unused automation tables, and delete the empty duplicate workspace.

### B. Chatbot improvements (agreed order)
1. **Lead capture and email alerts.** Email the owner on handoff. Ask the visitor for name and phone, and show it in the inbox.
2. **Better answers.** Show which knowledge each answer used, add thumbs up and down, and handle Hindi and Hinglish.
3. **Better widget.** Colours, title, welcome message and quick replies, set from the dashboard with a live preview.
4. **Analytics and channels.** Top and unanswered questions, then a free Telegram channel. WhatsApp and Instagram later, once Meta approves.

### C. Quality, alongside
- Add a small test suite for the answer engine, the website importer's address blocking and the tenant isolation.
- Restyle the dashboard to match the new marketing pages.
- Remove the unused `postgres` package.
- Add error monitoring (Sentry's free plan) before real users arrive.
