import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BudgetScreen } from '../../src/renderer/features/budget/BudgetScreen'
import type { BudgetRow } from '../../src/shared/contracts/budget'

const now = new Date()
const currentYear = now.getFullYear()
const currentMonth = now.getMonth() + 1

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const currentMonthName = MONTH_NAMES[currentMonth - 1]

const sampleRows: BudgetRow[] = [
  {
    id: 'budget-1',
    categoryId: 'cat-1',
    categoryName: 'Groceries',
    isIncomeCategory: false,
    year: currentYear,
    month: currentMonth,
    amountMinor: 500000,
    rolloverEnabled: false,
    actualMinor: 300000,
    effectiveAmountMinor: 500000,
    rolloverMinor: null,
  },
  {
    id: 'budget-2',
    categoryId: 'cat-2',
    categoryName: 'Transport',
    isIncomeCategory: false,
    year: currentYear,
    month: currentMonth,
    amountMinor: 200000,
    rolloverEnabled: false,
    actualMinor: 250000,
    effectiveAmountMinor: 200000,
    rolloverMinor: null,
  },
  {
    id: null,
    categoryId: 'cat-3',
    categoryName: 'Utilities',
    isIncomeCategory: false,
    year: currentYear,
    month: currentMonth,
    amountMinor: null,
    rolloverEnabled: false,
    actualMinor: 120000,
    effectiveAmountMinor: null,
    rolloverMinor: null,
  },
]

const mockListBudgets = vi.fn().mockResolvedValue(sampleRows)

beforeEach(() => {
  window.walnut = {
    ...window.walnut,
    listBudgets: mockListBudgets,
  } as typeof window.walnut
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('BudgetScreen', () => {
  it('renders month navigation with current month label', async () => {
    render(<BudgetScreen />)
    await waitFor(() => {
      expect(screen.getByText(new RegExp(`${currentMonthName}\\s+${currentYear}`))).toBeTruthy()
    })
    expect(screen.getByLabelText('Previous month')).toBeTruthy()
    expect(screen.getByLabelText('Next month')).toBeTruthy()
  })

  it('renders BudgetSummaryCard with total budgeted, spent, and over-budget count', async () => {
    render(<BudgetScreen />)
    await waitFor(() => {
      expect(screen.getByText('Budgeted')).toBeTruthy()
    })
    expect(screen.getByText('Spent')).toBeTruthy()
    expect(screen.getByText('Over budget')).toBeTruthy()
  })

  it('renders BudgetTable with Category, Budget, Actual, Left columns', async () => {
    render(<BudgetScreen />)
    await waitFor(() => {
      expect(screen.getByText('Category')).toBeTruthy()
    })
    expect(screen.getByText('Budget')).toBeTruthy()
    expect(screen.getByText('Actual')).toBeTruthy()
    expect(screen.getByText('Left')).toBeTruthy()
  })

  it('calls listBudgets on mount with current year and month', async () => {
    render(<BudgetScreen />)
    await waitFor(() => {
      expect(mockListBudgets).toHaveBeenCalledWith({
        year: currentYear,
        month: currentMonth,
      })
    })
  })
})
