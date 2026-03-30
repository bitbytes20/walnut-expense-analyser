import type { BudgetRow } from '../../../shared/contracts/budget'

interface BudgetSummaryCardProps {
  rows: BudgetRow[]
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
})

const formatAmount = (minor: number) => currencyFormatter.format(minor / 100)

const getBudgetRedColor = () => {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
  return isDark ? '#EF4444' : '#B42318'
}

export const BudgetSummaryCard = ({ rows }: BudgetSummaryCardProps) => {
  const totalBudgeted = rows
    .filter((r) => r.effectiveAmountMinor !== null)
    .reduce((sum, r) => sum + (r.effectiveAmountMinor ?? 0), 0)

  const totalSpent = rows
    .filter((r) => r.amountMinor !== null)
    .reduce((sum, r) => sum + r.actualMinor, 0)

  const overBudgetCount = rows.filter(
    (r) => r.effectiveAmountMinor !== null && r.actualMinor > r.effectiveAmountMinor
  ).length

  const overBudgetLabel =
    overBudgetCount === 1 ? '1 category' : `${overBudgetCount} categories`

  const overBudgetColor =
    overBudgetCount > 0 ? getBudgetRedColor() : 'var(--color-muted)'

  return (
    <div
      style={{
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-lg)',
        display: 'flex',
        alignItems: 'stretch',
        gap: 0,
      }}
    >
      {/* Total Budgeted */}
      <div style={{ flex: 1, paddingRight: 'var(--space-lg)' }}>
        <div
          style={{
            fontSize: 'var(--font-label-size)',
            fontWeight: 400,
            color: 'var(--color-muted)',
            marginBottom: 'var(--space-xs)',
          }}
        >
          Budgeted
        </div>
        <div
          style={{
            fontSize: 'var(--font-body-size)',
            fontWeight: 400,
            color: 'var(--color-ink)',
          }}
        >
          {formatAmount(totalBudgeted)}
        </div>
      </div>

      <div
        style={{
          width: '1px',
          background: 'var(--color-border)',
          alignSelf: 'stretch',
        }}
      />

      {/* Total Spent */}
      <div style={{ flex: 1, padding: '0 var(--space-lg)' }}>
        <div
          style={{
            fontSize: 'var(--font-label-size)',
            fontWeight: 400,
            color: 'var(--color-muted)',
            marginBottom: 'var(--space-xs)',
          }}
        >
          Spent
        </div>
        <div
          style={{
            fontSize: 'var(--font-body-size)',
            fontWeight: 400,
            color: 'var(--color-ink)',
          }}
        >
          {formatAmount(totalSpent)}
        </div>
      </div>

      <div
        style={{
          width: '1px',
          background: 'var(--color-border)',
          alignSelf: 'stretch',
        }}
      />

      {/* Over Budget */}
      <div style={{ flex: 1, paddingLeft: 'var(--space-lg)' }}>
        <div
          style={{
            fontSize: 'var(--font-label-size)',
            fontWeight: 400,
            color: 'var(--color-muted)',
            marginBottom: 'var(--space-xs)',
          }}
        >
          Over budget
        </div>
        <div
          style={{
            fontSize: 'var(--font-body-size)',
            fontWeight: 400,
            color: overBudgetColor,
          }}
        >
          {overBudgetLabel}
        </div>
      </div>
    </div>
  )
}
