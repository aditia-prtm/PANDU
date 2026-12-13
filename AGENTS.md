# AGENTS.md — Pandu

> Read this file first. It is the entry point for any AI coding agent working on this repository.
> Detailed docs live in `/docs`. If a doc conflicts with this file, this file wins.

## 1. What is Pandu?

**Pandu** ("guide" in Indonesian) is a web app with an autonomous AI agent that helps Indonesian
students find, prepare, and track **scholarship applications**.

The agent works on its own for low-risk tasks (matching scholarships, checking documents,
sending deadline reminders). For **critical actions** (finalizing an essay, finalizing an
application) it only creates a *proposal* and **waits for explicit human approval**.

Pandu is NOT a chatbot. The main interface is a dashboard + an approval inbox. The agent acts
in the background; the user reviews and decides.

## 2. Core principle (never violate)

> **Autonomous for low risk. Human approval for high risk. Everything is logged.**

1. Every agent action is recorded in `agent_actions` with a `risk` level (`rendah` / `tinggi`).
2. A `tinggi` (high-risk) action MUST be created as `pending` and MUST NOT execute until the
   user sets it to `approved`.
3. Every action and every state change writes a row to `audit_logs`.
4. The agent never submits anything to an external portal on its own. "Submitted" means Pandu
   prepared a final package and the **user** confirmed they submitted it.

## 3. Tech stack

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


| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Database / Auth / Storage / Realtime | Supabase (PostgreSQL, RLS, pgvector, pg_cron) |
| Agent orchestration | Vercel AI SDK (tool calling) + Groq provider (`@ai-sdk/groq`) |
| Approval flow | DB status + Server Action (no Inngest in MVP) |
| Validation | Zod |
| Notifications | In-app first; Telegram optional later |
| OCR / document reading | Groq vision model (check Groq's current model list) or PDF text extraction |
| Deployment | Vercel + Supabase cloud |

The default LLM provider is **Groq** (free tier). Keep it swappable: always call models through
the AI SDK, never a provider-specific SDK directly in feature code. No embeddings in MVP.

## 4. Hard rules for the coding agent

**Security**
- NEVER expose `SUPABASE_SECRET_KEY` to the browser. It is only used in server code
  (`src/lib/supabase/admin.ts`, Inngest functions, API routes).
- NEVER disable RLS or write policies that weaken `db/schema.sql`.
- User documents (ID card, family card, transcript) are sensitive. Bucket `documents` is
  private; access only through signed URLs. Never log document contents or OCR text.
- Validate every Server Action / API input with Zod.
- Never trust the client for `user_id`; always derive it from the authenticated session.

**Agent behavior**
- Never add a new agent tool without registering its risk level in `src/lib/agent/risk.ts`.
- Never let a `tinggi` tool run without a matching `agent_actions` row with status `approved`.
- Executors must be **idempotent**: re-running an already `executed` action must do nothing.
- The agent must always give a human-readable `alasan_agen` (reason) for every action.

**Code quality**
- TypeScript strict mode. No `any` unless commented with a reason.
- Server Components by default; add `"use client"` only when needed.
- Keep functions small and files focused. Prefer simple, readable code over clever code.
- Do not add dependencies without a clear reason; mention it in the PR/summary.

## 5. Conventions

- **Language:** code, comments, commit messages, and docs in English. User-facing UI text in
  **Indonesian**.
- **DB enum values are Indonesian** (e.g. `rendah`, `tinggi`, `menunggu_persetujuan`). Keep them
  exactly as in `db/schema.sql`.
- **File naming:** `kebab-case` for files, `PascalCase` for React components.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`).
- **Env vars:** documented in `docs/ARCHITECTURE.md`. Never commit `.env*` files.

## 6. Docs index

| File | Purpose |
|---|---|
| `docs/PRD.md` | Product goals, users, requirements, metrics |
| `docs/ARCHITECTURE.md` | Folder structure, data flow, env vars |
| `docs/DATABASE.md` | Tables, relations, RLS rules, storage |
| `docs/AGENT_WORKFLOWS.md` | Tools, risk levels, action lifecycle, workflows |
| `docs/PAGES_AND_FEATURES.md` | Pages, user flows, acceptance criteria |
| `docs/ROADMAP.md` | Build order and task checklist |
| `db/schema.sql` | Source of truth for the database |

## 7. Definition of done (per task)

- Works end to end with real Supabase data (not hardcoded mocks).
- RLS verified: a user cannot read or modify another user's data.
- High-risk paths verified: nothing executes before approval.
- Audit log rows are written.
- UI text is in Indonesian and the layout works on mobile.
- No secrets or sensitive data in logs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->




<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, code comments, or a pixel clone from a reference, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, UI, copy, or code comments: `antislop`: `.agents/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.agents/skills/antislop-human/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.agents/skills/antislop-layoutmobile/SKILL.md`
- Pixel clone or measured design spec: `antislop-pixel`: `.agents/skills/antislop-pixel/SKILL.md`
Before starting UI, web, copy, or code comment work, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice. For a task with no UI, copy, interface, or comment surface, do not load or apply antislop and do not ask the mode question.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->
