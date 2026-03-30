# Phase 11: Budgeting Foundations - Context

**Gathered:** 2026-03-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can set monthly spend targets per category and immediately see whether they are on track, over, or under budget for any month. Includes color-coded variance, a dashboard over-budget indicator, and per-category rollover.

**In scope (BUDGET-01 through BUDGET-05):**
- Set monthly spend target per category (BUDGET-01)
- Apply the same target to all 12 months in one step (BUDGET-02)
- Budget vs actual comparison per category per month, color-coded (BUDGET-03)
- Over-budget indicator visible from the dashboard without entering the Budget screen (BUDGET-04)
- Per-category rollover of unspent/overspent amounts into the next month (BUDGET-05)

**Not in scope:** Forecasting, income tracking, savings goals, zero-based budgeting, AI budget commentary (Phase 12), family budget aggregation (Phase 13).

</domain>

<decisions>
## Implementation Decisions

### Navigation

- **D-01:** Budget gets its own top-level sidebar nav item. The `WorkspaceScreen` union type gains a `'budget'` value.
- **D-02:** Keyboard shortcuts shift to accommodate the new entry:
  - Ctrl+6 → Budget (new)
  - Ctrl+7 → Audit (was 6)
  - Ctrl+8 → Settings (was 7)
  - Ctrl+9 → Lock (was 8)

### Budget Screen Layout

- **D-03:** Month navigation uses back/forward arrows with an inline label: `‹ March 2026 ›`. Defaults to the current calendar month on first open.
- **D-04:** All categories appear in the budget table, including income and system categories. Unbudgeted categories show `—` in the Budget column and can have a target set from that row. This gives the user a complete picture of all spending in one view.
- **D-05:** Table columns: **Category** | **Budget** | **Actual** | **Left**. Color coding on the Left column: green (under budget), amber (within 10% of limit), red (over budget). No Left value shown for unbudgeted categories.
- **D-06:** A summary card at the top of the screen shows: total budgeted, total spent, and over-budget count for the selected month.

### Setting and Editing Budget Targets

- **D-07:** Budget targets are edited inline. Clicking the Budget cell for a category opens an inline input. Pressing Enter (or clicking away) confirms the value.
- **D-08:** On confirm, a small popover appears: "Apply ₹X to: [All 12 months] [Just March 2026]". This satisfies BUDGET-02 without a separate workflow. "Just this month" is the safer default behavior; "All 12 months" is the prominent first option to encourage bulk setup.
- **D-09:** Each budgeted row has a `[...]` overflow menu containing:
  - **Rollover: ON / OFF** — toggles BUDGET-05 rollover for that category inline
  - **Set all months** — applies the current saved amount to all 12 months (shortcut for already-saved amounts without re-entering)
  - **Clear budget** — removes the monthly target for the current month (or optionally all months — planner to decide prompt)
- **D-10:** When rollover is enabled for a category, a small rollover icon (↪) appears next to the category name in the row to signal the setting is active at a glance.

### Rollover Visualization (BUDGET-05)

- **D-11:** The Budget column shows the **effective** budget amount after rollover is applied (e.g. base ₹5,000 + ₹800 unspent from prior month = ₹5,800 effective). The rollover icon (↪) is appended to the amount.
- **D-12:** A hover tooltip on the effective budget amount shows the breakdown: `base ₹5,000 + ₹800 rollover`. This keeps the table visually clean while preserving transparency.
- **D-13:** Rollover calculation: at the start of a new month, if rollover is enabled for a category, the (budget − actual) delta from the prior month is added to (or subtracted from) that category's budget for the new month. Negative rollover (overspend) reduces the effective budget.

### Over-Budget Indicators (BUDGET-04)

- **D-14:** A **"Budget Health" card** is added to the Dashboard (home screen). It shows:
  - Total budgeted vs total spent for the current month
  - Count of categories over budget
  - List of over-budget category names with their deficit amount
- **D-15:** No badges are placed on the Budget nav item or in the Categories & Rules screen. The dashboard card is the sole surface for the BUDGET-04 requirement. This keeps indicator visibility centralized and avoids cluttering other screens.
- **D-16:** The Budget Health card links to the Budget screen. Clicking it navigates to Ctrl+6/Budget.

### Claude's Discretion

