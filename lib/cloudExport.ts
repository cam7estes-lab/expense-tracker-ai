import {
  format as fmtDate,
  startOfMonth,
  endOfMonth,
  startOfYear,
  subMonths,
  addDays,
  addWeeks,
  addMonths,
  parseISO,
  isWithinInterval,
} from 'date-fns'
import { Expense, Category } from './types'
import { generateId } from './utils'

// ── Types ────────────────────────────────────────────────────────────────────

export type TemplateFormat = 'csv' | 'json' | 'pdf'
export type DateRange = 'all-time' | 'current-month' | 'current-year' | 'last-6-months' | 'ytd'
export type Frequency = 'daily' | 'weekly' | 'monthly'
export type SyncStatus = 'idle' | 'connecting' | 'syncing' | 'error'

export interface ExportTemplate {
  id: string
  name: string
  description: string
  emoji: string
  format: TemplateFormat
  dateRange: DateRange
  categories: Category[]
  accent: string // tailwind color name e.g. 'emerald'
}

export interface Integration {
  id: string
  name: string
  description: string
  emoji: string
  textColor: string
  bgColor: string
}

export interface ConnectedIntegration {
  integrationId: string
  connectedAt: string
  lastSync: string | null
  status: SyncStatus
}

export interface ScheduledExport {
  id: string
  templateId: string
  integrationId: string
  frequency: Frequency
  nextRun: string
  enabled: boolean
  createdAt: string
}

export interface ExportHistoryEntry {
  id: string
  templateName: string
  templateEmoji: string
  integrationId: string | null
  format: TemplateFormat
  recordCount: number
  totalCents: number
  timestamp: string
  status: 'success' | 'failed'
  filename: string
  shareToken: string
}

// ── Constants ────────────────────────────────────────────────────────────────

export const TEMPLATES: ExportTemplate[] = [
  {
    id: 'tax-report',
    name: 'Tax Report',
    description: 'Annual expense summary ready for tax filing',
    emoji: '🧾',
    format: 'pdf',
    dateRange: 'current-year',
    categories: [],
    accent: 'emerald',
  },
  {
    id: 'monthly-summary',
    name: 'Monthly Summary',
    description: 'Current month breakdown by date and category',
    emoji: '📊',
    format: 'csv',
    dateRange: 'current-month',
    categories: [],
    accent: 'blue',
  },
  {
    id: 'category-analysis',
    name: 'Category Analysis',
    description: 'Six-month spending patterns across all categories',
    emoji: '🏷️',
    format: 'json',
    dateRange: 'last-6-months',
    categories: [],
    accent: 'violet',
  },
  {
    id: 'business-expenses',
    name: 'Business Expenses',
    description: 'Work-related expenses for reimbursement',
    emoji: '💼',
    format: 'csv',
    dateRange: 'current-month',
    categories: ['Food', 'Transportation', 'Other'],
    accent: 'sky',
  },
  {
    id: 'trend-report',
    name: 'Trend Report',
    description: 'Six-month spending velocity and growth data',
    emoji: '📈',
    format: 'json',
    dateRange: 'last-6-months',
    categories: [],
    accent: 'amber',
  },
  {
    id: 'full-backup',
    name: 'Full Backup',
    description: 'Complete export of all historical expense data',
    emoji: '🔐',
    format: 'json',
    dateRange: 'all-time',
    categories: [],
    accent: 'gray',
  },
]

export const INTEGRATIONS: Integration[] = [
  {
    id: 'email',
    name: 'Email',
    description: 'Send exports directly to your inbox',
    emoji: '📧',
    textColor: 'text-red-600',
    bgColor: 'bg-red-50',
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    description: 'Live-sync data to a Google Sheets spreadsheet',
    emoji: '📊',
    textColor: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    description: 'Auto-save every export to your Dropbox',
    emoji: '📦',
    textColor: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    description: 'Sync to Microsoft OneDrive automatically',
    emoji: '☁️',
    textColor: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
  },
  {
    id: 'zapier',
    name: 'Zapier',
    description: 'Trigger automations on every export event',
    emoji: '⚡',
    textColor: 'text-orange-600',
    bgColor: 'bg-orange-50',
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Push expense records into a Notion database',
    emoji: '🔲',
    textColor: 'text-gray-800',
    bgColor: 'bg-gray-100',
  },
]

// ── Date range helpers ───────────────────────────────────────────────────────

export function applyDateRange(expenses: Expense[], range: DateRange): Expense[] {
  const now = new Date()
  const filter = (start: Date, end: Date) =>
    expenses.filter((e) => isWithinInterval(parseISO(e.date), { start, end }))

  switch (range) {
    case 'current-month':
      return filter(startOfMonth(now), endOfMonth(now))
    case 'current-year':
    case 'ytd':
      return filter(startOfYear(now), now)
    case 'last-6-months':
      return filter(subMonths(now, 6), now)
    case 'all-time':
    default:
      return [...expenses]
  }
}

export function filterByCategories(expenses: Expense[], categories: Category[]): Expense[] {
  if (categories.length === 0) return expenses
  return expenses.filter((e) => categories.includes(e.category))
}

