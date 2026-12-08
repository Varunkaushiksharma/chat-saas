> **On hold (30 Nov 2026).** The automation product is paused to focus on improving the chatbot. The automation code has been removed from the project. This plan is kept for reference.

# Flows: automation plan

Status: plan only. Nothing here is built until it is approved. The visual version with node designs and a worked example is `docs/automation-plan.html`.

## What it is
A simple automation builder, separate from the chatbot. A person connects a trigger to a few steps and the workflow runs by itself.
Example: a website order arrives, an AI writes a reply, an email is sent, and a row is added to a sheet.

The chatbot is one app inside it: some triggers and some steps. Nothing else in Flows depends on the chatbot.

## The three kinds of nodes
| Kind | Colour | Job |
|---|---|---|
| Trigger | blue | Starts the workflow. A workflow has exactly one. |
| Logic and data | amber / grey | Branch, filter, wait, reshape data. |
| AI | green | One AI step (Gemini by default): write text, sort a message, pull out fields. |
| Action | sky | Does something in another app. |

## Who it is for
First user: a small business owner. Tasks to cover first: website orders, leads and enquiries, customer messages, and email handling. Goal: a polished portfolio piece first, solid enough for real users later. The look matches Replyly.

## Recipes
A small business owner will not build from a blank canvas. A Recipes page offers ready workflows: confirm every website order, alert me about hot leads, tell the team when a chat needs a person, sort my inbox. The user picks one, connects the account it needs and switches it on. Every recipe opens in the normal builder, so nothing is locked.
Plain words in the screens: Trigger = "When this happens", Action = "Then do this", Webhook = "When my website sends an order" (with "Advanced: call from another app" underneath), Connection = "Account", Items = "Entries".

## Build order (nodes in each phase)
| Phase | Nodes added | You can then |
|---|---|---|
| 0. Foundations (built together with 1) | none | Items between steps, vault for saved accounts, chat triggers moved into a Chatbot group and kept working. |
| 1. Order to email | Webhook (with "listen for a test call"), Manual, If / else, Set fields, Send email, Notify me, existing chatbot triggers | A website order emails the customer and alerts you. A chat handed to a human can start a workflow. |
| 2. AI, templates and recipes | Ask AI, Sort a message, Pull out fields, plus Templates, data picker, "Test this step", Recipes | Pick a recipe, connect an email account and switch it on. |
| 3. Timers, forms and inbox | Schedule, HTTP request, Telegram send, short Delay, hosted Form, Email inbox (IMAP) | Forms and incoming emails start workflows; no webhook or Google approval needed. |
| 4. More paths | Switch, Filter, Merge, Format, Respond to webhook, Slack or Discord, Summarise | Several paths and a reply to the caller. |
| 5. Google | Google sign-in, Sheets (new row, add row, update row), Gmail (new email, send) | Orders logged to a sheet; new rows sorted by AI. |
| 6. More chatbot and Telegram | Chatbot actions, Ask my chatbot, Telegram trigger | The chatbot and Flows work together. |
| 7. Reliable and shareable | Waits of hours and days | Job queue, retries, error workflow, template gallery, duplicate, import and export. |

## Coming later
Each new app is one self-contained folder (its triggers, steps and connection type), so nothing else changes.
- **WhatsApp:** message received, send message, send template. Needs Meta business approval; tested first in Meta's sandbox.
- **Instagram and Messenger:** message received and reply, added together with WhatsApp (same approval).
- **Payments and shops:** Razorpay, Stripe, Shopify, WooCommerce ("payment received", "order created").
- **Calendars and mail:** Google Calendar, Outlook and Microsoft 365.
- **Notes, tables and CRMs:** Notion, Airtable, HubSpot, Zoho.
- **SMS and calls** through a provider, once there is demand.

## How a node should feel
- Same card for every step: icon, name you choose, kind, one-line summary, a tick or warning from the last test.
- Click a step and its settings slide in. Settings are forms, not code.
- "Connect account" button once, then pick from a dropdown.
- A data picker lists fields from earlier steps, filled from real sample data after a test. One click inserts a field.
- "Test this step" on every node.
- Problems show on the step with a plain message. Clicking the message jumps to the step.

## Templates
Subjects and messages can be saved as templates and picked in a node.
- Three kinds: email (subject and message), message (Telegram, Slack, later WhatsApp) and AI instruction.
- Templates belong to the **business**, so every workflow can use them. Editing one updates all of them.
- A node has a Template dropdown with a preview filled from the last test data, or "write it here instead" for one-offs.
- If a template uses a field the workflow does not have, the step shows a **warning** with the field name before the workflow runs.
- A template that is still in use cannot be deleted. The message names the workflows using it.
- We ship a few starter templates (order confirmation, lead alert, thank-you). People can copy and change them.
- Built in phase 2, with the data picker.

## How data moves
Each step passes a list of items. A webhook gives one item, a sheet with three new rows gives three. Every later step runs once per item, so "for each row" needs no extra setup. Reports show one row per item.

## Connections
A Connections page: Google (sign in once), email (SMTP), Telegram bot token, Slack or Discord webhook address, Gemini (built in, optional own key), Replyly chatbot (same login). Secrets are encrypted, never shown again and never written into run reports.

## How it runs
Ways in (webhook address, a timer that checks schedules, sheets and email every minute, hosted forms, chatbot events, Run now) lead to the engine, which runs each step for each item, follows yes/no branches and "if it fails" lines, and applies time limits. Step runners are one small file per step type. Everything is saved as run history for the dashboard, reports and CSV export.

## Limits of the free setup
- Google accounts work for about 100 test users until Google approves the app, and must reconnect weekly.
- WhatsApp needs Meta business approval. Telegram needs nothing.
- Free Gemini has request limits, so each business gets a fair-use cap.
- Waiting for days needs a job queue. Short delays do not.

## Keep and change
**Keep:** step runner (branches, error lines, time limits, loop protection), run history, dashboard and reports, canvas, step library and settings panel, Manual/Schedule/Webhook triggers and the timer, problem checking, tests.
**Change:** move the four chat triggers into a Chatbot app; remove chat-engine hooks (the chatbot publishes events to Flows instead); pass items instead of one object; add the connections vault; add data picker and single-step testing; add business-wide templates; add Recipes and plain-language names; replace the small step list with the full catalogue.

## Decisions needed (recommendation first)
1. Data between steps: **lists of items** / one object.
2. Where Flows lives: **same app and login, own section** / separate project.
3. First apps: **HTTP, email, Telegram, AI** / Google first.
4. Long waits: **add a job queue in phase 5** / skip for now.
5. AI key: **built-in Gemini with a daily cap, optional own key** / always their own key.
6. Chat triggers already built: **keep as a Chatbot app** / remove.

Decided: templates belong to the business, and steps warn about missing template fields before running. Audience: small business owners; goal: portfolio first, real users later; look: same as Replyly.
