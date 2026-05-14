## Analysis of "Ezzat Malak Incentive" Workbook

### Tabs found
The workbook has 4 tabs: **2024**, **2025**, **2026**, and **Forcast**. All four use the same structural pattern, so they're essentially the same template repeated per year plus a forecast view.

### Data model (per yearly sheet)
Each yearly tab is laid out as a wide matrix:

| Col | Field | Notes |
|---|---|---|
| A | Projet Name | e.g., "Abdel Rahim Koueider", "El Gouna", "Ci Capital" |
| B | Project Type | Tagged values: eCommerce WP, eCommerce Titan, Corporate WP, Corporate Strapi, Custom App |
| C | Percentage % | 10%, 15%, or 20% (tier based on Project Type) |
| D | Retainer | Monthly/contract retainer in GBP (£) |
| E–P | Jan – Dec | Monthly incentive amounts, computed as `=D{row}*C{row}` |

### Summary rows at the bottom (rows 43–46)
- **Total Incentive** – sum of all project incentives in that month (e.g., `=SUM(E2:E42)`)
- **Basic Salary** – flat £40,000 per month
- **Sales Bounce** – bonus/variable row (mostly empty placeholder)
- **Grand Total** – `=SUM(P43:P45)` per month

### Forcast tab
Simplified version showing Project Name, Project Type, Percentage %, Retainer, **Income** (a calculated annual/aggregate figure), and a Grand Total cell of **£105,170**. It looks like a "what-if" / consolidated view.

### Visual conventions (used as ad-hoc status)
- **Yellow highlight** on retainer/percentage = needs attention or newly added
- **Pink/red row** = at risk or churned project
- **Purple row** = pending / signed-but-not-started
- **Green cell** = active billing
- **Blue empty cells** = not yet started in that month
- **Orange** = anomaly / one-off

### Implicit business logic
1. Incentive per project per month = Retainer × Percentage tier
2. Percentage tier is driven by Project Type (eCommerce → 20%, Corporate Strapi/Custom App → 15%, Corporate WP → 10%)
3. Total payout = Σ project incentives + Basic Salary (+ Sales Bounce if any)
4. Forecast = projected annual income across the active portfolio

---

## PRD: Incentive Tracking Dashboard (Sheets → App)

Below is a Product Requirements Document you can copy directly into Notion / Linear / Google Docs.

---

### 1. Overview
**Product name:** Incentive Tracker
**Owner:** Ezzat Malak
**Status:** Draft v1.0
**Replaces:** "Ezzat Malak Incentive" Google Sheet (tabs: 2024, 2025, 2026, Forcast)

**One-liner:** A lightweight internal dashboard that replaces the manual incentive spreadsheet with a structured tool for tracking projects, retainers, monthly incentives, and yearly forecasts.

### 2. Problem statement
The current process tracks project retainers and monthly incentive payouts inside a multi-tab Google Sheet. Each year is a separate sheet with the same columns duplicated, monthly formulas are copy-pasted across 12 columns, status is encoded only in cell color, and there is no clean year-over-year comparison or filtering. This makes the file error-prone, hard to audit, and impossible to roll up across years.

### 3. Goals & non-goals

**Goals**
- Centralize all projects, retainers, and incentive percentages in a single source of truth.
- Auto-calculate monthly incentive (Retainer × %), monthly totals, and grand totals — no manual formulas.
- Provide clear project status (Active / Pending / Paused / Churned) instead of color coding.
- Allow filtering and rollups by year, project type, and status.
- Show year-over-year comparison and a forecast view.

**Non-goals (v1)**
- Multi-user roles / external client access.
- Payment processing or invoicing.
- Time tracking integration.
- Full CRM functionality.

### 4. Target users
- **Primary:** Ezzat (owner) — full read/write, sees totals and forecasts.
- **Secondary (future):** Finance / accountant — read-only export.

### 5. Data model

**Project**
- id (uuid)
- name (string)
- project_type (enum: eCommerce WP, eCommerce Titan, Corporate WP, Corporate Strapi, Custom App)
- incentive_percentage (number; defaults from project_type but editable)
- retainer_amount (number, GBP)
- currency (string, default GBP)
- start_date (date)
- end_date (date, nullable)
- status (enum: Active, Pending, Paused, Churned)
- notes (text, optional)

