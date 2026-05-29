import { format as fmtDate } from 'date-fns'
import { Expense, Category } from './types'
import { todayISO } from './utils'

export type ExportFormat = 'csv' | 'json' | 'pdf'

export interface ExportFilters {
  dateFrom: string
  dateTo: string
  categories: Category[]
}

export function filterForExport(expenses: Expense[], filters: ExportFilters): Expense[] {
  return expenses
    .filter((e) => {
      if (filters.categories.length > 0 && !filters.categories.includes(e.category)) return false
      if (filters.dateFrom && e.date < filters.dateFrom) return false
      if (filters.dateTo && e.date > filters.dateTo) return false
      return true
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function exportAsCSV(expenses: Expense[], filename: string): void {
  const headers = ['Date', 'Category', 'Amount', 'Description']
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    (e.amount / 100).toFixed(2),
    `"${e.description.replace(/"/g, '""')}"`,
  ])
  const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
  triggerDownload(new Blob([csv], { type: 'text/csv' }), `${filename}.csv`)
}

export function exportAsJSON(expenses: Expense[], filename: string): void {
  const data = expenses.map((e) => ({
    date: e.date,
    category: e.category,
    amount: parseFloat((e.amount / 100).toFixed(2)),
    description: e.description,
  }))
  const json = JSON.stringify({ exported: fmtDate(new Date(), 'yyyy-MM-dd'), count: data.length, expenses: data }, null, 2)
  triggerDownload(new Blob([json], { type: 'application/json' }), `${filename}.json`)
}

export function exportAsPDF(expenses: Expense[], filename: string): void {
  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const rows = expenses
    .map(
      (e) => `<tr>
        <td>${e.date}</td>
        <td>${e.category}</td>
        <td class="amt">$${(e.amount / 100).toFixed(2)}</td>
        <td>${e.description}</td>
      </tr>`
    )
    .join('')

  const html = `<!DOCTYPE html><html><head><title>${filename}</title><style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:system-ui,sans-serif;color:#111;padding:40px}
    .header{margin-bottom:24px}
    h1{font-size:20px;font-weight:700;margin-bottom:4px}
    .meta{font-size:12px;color:#6b7280}
    table{width:100%;border-collapse:collapse;font-size:12px;margin-top:16px}
    th{background:#f9fafb;text-align:left;padding:9px 12px;border-bottom:2px solid #e5e7eb;font-weight:600;color:#374151}
    td{padding:8px 12px;border-bottom:1px solid #f3f4f6;color:#374151}
    td.amt{text-align:right;font-weight:500;font-family:monospace}
    th.amt{text-align:right}
    tr:last-child td{border-bottom:none}
    .footer{margin-top:16px;text-align:right;font-size:13px;font-weight:700;color:#111}
    @media print{body{padding:24px}}
  </style></head><body>
    <div class="header">
      <h1>Expense Report</h1>
      <p class="meta">Exported ${fmtDate(new Date(), 'MMMM d, yyyy')} &nbsp;·&nbsp; ${expenses.length} record${expenses.length !== 1 ? 's' : ''}</p>
    </div>
    <table>
      <thead><tr><th>Date</th><th>Category</th><th class="amt">Amount</th><th>Description</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="footer">Total: $${(total / 100).toFixed(2)}</p>
    <script>window.onload=()=>{window.print()}</script>
  </body></html>`

  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(html)
  win.document.close()
}
