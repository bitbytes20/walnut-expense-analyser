# Phase 11: Budgeting Foundations - Research

**Researched:** 2026-03-30
**Domain:** SQLite budget data model, budget vs actual queries, inline cell editing, popover UI, rollover calculation
**Confidence:** HIGH

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Budget gets its own top-level sidebar nav item. The `WorkspaceScreen` union type gains a `'budget'` value.
- **D-02:** Keyboard shortcuts shift: Ctrl+6 → Budget (new), Ctrl+7 → Audit (was 6), Ctrl+8 → Settings (was 7), Ctrl+9 → Lock (was 8).
- **D-03:** Month navigation uses back/forward arrows with inline label `‹ March 2026 ›`. Defaults to current calendar month.
- **D-04:** All categories shown including income and system categories. Unbudgeted categories show `—`.
- **D-05:** Table columns: Category | Budget | Actual | Left. Left column color-coded: green (under), amber (within 10% of limit), red (over). No Left value for unbudgeted rows.
- **D-06:** Summary card at top: total budgeted, total spent, over-budget count for selected month.
- **D-07:** Inline edit — clicking Budget cell opens inline input; Enter or blur confirms.
- **D-08:** On confirm, popover: "Apply ₹X to: [All 12 months] [Just March 2026]". "All 12 months" is the prominent first option.
- **D-09:** Row overflow `[...]` menu: Rollover ON/OFF toggle, Set all months, Clear budget.
- **D-10:** Rollover icon (↪) in row when rollover is enabled.
- **D-11:** Budget column shows effective amount (base + rollover) with ↪ icon.
- **D-12:** Hover tooltip shows breakdown: `base ₹5,000 + ₹800 rollover`.
- **D-13:** Rollover = (budget − actual) delta from prior month added/subtracted from current month's effective budget.
- **D-14:** "Budget Health" card on Dashboard: total budgeted vs spent, count of over-budget categories, list of over-budget names with deficit.
- **D-15:** No badges on Budget nav item or in Categories & Rules screen. Dashboard card is sole BUDGET-04 surface.
- **D-16:** Budget Health card links to Budget screen (Ctrl+6/Budget).

### Claude's Discretion

- Exact color palette for green/amber/red (must harmonize with existing CSS custom properties and both light/dark themes)
- Amber threshold percentage (10% suggested)
- Animation/transition on Budget Health card count
- Whether "Clear budget" prompts for "this month only" vs "all months" or always clears all months
- Empty state copy when no categories have budgets set yet
- Sort order of categories in the budget table

### Deferred Ideas (OUT OF SCOPE)

- Zero-based / envelope budgeting (BUDGET-F01)
- Income and savings rate tracking (BUDGET-F02)
- Historical budget comparison across years (BUDGET-F03)
- Goal-based saving targets (BUDGET-F04)
- Budget templates / starter budgets (BUDGET-F05)
- Family-level budget aggregation (Phase 13, FAMILY-06)
- AI budget health commentary (Phase 12, AI-02)
- Budget-aware categorization rules
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BUDGET-01 | User can set a monthly spend target per category | category_budgets table with (category_id, year, month, amount_minor); IPC: budget:set, budget:list |
| BUDGET-02 | User can apply the same budget amount to all 12 months in one step | IPC: budget:set-all-months; triggered from confirm popover on inline edit |
| BUDGET-03 | Budget vs actual comparison per category per month, color-coded remaining, summary card | SQL: JOIN category_budgets with SUM(debit_amount_minor) GROUP BY category_id WHERE month/year; BudgetScreen renders table |
| BUDGET-04 | In-app over-budget indicator visible from dashboard without entering Budget screen | BudgetHealthCard widget in DashboardScreen; new IPC: budget:get-health-summary |
| BUDGET-05 | Per-category rollover of unspent/overspent amounts into next month's budget | rollover_enabled column on category_budgets; effective budget = base + (prior_budget - prior_actual); hover tooltip breakdown |
</phase_requirements>

---

## Summary

Phase 11 is a **new feature layer** on top of the existing category and transaction infrastructure. No existing tables need to be modified; a new `category_budgets` table is added. The budget calculation itself is a straightforward SQLite GROUP BY query joining the new table with `imported_transactions`, filtered by `year` and `month`. All UI follows established project patterns: inline-edit-on-click (like the transaction detail drawer), overflow menus (like rule rows in CategoryPane), popover confirms (like merge preview), and dashboard cards (like spending breakdown cards).

