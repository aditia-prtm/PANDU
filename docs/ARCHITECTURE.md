# ARCHITECTURE

> **MVP DECISION (overrides anything below that conflicts):** the LLM provider is **Groq**
> (via `@ai-sdk/groq`, free tier).
> - **No embeddings / pgvector in MVP.** Matching uses SQL hard filters on `syarat`; the LLM only
>   writes the explanation. Keep the nullable `embedding` columns for later.
> - **No Inngest in MVP.** Approval is just a DB status: a high-risk action is created `pending`;
>   when the user approves, a Server Action runs the executor directly (idempotent).
>   A daily cron expires `pending` actions older than 7 days.
> - **Reminders** run from a daily cron route (Vercel Cron or Supabase pg_cron) protected by
>   `CRON_SECRET`. In-app notifications first; Telegram is optional.
> - **Groq free tier has low rate limits:** keep prompts short, cache results, retry with backoff on 429.


## 1. High-level overview

```
┌────────────────────┐        ┌──────────────────────────┐
│  Next.js (Vercel)  │◄──────►│  Supabase                │
│  - Dashboard UI    │  RLS   │  - Auth                  │
│  - Server Actions  │        │  - Postgres + pgvector   │
│  - API routes      │        │  - Storage (private)     │
└─────────┬──────────┘        │  - Realtime              │
          │ events            └────────────▲─────────────┘
          ▼                                │ service_role
┌────────────────────┐   tool calls  ┌─────┴──────────────┐
│  Inngest           │──────────────►│  Agent layer       │
│  durable workflows │               │  (AI SDK + tools)  │
│  (waits approval)  │◄──────────────│                    │
└─────────┬──────────┘   results     └────────────────────┘
          │
          ▼
   Telegram Bot (notifications + approval links)
```

## 2. Request paths

**A. User actions (browser → Supabase with RLS)**
Normal reads/writes (profile, documents, applications) run as the logged-in user. RLS enforces
ownership.

**B. Agent actions (server → Supabase with service_role)**
The agent runs only on the server. It uses the admin client (bypasses RLS), so it MUST always
filter by `user_id` explicitly and write `audit_logs`.

**C. Approval flow**
1. Agent creates a `tinggi` action → `agent_actions.status = 'pending'`.
2. Inngest workflow pauses (`step.waitForEvent`) waiting for event `action/decided`.
3. User gets a Realtime badge in the app and a Telegram message.
4. User approves/rejects in the Approvals page → Server Action updates status and sends
   the `action/decided` event to Inngest.
5. Workflow resumes: if `approved` → execute → `executed` (or `failed`); if `rejected` → stop.

## 3. Suggested folder structure

```
.
├── AGENTS.md
├── db/
│   └── schema.sql                  # source of truth
├── supabase/
│   └── migrations/                 # migrations derived from schema.sql
├── docs/                           # these docs
└── src/
    ├── app/
    │   ├── (auth)/login/
    │   ├── (app)/
    │   │   ├── dashboard/
    │   │   ├── profile/
    │   │   ├── documents/
    │   │   ├── scholarships/       # list + [id] detail
    │   │   ├── applications/       # list + [id] workspace
    │   │   ├── approvals/          # approval inbox
    │   │   └── history/
    │   ├── (admin)/admin/scholarships/   # CRUD (admin only)
    │   └── api/
    │       ├── inngest/route.ts
    │       └── webhooks/telegram/route.ts
    ├── components/                 # ui/ (shadcn) + feature components
    ├── inngest/
    │   ├── client.ts
    │   └── functions/              # one file per workflow
    ├── lib/
    │   ├── supabase/               # client.ts, server.ts, admin.ts
    │   ├── agent/
    │   │   ├── tools.ts            # tool definitions
    │   │   ├── risk.ts             # risk level per tool (single source)
    │   │   ├── actions.ts          # create/decide/execute agent_actions
    │   │   ├── matching.ts         # scholarship matching
    │   │   ├── checklist.ts        # document checklist logic
    │   │   ├── essay.ts            # essay drafting
    │   │   └── audit.ts            # audit log helper
    │   ├── notify/telegram.ts
    │   └── validators/             # Zod schemas
    └── types/
```

## 4. Environment variables

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | public |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | client + server | public (`sb_publishable_...`), protected by RLS. Replaces the old "anon" key |
| `SUPABASE_SECRET_KEY` | **server only** | `sb_secret_...`, replaces the old "service_role" key. Bypasses RLS. Never in browser |
| `GROQ_API_KEY` | server only | from console.groq.com |
| `GROQ_MODEL` | server only | model id from Groq's current list |
| `CRON_SECRET` | server only | protects cron routes |
| `TELEGRAM_BOT_TOKEN` | server only | optional (post-MVP) |
| `TELEGRAM_WEBHOOK_SECRET` | server only | optional (post-MVP), verify incoming webhooks |
| `NEXT_PUBLIC_APP_URL` | both | used in approval links |

## 5. Supabase clients

| File | Key | Use |
|---|---|---|
| `client.ts` | anon | browser components |
| `server.ts` | anon + user cookies (`@supabase/ssr`) | Server Components / Actions as the user |
| `admin.ts` | service_role | agent + Inngest only. Import must never reach client bundles |

## 6. Security checklist

- RLS enabled on every table (see `docs/DATABASE.md`).
- Admin routes check `profiles.role = 'admin'` server-side, not only in UI.
- Telegram webhook verifies the secret token header.
- Approval links contain no secrets; the user must be logged in to decide.
- Rate-limit agent-triggering endpoints per user.