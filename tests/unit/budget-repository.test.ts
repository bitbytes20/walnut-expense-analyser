import { describe, it } from 'vitest'

describe('BudgetRepository', () => {
  describe('setBudget (BUDGET-01)', () => {
    it.todo('persists a monthly budget for a category')
    it.todo('upserts when budget already exists for that category/month')
    it.todo('emits an audit event on budget set')
  })

  describe('setAllMonthsBudget (BUDGET-02)', () => {
    it.todo('creates budget rows for all 12 months of a year')
    it.todo('replaces existing rows via INSERT OR REPLACE')
  })

  describe('listBudgets (BUDGET-03)', () => {
    it.todo('returns all categories with budget and actual for a given month')
    it.todo('returns actual_minor as SUM of debit_amount_minor for the month')
    it.todo('includes unbudgeted categories with null amountMinor')
    it.todo('computes Left = effective budget - actual')
  })

  describe('getBudgetHealthSummary (BUDGET-04)', () => {
    it.todo('returns total budgeted and total spent for the month')
    it.todo('returns count and list of over-budget categories with deficit')
    it.todo('returns zero over-budget count when no budgets set')
  })

  describe('clearBudget', () => {
    it.todo('removes budget for a single month')
    it.todo('removes budget for all 12 months when month is omitted')
  })

  describe('toggleRollover (BUDGET-05)', () => {
    it.todo('enables rollover for a category/month')
    it.todo('disables rollover for a category/month')
  })

  describe('rollover calculation (BUDGET-05)', () => {
    it.todo('computes positive rollover from prior month surplus')
    it.todo('computes negative rollover from prior month overspend')
    it.todo('returns zero rollover when prior month has no budget')
    it.todo('does not apply rollover when rollover_enabled is false')
  })
})
