# ROADMAP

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


Build in this order. Each phase must work end to end before starting the next.
Tick items as they are completed.

## Phase 0 — Setup
- [x] Create Next.js (App Router, TypeScript, Tailwind) project and install shadcn/ui
- [ ] Create Supabase project; run `db/schema.sql`
- [ ] Configure env vars (see `docs/ARCHITECTURE.md`)
- [x] Supabase clients: `client.ts`, `server.ts`, `admin.ts`
- [ ] Make own account admin (`update profiles set role = 'admin' ...`)

## Phase 1 — Auth and profile
- [x] Login/signup page, session middleware, protected route groups
- [x] Profile page with Zod validation
- [ ] Verify RLS: user A cannot read user B's profile

## Phase 2 — Scholarship catalog (manual data)
- [x] Admin CRUD for scholarships with structured `syarat` form
- [ ] Seed 20–30 real scholarships (with source URLs and verified dates)
- [x] Public list + detail pages (only `published`)
- [ ] Embedding generation on create/update (skipped in MVP)

## Phase 3 — Document vault
- [x] Upload to private bucket under `{user_id}/`
- [x] Document list, delete, signed URLs
- [x] OCR + `status_verifikasi` (background job)

## Phase 4 — Matching
- [ ] SQL function `match_scholarships` + vector index (skipped in MVP)
- [x] Hard-filter logic from `syarat`
- [x] LLM-written `alasan_kecocokan` grounded in real values
- [x] Recommendations on dashboard and list

## Phase 5 — Agent core (human-in-the-loop)
- [x] `risk.ts` with all tools registered
- [x] `actions.ts`: createAction / decideAction / executeAction (idempotent)
- [x] `audit.ts` helper used everywhere
- [ ] Inngest setup with `waitForEvent` approval workflow and 7-day timeout (skipped in MVP — DB status + Server Action)
- [x] Approvals inbox page + Realtime updates
- [x] Tests 1–6 from `docs/AGENT_WORKFLOWS.md` section 7

## Phase 6 — Application workspace
- [x] Create application from scholarship detail
- [x] Auto checklist from `syarat.berkas`
- [x] Essay drafting + versions + editor
- [x] `finalize_essay` and `finalize_application` as high-risk actions
- [x] Submission package generation and "I have submitted" confirmation

## Phase 7 — Reminders and notifications
- [x] In-app notifications UI + `reminders` table integration
- [x] Daily cron route (`CRON_SECRET`) for 7/3/1-day reminders & 7-day action timeout
- [x] Auto-expire scholarships after deadline

## Phase 8 — Polish and release
- [x] History page
- [x] Mascot states and empty states
- [x] Mobile QA, loading/error states
- [x] Security review against the checklist in `docs/ARCHITECTURE.md`
- [ ] Deploy to Vercel; test with real students

## Later (post-MVP)
- Agent-based scholarship discovery with admin review queue
- Telegram & WhatsApp notification channels (bot + webhook + account linking)
- College admission as a second "program" type