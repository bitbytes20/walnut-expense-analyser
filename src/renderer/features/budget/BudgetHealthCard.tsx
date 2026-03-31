import { useEffect, useState } from 'react'
import type { BudgetHealthSummary } from '../../../shared/contracts/budget'

interface BudgetHealthCardProps {
  onNavigateToBudget: () => void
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

export const BudgetHealthCard = ({ onNavigateToBudget }: BudgetHealthCardProps) => {
  const [summary, setSummary] = useState<BudgetHealthSummary | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const now = new Date()
    window.walnut.getBudgetHealthSummary({ year: now.getFullYear(), month: now.getMonth() + 1 })
      .then((data) => {
        setSummary(data)
        setLoaded(true)
      })
      .catch(() => {
        setLoaded(true)
      })
  }, [])

  const overBudgetCount = summary?.overBudgetCount ?? 0
  const overBudgetColor = overBudgetCount > 0 ? getBudgetRedColor() : 'var(--color-muted)'

  const overBudgetLabel =
    overBudgetCount === 0
      ? 'All categories on track'
      : overBudgetCount === 1
        ? '1 category over budget'
        : `${overBudgetCount} categories over budget`

  const visibleOverBudgetCategories = (summary?.overBudgetCategories ?? []).slice(0, 5)
  const extraCount = (summary?.overBudgetCategories.length ?? 0) - 5

  const hasBudgets = summary !== null && summary.totalBudgetedMinor > 0

  return (
    <div
      style={{
        background: 'var(--color-surface)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-lg)',
        boxShadow: 'var(--shadow-panel)',
        opacity: loaded ? 1 : 0,
        transform: loaded ? 'translateY(0)' : 'translateY(8px)',
        transition: 'opacity 200ms ease-out, transform 200ms ease-out',
      }}
    >
      {/* Heading */}
      <div
        style={{
          fontSize: '20px',
          fontWeight: 600,
          color: 'var(--color-ink)',
          marginBottom: 'var(--space-lg)',
        }}
      >
        Budget Health
      </div>

      {!hasBudgets ? (
        /* Empty state */
        <div>
          <p
            style={{
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-ink)',
              margin: '0 0 var(--space-xs)',
            }}
          >
            No budgets set for this month.
          </p>
          <p
            style={{
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              margin: 0,
            }}
          >
            Set targets on the Budget screen to track your spending.
          </p>
        </div>
      ) : (
        <>
          {/* Two-stat row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'stretch',
              gap: 0,
              marginBottom: 'var(--space-lg)',
            }}
          >
            <div style={{ flex: 1, paddingRight: 'var(--space-md)' }}>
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
                {formatAmount(summary?.totalBudgetedMinor ?? 0)}
              </div>
            </div>

            <div
              style={{
                width: '1px',
                background: 'var(--color-border)',
                alignSelf: 'stretch',
              }}
            />

            <div style={{ flex: 1, paddingLeft: 'var(--space-md)' }}>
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
                {formatAmount(summary?.totalSpentMinor ?? 0)}
              </div>
            </div>
          </div>

          {/* Over-budget count */}
          <div
            aria-live="polite"
            style={{
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: overBudgetColor,
              marginBottom: overBudgetCount > 0 ? 'var(--space-sm)' : 'var(--space-lg)',
            }}
          >
            {overBudgetLabel}
          </div>

          {/* Over-budget category list */}
          {overBudgetCount > 0 && (
            <div
              style={{
                marginBottom: 'var(--space-lg)',
              }}
            >
              {visibleOverBudgetCategories.map((cat) => (
                <div
                  key={cat.categoryId}
                  style={{
                    fontSize: '12px',
                    fontWeight: 400,
                    color: 'var(--color-muted)',
                    lineHeight: '1.6',
                  }}
                >
                  {cat.categoryName}&nbsp;&nbsp;&minus;&#8377;{(cat.deficitMinor / 100).toLocaleString('en-IN')}
                </div>
              ))}
              {extraCount > 0 && (
                <button
                  onClick={onNavigateToBudget}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '12px',
                    fontWeight: 400,
                    color: 'var(--color-accent)',
                    cursor: 'pointer',
                    marginTop: 'var(--space-xs)',
                  }}
                >
                  +{extraCount} more
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* Navigation link */}
      <button
        onClick={onNavigateToBudget}
        aria-label="View all budgets on the Budget screen"
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          fontSize: 'var(--font-label-size)',
          fontWeight: 400,
          color: 'var(--color-accent)',
          cursor: 'pointer',
          display: 'block',
          marginTop: hasBudgets ? 0 : 'var(--space-lg)',
        }}
      >
        View all budgets &rarr;
      </button>
    </div>
  )
}
