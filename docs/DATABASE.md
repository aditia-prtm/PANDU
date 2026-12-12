# DATABASE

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


Source of truth: `db/schema.sql` (copy of `pandu_schema.sql`). This doc explains it.
Platform: Supabase (PostgreSQL) with RLS, pgvector, pg_cron.

## 1. Entity relationships

```
auth.users 1─1 profiles
profiles 1─* documents
profiles 1─* applications *─1 scholarships
applications 1─* application_checklist *─0..1 documents
applications 1─* essays
profiles 1─* agent_actions *─0..1 applications
profiles 1─* reminders *─0..1 applications
profiles 1─* audit_logs
```

## 2. Tables

| Table | Purpose | Key columns |
|---|---|---|
| `profiles` | User profile, extends `auth.users` | `role`, `ipk`, `semester`, `penghasilan_ortu`, `daerah_asal`, `prestasi` (jsonb), `embedding` |
| `documents` | Uploaded files (vault) | `jenis`, `storage_path`, `hasil_ocr`, `status_verifikasi` |
| `scholarships` | Scholarship catalog (admin-managed, manual for now) | `deadline`, `syarat` (jsonb), `status`, `sumber_url`, `embedding` |
| `applications` | One user applying to one scholarship | `skor_kecocokan`, `alasan_kecocokan`, `status` |
| `application_checklist` | Required documents per application | `jenis_berkas`, `document_id`, `terpenuhi` |
| `essays` | Essay drafts and versions | `versi`, `isi`, `status` |
| `agent_actions` | Every agent action (core of human-in-the-loop) | `tipe_aksi`, `risk`, `payload`, `alasan_agen`, `status` |
| `reminders` | Scheduled notifications | `waktu_kirim`, `kanal`, `status` |
| `audit_logs` | Immutable history of who did what | `pelaku`, `aksi`, `detail` |

## 3. Enums (values are Indonesian — keep exactly)

| Enum | Values |
|---|---|
| `user_role` | `user`, `admin` |
| `doc_type` | `ktp`, `kk`, `transkrip`, `ktm`, `sertifikat`, `sktm`, `lainnya` |
| `verify_status` | `belum`, `valid`, `tidak_valid` |
| `scholarship_status` | `pending_review`, `published`, `expired` |
| `application_status` | `draft`, `siap`, `menunggu_persetujuan`, `terkirim`, `diterima`, `ditolak` |
| `essay_status` | `draf_agen`, `diedit_user`, `disetujui` |
| `risk_level` | `rendah`, `tinggi` |
| `action_status` | `pending`, `approved`, `rejected`, `executed`, `failed` |
| `reminder_channel` | `whatsapp`, `telegram`, `email` |
| `reminder_status` | `terjadwal`, `terkirim`, `gagal` |

## 4. `scholarships.syarat` JSON shape

```json
{
  "min_ipk": 3.0,
  "max_semester": 6,
  "daerah": ["Sumsel"],
  "berkas": ["ktp", "kk", "transkrip"]
}
```

All keys are optional. Missing key = no restriction. Validate with a Zod schema before saving.

## 5. Status state machines

**application_status**
`draft` → `siap` (checklist complete + essay approved) → `menunggu_persetujuan` (final action pending)
→ `terkirim` (user confirmed submission) → `diterima` | `ditolak`

**agent_actions.status**
- Low risk: created directly as `executed` (or `failed`).
- High risk: `pending` → `approved` → `executed` | `failed`, or `pending` → `rejected`.
- A `pending` action older than 7 days is marked `failed` with `error = 'timeout'`.

## 6. RLS summary

| Table | Rule |
|---|---|
| `profiles` | Read/update own row. User cannot change own `role`. Admin reads all |
| `documents`, `applications` | Full access to own rows only |
| `application_checklist`, `essays` | Access through ownership of the parent application |
| `scholarships` | Everyone logged in reads `published`; only admin writes |
| `agent_actions` | User reads own; user may update only `pending → approved/rejected`. **No insert policy** (agent only, via service_role) |
| `reminders` | User reads own |
| `audit_logs` | User reads own; admin reads all. No client writes |

Agent code runs with `service_role` and bypasses RLS, so it must always scope queries by `user_id`.

## 7. Storage

- Bucket `documents` is **private**.
- Path format: `{user_id}/{filename}`. Policies check the first folder equals `auth.uid()`.
- Always serve files through short-lived signed URLs.

## 8. Still to add (next migrations)

1. (Post-MVP, skip for now) Function `match_scholarships(query_embedding vector(1536), match_count int)` for semantic
   search with a cosine-distance index (`hnsw` or `ivfflat`) on `scholarships.embedding`.
2. `pg_cron` job to mark scholarships `expired` when `deadline < current_date`.
3. `pg_cron` job to enqueue due reminders (or trigger an Inngest scheduled function instead).
4. Supabase Realtime publication for `agent_actions` so the UI badge updates live.
5. Unique index to prevent duplicate pending actions of the same type per application.