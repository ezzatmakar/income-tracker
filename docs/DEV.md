# Local development & deploy

## Prerequisites

- Node 18+ (Wrangler 3 supports 18/20)
- npm
- A Cloudflare account (only required to deploy; local dev works offline)

## Install

```bash
npm install
```

## Local dev

Two terminals — Wrangler serves the API + D1 locally via Miniflare; Vite
serves the SPA and proxies `/api/*` to Wrangler.

```bash
# terminal 1 — API
npx wrangler dev --port 8787

# terminal 2 — SPA
npx vite
# open http://localhost:5173
```

First time only, apply migrations to the local D1:

```bash
npm run d1:migrate:local
```

You can then sign up for an account via the UI; the data lives in
`.wrangler/state/v3/d1/`.

### Reset the local database

```bash
rm -rf .wrangler/state
npm run d1:migrate:local
```

### Typecheck

```bash
npx tsc -b
```

The root `tsconfig.json` references separate configs for the client
(`tsconfig.client.json`) and the worker (`tsconfig.worker.json`), each with
its own `lib` and `types`. The client config includes Vite's types via
`src/client/vite-env.d.ts`.

## Project layout

```
income-tracker/
├── wrangler.jsonc              # Worker config (D1 + Static Assets)
├── migrations/                 # Versioned SQL applied via wrangler d1
│   ├── 0001_init.sql
│   └── 0002_custom_types_freelance.sql
├── src/
│   ├── shared/types.ts         # Types used by both worker and client
│   ├── worker/
│   │   ├── index.ts            # Hono app, route mounts, asset fallback
│   │   ├── auth.ts             # PBKDF2 + session helpers + middleware
│   │   └── routes/             # auth, projects, project-types, entries,
│   │                           # fixed-costs, freelance, summary,
│   │                           # forecast, export, locks
│   └── client/
│       ├── main.tsx
│       ├── App.tsx             # Top-level + nav state
│       ├── pages/              # Login, Settings, Freelance
│       ├── components/         # Sidebar, Topbar, MonthlyGrid, …
│       └── lib/api.ts          # Typed fetch wrapper
```

## Deploy to Cloudflare

One-time setup:

```bash
# 1. Create the remote D1 database (note the returned database_id)
npm run d1:create

# 2. Paste the database_id into wrangler.jsonc:
#    "d1_databases": [{ "database_id": "<paste here>" }]

# 3. Apply migrations to remote D1
npm run d1:migrate
```

Every deploy:

```bash
npm run deploy
# = npm run build && wrangler deploy
```

`npm run build` runs `tsc -b && vite build`, outputting the SPA to
`dist/client/`. `wrangler deploy` ships the worker and uploads the assets.

The first deploy prints your `*.workers.dev` URL — that's the production app.

### Adding a custom domain

In the Cloudflare dashboard, route the desired hostname to the Worker via
**Workers & Pages → income-tracker → Settings → Triggers → Custom Domains**.
No code change required.

### Custom secrets

There are none currently. If you add features that require a key (e.g. an
email provider for password resets), set it with:

```bash
npx wrangler secret put MY_SECRET
```

Access from the worker via `c.env.MY_SECRET`.

## Free-tier headroom

This stack stays comfortably inside Cloudflare's free plan:

- **Workers** — 100,000 requests/day. Single-user usage burns ~50/day.
- **D1** — 5 GB storage, 5M reads/day, 100k writes/day. The whole dataset for
  one user is < 1 MB.
- **Workers Static Assets** — unlimited bandwidth on free tier.
- **No KV / R2 / Queues / Durable Objects** are used, so no other budgets to
  watch.

## Common gotchas

- **Cookie not sent in dev** — Vite proxies API requests to Wrangler. The
  cookie domain is `localhost`, so it works as long as you hit
  `http://localhost:5173`, not `127.0.0.1`.
- **`wrangler dev` fails with "directory does not exist"** — that's the
  `assets.directory` (`./dist/client/`). Run `npm run build` once, or just
  `mkdir -p dist/client && touch dist/client/index.html`.
- **D1 schema change** — every breaking schema change goes in a new
  `migrations/000N_*.sql` file. Don't edit applied migrations.
- **Past-year lock** — historical years are read-only by default. To edit
  2024 data, insert a row into `year_locks` with the year you want to unlock
  is the inverse of the current rule — currently the only way to edit a past
  year is via direct SQL. A user-facing toggle is on the future-work list.