- Exact color palette for green/amber/red (must harmonize with existing CSS custom properties and both light/dark themes)
- Amber threshold: within what percentage of the budget limit triggers amber vs green (10% suggested)
- Animation or transition on the Budget Health card count
- Whether "Clear budget" in the overflow menu prompts for "this month only" vs "all months" or always clears all months
- Empty state copy when no categories have budgets set yet
- Sort order of categories in the budget table (alphabetical? by actual spend descending? Claude's call)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase Requirements
- `.planning/REQUIREMENTS.md` §Budgeting Foundations — BUDGET-01 through BUDGET-05 (all 5 in scope)

### Navigation and Screen Architecture
- `src/renderer/App.tsx` — `WorkspaceScreen` union type, `handleGlobalShortcut`, and sidebar nav rendering. Phase 11 adds `'budget'` to the union and shifts Ctrl+6-9 shortcuts.

### Prior Phase Context
- `.planning/phases/05-categories-and-rules/05-CONTEXT.md` — Category data model and taxonomy decisions. Budget targets are keyed to category IDs from this foundation.
- `.planning/phases/06-dashboard-analytics/06-CONTEXT.md` — Dashboard card layout and widget patterns. Budget Health card follows the same card composition pattern.
- `.planning/PROJECT.md` §Key Decisions — "Performance: dashboard and transaction filtering feel near-instant on local data." Budget queries must follow the same repository aggregation approach.

### Existing Contracts (to extend, not replace)
- `src/shared/contracts/categories.ts` — Category type definitions. Budget storage will reference `category_id` from this schema.
- `src/main/persistence/schema.ts` — Current schema (no budget tables yet). Phase 11 adds `category_budgets` table via raw SQL `bootstrap()` migration consistent with Phase 9/10 patterns.
- `src/renderer/features/dashboard/DashboardScreen.tsx` — Dashboard widget composition. Budget Health card is a new widget added here.
- `src/main/ipc/categories.ts` — IPC handler patterns. Budget IPC handlers in a new `src/main/ipc/budget.ts` should follow the same handler → repository → full-list-return pattern.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Dashboard card components in `src/renderer/features/dashboard/` — Budget Health card reuses the same card container pattern, summary row layout, and color token conventions already in place.
- `WorkspaceScreen` union type and sidebar nav in `src/renderer/App.tsx` — extend with `'budget'` and add a nav item following the same onClick/setWorkspaceScreen pattern as existing nav items.
- `ensureColumn` / raw SQL `bootstrap()` migration pattern from Phase 9 and 10 — `category_budgets` table creation follows the same approach.
- CSS custom properties for color and typography — no component library; budget UI must use inline style objects with CSS vars consistent with all other screens.

### Established Patterns
- IPC mutation handlers return the full updated dataset after each operation (Phase 5 categories/rules pattern) — budget CRUD handlers return the full budgets list.
- Audit events emitted from the repository layer for significant mutations — setting/clearing a budget target should emit an audit event.
- Inline edit pattern exists in transaction detail drawer — the budget cell edit can follow a similar direct-edit-on-click pattern.

### Integration Points
- `src/renderer/App.tsx` — Add `'budget'` to WorkspaceScreen, insert Budget nav item, shift Ctrl+6-9 shortcut cases.
- `src/renderer/features/dashboard/DashboardScreen.tsx` — Add Budget Health card widget.
- `src/main/persistence/schema.ts` (or `db.ts` bootstrap) — Add `category_budgets` table: `(id, category_id, year, month, amount_minor, rollover_enabled)`.
- New `src/main/ipc/budget.ts` — IPC handlers for budget CRUD.
- New `src/shared/contracts/budget.ts` — Budget type contracts.
- New `src/renderer/features/budget/` — Budget screen feature directory.

</code_context>

<specifics>
## Specific Ideas

- The `‹ March 2026 ›` month navigation at the top of the Budget screen should visually match the date range controls already on the dashboard — consistent navigation chrome.
- The Budget Health card on the dashboard should feel like the other summary cards (Spend by Category, Recurring, etc.) — same card container, same font scale, same action link style.
- The popover on amount confirm ("Apply to all 12 months?") should follow the same small dropdown/popover pattern used elsewhere in the app (e.g. merge preview confirm, archive confirm) rather than a modal — keeps the interaction lightweight.
- The rollover icon (↪) in the row should be subtle — small, muted color, not competing with the color-coded Left column.

</specifics>

<deferred>
## Deferred Ideas

- Zero-based / envelope budgeting ("assign every rupee") — BUDGET-F01 in future requirements
- Income and savings rate tracking — BUDGET-F02
- Historical budget comparison across years — BUDGET-F03
- Goal-based saving targets — BUDGET-F04
- Budget templates / starter budgets — BUDGET-F05
- Family-level budget aggregation across members — Phase 13 (FAMILY-06)
- AI budget health commentary — Phase 12 (AI-02 depends on budget data from this phase)
- Budget-aware categorization rules (e.g. re-route category when over budget) — post-Phase 11

</deferred>

---

*Phase: 11-budgeting-foundations*
*Context gathered: 2026-03-30*
