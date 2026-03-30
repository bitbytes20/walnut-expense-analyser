import { z } from 'zod'

export const BudgetRowSchema = z.object({
  id: z.string().nullable(),
  categoryId: z.string(),
  categoryName: z.string(),
  isIncomeCategory: z.boolean(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  amountMinor: z.number().int().nonnegative().nullable(),
  rolloverEnabled: z.boolean(),
  actualMinor: z.number().int().nonnegative(),
  effectiveAmountMinor: z.number().int().nullable(),
  rolloverMinor: z.number().int().nullable(),
})

export const BudgetHealthSummarySchema = z.object({
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  totalBudgetedMinor: z.number().int().nonnegative(),
  totalSpentMinor: z.number().int().nonnegative(),
  overBudgetCount: z.number().int().nonnegative(),
  overBudgetCategories: z.array(z.object({
    categoryId: z.string(),
    categoryName: z.string(),
    deficitMinor: z.number().int().positive(),
  })),
})

export const SetBudgetInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  amountMinor: z.number().int().nonnegative(),
})

export const SetAllMonthsBudgetInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  amountMinor: z.number().int().nonnegative(),
})

export const ClearBudgetInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12).optional(),
})

export const ToggleRolloverInputSchema = z.object({
  categoryId: z.string(),
  year: z.number().int(),
  month: z.number().int().min(1).max(12),
  rolloverEnabled: z.boolean(),
})

export type BudgetRow = z.infer<typeof BudgetRowSchema>
export type BudgetHealthSummary = z.infer<typeof BudgetHealthSummarySchema>
export type SetBudgetInput = z.infer<typeof SetBudgetInputSchema>
export type SetAllMonthsBudgetInput = z.infer<typeof SetAllMonthsBudgetInputSchema>
export type ClearBudgetInput = z.infer<typeof ClearBudgetInputSchema>
export type ToggleRolloverInput = z.infer<typeof ToggleRolloverInputSchema>