export function resolveTemplateExpenses(expenses: Expense[], template: ExportTemplate): Expense[] {
  const byDate = applyDateRange(expenses, template.dateRange)
  return filterByCategories(byDate, template.categories).sort((a, b) =>
    b.date.localeCompare(a.date)
  )
}

// ── Export logic ─────────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function runTemplateExport(expenses: Expense[], template: ExportTemplate): void {
  const slug = template.id + '-' + fmtDate(new Date(), 'yyyy-MM-dd')

  if (template.format === 'csv') {
    const headers = ['Date', 'Category', 'Amount', 'Description']
    const rows = expenses.map((e) => [
      e.date,
      e.category,
      (e.amount / 100).toFixed(2),
      `"${e.description.replace(/"/g, '""')}"`,
    ])
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
    triggerDownload(new Blob([csv], { type: 'text/csv' }), `${slug}.csv`)
    return
  }

  if (template.format === 'json') {
    const payload = {
      template: template.name,
      exported: new Date().toISOString(),
      count: expenses.length,
      expenses: expenses.map((e) => ({
        date: e.date,
        category: e.category,
        amount: parseFloat((e.amount / 100).toFixed(2)),
        description: e.description,
      })),
    }
    triggerDownload(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      `${slug}.json`
    )
    return
  }

  if (template.format === 'pdf') {
    const total = expenses.reduce((s, e) => s + e.amount, 0)
    const rows = expenses
      .map(
        (e) =>
          `<tr><td>${e.date}</td><td>${e.category}</td><td class="r">$${(e.amount / 100).toFixed(2)}</td><td>${e.description}</td></tr>`
      )
      .join('')
    const html = `<!DOCTYPE html><html><head><title>${template.name}</title><style>
      *{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,sans-serif;padding:40px;color:#111}
      h1{font-size:20px;font-weight:700}p{font-size:12px;color:#6b7280;margin:4px 0 20px}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th{background:#f9fafb;text-align:left;padding:8px 12px;border-bottom:2px solid #e5e7eb;font-weight:600}
      td{padding:7px 12px;border-bottom:1px solid #f3f4f6}td.r{text-align:right;font-weight:500}
      .total{margin-top:14px;text-align:right;font-weight:700}
    </style></head><body>
      <h1>${template.emoji} ${template.name}</h1>
      <p>Exported ${fmtDate(new Date(), 'MMMM d, yyyy')} · ${expenses.length} record${expenses.length !== 1 ? 's' : ''}</p>
      <table><thead><tr><th>Date</th><th>Category</th><th>Amount</th><th>Description</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <p class="total">Total: $${(total / 100).toFixed(2)}</p>
      <script>window.onload=()=>window.print()</script>
    </body></html>`
    const win = window.open('', '_blank')
    if (win) { win.document.write(html); win.document.close() }
  }
}

// ── Persistence ──────────────────────────────────────────────────────────────

const KEYS = {
  history: 'v3-export-history',
  connections: 'v3-export-connections',
  schedules: 'v3-export-schedules',
}

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback }
  catch { return fallback }
}

export function loadHistory(): ExportHistoryEntry[] { return load(KEYS.history, []) }
export function saveHistory(v: ExportHistoryEntry[]): void { localStorage.setItem(KEYS.history, JSON.stringify(v)) }

export function loadConnections(): ConnectedIntegration[] { return load(KEYS.connections, []) }
export function saveConnections(v: ConnectedIntegration[]): void { localStorage.setItem(KEYS.connections, JSON.stringify(v)) }

export function loadSchedules(): ScheduledExport[] { return load(KEYS.schedules, []) }
export function saveSchedules(v: ScheduledExport[]): void { localStorage.setItem(KEYS.schedules, JSON.stringify(v)) }

// ── Utilities ─────────────────────────────────────────────────────────────────

export function generateShareToken(): string {
  return 'exp_' + Math.random().toString(36).slice(2, 10)
}

export function getNextRun(frequency: Frequency): string {
  const now = new Date()
  if (frequency === 'daily') return addDays(now, 1).toISOString()
  if (frequency === 'weekly') return addWeeks(now, 1).toISOString()
  return addMonths(now, 1).toISOString()
}

export function makeHistoryEntry(
  template: ExportTemplate,
  expenses: Expense[],
  integrationId: string | null
): ExportHistoryEntry {
  return {
    id: generateId(),
    templateName: template.name,
    templateEmoji: template.emoji,
    integrationId,
    format: template.format,
    recordCount: expenses.length,
    totalCents: expenses.reduce((s, e) => s + e.amount, 0),
    timestamp: new Date().toISOString(),
    status: 'success',
    filename: `${template.id}-${fmtDate(new Date(), 'yyyy-MM-dd')}.${template.format}`,
    shareToken: generateShareToken(),
  }
}

export function makeSchedule(
  templateId: string,
  integrationId: string,
  frequency: Frequency
): ScheduledExport {
  return {
    id: generateId(),
    templateId,
    integrationId,
    frequency,
    nextRun: getNextRun(frequency),
    enabled: true,
    createdAt: new Date().toISOString(),
  }
}
