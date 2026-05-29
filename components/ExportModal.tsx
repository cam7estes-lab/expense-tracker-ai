'use client'

import { useState, useMemo } from 'react'
import {
  X, Download, FileText, Braces, Printer, Filter,
  Loader2, ChevronRight,
} from 'lucide-react'
import { format as fmtDate, subDays, startOfMonth, endOfMonth } from 'date-fns'
import { Expense, Category, CATEGORIES, CATEGORY_COLORS, CATEGORY_BG } from '@/lib/types'
import { filterForExport, exportAsCSV, exportAsJSON, exportAsPDF, ExportFormat } from '@/lib/exporters'
import { formatCurrency, todayISO } from '@/lib/utils'

interface Props {
  expenses: Expense[]
  open: boolean
  onClose: () => void
}

const FORMAT_OPTIONS: { id: ExportFormat; label: string; ext: string; icon: React.ElementType; desc: string }[] = [
  { id: 'csv', label: 'CSV', ext: '.csv', icon: FileText, desc: 'Spreadsheet-compatible' },
  { id: 'json', label: 'JSON', ext: '.json', icon: Braces, desc: 'Structured data' },
  { id: 'pdf', label: 'PDF', ext: '.pdf', icon: Printer, desc: 'Print-ready report' },
]

const today = todayISO()

const QUICK_RANGES: { label: string; from: string; to: string }[] = [
  { label: 'This month', from: fmtDate(startOfMonth(new Date()), 'yyyy-MM-dd'), to: fmtDate(endOfMonth(new Date()), 'yyyy-MM-dd') },
  { label: 'Last 30 days', from: fmtDate(subDays(new Date(), 30), 'yyyy-MM-dd'), to: today },
  { label: 'Last 90 days', from: fmtDate(subDays(new Date(), 90), 'yyyy-MM-dd'), to: today },
  { label: 'All time', from: '', to: '' },
]

