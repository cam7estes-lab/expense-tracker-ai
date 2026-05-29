'use client'

import { useState, useEffect } from 'react'
import { ExpenseFormData, CATEGORIES, Expense } from '@/lib/types'
import { todayISO } from '@/lib/utils'

const EMPTY: ExpenseFormData = {
  date: todayISO(),
  amount: '',
  category: 'Food',
  description: '',
}

interface Props {
  onSubmit: (data: ExpenseFormData) => void
  onCancel: () => void
  initial?: Expense
}

export function ExpenseForm({ onSubmit, onCancel, initial }: Props) {
  const [form, setForm] = useState<ExpenseFormData>(EMPTY)
  const [errors, setErrors] = useState<Partial<ExpenseFormData>>({})

  useEffect(() => {
    if (initial) {
      setForm({
        date: initial.date,
        amount: (initial.amount / 100).toFixed(2),
        category: initial.category,
        description: initial.description,
      })
    } else {
      setForm({ ...EMPTY, date: todayISO() })
    }
    setErrors({})
  }, [initial])

  function validate(): boolean {
    const e: Partial<ExpenseFormData> = {}
    if (!form.date) e.date = 'Date is required'
    const amt = parseFloat(form.amount)
    if (!form.amount || isNaN(amt) || amt <= 0) e.amount = 'Enter a valid amount'
    if (amt > 1_000_000) e.amount = 'Amount too large'
    if (!form.description.trim()) e.description = 'Description is required'
    if (form.description.trim().length > 200) e.description = 'Max 200 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (validate()) onSubmit(form)
  }

  const field = (key: keyof ExpenseFormData) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            {...field('date')}
            max={todayISO()}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
          />
          {errors.date && <p className="mt-1 text-xs text-red-500">{errors.date}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 text-gray-400 text-sm">$</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              {...field('amount')}
              className="w-full rounded-lg border border-gray-300 pl-7 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
            />
          </div>
          {errors.amount && <p className="mt-1 text-xs text-red-500">{errors.amount}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
        <select
          {...field('category')}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <input
          type="text"
          placeholder="What was this expense for?"
          {...field('description')}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent"
        />
        {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-sky-700 transition-colors"
        >
          {initial ? 'Update Expense' : 'Add Expense'}
        </button>
      </div>
    </form>
  )
}