**MonthlyEntry** (one row per project per month)
- id
- project_id (fk)
- year (int)
- month (int 1–12)
- retainer_override (number, nullable — for months where retainer differed)
- incentive_amount (computed: retainer × percentage)
- is_billed (bool)

**FixedCost** (per month)
- year, month, basic_salary (default 40,000), sales_bounce (default 0)

**Project type → percentage defaults**
- eCommerce WP / eCommerce Titan → 20%
- Custom App / Corporate Strapi → 15%
- Corporate WP → 10%

### 6. Features (v1 scope)

**6.1 Projects table view**
List of all projects with inline columns: Name, Type (color-tagged), %, Retainer, Status, Start, End. Supports search, sort, and filter by type/status/year. Add/edit/archive a project from a side drawer.

**6.2 Monthly incentive grid**
A year-selector at the top (2024 / 2025 / 2026 / …). Below it, a matrix of projects (rows) × months (columns) showing the monthly incentive amount, auto-computed. Empty cells render dimmed when the project wasn't active that month. A footer row shows monthly totals, basic salary, sales bounce, and grand total — mirroring the sheet's rows 43–46.

**6.3 Summary cards (top of dashboard)**
Four KPI cards at the top: Total Annual Incentive, Basic Salary (annual), Sales Bounce (annual), and Grand Total for the selected year. Each card shows a delta vs the previous year.

**6.4 Forecast view**
A consolidated view (replacing the "Forcast" tab) listing each Active/Pending project with its annualized income (retainer × % × active months) and a grand total. Toggles to include/exclude Pending projects.

**6.5 Charts**
A bar chart of monthly grand totals across the selected year and a stacked bar showing contribution by project type. A second chart compares yearly totals 2024 vs 2025 vs 2026.

**6.6 Status & color logic**
Status is a field, not a color. The UI still renders a small colored chip (green = active, amber = pending, grey = paused, red = churned) so it feels familiar, but filtering and reporting rely on the field.

**6.7 Export**
One-click export of the current view to CSV or XLSX for the accountant.

### 7. User flows

**Adding a project:** Click "+ New Project" → fill name, type (auto-fills %), retainer, start date, status → save. The monthly grid populates automatically from the start date forward.

**Closing a project:** Open the project drawer → set status to Churned and end_date → grid stops generating future months automatically.

**Viewing a different year:** Use the year tab/dropdown at the top of the dashboard — all cards, grid, and charts update.

### 8. UX notes
Clean single-page dashboard, sticky header with year selector and KPI cards, scrollable grid below, side drawer for editing. Mobile is read-only in v1. Currency is GBP by default but editable per project to support future expansion. Numbers always formatted with thousands separators and currency symbol.

### 9. Tech notes (suggested, lightweight)
A small web app is sufficient. Suggested stack: Next.js + a Postgres database (Supabase or Neon) for hosted simplicity, Tailwind + shadcn/ui for the UI, and Recharts for the charts. Authentication via a single magic-link login (one user in v1). Initial data is seeded from a one-time CSV import of the current sheet. Estimated build effort: ~1–2 weeks for a single developer.

### 10. Success metrics
- 100% of current sheet data migrated and reconciles with the spreadsheet's grand totals for 2024–2026.
- Time to add a new project drops from minutes (copy-paste columns) to under 30 seconds.
- Zero formula errors after migration.
- Owner stops opening the spreadsheet within 30 days of launch.

### 11. Open questions
- Should "Sales Bounce" be entered per month or computed from a rule?
- Are basic salary and sales bounce shared across years or year-specific?
- Should historical years (2024) be read-only or editable?
- Any need for multi-currency or VAT handling?

### 12. Out of scope / future (v2+)
Multi-user with roles, client-facing report links, automated invoice generation, integration with accounting (Xero/QuickBooks), and mobile write mode.

---

If you'd like, I can also produce a Figma-style wireframe description, the SQL schema, or a ready-to-import CSV template based on this PRD — just say which one.