export function ExportModal({ expenses, open, onClose }: Props) {
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedCats, setSelectedCats] = useState<Category[]>([])
  const [filename, setFilename] = useState(`expenses-${today}`)
  const [isExporting, setIsExporting] = useState(false)

  const filtered = useMemo(
    () => filterForExport(expenses, { dateFrom, dateTo, categories: selectedCats }),
    [expenses, dateFrom, dateTo, selectedCats]
  )
  const exportTotal = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered])
  const preview = filtered.slice(0, 8)
  const overflow = filtered.length - 8

  function toggleCat(cat: Category) {
    setSelectedCats((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]))
  }

  function applyRange(from: string, to: string) {
    setDateFrom(from)
    setDateTo(to)
  }

  async function handleExport() {
    if (filtered.length === 0 || isExporting) return
    setIsExporting(true)
    await new Promise((r) => setTimeout(r, 600))
    const name = filename.trim() || `expenses-${today}`
    if (exportFormat === 'csv') exportAsCSV(filtered, name)
    if (exportFormat === 'json') exportAsJSON(filtered, name)
    if (exportFormat === 'pdf') exportAsPDF(filtered, name)
    setIsExporting(false)
    onClose()
  }

  if (!open) return null

  const activeExt = FORMAT_OPTIONS.find((f) => f.id === exportFormat)?.ext ?? ''

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] bg-white sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden rounded-t-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100">
              <Download className="h-4 w-4 text-sky-600" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Export Data</h2>
              <p className="text-xs text-gray-400">Configure your export settings below</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">

          {/* Format */}
          <section>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2">Format</p>
            <div className="grid grid-cols-3 gap-2">
              {FORMAT_OPTIONS.map(({ id, label, ext, icon: Icon, desc }) => (
                <button
                  key={id}
                  onClick={() => setExportFormat(id)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center transition-all ${
                    exportFormat === id
                      ? 'border-sky-500 bg-sky-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${exportFormat === id ? 'text-sky-600' : 'text-gray-400'}`} />
                  <div>
                    <p className={`text-sm font-semibold ${exportFormat === id ? 'text-sky-700' : 'text-gray-700'}`}>
                      {label}
                    </p>
                    <p className="text-[10px] text-gray-400 leading-tight">{desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Date range */}
          <section>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2">Date Range</p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              {[
                { label: 'From', value: dateFrom, set: setDateFrom },
                { label: 'To', value: dateTo, set: setDateTo },
              ].map(({ label, value, set }) => (
                <div key={label}>
                  <p className="text-xs text-gray-500 mb-1">{label}</p>
                  <input
                    type="date"
                    value={value}
                    onChange={(e) => set(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_RANGES.map(({ label, from, to }) => (
                <button
                  key={label}
                  onClick={() => applyRange(from, to)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    dateFrom === from && dateTo === to
                      ? 'bg-sky-100 text-sky-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Categories */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">Categories</p>
              <button
                onClick={() => setSelectedCats([])}
                className="text-xs text-sky-600 hover:text-sky-800 font-medium"
              >
                {selectedCats.length === 0 ? 'All selected' : 'Select all'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = selectedCats.length === 0 || selectedCats.includes(cat)
                return (
                  <button
                    key={cat}
                    onClick={() => toggleCat(cat)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-all ${
                      selectedCats.includes(cat)
                        ? 'border-transparent text-white'
                        : selectedCats.length === 0
                        ? 'border-gray-200 bg-gray-50 text-gray-600'
                        : 'border-gray-200 bg-white text-gray-300'
                    }`}
                    style={selectedCats.includes(cat) ? { backgroundColor: CATEGORY_COLORS[cat] } : {}}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: selectedCats.includes(cat)
                          ? 'rgba(255,255,255,0.6)'
                          : CATEGORY_COLORS[cat],
                      }}
                    />
                    {cat}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Filename */}
          <section>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2">Filename</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                placeholder={`expenses-${today}`}
              />
              <span className="text-sm text-gray-400 font-mono shrink-0">{activeExt}</span>
            </div>
          </section>

          {/* Summary bar */}
          <div
            className={`rounded-xl border p-4 flex items-center gap-3 ${
              filtered.length === 0
                ? 'border-gray-200 bg-gray-50'
                : 'border-emerald-200 bg-emerald-50'
            }`}
          >
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                filtered.length === 0 ? 'bg-gray-200' : 'bg-emerald-100'
              }`}
            >
              <Filter className={`h-4 w-4 ${filtered.length === 0 ? 'text-gray-400' : 'text-emerald-600'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-semibold ${filtered.length === 0 ? 'text-gray-500' : 'text-gray-900'}`}>
                {filtered.length === 0
                  ? 'No records match these filters'
                  : `${filtered.length} record${filtered.length !== 1 ? 's' : ''} will be exported`}
              </p>
              {filtered.length > 0 && (
                <p className="text-xs text-gray-500 mt-0.5">Total value: {formatCurrency(exportTotal)}</p>
              )}
            </div>
            {filtered.length > 0 && (
              <ChevronRight className="h-4 w-4 text-emerald-400 shrink-0" />
            )}
          </div>

          {/* Preview table */}
          {filtered.length > 0 && (
            <section>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2">
                Preview{filtered.length > 8 ? ` — showing 8 of ${filtered.length}` : ''}
              </p>
              <div className="rounded-xl border border-gray-200 overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-3 py-2 text-left font-medium text-gray-500">Date</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-500">Category</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-500">Amount</th>
                      <th className="px-3 py-2 text-left font-medium text-gray-500">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {preview.map((e) => (
                      <tr key={e.id} className="bg-white hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-500 whitespace-nowrap">{e.date}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${CATEGORY_BG[e.category]}`}>
                            {e.category}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-gray-900 whitespace-nowrap">
                          {formatCurrency(e.amount)}
                        </td>
                        <td className="px-3 py-2 text-gray-500 max-w-[180px] truncate">{e.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {overflow > 0 && (
                  <div className="bg-gray-50 border-t border-gray-100 px-3 py-2 text-center text-xs text-gray-400">
                    + {overflow} more record{overflow !== 1 ? 's' : ''} not shown
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between gap-3 shrink-0 bg-white">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={filtered.length === 0 || isExporting}
            className="flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing export…
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Export {filtered.length > 0 ? `${filtered.length} records` : ''}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
