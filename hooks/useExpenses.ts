'use client'

import { useState, useEffect, useCallback } from 'react'
import { Expense, ExpenseFormData, Category } from '@/lib/types'
import { loadExpenses, saveExpenses } from '@/lib/storage'
import { parseDollarsToCents, generateId, todayISO } from '@/lib/utils'

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setExpenses(loadExpenses())
    setLoaded(true)
  }, [])

  const persist = useCallback((next: Expense[]) => {
    setExpenses(next)
    saveExpenses(next)
  }, [])

  const addExpense = useCallback(
    (data: ExpenseFormData): void => {
      const expense: Expense = {
        id: generateId(),
        date: data.date || todayISO(),
        amount: parseDollarsToCents(data.amount),
        category: data.category,
        description: data.description.trim(),
        createdAt: new Date().toISOString(),
      }
      persist([expense, ...expenses])
    },
    [expenses, persist],
  )

  const updateExpense = useCallback(
    (id: string, data: ExpenseFormData): void => {
      persist(
        expenses.map((e) =>
          e.id === id
            ? {
                ...e,
                date: data.date,
                amount: parseDollarsToCents(data.amount),
                category: data.category,
                description: data.description.trim(),
              }
            : e,
        ),
      )
    },
    [expenses, persist],
  )

  const deleteExpense = useCallback(
    (id: string): void => {
      persist(expenses.filter((e) => e.id !== id))
    },
    [expenses, persist],
  )

  return { expenses, loaded, addExpense, updateExpense, deleteExpense }
}
