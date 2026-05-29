'use client'

import { useState } from 'react'
import { Pencil, Trash2, Search, SlidersHorizontal, Download } from 'lucide-react'
import { Expense, ExpenseFormData, FilterState, CATEGORIES, CATEGORY_BG } from '@/lib/types'
import { formatCurrency, formatDate, applyFilters, exportToCSV, todayISO } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { ExpenseForm } from '@/components/ExpenseForm'

const DEFAULT_FILTERS: FilterState = {
  search: '',
  category: 'All',
  dateFrom: '',
  dateTo: '',
}

interface Props {
  expenses: Expense[]
  onUpdate: (id: string, data: ExpenseFormData) => void
  onDelete: (id: string) => void
  onAdd: () => void
}

export function ExpenseList({ expenses, onUpdate, onDelete, onAdd }: Props) {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const filtered = applyFilters(expenses, filters)
  const sorted = [...filtered].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  function setFilter<K extends keyof FilterState>(key: K, val: FilterState[K]) {
    setFilters((f) => ({ ...f, [key]: val }))
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS)
  }

  const hasActiveFilters =
    filters.search || filters.category !== 'All' || filters.dateFrom || filters.dateTo

  return (
    <div className="flex flex-col gap-4">
      {/* Search + filter bar */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search expenses..."
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <button
          onClick={() => setShowFilters((v) => !v)}
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
            hasActiveFilters
              ? 'border-sky-500 bg-sky-50 text-sky-700'
              : 'border-gray-300 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-[10px] text-white font-bold">
              !
            </span>
          )}
        </button>
        <button
          onClick={() => exportToCSV(sorted)}
          disabled={sorted.length === 0}
          className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download className="h-4 w-4" />
          CSV
        </button>
      </div>

      {/* Expanded filters */}
      {showFilters && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilter('category', e.target.value as FilterState['category'])}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
            <input
              type="date"
              value={filters.dateFrom}
              max={filters.dateTo || todayISO()}
              onChange={(e) => setFilter('dateFrom', e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
            <input
              type="date"
              value={filters.dateTo}
              min={filters.dateFrom}
              max={todayISO()}
              onChange={(e) => setFilter('dateTo', e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          {hasActiveFilters && (
            <div className="sm:col-span-3 flex justify-end">
              <button
                onClick={clearFilters}
                className="text-sm text-sky-600 hover:text-sky-700 font-medium"
              >
                Clear all filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>
          {sorted.length} expense{sorted.length !== 1 ? 's' : ''}
          {hasActiveFilters && ` (filtered from ${expenses.length})`}
        </span>
        {sorted.length > 0 && (
          <span className="font-medium text-gray-700">
            Total: {formatCurrency(sorted.reduce((s, e) => s + e.amount, 0))}
          </span>
        )}
      </div>

      {/* List */}
      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 py-16 text-center">
          <p className="text-gray-400 text-sm mb-3">
            {hasActiveFilters ? 'No expenses match your filters' : 'No expenses yet'}
          </p>
          {!hasActiveFilters && (
            <button
              onClick={onAdd}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 transition-colors"
            >
              Add your first expense
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
          {sorted.map((expense) => (
            <div
              key={expense.id}
              className="flex items-center gap-4 px-4 py-3.5 hover:bg-gray-50 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-gray-900 text-sm truncate">
                    {expense.description}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_BG[expense.category]}`}
                  >
                    {expense.category}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">{formatDate(expense.date)}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-semibold text-gray-900">
                  {formatCurrency(expense.amount)}
                </span>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => setEditing(expense)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-sky-600 transition-colors"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteId(expense.id)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit Expense">
        <ExpenseForm
          initial={editing ?? undefined}
          onSubmit={(data) => {
            if (editing) onUpdate(editing.id, data)
            setEditing(null)
          }}
          onCancel={() => setEditing(null)}
        />
      </Modal>

      {/* Delete confirm modal */}
      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Expense">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Are you sure you want to delete this expense? This cannot be undone.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setDeleteId(null)}
              className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (deleteId) onDelete(deleteId)
                setDeleteId(null)
              }}
              className="flex-1 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-600"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