The most non-trivial work is the rollover calculation (BUDGET-05): it is a recursive month-walk — to know March's effective budget you need February's actual, which requires February's budget, which may itself have a rollover from January. The safe implementation is a repository method that computes effective budget for a given month by looking back at most one prior month (the chain does not need to go further since the planner decided rollover means one month at a time, not a compounding chain). Rollover is only applied when `rollover_enabled = 1` for that category.

The keyboard shortcut renumbering touches the existing `handleGlobalShortcut` function and its test file. Both are well-isolated — the test file covers Ctrl+6 → audit and Ctrl+8 → lock today; those expectations need updating. The `WorkspaceScreen` union type and sidebar nav in `App.tsx` both need the `'budget'` value added. The `WalnutApi` interface in `app-state.ts` needs new budget method signatures, and `preload/index.ts` needs matching `ipcRenderer.invoke` calls.

**Primary recommendation:** Implement in five layers — (1) schema + repository methods, (2) IPC module + preload + WalnutApi types, (3) BudgetScreen feature directory, (4) App.tsx integration (nav + shortcuts), (5) Dashboard Budget Health card — in that sequence. Each layer is independently testable.

---

## Standard Stack

### Core (already in project — no new installs)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| better-sqlite3 | (existing) | SQLite persistence | Already used for all data; budget queries are synchronous aggregations |
| React | (existing) | UI rendering | All screens use React function components with useState/useEffect |
| Zod | (existing) | IPC contract validation | All contracts use Zod schemas; budget contracts follow same pattern |
| Vitest | (existing) | Unit testing | Configured with jsdom + @testing-library/react |
| date-fns | (existing) | Date arithmetic | Already imported in db.ts; use `getYear`, `getMonth`, `subMonths`, `format` |
| lucide-react | (existing) | Icons | Used for all nav icons; Budget screen will need a suitable icon (e.g. `PiggyBank`, `Target`, or `Wallet`) |

### No New Dependencies Required

Phase 11 introduces no new npm dependencies. All required functionality (SQLite, React, Zod, date arithmetic, icons) is already present. The inline-edit, popover, overflow menu, and tooltip patterns will be implemented in raw React with inline CSS following the project's no-library-UI rule.

**Installation:** No new packages.

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── shared/contracts/
│   └── budget.ts                         # NEW — Zod schemas + TS types for budget
├── main/
│   ├── ipc/
│   │   └── budget.ts                     # NEW — registerBudgetIpc()
│   └── persistence/
│       └── db.ts                         # MODIFY — add category_budgets table in bootstrap() + budget repository methods
├── preload/
│   └── index.ts                          # MODIFY — add budget ipcRenderer.invoke calls
├── renderer/
│   ├── App.tsx                           # MODIFY — add 'budget' to WorkspaceScreen, nav, shortcuts
│   ├── mockWalnutApi.ts                  # MODIFY — add budget mock stubs
│   ├── features/
│   │   ├── budget/                       # NEW feature directory
│   │   │   ├── BudgetScreen.tsx          # Top-level screen: month nav + summary card + table
│   │   │   ├── BudgetTable.tsx           # Table: rows per category
│   │   │   ├── BudgetRow.tsx             # Single category row: inline edit + overflow menu
│   │   │   └── BudgetSummaryCard.tsx     # Total budgeted/spent/over-budget count
│   │   └── dashboard/
│   │       └── DashboardScreen.tsx       # MODIFY — add BudgetHealthCard widget
tests/unit/
├── budget-repository.test.ts             # NEW — repository unit tests (WalnutRepository :memory:)
├── keyboard-shortcuts.test.ts            # MODIFY — update for shifted Ctrl+6/7/8/9
└── budget-screen.test.tsx                # NEW — screen render + interaction smoke tests
```

### Pattern 1: Raw SQL bootstrap() Table Creation (HIGH confidence)

**What:** All new tables are created in the `bootstrap()` method of `WalnutRepository` using `this.sqlite.exec(CREATE TABLE IF NOT EXISTS ...)`. Never use Drizzle ORM for new tables after Phase 1 — the project uses raw SQL exclusively for incremental migrations.

**When to use:** Always, for any new SQLite table in this project.

**Example:**
```typescript
// In WalnutRepository.bootstrap(), inside the existing this.sqlite.exec(` ... `) block
// or as a separate exec call after the main block:
this.sqlite.exec(`
  CREATE TABLE IF NOT EXISTS category_budgets (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER NOT NULL,
    amount_minor INTEGER NOT NULL,
    rollover_enabled INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(category_id, year, month)
  );
  CREATE INDEX IF NOT EXISTS idx_category_budgets_category_month
    ON category_budgets(category_id, year, month);
`)
```

**Important:** The `UNIQUE(category_id, year, month)` constraint enables upsert semantics with `INSERT OR REPLACE` when setting a budget. This avoids a separate UPDATE vs INSERT check.

### Pattern 2: IPC Handler → Repository → Full List Return (HIGH confidence)

**What:** Every budget mutation handler calls a repository method and returns the full updated budget list for the selected month/year. The renderer replaces its local state with the returned list — no incremental patch.

**When to use:** All budget CRUD operations.

**Example:**
```typescript
// src/main/ipc/budget.ts
import { ipcMain } from 'electron'
import { SetBudgetInputSchema } from '../../shared/contracts/budget'
import { getWalnutRepository } from '../persistence/db'

