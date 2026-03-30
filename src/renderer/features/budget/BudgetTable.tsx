import type { BudgetRow } from '../../../shared/contracts/budget'
import { BudgetRowComponent } from './BudgetRow'

interface BudgetTableProps {
  rows: BudgetRow[]
  year: number
  month: number
  monthLabel: string
  onRefresh: () => Promise<void>
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
})

export const formatAmount = (minor: number) => currencyFormatter.format(minor / 100)

export const BudgetTable = ({
  rows,
  year,
  month,
  monthLabel,
  onRefresh,
}: BudgetTableProps) => {
  const sortedRows = [...rows].sort((a, b) =>
    a.categoryName.localeCompare(b.categoryName)
  )

  return (
    <div
      role="table"
      style={{
        width: '100%',
        borderCollapse: 'collapse' as const,
        display: 'table',
      }}
    >
      {/* Header */}
      <div
        role="rowgroup"
        style={{ display: 'table-header-group' }}
      >
        <div
          role="row"
          style={{
            display: 'table-row',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <div
            role="columnheader"
            aria-label="Category"
            style={{
              display: 'table-cell',
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              width: '40%',
            }}
          >
            <th scope="col" style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit' }}>
              Category
            </th>
          </div>
          <div
            role="columnheader"
            aria-label="Budget"
            style={{
              display: 'table-cell',
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              width: '20%',
            }}
          >
            <th scope="col" style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit' }}>
              Budget
            </th>
          </div>
          <div
            role="columnheader"
            aria-label="Actual"
            style={{
              display: 'table-cell',
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              width: '20%',
            }}
          >
            <th scope="col" style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit' }}>
              Actual
            </th>
          </div>
          <div
            role="columnheader"
            aria-label="Left"
            style={{
              display: 'table-cell',
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              width: '20%',
            }}
          >
            <th scope="col" style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit' }}>
              Left
            </th>
          </div>
        </div>
      </div>

      {/* Body */}
      <div role="rowgroup" style={{ display: 'table-row-group' }}>
        {sortedRows.map((row) => (
          <BudgetRowComponent
            key={row.categoryId}
            row={row}
            year={year}
            month={month}
            monthLabel={monthLabel}
            onRefresh={onRefresh}
            formatAmount={formatAmount}
          />
        ))}
      </div>
    </div>
  )
}
