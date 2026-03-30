import { format } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { BudgetRow } from '../../../shared/contracts/budget'
import { BudgetSummaryCard } from './BudgetSummaryCard'
import { BudgetTable } from './BudgetTable'

interface BudgetScreenProps {
  onNavigate?: (screen: string) => void
}

export const BudgetScreen = ({ onNavigate: _onNavigate }: BudgetScreenProps) => {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [budgetRows, setBudgetRows] = useState<BudgetRow[]>([])
  const [loading, setLoading] = useState(true)

  const isForwardDisabled = selectedYear === currentYear && selectedMonth === currentMonth

  const refreshBudgets = async () => {
    const rows = await window.walnut.listBudgets({ year: selectedYear, month: selectedMonth })
    setBudgetRows(rows)
  }

  useEffect(() => {
    setLoading(true)
    window.walnut
      .listBudgets({ year: selectedYear, month: selectedMonth })
      .then((rows) => {
        setBudgetRows(rows)
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }, [selectedYear, selectedMonth])

  const goToPreviousMonth = () => {
    if (selectedMonth === 1) {
      setSelectedYear((y) => y - 1)
      setSelectedMonth(12)
    } else {
      setSelectedMonth((m) => m - 1)
    }
  }

  const goToNextMonth = () => {
    if (isForwardDisabled) return
    if (selectedMonth === 12) {
      setSelectedYear((y) => y + 1)
      setSelectedMonth(1)
    } else {
      setSelectedMonth((m) => m + 1)
    }
  }

  const monthLabel = format(new Date(selectedYear, selectedMonth - 1), 'MMMM yyyy')

  const allUnbudgeted =
    budgetRows.length > 0 && budgetRows.every((r) => r.amountMinor === null)

  return (
    <div
      style={{
        background: 'var(--color-bg)',
        padding: 'var(--space-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-lg)',
        minHeight: '100%',
      }}
    >
      {/* Month navigation bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'var(--space-sm)',
          height: '40px',
        }}
      >
        <button
          onClick={goToPreviousMonth}
          aria-label="Previous month"
          style={{
            minWidth: '32px',
            minHeight: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'none',
            border: 'none',
            color: 'var(--color-muted)',
            borderRadius: 'var(--radius-md)',
            padding: 0,
          }}
          onMouseEnter={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-ink)'
          }}
          onMouseLeave={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-muted)'
          }}
        >
          <ChevronLeft size={16} />
        </button>

        <span
          aria-live="polite"
          style={{
            fontSize: 'var(--font-body-size)',
            fontWeight: 400,
            color: 'var(--color-ink)',
            minWidth: '120px',
            textAlign: 'center',
          }}
        >
          {monthLabel}
        </span>

        <button
          onClick={goToNextMonth}
          aria-label="Next month"
          aria-disabled={isForwardDisabled ? 'true' : undefined}
          style={{
            minWidth: '32px',
            minHeight: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'none',
            border: 'none',
            color: 'var(--color-muted)',
            borderRadius: 'var(--radius-md)',
            padding: 0,
            opacity: isForwardDisabled ? 0.3 : 1,
            cursor: isForwardDisabled ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={(e) => {
            if (!isForwardDisabled) {
              ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-ink)'
            }
          }}
          onMouseLeave={(e) => {
            ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-muted)'
          }}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Summary card */}
      <BudgetSummaryCard rows={budgetRows} />

      {/* Budget table or empty state */}
      {!loading && allUnbudgeted ? (
        <div
          role="status"
          style={{
            textAlign: 'center',
            padding: 'var(--space-xl)',
            color: 'var(--color-muted)',
          }}
        >
          <p
            style={{
              fontSize: 'var(--font-body-size)',
              fontWeight: 400,
              margin: '0 0 var(--space-xs)',
              color: 'var(--color-ink)',
            }}
          >
            No budgets set yet. Click any row in the Budget column to add a monthly target.
          </p>
          <p
            style={{
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              margin: 0,
              color: 'var(--color-muted)',
            }}
          >
            You can apply the same amount to all 12 months at once.
          </p>
        </div>
      ) : null}

      <BudgetTable
        rows={budgetRows}
        year={selectedYear}
        month={selectedMonth}
        monthLabel={monthLabel}
        onRefresh={refreshBudgets}
      />
    </div>
  )
}
