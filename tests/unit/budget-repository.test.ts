import { describe, expect, it } from 'vitest'
import { WalnutRepository } from '../../src/main/persistence/db'
import type {
  BudgetRow,
  BudgetHealthSummary,
  SetBudgetInput,
  SetAllMonthsBudgetInput,
  ClearBudgetInput,
  ToggleRolloverInput
} from '../../src/shared/contracts/budget'

const createRepository = () => new WalnutRepository(':memory:')

const getSqlite = (repo: WalnutRepository) => (repo as unknown as { sqlite: import('better-sqlite3').Database }).sqlite

const insertCategory = (repo: WalnutRepository, id: string, name: string, isIncome = false) => {
  getSqlite(repo).prepare(
    `INSERT INTO categories (id, name, kind, is_system, is_income_category, is_active, sort_order, created_at, updated_at)
     VALUES (?, ?, 'user', 0, ?, 1, 10, datetime('now'), datetime('now'))`
  ).run(id, name, isIncome ? 1 : 0)
}

const insertTransaction = (
  repo: WalnutRepository,
  id: string,
  categoryId: string,
  dateStr: string,
  debitMinor: number
) => {
  getSqlite(repo).prepare(
    `INSERT INTO imported_transactions
     (id, import_batch_id, source_file_id, transaction_date_raw, transaction_date_sortable,
      raw_narration, cleaned_description, debit_amount_minor, direction, transaction_signature, tags_json, category_id)
     VALUES (?, 'batch-1', 'file-1', ?, ?, 'narration', 'desc', ?, 'debit', ?, '[]', ?)`
  ).run(id, dateStr, dateStr, debitMinor, `sig-${id}`, categoryId)
}