export const registerBudgetIpc = () => {
  const repository = getWalnutRepository()

  ipcMain.handle('budget:list', (_event, input: { year: number; month: number }) =>
    repository.listBudgets(input.year, input.month)
  )
  ipcMain.handle('budget:set', (_event, input) => {
    const validated = SetBudgetInputSchema.parse(input)
    return repository.setBudget(validated)
  })
  ipcMain.handle('budget:set-all-months', (_event, input) => {
    const validated = SetAllMonthsBudgetInputSchema.parse(input)
    return repository.setAllMonthsBudget(validated)
  })
  ipcMain.handle('budget:clear', (_event, input) => {
    const validated = ClearBudgetInputSchema.parse(input)
    return repository.clearBudget(validated)
  })
  ipcMain.handle('budget:toggle-rollover', (_event, input) => {
    const validated = ToggleRolloverInputSchema.parse(input)
    return repository.toggleRollover(validated)
  })
  ipcMain.handle('budget:get-health-summary', (_event, input: { year: number; month: number }) =>
    repository.getBudgetHealthSummary(input.year, input.month)
  )
}
```

### Pattern 3: Zod Contract Schema (HIGH confidence)

**What:** All IPC input/output types are Zod schemas in `src/shared/contracts/budget.ts`. Types are inferred from schemas with `z.infer<>`. The `WalnutApi` interface in `app-state.ts` imports these types.

**When to use:** Always. Every new IPC channel needs a corresponding contract.

**Example:**
```typescript
// src/shared/contracts/budget.ts
import { z } from 'zod'

export const BudgetRowSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  categoryName: z.string(),
  categoryPath: z.array(z.string()),
  isIncomeCategory: z.boolean(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  amountMinor: z.number().int().nonnegative().nullable(),  // null = unbudgeted
  rolloverEnabled: z.boolean(),
  actualMinor: z.number().int().nonnegative(),
  effectiveAmountMinor: z.number().int().nonnegative().nullable(), // base + rollover
  rolloverMinor: z.number().int().nullable(),  // the carry amount (positive = surplus, negative = overspend)
})

export const BudgetHealthSummarySchema = z.object({
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  totalBudgetedMinor: z.number().int().nonnegative(),
  totalSpentMinor: z.number().int().nonnegative(),
  overBudgetCount: z.number().int().nonnegative(),
  overBudgetCategories: z.array(z.object({
    categoryId: z.string(),
    categoryName: z.string(),
    deficitMinor: z.number().int().positive()
  }))
})

export const SetBudgetInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  amountMinor: z.number().int().nonnegative()
})

export const SetAllMonthsBudgetInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  amountMinor: z.number().int().nonnegative()
})

export const ClearBudgetInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12).optional()  // omit = clear all months
})

export const ToggleRolloverInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  rolloverEnabled: z.boolean()
})

