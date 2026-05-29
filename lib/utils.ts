import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns'
import { Expense, FilterState } from './types'

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(cents / 100)
}

export function parseDollarsToCents(value: string): number {
  const num = parseFloat(value.replace(/[^0-9.]/g, ''))
  return Math.round((isNaN(num) ? 0 : num) * 100)
}

export function formatDate(isoDate: string): string {
  return format(parseISO(isoDate), 'MMM d, yyyy')
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export function applyFilters(expenses: Expense[], filters: FilterState): Expense[] {
  return expenses.filter((e) => {
    if (filters.category !== 'All' && e.category !== filters.category) return false

    if (filters.search) {
      const q = filters.search.toLowerCase()
      if (!e.description.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q))
        return false
    }

    if (filters.dateFrom && e.date < filters.dateFrom) return false
    if (filters.dateTo && e.date > filters.dateTo) return false

    return true
  })
}

export function getMonthlyTotal(expenses: Expense[]): number {
  const now = new Date()
  const start = startOfMonth(now)
  const end = endOfMonth(now)
  return expenses
    .filter((e) => isWithinInterval(parseISO(e.date), { start, end }))
    .reduce((sum, e) => sum + e.amount, 0)
}

export function getCategoryTotals(expenses: Expense[]): Record<string, number> {
  return expenses.reduce(
    (acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount
      return acc
    },
    {} as Record<string, number>,
  )
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ['Date', 'Category', 'Amount', 'Description']
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    (e.amount / 100).toFixed(2),
    `"${e.description.replace(/"/g, '""')}"`,
  ])
  const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `expenses-${todayISO()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}
