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
    <table
      role="table"
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        tableLayout: 'fixed',
      }}
    >
      <thead>
        <tr role="row">
          <th
            scope="col"
            style={{
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              textAlign: 'left',
              width: '40%',
            }}
          >
            Category
          </th>
          <th
            scope="col"
            style={{
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              textAlign: 'left',
              width: '20%',
            }}
          >
            Budget
          </th>
          <th
            scope="col"
            style={{
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              textAlign: 'left',
              width: '20%',
            }}
          >
            Actual
          </th>
          <th
            scope="col"
            style={{
              padding: 'var(--space-xs) var(--space-md)',
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              borderBottom: '1px solid var(--color-border)',
              textAlign: 'left',
              width: '20%',
            }}
          >
            Left
          </th>
        </tr>
      </thead>
      <tbody>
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
      </tbody>
    </table>
  )
}