export type BudgetRow = z.infer<typeof BudgetRowSchema>
export type BudgetHealthSummary = z.infer<typeof BudgetHealthSummarySchema>
export type SetBudgetInput = z.infer<typeof SetBudgetInputSchema>
export type SetAllMonthsBudgetInput = z.infer<typeof SetAllMonthsBudgetInputSchema>
export type ClearBudgetInput = z.infer<typeof ClearBudgetInputSchema>
export type ToggleRolloverInput = z.infer<typeof ToggleRolloverInputSchema>
```

### Pattern 4: Budget vs Actual SQL Query (HIGH confidence)

**What:** The actual spend per category per month is computed by querying `imported_transactions` grouped by `category_id`, filtered by a date range matching the selected month/year. All categories (from the `categories` table) are left-joined against the budget and actual aggregates so every category appears in the result even if it has no transactions or budget.

**When to use:** `listBudgets()` repository method.

**Example:**
```typescript
// Inside WalnutRepository
listBudgets(year: number, month: number): BudgetRow[] {
  // Build date range for the month
  const from = `${year}-${String(month).padStart(2, '0')}-01`
  const toDate = new Date(year, month, 0) // last day
  const to = format(toDate, 'yyyy-MM-dd')

  const rows = this.sqlite.prepare(`
    SELECT
      c.id AS category_id,
      c.name AS category_name,
      c.is_income_category,
      cb.id AS budget_id,
      cb.amount_minor,
      cb.rollover_enabled,
      COALESCE(SUM(t.debit_amount_minor), 0) AS actual_minor
    FROM categories c
    LEFT JOIN category_budgets cb
      ON cb.category_id = c.id AND cb.year = ? AND cb.month = ?
    LEFT JOIN imported_transactions t
      ON t.category_id = c.id
      AND t.transaction_date_sortable >= ?
      AND t.transaction_date_sortable <= ?
    WHERE c.is_archived = 0
    GROUP BY c.id
    ORDER BY c.sort_order ASC, c.name ASC
  `).all(year, month, from, to) as Array<{...}>

  // For rollover-enabled rows, compute effective amount (see Pattern 5)
  return rows.map(row => this.computeEffectiveBudget(row, year, month))
}
```

**Note:** The query uses `transaction_date_sortable` (format `YYYY-MM-DD`) which is already the indexed date column in `imported_transactions`. This keeps the query fast even with large transaction volumes.

### Pattern 5: Rollover Calculation (HIGH confidence)

**What:** Rollover is computed at query time in the repository, not stored. When `rollover_enabled = 1` for a category in the target month, the repository looks up the prior month's budget and actual to compute the carry-over delta.

**When to use:** Inside `listBudgets()` for each rollover-enabled row.

**Example:**
```typescript
private computeRollover(categoryId: string, year: number, month: number): number {
  // Get prior month
  const priorDate = subMonths(new Date(year, month - 1, 1), 1)
  const priorYear = priorDate.getFullYear()
  const priorMonth = priorDate.getMonth() + 1

  const priorBudget = this.sqlite.prepare(
    `SELECT amount_minor FROM category_budgets
     WHERE category_id = ? AND year = ? AND month = ?`
  ).get(categoryId, priorYear, priorMonth) as { amount_minor: number } | undefined

  if (!priorBudget) return 0

  const priorFrom = `${priorYear}-${String(priorMonth).padStart(2, '0')}-01`
  const priorToDate = new Date(priorYear, priorMonth, 0)
  const priorTo = format(priorToDate, 'yyyy-MM-dd')

  const priorActual = this.sqlite.prepare(
    `SELECT COALESCE(SUM(debit_amount_minor), 0) AS actual
     FROM imported_transactions
     WHERE category_id = ? AND transaction_date_sortable >= ? AND transaction_date_sortable <= ?`
  ).get(categoryId, priorFrom, priorTo) as { actual: number }

  return priorBudget.amount_minor - priorActual.actual  // positive = surplus, negative = overspend
}
```

**Important:** Rollover is ONE month look-back only. It does not chain recursively across multiple months. This is consistent with D-13 and avoids cascading complexity.

### Pattern 6: Inline Cell Edit (HIGH confidence)

**What:** Click a budget cell → show an `<input type="number">` replacing the display value. On Enter or blur, call the confirm handler. The confirm handler shows a small popover with two options: "All 12 months" and "Just [Month YYYY]". The popover disappears after selection or a click outside.

**When to use:** BudgetRow.tsx Budget cell editing.

**Key implementation notes:**
- Use controlled input with local state in BudgetRow: `const [editing, setEditing] = useState(false)` and `const [draftValue, setDraftValue] = useState('')`
- On blur, if the value is unchanged, cancel without showing the popover
- The popover is a small absolutely-positioned `<div>` relative to the cell — not a modal. Use `position: absolute` on a wrapper with `position: relative`.
- Close popover on outside click using a `useEffect` that adds/removes a `mousedown` listener on `document`
- The inline-input should auto-focus: `<input autoFocus ... />`

### Pattern 7: Dashboard Card Composition (HIGH confidence)

**What:** New cards added to `DashboardScreen.tsx` follow the same card container pattern already used by spending breakdown, recurring, and other cards. Inline `style` objects with CSS vars. No external component library.

**When to use:** BudgetHealthCard in DashboardScreen.

**Key structural reference:**
- Look at the existing summary card render in DashboardScreen.tsx — it uses a `<section>` or `<div>` with `style={styles.card}` that defines background, border-radius, padding, and box-shadow via CSS vars.
- The Budget Health card gets the same container, a title row, total budgeted/spent row, an over-budget count, and a scrollable list of over-budget category names.
- The card has a "View Budget" link button that calls `onOpenBudget()` prop (which navigates to `setWorkspaceScreen('budget')`).

### Pattern 8: App.tsx WorkspaceScreen Extension (HIGH confidence)

**What:** Adding `'budget'` to `WorkspaceScreen` union, shifting the `handleGlobalShortcut` switch cases, adding a nav button to the sidebar, updating the eyebrow text, and adding a conditional render in the main content area.

**When to use:** Extending the navigation system.

**All changes in App.tsx:**
1. `type WorkspaceScreen = ... | 'budget'` — add `'budget'` to union
2. `handleGlobalShortcut` switch: `case '6'` → `'budget'`; `case '7'` → `'audit'`; `case '8'` → `'settings'`; `case '9'` → `lockApp()`
3. Sidebar: insert Budget nav button after Categories & Rules (Ctrl+5), before Audit
4. Audit and Settings buttons shift their `title` attributes to Ctrl+7 and Ctrl+8
5. Eyebrow text: add `workspaceScreen === 'budget' ? 'Set monthly spend targets and track budget health'` to the ternary chain
6. Content area: add `workspaceScreen === 'budget' ? <BudgetScreen onOpenBudget={() => {}} /> :` to the conditional render

### Anti-Patterns to Avoid

- **Storing rollover amounts in the DB:** Rollover is computed at read time from prior month's budget and actual. Do not add a `rollover_carry_minor` column — it would go stale whenever prior transactions are updated.
- **Using Drizzle ORM for the new table:** All Phase 9/10 tables use raw SQL in bootstrap(). The Drizzle schema.ts file exists but is not updated for new tables in v2.0 — stay consistent with Phase 9/10 approach.
- **Per-row IPC calls on month switch:** Fetch all categories with their budget and actual in one `budget:list` call. Do not call IPC per category row.
- **Putting the confirm popover in a modal:** D-08 specifies a small inline popover, not a modal. Popovers preserve spatial context and avoid focus trapping.
- **Using `transaction_date_raw` for date filtering:** Always use `transaction_date_sortable` (`YYYY-MM-DD` format) for date range filtering — it's indexed and reliable. `transaction_date_raw` is the human-readable raw string from the bank statement.
- **Forgetting `debit_amount_minor` vs `credit_amount_minor`:** Budget compares against spend (debit). Income categories will have `credit_amount_minor`. For the budget table, `actual_minor` should always be `SUM(debit_amount_minor)` — this is correct for expense categories. For income categories shown in the table, `actual_minor` will be 0 (they have no debits), which is acceptable since income categories are shown but budgeting them is unusual.
- **Modifying `handleGlobalShortcut` without updating its test:** The test in `tests/unit/keyboard-shortcuts.test.ts` has explicit assertions for Ctrl+6 → `'audit'`, Ctrl+7 → `'settings'`, Ctrl+8 → `lockApp`. All three assertions need updating to reflect the new mapping.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date arithmetic for prior month | Custom month subtraction | `subMonths()` from date-fns (already imported in db.ts) | Edge cases: Jan → Dec of prior year, month-end boundaries |
| Month date range computation | Manual string padding | `startOfMonth` / `endOfMonth` from date-fns + `format(date, 'yyyy-MM-dd')` | Handles leap years, month lengths |
| Upsert for budget row | INSERT + check-then-UPDATE | `INSERT OR REPLACE INTO category_budgets` with UNIQUE constraint | SQLite UNIQUE + INSERT OR REPLACE is atomic, no race condition |
| Currency formatting | Custom formatter | `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` — already in DashboardScreen.tsx; extract to a shared util or replicate the pattern | Handles ₹ symbol, Indian grouping (lakhs), decimal precision |
| Outside-click detection for popover | Raw DOM listener setup | Reuse the `useEffect` + `mousedown` on `document` pattern (same as other popovers/dropdowns in the codebase) | Consistent behavior, proper cleanup in useEffect return |

**Key insight:** The budget table + actual join is 10-20 lines of SQL that runs synchronously on local data. There is no need for a caching layer, React Query, or state management library — the existing `useState` + `useEffect` + `window.walnut.*` pattern is sufficient.

---

## Common Pitfalls

### Pitfall 1: Rollover Creates Stale Data When Prior Transactions Change
**What goes wrong:** If a user re-categorizes a prior-month transaction, the rollover carry displayed in the current month is now wrong — but if carry was stored in DB, it won't update.
**Why it happens:** Budget carry is a derived value, not a source of truth.
**How to avoid:** NEVER store rollover carry in the database. Always compute it at read time from `category_budgets` + `imported_transactions` for the prior month.
**Warning signs:** Any PR that adds a `rollover_carry_minor` column to `category_budgets` should be rejected.

### Pitfall 2: Keyboard Shortcut Test Failures
**What goes wrong:** After shifting Ctrl+6-9, the existing `keyboard-shortcuts.test.ts` test file will fail immediately because it has explicit `expect(actions.setWorkspaceScreen).toHaveBeenCalledWith('audit')` for Ctrl+6.
**Why it happens:** The test reflects the OLD mapping.
**How to avoid:** Update `keyboard-shortcuts.test.ts` in the same plan/wave that modifies `handleGlobalShortcut` in `App.tsx`. Never ship an App.tsx change without updating its test.
**Warning signs:** `vitest run` failing on `keyboard-shortcuts.test.ts` after the navigation changes.

### Pitfall 3: Missing `window.walnut.*` Stubs in mockWalnutApi.ts
**What goes wrong:** `DashboardScreen.tsx` guards with `typeof window.walnut.getDashboardSnapshot === 'function'`. If budget methods are added to `WalnutApi` but not stubbed in `mockWalnutApi.ts`, dev/test environments throw TypeScript compile errors.
**Why it happens:** `mockWalnutApi.ts` must implement the full `WalnutApi` interface — TypeScript will complain if any method is missing.
**How to avoid:** For every new method added to `WalnutApi`, add a corresponding stub in `mockWalnutApi.ts`. Stubs can return `Promise.resolve([])` or a sensible empty value.
**Warning signs:** TypeScript build errors referencing `WalnutApi` missing properties.

### Pitfall 4: WalnutApi Update Chain Has Four Files
**What goes wrong:** Adding a new IPC channel requires updates in four places. Missing any one breaks the full stack.
**Why it happens:** The Electron IPC contract spans: `contracts/budget.ts` (types) → `ipc/budget.ts` (handler) → `preload/index.ts` (bridge) → `contracts/app-state.ts` WalnutApi interface (type declaration) → `mockWalnutApi.ts` (test stub). Plus `main.ts` needs `registerBudgetIpc()`.
**How to avoid:** Implement all five in the same atomic plan wave.
**Chain:**
1. `src/shared/contracts/budget.ts` — Zod schemas + types
2. `src/main/ipc/budget.ts` — `registerBudgetIpc()`
3. `src/preload/index.ts` — `ipcRenderer.invoke` calls
4. `src/shared/contracts/app-state.ts` — add budget methods to `WalnutApi`
5. `src/renderer/mockWalnutApi.ts` — stubs
6. `src/main/main.ts` — `registerBudgetIpc()` call

### Pitfall 5: `transaction_date_sortable` May Be Null
**What goes wrong:** Some older imported transactions may have a null `transaction_date_sortable` (it was added via `ensureColumn` as a nullable TEXT column). Including `WHERE transaction_date_sortable >= ?` will silently exclude null rows, which is actually the correct behavior for budget — we don't want to attribute undated transactions to a month. But a query using `BETWEEN` or `<= ?` with null values may behave unexpectedly.
**Why it happens:** SQLite null comparison semantics: `NULL >= 'date'` evaluates to NULL (falsy), so nulls are excluded. This is desired here.
**How to avoid:** Use `>= ? AND <= ?` rather than `BETWEEN` (both are fine for nulls, but >= / <= is more explicit). Document this in the repository method comment.
**Warning signs:** Budget "actual" totals not matching what the ledger shows for a specific month — check if those transactions have null `transaction_date_sortable`.

### Pitfall 6: Popover Z-Index Conflicts
**What goes wrong:** The inline confirm popover renders behind other table rows or the fixed sidebar.
**Why it happens:** CSS stacking context — the popover's parent `<tr>` or `<td>` may have overflow:hidden or a stacking context that clips the popover.
**How to avoid:** Render the popover with a high `zIndex` (e.g. 100), and ensure its parent container has `position: relative; overflow: visible`. If table cell overflow clipping is a problem, consider rendering the popover outside the table using a portal or a fixed-position overlay.
**Warning signs:** Popover appears clipped, partially hidden, or behind other UI elements.

### Pitfall 7: "Set All 12 Months" Upsert Must Handle Existing Rows
**What goes wrong:** If some months already have a different amount set, "Set all 12 months" must replace (not skip) existing rows.
**Why it happens:** INSERT OR IGNORE would skip existing rows. INSERT OR REPLACE is needed.
**How to avoid:** Use `INSERT OR REPLACE INTO category_budgets` — the UNIQUE(category_id, year, month) constraint ensures this behaves as an upsert.
**Warning signs:** After "Set all 12 months", some months still show the old amount.

---

## Code Examples

Verified patterns from the codebase:

### Table Creation in bootstrap() (from db.ts lines 605-611)
```typescript
// Existing pattern — filter_presets table added in Phase 9
`CREATE TABLE IF NOT EXISTS filter_presets (
   id TEXT PRIMARY KEY,
   name TEXT NOT NULL,
   filters_json TEXT NOT NULL,
   created_at TEXT NOT NULL,
   updated_at TEXT NOT NULL
 );`
