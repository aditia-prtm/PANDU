# PRD — Pandu (Scholarship Assistant Agent)

| | |
|---|---|
| Product | Pandu |
| Status | Draft v1 (MVP scope) |
| Platform | Web app (mobile-first), Next.js + Supabase |
| Primary language | Indonesian (UI), English (code/docs) |

## 1. Summary

Pandu is a web app where an AI agent helps Indonesian students find, prepare, and track
scholarship applications. The agent handles low-risk work autonomously (matching, document
checks, reminders) and asks for explicit human approval before any critical action
(finalizing an essay or an application).

## 2. Problem

- Students miss scholarships because they learn about them late or do not know the requirements.
- Requirements and documents are scattered; applications get rejected over missing or wrong files.
- Deadlines are easy to forget, and every application repeats the same paperwork.
- Writing a strong essay from scratch is hard and time-consuming.

## 3. Goals and non-goals

**Goals (MVP)**
1. Show each student scholarships they are actually eligible for, with a clear reason.
2. Keep one reusable document vault and tell the student exactly what is missing per scholarship.
3. Help draft essays while keeping the student in control.
4. Send reliable deadline reminders.
5. Demonstrate safe autonomy: low-risk actions run automatically, critical actions need approval.

**Non-goals (MVP)**
- Automatic scraping/discovery of scholarships (admin adds data manually first).
- Submitting directly to external scholarship portals.
- College admission (SNBP/SNBT/mandiri) support.
- A general-purpose chatbot.
- Payments or monetization.

## 4. Target users

| Persona | Description | Needs |
|---|---|---|
| **Student (primary)** | Undergraduate or high-school senior in Indonesia seeking funding | Find fit, avoid missing deadlines, organized paperwork, essay help |
| **Admin** | Project owner / operator | Add and maintain scholarship data, review the audit log |

## 5. Key user stories

**Student**
1. As a student, I create a profile once so Pandu can match me to scholarships.
2. As a student, I upload my documents once and reuse them for every application.
3. As a student, I see recommended scholarships with a match score and an honest reason.
4. As a student, I see a checklist of what I still need for a scholarship.
5. As a student, I get a draft essay I can edit.
6. As a student, I review and approve before anything is finalized.
7. As a student, I get in-app deadline reminders before deadlines.
8. As a student, I can see everything the agent did on my behalf.

**Admin**
9. As an admin, I add, edit, and expire scholarships with structured requirements.
10. As an admin, I view the audit log for troubleshooting.

## 6. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-1 | Email/Google login via Supabase Auth; profile auto-created | P0 |
| FR-2 | Profile form (campus, major, semester, GPA, parent income range, region, achievements) | P0 |
| FR-3 | Document vault: upload, list, delete; private storage; OCR text extraction | P0 |
| FR-4 | Scholarship catalog (list, detail with source link and deadline) | P0 |
| FR-5 | Matching: hard filters from requirements + semantic ranking, with score and reason | P0 |
| FR-6 | Application workspace per scholarship with auto-built checklist | P0 |
| FR-7 | Essay drafting by agent, editable by user, versioned | P0 |
| FR-8 | Approval inbox: pending high-risk actions with full details, approve/reject | P0 |
| FR-9 | Finalization flow ending in a downloadable submission package and user-confirmed "submitted" | P0 |
| FR-10 | In-app deadline reminders (7/3/1 days); Telegram optional post-MVP | P1 |
| FR-11 | Realtime badge/notification when an approval is pending | P1 |
| FR-12 | History page showing agent actions and audit log | P1 |
| FR-13 | Admin CRUD for scholarships | P0 |
| FR-14 | Auto-expire scholarships after deadline | P1 |
| FR-15 | Mascot expressions tied to states (happy, panic, asking approval, proud) | P2 |

## 7. Human-in-the-loop policy (product rule)

| Level | Examples | Behavior |
|---|---|---|
| `rendah` (low) | Match, check documents, build checklist, draft essay, send reminders, expire scholarships | Agent runs automatically; logged |
| `tinggi` (high) | Finalize essay, finalize application, delete user data | Agent creates a pending proposal; runs only after user approval; logged |

The agent must never claim an application was submitted unless the user confirmed it.

## 8. Non-functional requirements

- **Security and privacy:** RLS on all tables; private storage with signed URLs; sensitive
  documents never logged; service-role key server-side only.
- **Reliability:** approval workflows are durable (survive restarts); every pending action has a timeout.
- **Transparency:** every agent action has a human-readable reason and an audit entry.
- **Accuracy:** agent never fabricates requirements; always shows the official source link.
- **Performance:** pages load under 3 s on a mid-range phone over 4G; agent work runs in background jobs.
- **Accessibility and UX:** mobile-first, Indonesian copy, simple and friendly tone.

## 9. Success metrics

| Metric | Target (initial) |
|---|---|
| Profile completion rate | > 70% of signups |
| Users who start ≥ 1 application | > 40% |
| Application checklist completion | > 60% of started applications |
| Approval turnaround (pending → decided) | < 24 h median |
| Reminder delivery success | > 95% |
| Zero incidents of a high-risk action executed without approval | 100% |

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Wrong scholarship info harms users | Admin-curated data, always show source link and last-verified date |
| LLM misreads documents | Show OCR result to user, allow manual correction, never auto-reject |
| Leak of sensitive documents | Private bucket, RLS, signed URLs, no content logging |
| User over-trusts the agent essay | Essay always editable; finalize requires approval; clear placeholders |
| Cannot submit to portals | Reframe "submit" as final package + user confirmation |
| Scope creep | Hold non-goals; Phase 2 only after MVP works end to end |

## 11. Release plan

- **MVP:** P0 features, manual scholarship data, in-app deadline reminders.
- **Phase 2:** agent-based scholarship discovery with admin review queue, Telegram & WhatsApp channels,
  user-submitted scholarship tips.
- **Phase 3:** college-admission support using the same generic "program" model.

## 12. Open questions

1. ~~LLM provider~~ Decided: Groq. Embeddings are skipped in MVP (SQL filters only).
2. Telegram only for MVP, or also email?
3. Should the pilot be limited to one campus first?
4. Is Google login required, or is email/password enough?