describe('budget repository', () => {
  it('setBudget persists a row and listBudgets returns it', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    const input: SetBudgetInput = { categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 50000 }
    const rows = repo.setBudget(input)

    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row).toBeDefined()
    expect(row!.categoryName).toBe('Food')
    expect(row!.amountMinor).toBe(50000)
    expect(row!.year).toBe(2026)
    expect(row!.month).toBe(3)
  })

  it('setBudget upsert replaces the amount on second call', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 50000 })
    const rows = repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 75000 })

    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row).toBeDefined()
    expect(row!.amountMinor).toBe(75000)
  })

  it('setBudget emits a budget.set audit event', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 50000 })

    const events = getSqlite(repo)
      .prepare("SELECT * FROM audit_events WHERE event_type = 'budget.set'")
      .all() as Array<{ event_type: string }>
    expect(events.length).toBeGreaterThan(0)
  })

  it('setAllMonthsBudget creates 12 rows for all months', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    const input: SetAllMonthsBudgetInput = { categoryId: 'cat-1', year: 2026, amountMinor: 30000 }
    repo.setAllMonthsBudget(input)

    for (let month = 1; month <= 12; month++) {
      const rows = repo.listBudgets(2026, month)
      const row = rows.find((r) => r.categoryId === 'cat-1')
      expect(row).toBeDefined()
      expect(row!.amountMinor).toBe(30000)
    }
  })

  it('setAllMonthsBudget upsert replaces existing rows', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 6, amountMinor: 20000 })
    repo.setAllMonthsBudget({ categoryId: 'cat-1', year: 2026, amountMinor: 35000 })

    const rows = repo.listBudgets(2026, 6)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.amountMinor).toBe(35000)
  })

  it('listBudgets returns actualMinor summed from transactions', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')
    insertTransaction(repo, 'tx-1', 'cat-1', '2026-03-05', 25000)
    insertTransaction(repo, 'tx-2', 'cat-1', '2026-03-15', 25000)
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 80000 })

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.actualMinor).toBe(50000)
  })

  it('listBudgets excludes transactions from other months', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')
    insertTransaction(repo, 'tx-1', 'cat-1', '2026-02-15', 40000) // Feb — should NOT count
    insertTransaction(repo, 'tx-2', 'cat-1', '2026-03-15', 10000) // Mar — should count
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 80000 })

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.actualMinor).toBe(10000)
  })

  it('listBudgets returns amountMinor=null for unbudgeted categories', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.amountMinor).toBeNull()
    expect(row!.rolloverEnabled).toBe(false)
  })

  it('getBudgetHealthSummary returns correct over-budget count and deficit list', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 10000 })
    insertTransaction(repo, 'tx-1', 'cat-1', '2026-03-05', 15000) // over budget by 5000

    const summary: BudgetHealthSummary = repo.getBudgetHealthSummary(2026, 3)
    expect(summary.overBudgetCount).toBe(1)
    expect(summary.overBudgetCategories).toHaveLength(1)
    expect(summary.overBudgetCategories[0].categoryId).toBe('cat-1')
    expect(summary.overBudgetCategories[0].deficitMinor).toBe(5000)
  })

  it('clearBudget removes the budget row for one month', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 50000 })

    const input: ClearBudgetInput = { categoryId: 'cat-1', year: 2026, month: 3 }
    repo.clearBudget(input)

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.amountMinor).toBeNull()
  })

  it('clearBudget without month removes all 12 rows', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')
    repo.setAllMonthsBudget({ categoryId: 'cat-1', year: 2026, amountMinor: 30000 })

    repo.clearBudget({ categoryId: 'cat-1', year: 2026 })

    for (let month = 1; month <= 12; month++) {
      const rows = repo.listBudgets(2026, month)
      const row = rows.find((r) => r.categoryId === 'cat-1')
      expect(row!.amountMinor).toBeNull()
    }
  })

  it('toggleRollover sets rolloverEnabled=true on the row', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 50000 })

    const input: ToggleRolloverInput = { categoryId: 'cat-1', year: 2026, month: 3, rolloverEnabled: true }
    const rows = repo.toggleRollover(input)

    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.rolloverEnabled).toBe(true)
  })

  it('rollover positive: surplus from prior month increases effective budget', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    // Feb budget=10000, Feb actual=7000 => surplus=3000
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 2, amountMinor: 10000 })
    insertTransaction(repo, 'tx-feb', 'cat-1', '2026-02-15', 7000)

    // March budget=10000 with rollover enabled
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 10000 })
    repo.toggleRollover({ categoryId: 'cat-1', year: 2026, month: 3, rolloverEnabled: true })

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.rolloverMinor).toBe(3000)
    expect(row!.effectiveAmountMinor).toBe(13000)
  })

  it('rollover negative: overspend from prior month decreases effective budget', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    // Feb budget=10000, Feb actual=13000 => overspend=3000
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 2, amountMinor: 10000 })
    insertTransaction(repo, 'tx-feb', 'cat-1', '2026-02-15', 13000)

    // March budget=10000 with rollover enabled
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 10000 })
    repo.toggleRollover({ categoryId: 'cat-1', year: 2026, month: 3, rolloverEnabled: true })

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.rolloverMinor).toBe(-3000)
    expect(row!.effectiveAmountMinor).toBe(7000)
  })

  it('rollover no prior budget: rolloverMinor=0, effectiveAmountMinor=base', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    // March budget=10000 with rollover enabled but no February budget
    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 10000 })
    repo.toggleRollover({ categoryId: 'cat-1', year: 2026, month: 3, rolloverEnabled: true })

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.rolloverMinor).toBe(0)
    expect(row!.effectiveAmountMinor).toBe(10000)
  })

  it('rollover disabled: effectiveAmountMinor=base, rolloverMinor=null', () => {
    const repo = createRepository()
    insertCategory(repo, 'cat-1', 'Food')

    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 2, amountMinor: 10000 })
    insertTransaction(repo, 'tx-feb', 'cat-1', '2026-02-15', 7000)

    repo.setBudget({ categoryId: 'cat-1', year: 2026, month: 3, amountMinor: 10000 })
    // rollover NOT enabled (default)

    const rows = repo.listBudgets(2026, 3)
    const row = rows.find((r) => r.categoryId === 'cat-1')
    expect(row!.rolloverEnabled).toBe(false)
    expect(row!.rolloverMinor).toBeNull()
    expect(row!.effectiveAmountMinor).toBe(10000)
  })
})
