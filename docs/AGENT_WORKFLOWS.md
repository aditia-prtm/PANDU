# AGENT WORKFLOWS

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


How the Pandu agent thinks, acts, and asks for approval.

## 1. Principles

1. **Tools, not free text.** The agent acts only by calling defined tools (Vercel AI SDK tool calling).
2. **Every tool has a fixed risk level**, defined in one place: `src/lib/agent/risk.ts`.
3. **High-risk tools never execute directly.** They create a pending `agent_actions` row.
4. **Always explain.** Each action stores `alasan_agen` in plain Indonesian the user can read.
5. **Never invent facts.** If a scholarship requirement is missing or unclear, the agent says so
   instead of guessing. Always show `sumber_url` to the user.
6. **Idempotent and logged.** Executors check status first; every step writes `audit_logs`.

## 2. Tool catalog and risk levels

| Tool | What it does | Risk |
|---|---|---|
| `match_scholarships` | Filters + ranks scholarships for a profile | `rendah` |
| `check_documents` | Reads OCR text, flags unclear/invalid files | `rendah` |
| `build_checklist` | Creates `application_checklist` rows from `syarat.berkas` | `rendah` |
| `draft_essay` | Writes a draft essay (status `draf_agen`) | `rendah` |
| `schedule_reminder` | Inserts rows into `reminders` | `rendah` |
| `send_reminder` | Delivers a due in-app reminder (Telegram optional post-MVP) | `rendah` |
| `mark_scholarship_expired` | Sets status `expired` after deadline | `rendah` |
| `finalize_essay` | Locks the essay as the final version | `tinggi` |
| `finalize_application` | Builds the final submission package, sets `menunggu_persetujuan` | `tinggi` |
| `delete_user_data` | Deletes documents/application data | `tinggi` |

Rule: adding a tool without an entry in `risk.ts` must fail type-check or startup.

## 3. Action lifecycle

```
            ┌──────────── risk = rendah ───────────┐
tool call ──┤                                      ├─► executed (log) 
            └──────────── risk = tinggi ───────────┘
                          │
                          ▼
                    pending (row created)
                          │  Realtime badge + Telegram message
                          ▼
              user decides in Approvals page
                 │                      │
              approved               rejected ─► stop (log)
                 │
                 ▼
        Inngest resumes → execute → executed | failed
```

Implementation notes:
- `createAction({ userId, applicationId, tipe, risk, payload, alasan })` is the only way to
  start an action.
- For `tinggi`, the Inngest function calls
  `step.waitForEvent("wait-approval", { event: "action/decided", match: "data.actionId", timeout: "7d" })`.
- The approval Server Action must verify: action belongs to the user, status is still `pending`.
- On timeout → set `failed` with `error = 'timeout'` and notify the user.
- Executors re-read the action and exit early if status is not `approved`.

## 4. Workflows

### 4.1 Scholarship matching (on profile update or new scholarship)
1. Hard filter by `syarat` (`min_ipk`, `max_semester`, `daerah`) against the profile.
2. Semantic rank with pgvector (`profiles.embedding` vs `scholarships.embedding`).
3. For the top N, the LLM writes a short `alasan_kecocokan` that cites actual profile/requirement values.
4. Store in `applications` (status `draft`) or return as recommendations.
Risk: `rendah`.

### 4.2 Document check and checklist (when user picks a scholarship)
1. `build_checklist` from `syarat.berkas`.
2. Match existing `documents` of the right `jenis` → set `document_id`, `terpenuhi`.
3. `check_documents`: OCR text readable? Name matches profile? Expired? Flag problems.
4. Tell the user which items are missing.
Risk: `rendah`.

### 4.3 Essay drafting
1. `draft_essay` from profile + scholarship description. Save as `essays` row, `draf_agen`.
2. User edits (status → `diedit_user`).
3. When user asks to finalize → `finalize_essay` creates a **pending** action showing the full text.
Risk: draft `rendah`, finalize `tinggi`.

### 4.4 Application finalization (critical)
Preconditions: checklist 100% `terpenuhi`, essay `disetujui`.
1. `finalize_application` creates a **pending** action. Payload = summary of data, files, and essay.
2. Application status → `menunggu_persetujuan`.
3. After approval, the agent builds the package (ZIP/PDF bundle) and shows submission instructions
   + the scholarship's official link.
4. The **user** uploads to the official portal, then clicks "I have submitted" → status `terkirim`.
Risk: `tinggi`.

### 4.5 Deadline reminders
- Daily cron route (protected by `CRON_SECRET`) finds applications whose deadline is within 7/3/1 days and
  not `terkirim`.
- Creates `reminders` (in-app notifications; Telegram optional post-MVP) and marks due reminders `terkirim`.
- Also marks scholarships `expired` when deadline passes and expires `pending` actions older than 7 days.
Risk: `rendah`.

## 5. Prompting guidelines

- System prompt must state: role (scholarship assistant), language (Indonesian to users),
  never fabricate requirements, always cite `sumber_url`, never claim something was submitted.
- Pass structured data (JSON) rather than long free text; validate tool inputs/outputs with Zod.
- For essays: write in the student's voice, keep facts only from the profile, never invent
  achievements. Mark any placeholder clearly (e.g. `[isi pengalaman organisasi]`).
- Keep temperature low for extraction/matching reasons, higher only for essay drafting.

## 6. Failure handling

- Tool error → action `failed` with `error` message, audit log, user-visible notice.
- LLM output fails Zod validation → retry up to 2 times, then fail gracefully.
- Never leave an action stuck: every `pending` has a timeout.
- Notification failure must not block the workflow; log and retry.

## 7. Test scenarios (must pass)

1. Low-risk action runs without approval and is logged.
2. High-risk action stays `pending` and nothing executes.
3. Rejecting an action stops the workflow; nothing executes.
4. Approving twice does not execute twice (idempotency).
5. User A cannot approve user B's action.
6. Timeout marks the action `failed` and notifies the user.