// Add to the same sqlite.exec block, or as a separate exec after the main block
```

### ensureColumn Pattern (from db.ts lines 669-678)
```typescript
// Used for backward-compatible column additions to existing tables
private ensureColumn(tableName: string, columnName: string, definition: string) {
  const columns = this.sqlite
    .prepare(`PRAGMA table_info(${tableName})`)
    .all() as Array<{ name: string }>
  if (columns.some((column) => column.name === columnName)) return
  this.sqlite.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition};`)
}
// Phase 11 does NOT need ensureColumn — category_budgets is a brand-new table
```

### IPC Handler Pattern (from categories.ts lines 19-28)
```typescript
export const registerCategoriesIpc = () => {
  const repository = getWalnutRepository()
  ipcMain.handle('categories:list', () => repository.listCategories())
  ipcMain.handle('categories:create', (_event, input: CreateCategoryInput) =>
    repository.createCategory(input)
  )
  // ... mutations return full list: repository.createCategory returns CategoryTreeNode[]
}
```

### Preload Bridge Pattern (from preload/index.ts lines 32-35)
```typescript
// All IPC calls follow this exact pattern:
listCategories: () => ipcRenderer.invoke('categories:list'),
createCategory: (input) => ipcRenderer.invoke('categories:create', input),
```

