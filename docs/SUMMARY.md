# Build summary

A narrative of how this project went from a spreadsheet analysis (`PRD.md`) to
a deployed-ready multi-user dashboard on Cloudflare's free tier.

## Starting point

A single PRD file (`PRD.md`) — an analysis of an Excel workbook tracking
project retainers, incentive percentages, monthly payouts, basic salary, and
sales bounce, across yearly tabs. The PRD recommended Next.js + Postgres,
which was replaced with a Cloudflare-native stack.

## Decisions made

| Question | Choice | Why |
|---|---|---|
| Compute platform | Single Cloudflare Worker | Free tier covers it; one binding for API + assets is simpler than Pages + separate worker |
| API framework | Hono | First-class Workers support, ergonomic |
| Database | D1 | SQLite, free, no other service needed |
| Frontend | React + Vite + Tailwind | PRD-aligned; lean toolchain |
| Charts | Recharts | Already in PRD |
| Auth (v1) | Cloudflare Access + magic link | Free, zero code |
| Auth (v2) | Email + password (PBKDF2) | Switched when multi-user requirement landed; no external email provider needed |
| Data import | Start empty, add via UI | Fastest to a working app |
| Historical years | Read-only after year ends | Prevents accidental edits to closed books |
| Fixed costs | Per-month, per-year | Maximum flexibility |
| First user signup | Open signup | Each user gets their own private portal |

## Commits

1. **`d53f46a`** — Scaffold. Worker + Hono API, React/Vite SPA, D1 with
   projects/monthly_entries/fixed_costs/year_locks tables, Static Assets
   binding, single-user Cloudflare Access gate.

2. **`b43a62d`** — Built out the feature set. Forecast endpoint + tab, three
   Recharts views, fixed-costs modal, per-project monthly overrides,
   CSV export, year locks honored on writes.

3. **`cb90492`** — Multi-user refactor and UI overhaul. Added `users` +
   `sessions` tables; scoped every other table by `user_id`. Replaced
   Cloudflare Access with email/password (PBKDF2-SHA256, opaque session
   cookies). Moved navigation from a top bar to a dark left sidebar
   (Metronic-style), with the top bar holding page title + year selector +
   actions.

4. **`5344e1c`** — Custom types + freelance. New `project_types` table per
   user; dropped the CHECK constraint on `projects.project_type` via the
   SQLite recreate dance. New Settings page to manage types. New
   `freelance_entries` table for ad-hoc gigs; folded into monthly grand
   totals and CSV export. Added Freelance and Settings to the sidebar.

## What works today

- **Auth** — sign up / sign in / sign out / session persistence
- **Data isolation** — every API query filters by `user_id`
- **Projects** — full CRUD with type-driven percentage defaults
- **Custom project types** — add / rename / delete; delete refuses if in use
- **Monthly grid** — incentive × 12 months, with footer rows for freelance,
  salary, sales bounce, grand total
- **Per-project overrides** — click a row in the grid to override retainer
  per month and mark months as billed
- **Fixed costs editor** — per-month salary + sales-bounce with "apply Jan to
  all" shortcuts
- **Freelance** — list grouped by month, add/edit modal, paid/unpaid chips,
  flows into the dashboard grand total
- **Forecast** — annualized income per project, with optional Pending toggle
- **Charts** — monthly grand-total bar, stacked-by-type bar, year-over-year
- **Export** — one-click CSV mirroring the spreadsheet layout
- **Year locks** — past years are read-only

## What's intentionally not built yet

- Password reset / change-password endpoint
- Forgotten-password magic-link flow
- Admin / role-based access (everyone is just a user today)
- XLSX export (CSV only)
- Multi-currency display (data model supports it; UI is GBP-only)
- Editable past years (unlock toggle exists in schema, no UI)
- Email notifications

## Test account

A test account is pre-seeded in the local D1:

| Field    | Value                          |
|----------|--------------------------------|
| Email    | `ezzat.malak@mitchdesigns.com` |
| Password | `Tracker-2026-Mitch`           |

It has one custom type ("Mobile App" at 18%) and one freelance entry
("Logo for Acme", £850, March 2026, paid). This data lives only in
`.wrangler/state/`; deploying to Cloudflare creates a fresh empty production
database.

## Where to go next

See [LOGIC.md](LOGIC.md) for the math and data-model rules, and
[DEV.md](DEV.md) for local-dev / deploy instructions.
