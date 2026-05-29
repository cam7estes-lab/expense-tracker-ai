'use client'

import { useState } from 'react'
import { Plus, BarChart2, List, Wallet, CloudUpload } from 'lucide-react'
import { useExpenses } from '@/hooks/useExpenses'
import { Dashboard } from '@/components/Dashboard'
import { ExpenseList } from '@/components/ExpenseList'
import { ExpenseForm } from '@/components/ExpenseForm'
import { Modal } from '@/components/ui/Modal'
import { CloudExportDrawer } from '@/components/CloudExportDrawer'

type Tab = 'dashboard' | 'expenses'

export default function Home() {
  const { expenses, loaded, addExpense, updateExpense, deleteExpense } = useExpenses()
  const [tab, setTab] = useState<Tab>('dashboard')
  const [addOpen, setAddOpen] = useState(false)
  const [cloudOpen, setCloudOpen] = useState(false)

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="mx-auto max-w-4xl px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-600">
              <Wallet className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-gray-900">ExpenseTracker</span>
          </div>

          {/* Tabs */}
          <nav className="flex gap-1">
            {(
              [
                { id: 'dashboard', label: 'Dashboard', icon: BarChart2 },
                { id: 'expenses', label: 'Expenses', icon: List },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  tab === id
                    ? 'bg-sky-50 text-sky-700'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCloudOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 transition-colors shadow-sm"
            >
              <CloudUpload className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
            <button
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-700 transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-4xl px-4 py-6">
        {tab === 'dashboard' ? (
          <Dashboard expenses={expenses} />
        ) : (
          <ExpenseList
            expenses={expenses}
            onUpdate={updateExpense}
            onDelete={deleteExpense}
            onAdd={() => setAddOpen(true)}
          />
        )}
      </main>

      <CloudExportDrawer expenses={expenses} open={cloudOpen} onClose={() => setCloudOpen(false)} />

      {/* Add modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Expense">
        <ExpenseForm
          onSubmit={(data) => {
            addExpense(data)
            setAddOpen(false)
          }}
          onCancel={() => setAddOpen(false)}
        />
      </Modal>
    </div>
  )
}
