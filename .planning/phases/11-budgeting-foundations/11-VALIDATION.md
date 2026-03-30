---
phase: 11
slug: budgeting-foundations
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-30
---

# Phase 11 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest (already configured) |
| **Config file** | `vitest.config.ts` (root) |
| **Quick run command** | `npx vitest run tests/unit/budget-repository.test.ts tests/unit/keyboard-shortcuts.test.ts` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/unit/budget-repository.test.ts tests/unit/keyboard-shortcuts.test.ts`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 11-W0-01 | Wave0 | 0 | BUDGET-01..05 | unit stub | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ W0 | ⬜ pending |
| 11-W0-02 | Wave0 | 0 | BUDGET-03 | unit stub | `npx vitest run tests/unit/budget-screen.test.tsx` | ❌ W0 | ⬜ pending |
| 11-01-01 | 01 | 1 | BUDGET-01 | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ W0 | ⬜ pending |
| 11-01-02 | 01 | 1 | BUDGET-02 | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ W0 | ⬜ pending |
| 11-01-03 | 01 | 1 | BUDGET-03 | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ W0 | ⬜ pending |
| 11-01-04 | 01 | 1 | BUDGET-04 | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ W0 | ⬜ pending |
| 11-01-05 | 01 | 1 | BUDGET-05 | unit | `npx vitest run tests/unit/budget-repository.test.ts` | ❌ W0 | ⬜ pending |
| 11-02-01 | 02 | 2 | BUDGET-01,02 | smoke | `npx vitest run tests/unit/budget-screen.test.tsx` | ❌ W0 | ⬜ pending |
| 11-02-02 | 02 | 2 | BUDGET-03 | smoke | `npx vitest run tests/unit/budget-screen.test.tsx` | ❌ W0 | ⬜ pending |
| 11-03-01 | 03 | 2 | Navigation | unit | `npx vitest run tests/unit/keyboard-shortcuts.test.ts` | ✅ (needs update) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/unit/budget-repository.test.ts` — stubs for BUDGET-01, BUDGET-02, BUDGET-03, BUDGET-04, BUDGET-05
- [ ] `tests/unit/budget-screen.test.tsx` — smoke render stub for BudgetScreen component
- [ ] Update `tests/unit/keyboard-shortcuts.test.ts` — add Ctrl+6 → 'budget' shortcut assertion

*Existing Vitest + @testing-library/react infrastructure covers all phase requirements — no new framework install needed.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Color-coded budget indicators (green/amber/red) | BUDGET-02 | Visual styling verification | Open Budget screen, set budgets, verify color coding in month view |
| Over-budget indicator visible without navigating to budget screen | BUDGET-03 | Cross-screen visibility | Navigate to another screen (e.g., dashboard), verify over-budget badge appears |
| Rollover carry-forward shown in UI | BUDGET-05 | Visual UX verification | Set rollover opt-in, advance month, verify carry amount displayed in budget row |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
