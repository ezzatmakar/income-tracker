# Business logic

How the app computes numbers, what each field means, and the rules a developer
has to keep in mind when changing the math.

## Data model

All tables are scoped by `user_id` (FK → `users.id`, `ON DELETE CASCADE`). Two
accounts on the same D1 instance can never see each other's data.

| Table | Purpose |
|---|---|
| `users` | Account record + PBKDF2 password hash |
| `sessions` | Opaque 32-byte tokens, 30-day expiry |
| `project_types` | Per-user list of categories (name + default %) |
| `projects` | A retainer/contract; type is free text (validated against `project_types` in app code, not by FK) |
| `monthly_entries` | Per-project, per-month override (retainer override + billed flag) |
| `fixed_costs` | Per-month `basic_salary` + `sales_bounce` |
| `freelance_entries` | Ad-hoc one-off income — year, month, description, amount, paid flag |
| `year_locks` | Explicit lock on a year; absent rows for prior years are also implicitly locked |

### Why no FK from `projects.project_type` to `project_types`
Project type is **stored as the name (text)**, not by id. Renaming a type does
not cascade. This keeps historical projects stable when a user reorganises
their type list. Deletion of a `project_types` row is **refused** if any project
still uses that name (checked in `project-types.ts`).

## Incentive math

For project `p` in month `m` of year `y`:

```
retainer  = entry.retainer_override ?? p.retainer_amount
incentive = retainer * p.incentive_percentage
```

Conditions for the cell to be non-zero:
- `m` falls within `[p.start_date, p.end_date]` (end is nullable / open-ended).
- `p.status` is `Active`, `Paused`, or `Churned` (Pending is excluded from the
  grid because it's not earning yet — but it can be included in the Forecast
  via the "Include Pending" toggle).

## Monthly grand total

```
grand_total[m] = sum(incentive across active projects, m)
               + freelance_total[m]
               + fixed_costs[m].basic_salary  (default 40,000 if no row)
               + fixed_costs[m].sales_bounce  (default 0 if no row)
```

Both `summary` and the CSV export apply this formula identically — they share
the same algorithm but separate code paths. Changing the formula requires
edits to both `routes/summary.ts` and `routes/export.ts`.

## Forecast

For each project (Active by default; Pending if the toggle is on):

```
active_months = count of months in `year` that fall within [start_date, end_date]
income        = retainer * percentage * active_months
```

Paused and Churned projects are excluded entirely. Forecast does **not**
include freelance, basic salary, or sales bounce — it's a pure projection of
recurring retainer income.

## Year locks

A year `Y` is treated as locked if either:
1. A row exists in `year_locks` for `(user_id, Y)`, **or**
2. `Y < currentYear` (auto-lock on past years; explicit `year_locks` row is
   how a user opts back in to editing later — endpoint not yet built in v1).

When locked, write endpoints return HTTP 423 (Locked) and the UI renders a
banner. Reads always succeed.

## Defaults

- New users are seeded with 5 default `project_types` on signup (see
  `DEFAULT_TYPE_SEED` in `src/shared/types.ts`). The 0002 migration also seeds
  these for users created before the table existed.
- New projects auto-fill `incentive_percentage` from the chosen type's
  `default_percentage`, but the project's own percentage is editable and is
  what the math uses.
- Missing `fixed_costs` rows default to `basic_salary = 40,000` and
  `sales_bounce = 0` for that month.

## Auth model

Cookie-based sessions. `requireSession` middleware sits in front of every
`/api/*` route except `/api/auth/*`. It:

1. Reads the `session` cookie.
2. Looks up the token in `sessions`, joining `users`.
3. Rejects with 401 if absent or expired (expired rows are deleted on
   first read).
4. On success, attaches `{ id, email }` to the Hono context so downstream
   handlers can scope every query by `c.get("user").id`.

Passwords are stored as `pbkdf2$<iter>$<salt-hex>$<hash-hex>`. To rotate the
iteration count later, write a new format prefix (e.g. `pbkdf2v2$...`) and
verify both during a transition window.
