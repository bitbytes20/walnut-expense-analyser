import { ipcMain } from 'electron'
import {
  ClearBudgetInputSchema,
  SetAllMonthsBudgetInputSchema,
  SetBudgetInputSchema,
  ToggleRolloverInputSchema
} from '../../shared/contracts/budget'
import { getWalnutRepository } from '../persistence/db'

export const registerBudgetIpc = () => {
  const repository = getWalnutRepository()

  ipcMain.handle('budget:list', (_event, input: { year: number; month: number }) =>
    repository.listBudgets(input.year, input.month)
  )
  ipcMain.handle('budget:set', (_event, input) => {
    const validated = SetBudgetInputSchema.parse(input)
    return repository.setBudget(validated)
  })
  ipcMain.handle('budget:set-all-months', (_event, input) => {
    const validated = SetAllMonthsBudgetInputSchema.parse(input)
    repository.setAllMonthsBudget(validated)
    return repository.listBudgets(validated.year, new Date().getMonth() + 1)
  })
  ipcMain.handle('budget:clear', (_event, input) => {
    const validated = ClearBudgetInputSchema.parse(input)
    return repository.clearBudget(validated)
  })
  ipcMain.handle('budget:toggle-rollover', (_event, input) => {
    const validated = ToggleRolloverInputSchema.parse(input)
    return repository.toggleRollover(validated)
  })
  ipcMain.handle('budget:get-health-summary', (_event, input: { year: number; month: number }) =>
    repository.getBudgetHealthSummary(input.year, input.month)
  )
}
