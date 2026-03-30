# Phase 11: Budgeting Foundations — Discussion Log

**Date:** 2026-03-30
**Format:** Single-select and multi-select questions via interactive discuss-phase workflow

---

## Area 1: Budget Screen Placement

**Q:** Where does the Budget screen live in the app navigation?

| Option | Description |
|--------|-------------|
| ✅ **New sidebar nav item** | Budget gets its own top-level entry; Ctrl shortcuts shift to accommodate |
| Tab within Categories & Rules | Co-located with categories since budgets are per-category |
| Sidebar item, no shortcut | New nav item but no keyboard binding |

**Decision:** New sidebar nav item at Ctrl+6. Existing shortcuts shift: Audit→Ctrl+7, Settings→Ctrl+8, Lock→Ctrl+9.

---

## Area 2: Budget Management UX

**Q:** How does the user set and edit monthly budget targets for a category?

| Option | Description |
|--------|-------------|
| ✅ **Inline edit per row** | Click Budget cell, type amount, Enter to confirm |
| Side panel per category | Matches rule editor pattern; opens a right-side panel |

**Decision:** Inline edit. On confirm, popover offers "All 12 months" vs "Just [Month]".

---

## Area 2a: Apply to All Months (follow-up)

**Q:** When editing a budget amount inline, where does 'Apply to all 12 months' appear?

| Option | Description |
|--------|-------------|
| ✅ **Popover on confirm** | After pressing Enter, small popover: "Apply ₹X to: All 12 months / Just this month" |
| Row action button | `[...]` menu → "Set for all months" |

**Decision:** Popover on confirm.

---

## Area 2b: Rollover Toggle (follow-up)

**Q:** Where does the per-category rollover toggle (BUDGET-05) live?

| Option | Description |
|--------|-------------|
| ✅ **Row overflow menu** | `[...]` menu contains: Rollover ON/OFF toggle, Set all months, Clear budget. Rollover icon (↪) visible in row when enabled. |
| Inline column | Dedicated Rollover column always visible |

**Decision:** Row overflow menu with icon indicator when rollover is active.

---

## Area 3: Over-Budget Indicators

**Q:** BUDGET-04 requires over-budget indicators visible without entering the Budget screen. Where should they appear? (multi-select)

| Option | Selected |
|--------|----------|
| ✅ **Dashboard summary card** | Yes — "Budget Health" card on home screen |
| Sidebar badge on Budget nav item | No |
| Category badge in Categories & Rules | No |

**Decision:** Dashboard Budget Health card only.

---

## Area 4: Rollover Visualization

**Q:** How should rollover credit/debt appear in the budget vs actual table?

| Option | Description |
|--------|-------------|
| ✅ **Adjusted budget line** | Budget column shows effective amount (base + rollover) with ↪ icon; hover tooltip shows breakdown |
| Separate rollover column | Explicit Rollover column showing carried amount |

**Decision:** Adjusted budget line with hover breakdown tooltip.

---

## Area 5: Month Navigation (bonus)

**Q:** How does the user navigate between months in the Budget screen?

| Option | Description |
|--------|-------------|
| ✅ **Back/forward arrows + month label** | ‹ March 2026 › — consistent with dashboard date controls |
| Month/year dropdown picker | More flexible but heavier |

**Decision:** ‹ March 2026 › arrow navigation.

---

## Area 6: Category Scope (bonus)

**Q:** Which categories appear in the Budget screen?

| Option | Description |
|--------|-------------|
| ✅ **All categories** | Every category shown; unbudgeted rows show — in Budget column |
| Expense categories only | Income/transfer categories hidden |

**Decision:** All categories shown — complete view of all spending in one place.

---

*Log generated: 2026-03-30*