### WalnutApi Declaration Pattern (from app-state.ts lines 214-220)
```typescript
// Mutations return the full updated list (not just the changed item)
listCategories: () => Promise<CategoryTreeNode[]>
createCategory: (input: CreateCategoryInput) => Promise<CategoryTreeNode[]>
```

### Repository Test Pattern (from dashboard-repository.test.ts lines 1-5)
```typescript
import { WalnutRepository } from '../../src/main/persistence/db'
const createRepository = () => new WalnutRepository(':memory:')
// Use ':memory:' for all unit tests — fast, isolated, no teardown needed
```

### Currency Formatting in Renderer (from DashboardScreen.tsx lines 41-52)
```typescript
const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 2
})
const formatAmount = (minor: number) => currencyFormatter.format(minor / 100)
// Amounts are stored in minor units (paise). Divide by 100 before formatting.
```

### Audit Event Emission (from db.ts line 1372 pattern)
```typescript
this.sqlite.prepare(
  'INSERT INTO audit_events (id, timestamp_iso, category, event_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?, ?)'
).run(
  crypto.randomUUID(),
  nowIso(),
  'budget',       // category
  'budget.set',   // event_type
  categoryId,     // entity_id
  JSON.stringify({ year, month, amountMinor })  // metadata
)
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Drizzle ORM migrations | Raw SQL in bootstrap() | Phase 9 onward | New tables use CREATE TABLE IF NOT EXISTS in bootstrap(); Drizzle schema.ts not updated for v2.0 tables |
| Modal dialogs for confirmations | Inline popovers | Phase 5+ (merge preview) | Budget confirm popover follows the same pattern |
| Separate GET/SET endpoints | Mutation returns full list | Phase 5+ | Budget mutations must return `BudgetRow[]` for the selected month |

**Not applicable to this phase:** No deprecated patterns specific to budgeting exist — this is a new feature domain.

---

## Open Questions

1. **Lucide icon for Budget nav item**
   - What we know: lucide-react is already installed; `PiggyBank`, `Target`, `Wallet`, `Banknote`, `ChartBar` are all available
   - What's unclear: Which icon harmonizes best with the existing nav bar icons (LayoutDashboard, FileSpreadsheet, Rows3, History, Tags, ShieldCheck, Settings, LockKeyhole)
   - Recommendation: Use `PiggyBank` or `Target` — both are visually distinct from existing nav icons. Final choice is Claude's discretion per CONTEXT.md.

2. **Sort order for budget table categories**
   - What we know: Categories have `sort_order` + `name` columns; the query can ORDER BY either
   - What's unclear: CONTEXT.md leaves this to Claude's discretion
   - Recommendation: ORDER BY `sort_order ASC, name ASC` matching the existing category list order. This gives users a consistent mental model between the Categories & Rules screen and the Budget screen.

3. **"Clear budget" scope: this month only vs all months**
   - What we know: CONTEXT.md defers this to the planner; the overflow menu item says "Clear budget"
   - What's unclear: Should it clear all months (simple) or prompt (safe)?
   - Recommendation: Show a brief inline confirm within the overflow menu: "Clear [March 2026] only" or "Clear all 12 months" — consistent with the D-08 popover pattern. Defaults to "this month only" since it's the safer, reversible action.

---

## Environment Availability

Step 2.6: SKIPPED — Phase 11 is a pure code/schema change with no external service dependencies. All required runtimes (Node.js, Electron, SQLite via better-sqlite3) are verified present from prior phases.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 2.x + @testing-library/react |
| Config file | `vitest.config.ts` (root) |
| Quick run command | `npx vitest run tests/unit/budget-repository.test.ts tests/unit/keyboard-shortcuts.test.ts` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BUDGET-01 | `setBudget()` persists category budget to DB; `listBudgets()` returns correct row | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ Wave 0 |
| BUDGET-02 | `setAllMonthsBudget()` creates/replaces 12 rows; subsequent `listBudgets()` for any month returns the amount | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ Wave 0 |
| BUDGET-03 | `listBudgets()` joins actual spend; Left = budget - actual; all categories appear | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ Wave 0 |
| BUDGET-04 | `getBudgetHealthSummary()` returns correct over-budget count and category list | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ Wave 0 |
| BUDGET-05 | Rollover carry = prior_budget - prior_actual; negative carry reduces effective budget | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ Wave 0 |
| Navigation | Ctrl+6 → 'budget', Ctrl+7 → 'audit', Ctrl+8 → 'settings', Ctrl+9 → lockApp | unit | `npx vitest run tests/unit/keyboard-shortcuts.test.ts` | ✅ (needs update) |
| BudgetScreen | Budget screen renders with month nav and table | smoke | `npx vitest run tests/unit/budget-screen.test.tsx` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run tests/unit/budget-repository.test.ts tests/unit/keyboard-shortcuts.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/unit/budget-repository.test.ts` — covers BUDGET-01 through BUDGET-05 repository methods
- [ ] `tests/unit/budget-screen.test.tsx` — smoke render tests for BudgetScreen
- [ ] `tests/unit/keyboard-shortcuts.test.ts` — MODIFY existing file to update assertions for shifted Ctrl+6-9 mappings (file exists, assertions need updating)

