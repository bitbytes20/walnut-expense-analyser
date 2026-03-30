import { MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { BudgetRow } from '../../../shared/contracts/budget'

interface BudgetRowProps {
  row: BudgetRow
  year: number
  month: number
  monthLabel: string
  onRefresh: () => Promise<void>
  formatAmount: (minor: number) => string
}

const isDarkTheme = () =>
  document.documentElement.getAttribute('data-theme') === 'dark'

const getLeftColor = (left: number, effective: number) => {
  const dark = isDarkTheme()
  const remaining = left / effective
  if (left <= 0) {
    return dark ? '#EF4444' : '#B42318'
  }
  if (remaining <= 0.1) {
    return dark ? '#F59E0B' : '#B45309'
  }
  return dark ? '#22C55E' : '#15803D'
}

const getLeftTitle = (left: number, effective: number, formatAmount: (n: number) => string): string => {
  if (left <= 0) return `Over budget by ${formatAmount(Math.abs(left))}`
  const remaining = left / effective
  if (remaining <= 0.1) return 'Near limit'
  return 'Under budget'
}

export const BudgetRowComponent = ({
  row,
  year,
  month,
  monthLabel,
  onRefresh,
  formatAmount,
}: BudgetRowProps) => {
  const [editing, setEditing] = useState(false)
  const [draftValue, setDraftValue] = useState('')
  const [showApplyPopover, setShowApplyPopover] = useState(false)
  const [pendingAmountMinor, setPendingAmountMinor] = useState<number | null>(null)
  const [showClearPopover, setShowClearPopover] = useState(false)
  const [showOverflowMenu, setShowOverflowMenu] = useState(false)
  const [setAllSuccess, setSetAllSuccess] = useState(false)

  const overflowTriggerRef = useRef<HTMLButtonElement>(null)
  const applyPopoverRef = useRef<HTMLDivElement>(null)
  const clearPopoverRef = useRef<HTMLDivElement>(null)
  const overflowMenuRef = useRef<HTMLDivElement>(null)

  // Outside click handler for apply popover — applies "just this month" as fallback
  useEffect(() => {
    if (!showApplyPopover) return
    const handleMouseDown = (e: MouseEvent) => {
      if (
        applyPopoverRef.current &&
        !applyPopoverRef.current.contains(e.target as Node)
      ) {
        void applyJustThisMonth()
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [showApplyPopover, pendingAmountMinor])

  // Outside click handler for clear popover — dismiss without action
  useEffect(() => {
    if (!showClearPopover) return
    const handleMouseDown = (e: MouseEvent) => {
      if (
        clearPopoverRef.current &&
        !clearPopoverRef.current.contains(e.target as Node)
      ) {
        setShowClearPopover(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [showClearPopover])

  // Outside click handler for overflow menu
  useEffect(() => {
    if (!showOverflowMenu) return
    const handleMouseDown = (e: MouseEvent) => {
      if (
        overflowMenuRef.current &&
        !overflowMenuRef.current.contains(e.target as Node) &&
        overflowTriggerRef.current &&
        !overflowTriggerRef.current.contains(e.target as Node)
      ) {
        setShowOverflowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [showOverflowMenu])

  const startEditing = () => {
    setDraftValue(
      row.amountMinor !== null ? String(Math.round(row.amountMinor / 100)) : ''
    )
    setEditing(true)
  }

  const confirmEdit = () => {
    const parsed = parseFloat(draftValue)
    if (!draftValue || isNaN(parsed) || parsed === 0) {
      setEditing(false)
      setShowClearPopover(true)
    } else if (parsed > 0) {
      const amountMinor = Math.round(parsed * 100)
      setPendingAmountMinor(amountMinor)
      setEditing(false)
      setShowApplyPopover(true)
    }
  }

  const cancelEdit = () => {
    setEditing(false)
    setDraftValue('')
  }

  const applyJustThisMonth = async () => {
    if (pendingAmountMinor === null) return
    setShowApplyPopover(false)
    await window.walnut.setBudget({
      categoryId: row.categoryId,
      year,
      month,
      amountMinor: pendingAmountMinor,
    })
    setPendingAmountMinor(null)
    await onRefresh()
  }

  const applyAllMonths = async () => {
    if (pendingAmountMinor === null) return
    setShowApplyPopover(false)
    await window.walnut.setAllMonthsBudget({
      categoryId: row.categoryId,
      year,
      amountMinor: pendingAmountMinor,
    })
    setPendingAmountMinor(null)
    await onRefresh()
  }

  const clearThisMonth = async () => {
    setShowClearPopover(false)
    await window.walnut.clearBudget({
      categoryId: row.categoryId,
      year,
      month,
    })
    await onRefresh()
  }

  const clearAllMonths = async () => {
    setShowClearPopover(false)
    await window.walnut.clearBudget({
      categoryId: row.categoryId,
      year,
    })
    await onRefresh()
  }

  const toggleRollover = async () => {
    setShowOverflowMenu(false)
    await window.walnut.toggleRollover({
      categoryId: row.categoryId,
      year,
      month,
      rolloverEnabled: !row.rolloverEnabled,
    })
    await onRefresh()
  }

  const setAllMonthsFromMenu = async () => {
    if (row.amountMinor === null) return
    setShowOverflowMenu(false)
    await window.walnut.setAllMonthsBudget({
      categoryId: row.categoryId,
      year,
      amountMinor: row.amountMinor,
    })
    setSetAllSuccess(true)
    setTimeout(() => setSetAllSuccess(false), 3000)
    await onRefresh()
  }

  const openClearFromMenu = () => {
    setShowOverflowMenu(false)
    setShowClearPopover(true)
  }

  const effectiveBudget = row.effectiveAmountMinor
  const left = effectiveBudget !== null ? effectiveBudget - row.actualMinor : null

  const formattedPending =
    pendingAmountMinor !== null ? formatAmount(pendingAmountMinor) : ''

  const rolloverTooltip =
    row.rolloverEnabled && row.rolloverMinor !== null && row.rolloverMinor !== 0
      ? row.rolloverMinor > 0
        ? `Base ${formatAmount(row.amountMinor ?? 0)} + ${formatAmount(row.rolloverMinor)} rollover`
        : `Base ${formatAmount(row.amountMinor ?? 0)} \u2212 ${formatAmount(Math.abs(row.rolloverMinor))} overspend carried forward`
      : undefined

  const budgetCellLabel =
    row.amountMinor === null
      ? `Set budget for ${row.categoryName}`
      : `Edit budget for ${row.categoryName}: ${formatAmount(row.amountMinor)}`

  return (
    <div
      role="row"
      style={{
        display: 'table-row',
        minHeight: '44px',
        borderBottom: '1px solid var(--color-border)',
        position: 'relative',
      }}
    >
      {/* Category cell */}
      <div
        role="rowheader"
        style={{
          display: 'table-cell',
          padding: 'var(--space-sm) var(--space-md)',
          fontSize: 'var(--font-body-size)',
          fontWeight: 400,
          color: 'var(--color-ink)',
          verticalAlign: 'middle',
        }}
      >
        <span>{row.categoryName}</span>
        {row.rolloverEnabled && (
          <span
            aria-label="Rollover enabled"
            style={{
              fontSize: '12px',
              color: 'var(--color-muted)',
              marginLeft: 'var(--space-xs)',
            }}
          >
            &#x21AA;
          </span>
        )}
      </div>

      {/* Budget cell */}
      <div
        style={{
          display: 'table-cell',
          padding: 'var(--space-sm) var(--space-md)',
          verticalAlign: 'middle',
          position: 'relative',
        }}
      >
        {editing ? (
          <input
            type="number"
            min="0"
            step="1"
            value={draftValue}
            onChange={(e) => setDraftValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmEdit()
              if (e.key === 'Escape') cancelEdit()
            }}
            onBlur={confirmEdit}
            autoFocus
            aria-label={`Budget amount for ${row.categoryName}`}
            placeholder="&#8377; amount"
            style={{
              fontSize: 'var(--font-body-size)',
              background: 'var(--color-surface)',
              border: '1px solid var(--color-accent)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-xs) var(--space-sm)',
              width: '100%',
              minHeight: '36px',
              color: 'var(--color-ink)',
              outline: 'none',
            }}
          />
        ) : (
          <div
            role="button"
            tabIndex={0}
            aria-label={budgetCellLabel}
            onClick={startEditing}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') startEditing()
            }}
            title={rolloverTooltip}
            style={{
              cursor: 'pointer',
              fontSize: 'var(--font-body-size)',
              fontWeight: 400,
              color: row.amountMinor !== null ? 'var(--color-ink)' : 'var(--color-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-xs)',
              minHeight: '36px',
            }}
          >
            {row.amountMinor === null ? (
              <span style={{ color: 'var(--color-muted)' }}>&mdash;</span>
            ) : (
              <>
                <span>{formatAmount(effectiveBudget ?? row.amountMinor)}</span>
                {row.rolloverEnabled &&
                  row.rolloverMinor !== null &&
                  row.rolloverMinor !== 0 && (
                    <span
                      style={{
                        fontSize: '12px',
                        color: 'var(--color-muted)',
                      }}
                    >
                      &#x21AA;
                    </span>
                  )}
              </>
            )}
          </div>
        )}

        {/* Apply-to popover */}
        {showApplyPopover && (
          <div
            ref={applyPopoverRef}
            role="dialog"
            aria-modal="true"
            aria-label="Apply budget amount"
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              zIndex: 100,
              background: 'var(--color-surface)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-panel)',
              padding: 'var(--space-md)',
              minWidth: '240px',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') void applyJustThisMonth()
            }}
          >
            <div
              style={{
                fontSize: 'var(--font-label-size)',
                fontWeight: 400,
                color: 'var(--color-ink)',
                marginBottom: 'var(--space-sm)',
              }}
            >
              Apply {formattedPending} to:
            </div>
            <button
              onClick={() => void applyAllMonths()}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                fontSize: 'var(--font-body-size)',
                fontWeight: 400,
                color: 'var(--color-ink)',
                background: 'var(--color-bg)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                minHeight: '36px',
                padding: '0 var(--space-md)',
                marginBottom: 'var(--space-xs)',
                cursor: 'pointer',
              }}
            >
              All 12 months
            </button>
            <button
              onClick={() => void applyJustThisMonth()}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                fontSize: 'var(--font-label-size)',
                fontWeight: 400,
                color: 'var(--color-muted)',
                background: 'none',
                border: 'none',
                minHeight: '36px',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
              }}
            >
              Just {monthLabel}
            </button>
          </div>
        )}

        {/* Clear budget popover */}
        {showClearPopover && (
          <div
            ref={clearPopoverRef}
            role="dialog"
            aria-modal="true"
            aria-label="Clear budget confirmation"
            style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              zIndex: 100,
              background: 'var(--color-surface)',
              borderRadius: 'var(--radius-md)',
              boxShadow: 'var(--shadow-panel)',
              padding: 'var(--space-md)',
              minWidth: '240px',
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setShowClearPopover(false)
            }}
          >
            <div
              style={{
                fontSize: 'var(--font-label-size)',
                fontWeight: 400,
                color: 'var(--color-ink)',
                marginBottom: 'var(--space-sm)',
              }}
            >
              Remove budget for {row.categoryName}?
            </div>
            <button
              onClick={() => void clearThisMonth()}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                fontSize: 'var(--font-body-size)',
                fontWeight: 400,
                color: 'var(--color-ink)',
                background: 'none',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                minHeight: '36px',
                padding: '0 var(--space-md)',
                marginBottom: 'var(--space-xs)',
                cursor: 'pointer',
              }}
            >
              This month only
            </button>
            <button
              onClick={() => void clearAllMonths()}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                fontSize: 'var(--font-label-size)',
                fontWeight: 400,
                color: 'var(--color-destructive)',
                background: 'none',
                border: 'none',
                minHeight: '36px',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
              }}
            >
              All months
            </button>
          </div>
        )}
      </div>

      {/* Actual cell */}
      <div
        style={{
          display: 'table-cell',
          padding: 'var(--space-sm) var(--space-md)',
          fontSize: 'var(--font-body-size)',
          fontWeight: 400,
          color: 'var(--color-ink)',
          verticalAlign: 'middle',
        }}
      >
        {formatAmount(row.actualMinor)}
      </div>

      {/* Left cell */}
      <div
        style={{
          display: 'table-cell',
          padding: 'var(--space-sm) var(--space-md)',
          verticalAlign: 'middle',
        }}
      >
        {left !== null && effectiveBudget !== null && effectiveBudget > 0 ? (
          <span
            style={{
              fontSize: 'var(--font-body-size)',
              fontWeight: 600,
              color: getLeftColor(left, effectiveBudget),
            }}
            title={getLeftTitle(left, effectiveBudget, formatAmount)}
          >
            {left < 0 ? `\u2212${formatAmount(Math.abs(left))}` : formatAmount(left)}
          </span>
        ) : null}

        {/* Overflow menu */}
        {row.amountMinor !== null && (
          <div style={{ position: 'relative', display: 'inline-block', marginLeft: 'var(--space-sm)' }}>
            <button
              ref={overflowTriggerRef}
              onClick={() => setShowOverflowMenu((v) => !v)}
              aria-label={`More options for ${row.categoryName}`}
              aria-haspopup="true"
              aria-expanded={showOverflowMenu}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-muted)',
                cursor: 'pointer',
                minWidth: '32px',
                minHeight: '32px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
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
              <MoreHorizontal size={16} />
            </button>

            {showOverflowMenu && (
              <div
                ref={overflowMenuRef}
                role="menu"
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  zIndex: 101,
                  background: 'var(--color-surface)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-panel)',
                  padding: 'var(--space-sm)',
                  minWidth: '180px',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setShowOverflowMenu(false)
                    overflowTriggerRef.current?.focus()
                  }
                }}
              >
                {/* Rollover toggle */}
                <button
                  role="menuitem"
                  onClick={() => void toggleRollover()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-xs)',
                    width: '100%',
                    textAlign: 'left',
                    fontSize: 'var(--font-label-size)',
                    fontWeight: 400,
                    color: 'var(--color-ink)',
                    background: 'none',
                    border: 'none',
                    minHeight: '32px',
                    padding: '4px 12px',
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  {row.rolloverEnabled ? (
                    <>
                      <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>&#x21AA;</span>
                      <span>Rollover: ON</span>
                    </>
                  ) : (
                    <span>Rollover: OFF</span>
                  )}
                </button>

                {/* Set all months */}
                {row.amountMinor !== null && (
                  <button
                    role="menuitem"
                    onClick={() => void setAllMonthsFromMenu()}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      fontSize: 'var(--font-label-size)',
                      fontWeight: 400,
                      color: 'var(--color-ink)',
                      background: 'none',
                      border: 'none',
                      minHeight: '32px',
                      padding: '4px 12px',
                      cursor: 'pointer',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    Set all months
                  </button>
                )}

                {/* Clear budget */}
                <button
                  role="menuitem"
                  onClick={openClearFromMenu}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    fontSize: 'var(--font-label-size)',
                    fontWeight: 400,
                    color: 'var(--color-muted)',
                    background: 'none',
                    border: 'none',
                    minHeight: '32px',
                    padding: '4px 12px',
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-md)',
                  }}
                  onMouseEnter={(e) => {
                    ;(e.currentTarget as HTMLButtonElement).style.color =
                      'var(--color-destructive)'
                  }}
                  onMouseLeave={(e) => {
                    ;(e.currentTarget as HTMLButtonElement).style.color = 'var(--color-muted)'
                  }}
                >
                  Clear budget
                </button>
              </div>
            )}
          </div>
        )}

        {/* Set all months success message */}
        {setAllSuccess && (
          <div
            style={{
              fontSize: 'var(--font-label-size)',
              fontWeight: 400,
              color: 'var(--color-muted)',
              marginTop: 'var(--space-xs)',
            }}
          >
            Set across all months.
          </div>
        )}
      </div>
    </div>
  )
}
