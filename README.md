# Brainy Stars Academic Operating System (BSAOS)

BSAOS is an academic operations interface for Brainy Stars Holistic Montessori in Bengaluru. It brings branch operations, teacher attendance and substitutions, daily academic reporting, teacher coaching, academic progress, parent communication, and leadership review into one responsive React application.

- Live demo: https://bsaos.vercel.app/
- Repository: https://github.com/Faizankhan-cyber/brainy-stars-academic-os

> **Current stage (Pre-production / Phase 5 stabilization):** The deployed application uses fictional demonstration datasets by default (`src/data/baosSampleData.ts`), while Supabase Auth, PostgreSQL workspace persistence (`db/supabase_setup.sql`), and a normalized initial schema (`db/migrations/0001_initial_schema.sql`) are implemented for controlled testing and readiness validation. Do not enter real student, parent, or staff records until Phase 5 sign-off is complete.

## Current architecture

- **Frontend:** React 18, TypeScript, Vite, and Tailwind CSS.
- **State & Demo Data:** `SchoolContext` manages workspace state, backed by fictional branch, teacher, attendance, substitution, and academic records in `src/data/baosSampleData.ts`.
- **Supabase & PostgreSQL Layer:** `src/lib/supabase.ts` integrates Supabase Auth and workspace persistence; `db/supabase_setup.sql` defines an invite-only `authorized_users` allowlist, `bsaos_workspace_state`, and strict Row-Level Security (RLS) policies. `db/migrations/0001_initial_schema.sql` defines the 11-table relational schema.
- **Branch Normalization:** Isolated in `src/lib/branches.ts`; legacy `BNR` normalizes to canonical `JAY` (`JAY`, `HBR`, `KOR`, `HUB`).
- **Security Headers:** Configured in `vercel.json` (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`, `X-Robots-Tag: noindex, nofollow, noarchive`) and validated via `npm run validate:config`.
- **CI/CD & Backups:**
  - `.github/workflows/ci.yml` runs Vitest unit tests (`npm test`), Vercel security header validation (`npm run validate:config`), TypeScript typechecking (`npm run lint`), Vite production build (`npm run build`), and a disposable **PostgreSQL 16** migration smoke test.
  - `.github/workflows/supabase-backup.yml` provides a scheduled daily `pg_dump` backup workflow (gated by `ENABLE_SUPABASE_BACKUP`).

## Modules

- **Operations:** Teacher directory, attendance, timetables, substitutions, daily academic reports, and branch operations.
- **Coaching:** Classroom observations, coaching plans, teacher performance, and the Teacher Training Academy.
- **Academics:** Academic progress, assessments, syllabus tracking, interventions, Grade 9/10 support, and remedial/revision/retention (RRR) sessions.
- **Parents:** PTM tracking, parent communication, and parent concerns.
- **Leadership:** Executive dashboard, branch performance, academic reviews, and action follow-up.
- **Settings:** Current application settings and schema-related interface.

## Substitution rules represented in the demo

1. Grade 1–2 mother teachers are not assigned as substitutes.
2. Grade 3–5 faculty are restricted to Grades 3–5.
3. Grade 6–10 faculty are restricted to Grades 6–10.
4. Candidate priority is subject specialist, approved subject substitute, then general eligible faculty.
5. The evaluator checks absence and whether the candidate is already scheduled in the requested period.

These rules are implemented in the demo evaluator and have unit tests. Production use still requires review of date-specific attendance, branch scope, timetable validity, and institutional exceptions.

## Run locally

```bash
npm install
npm run dev
```

The Vite dev server listens on `http://localhost:3000`.

Validation commands:

```bash
npm test
npm run validate:config
npm run lint
npm run build
```

`npm run lint` runs `tsc --noEmit`; `npm run build` runs the TypeScript compiler and Vite production build.

## Production-readiness blockers

See [docs/PHASE5_READINESS.md](docs/PHASE5_READINESS.md) for the full acceptance checklist. Before importing real school records, the project needs:

- Reviewed PostgreSQL schema and migration execution against the approved production database.
- Verified invite-only authentication, role/branch-level authorization, and disabled public sign-up.
- Durable database-backed persistence across all operational modules, server-side input validation, and audit logging.
- Import mapping, validation, duplicate detection, preview, and rollback for real data.
- Verified backups (`supabase-backup.yml`) and a tested restore procedure.
- End-to-end tests of key workflows and a production smoke test after an approved deployment.
- A confirmed data dictionary, branch mappings, access roles, and data ownership decisions.

## Safety boundaries used during development

- All default app records remain fictional demo data until the owner supplies and approves the real-data transfer process.
- The CI PostgreSQL migration smoke test runs only against a disposable CI database container, never production.
- No live Google Sheets or Drive records are read or modified.
- No paid services, trials, billing, or DNS changes are initiated by CI.
