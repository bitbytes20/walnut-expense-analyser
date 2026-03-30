---
phase: 11-budgeting-foundations
plan: "02"
subsystem: budget-data-layer
tags: [budget, sqlite, ipc, zod, tdd, repository]
dependency_graph:
  requires: [11-01]
  provides: [budget-contracts, budget-repository, budget-ipc, budget-preload-bridge]
  affects: [src/shared/contracts/budget.ts, src/main/persistence/db.ts, src/main/ipc/budget.ts, src/preload/index.ts, src/shared/contracts/app-state.ts, src/renderer/mockWalnutApi.ts]
tech_stack:
  added: [budget Zod schemas, category_budgets SQLite table, budget IPC handlers]
  patterns: [INSERT OR REPLACE upsert, repository method with audit event, subMonths rollover look-back, TDD red-green cycle]
key_files:
  created:
    - src/shared/contracts/budget.ts
    - src/main/ipc/budget.ts
    - tests/unit/budget-repository.test.ts
  modified:
    - src/main/persistence/db.ts
    - src/main/main.ts
    - src/preload/index.ts
    - src/shared/contracts/app-state.ts
    - src/renderer/mockWalnutApi.ts
decisions:
  - INSERT OR REPLACE with COALESCE sub-selects preserves existing id/rollover_enabled/created_at on upsert
  - computeRollover uses subMonths from date-fns for one-month look-back; returns 0 if no prior budget exists
  - listBudgets alphabetical sort order (c.name ASC) for consistency with plan guidance
  - mockWalnutApi pre-existing missing stubs (getAppConfig, setAppConfig, changePin, exportBackup, importBackup, clearTransactions, fullReset) auto-fixed as Rule 2 deviation
metrics:
  duration_minutes: 12
  completed_date: "2026-03-30"
  tasks_completed: 2
  files_changed: 7
---

# Phase 11 Plan 02: Budget Data Layer Summary

Budget data layer built end-to-end: Zod contracts, SQLite schema with rollover, IPC handlers for 6 channels, preload bridge, WalnutApi types, and mock stubs. Renderer can now call `window.walnut.listBudgets()`, `window.walnut.setBudget()`, etc.

## What Was Built

### Task 1: Budget contracts, schema, repository methods, and tests

**src/shared/contracts/budget.ts** — New file. Six Zod schemas and derived TypeScript types:
- `BudgetRowSchema` / `BudgetRow` — the list row returned by listBudgets
- `BudgetHealthSummarySchema` / `BudgetHealthSummary` — health summary with over-budget categories
- `SetBudgetInputSchema`, `SetAllMonthsBudgetInputSchema`, `ClearBudgetInputSchema`, `ToggleRolloverInputSchema` — mutation input types

**src/main/persistence/db.ts** — Added:
- `category_budgets` table in `bootstrap()` with UNIQUE(category_id, year, month) and index
- `setBudget(input)` — upsert with INSERT OR REPLACE, emits `budget.set` audit event, returns `listBudgets`
- `setAllMonthsBudget(input)` — 12-row transaction upsert, emits `budget.set-all-months` audit event
- `listBudgets(year, month)` — JOIN categories + category_budgets + aggregated transactions; calls `computeRollover` when `rollover_enabled=1`
- `computeRollover(categoryId, year, month)` — one-month look-back using `subMonths` from date-fns; returns `priorBudget - priorActual`; returns 0 if no prior budget
- `getBudgetHealthSummary(year, month)` — calls `listBudgets`, computes totals and over-budget categories
- `clearBudget(input)` — single-month or all-months DELETE; emits `budget.clear` audit event
- `toggleRollover(input)` — UPDATE rollover_enabled flag; returns `listBudgets`
- Added `subMonths` to date-fns import block
- Added budget type imports

**tests/unit/budget-repository.test.ts** — New file. 16 passing tests covering:
- setBudget persist, upsert, audit event
- setAllMonthsBudget (12 rows, upsert replace)
- listBudgets actual spend from transactions, month isolation, unbudgeted categories
- getBudgetHealthSummary over-budget detection with deficit amount
- clearBudget single-month and all-months
- toggleRollover flag
- Rollover: positive surplus, negative overspend, no prior budget, rollover disabled

### Task 2: IPC handlers, preload bridge, WalnutApi types, mock stubs

**src/main/ipc/budget.ts** — New file. `registerBudgetIpc()` registers 6 channels:
- `budget:list` — calls `repository.listBudgets(year, month)`
- `budget:set` — validates with `SetBudgetInputSchema.parse`, calls `repository.setBudget`
- `budget:set-all-months` — validates, calls `setAllMonthsBudget`, returns current month list
- `budget:clear` — validates with `ClearBudgetInputSchema.parse`, calls `repository.clearBudget`
- `budget:toggle-rollover` — validates, calls `repository.toggleRollover`
- `budget:get-health-summary` — calls `repository.getBudgetHealthSummary(year, month)`

**src/main/main.ts** — Added `import { registerBudgetIpc }` and `registerBudgetIpc()` call after `registerBackupIpc()`.

**src/preload/index.ts** — Added 6 budget bridge methods via `ipcRenderer.invoke('budget:*', input)`.

**src/shared/contracts/app-state.ts** — Added budget types import and 6 budget methods to `WalnutApi` interface.

**src/renderer/mockWalnutApi.ts** — Added budget type imports and 6 async budget stub methods returning empty arrays/default health summary.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing stubs] Pre-existing mockWalnutApi missing 7 WalnutApi methods**
- **Found during:** Task 2 TypeScript compilation check
- **Issue:** `getAppConfig, setAppConfig, changePin, exportBackup, importBackup, clearTransactions, fullReset` were present in `WalnutApi` interface but completely absent from `createMockWalnutApi()`, causing `MockWalnutApi` type error (TS2322)
- **Fix:** Added the 7 missing stub methods and their TypeScript imports (`AppConfig, BackupResult, RestoreResult, ChangePinInput, ClearTransactionsResult`)
- **Files modified:** `src/renderer/mockWalnutApi.ts`
- **Commit:** fbe5859

**2. [Rule 3 - Blocking issue] better-sqlite3 Node.js module version mismatch**
- **Found during:** Task 1 test run (TDD RED)
- **Issue:** `better_sqlite3.node` compiled against Node MODULE_VERSION 123, runtime requires 127
- **Fix:** `npm rebuild better-sqlite3`
- **Commit:** Not committed (environment fix)

## Known Stubs

None — all budget data flows through real SQLite. Mock stubs intentionally return empty arrays (contract stubs for renderer dev mode, not production data).

## Self-Check

Checked:
- `src/shared/contracts/budget.ts` — exists
- `src/main/ipc/budget.ts` — exists
- `tests/unit/budget-repository.test.ts` — exists
- All 16 tests passing
- TypeScript error count unchanged (54 pre-existing, 54 post)