*(No new framework install needed — Vitest + @testing-library/react already configured.)*

---

## Sources

### Primary (HIGH confidence)
- Direct codebase inspection — `src/main/persistence/db.ts` (bootstrap, ensureColumn, repository patterns)
- Direct codebase inspection — `src/main/ipc/categories.ts`, `src/main/ipc/filter-presets.ts` (IPC handler patterns)
- Direct codebase inspection — `src/preload/index.ts` (bridge pattern)
- Direct codebase inspection — `src/shared/contracts/app-state.ts` WalnutApi (contract declaration pattern)
- Direct codebase inspection — `src/renderer/App.tsx` (WorkspaceScreen union, handleGlobalShortcut, sidebar nav)
- Direct codebase inspection — `src/renderer/features/dashboard/DashboardScreen.tsx` (card composition, currency formatting)
- Direct codebase inspection — `tests/unit/keyboard-shortcuts.test.ts`, `tests/unit/dashboard-repository.test.ts` (test patterns)
- Direct codebase inspection — `src/shared/contracts/categories.ts` (Zod schema patterns, category type shapes)
- Direct codebase inspection — `vitest.config.ts`, `tests/unit/setup.ts` (test infrastructure)

### Secondary (MEDIUM confidence)
- SQLite documentation — `INSERT OR REPLACE` upsert with UNIQUE constraints
- date-fns v3 documentation — `subMonths`, `startOfMonth`, `endOfMonth`, `format` API (date-fns already imported in db.ts)

### Tertiary (LOW confidence)
- None — all claims verified against codebase or official docs.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified directly from codebase; no new dependencies
- Architecture: HIGH — verified from 4+ existing IPC modules and feature directories following identical patterns
- Pitfalls: HIGH — all pitfalls derived from concrete code evidence (existing test file with assertions that will break, ensureColumn pattern, null date_sortable behavior)
- Rollover calculation: HIGH — algorithm is simple month-back lookup; verified against D-13 specification

**Research date:** 2026-03-30
**Valid until:** 2026-04-30 (stable codebase, no external dependencies to drift)
