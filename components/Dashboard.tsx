'use client'

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { TrendingUp, CreditCard, Calendar, Tag, Download } from 'lucide-react'
import { Expense, CATEGORY_COLORS, Category } from '@/lib/types'
import { formatCurrency, getMonthlyTotal, getCategoryTotals, exportToCSV } from '@/lib/utils'
import { format, parseISO, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns'

interface Props {
  expenses: Expense[]
}

function SummaryCard({
  title,
  value,
  sub,
  icon: Icon,
  color,
}: {
  title: string
  value: string
  sub?: string
  icon: React.ComponentType<{ className?: string }>
  color: string
}) {
  return (
    <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}

export function Dashboard({ expenses }: Props) {
  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const monthly = getMonthlyTotal(expenses)
  const categoryTotals = getCategoryTotals(expenses)

  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0]

  // Last 6 months bar data
  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(new Date(), 5 - i)
    const start = startOfMonth(date)
    const end = endOfMonth(date)
    const total = expenses
      .filter((e) => isWithinInterval(parseISO(e.date), { start, end }))
      .reduce((s, e) => s + e.amount, 0)
    return { month: format(date, 'MMM'), amount: total / 100 }
  })

  // Pie data
  const pieData = Object.entries(categoryTotals).map(([cat, amt]) => ({
    name: cat,
    value: amt / 100,
    color: CATEGORY_COLORS[cat as Category],
  }))

  const avgMonthly =
    monthlyData.filter((m) => m.amount > 0).length > 0
      ? monthlyData.reduce((s, m) => s + m.amount, 0) /
        monthlyData.filter((m) => m.amount > 0).length
      : 0

  return (
    <div className="flex flex-col gap-6">
      {/* Export button */}
      <div className="flex justify-end">
        <button
          onClick={() => exportToCSV(expenses)}
          disabled={expenses.length === 0}
          className="flex items-center gap-2 rounded-xl bg-white border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download className="h-4 w-4" />
          Export Data
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Total Spent"
          value={formatCurrency(total)}
          sub={`${expenses.length} expense${expenses.length !== 1 ? 's' : ''}`}
          icon={CreditCard}
          color="bg-sky-100 text-sky-600"
        />
        <SummaryCard
          title="This Month"
          value={formatCurrency(monthly)}
          sub={format(new Date(), 'MMMM yyyy')}
          icon={Calendar}
          color="bg-violet-100 text-violet-600"
        />
        <SummaryCard
          title="Avg / Month"
          value={formatCurrency(Math.round(avgMonthly * 100))}
          sub="Last 6 months"
          icon={TrendingUp}
          color="bg-emerald-100 text-emerald-600"
        />
        <SummaryCard
          title="Top Category"
          value={topCategory ? topCategory[0] : '—'}
          sub={topCategory ? formatCurrency(topCategory[1]) : 'No data'}
          icon={Tag}
          color="bg-amber-100 text-amber-600"
        />
      </div>

      {expenses.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-white py-16 text-center">
          <p className="text-gray-400 text-sm">Add expenses to see your analytics</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Bar chart */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Monthly Spending</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip
                  formatter={(v: number) => [`$${v.toFixed(2)}`, 'Spent']}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: 12 }}
                />
                <Bar dataKey="amount" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Pie chart */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">By Category</h3>
            {pieData.length === 0 ? (
              <div className="flex items-center justify-center h-[220px] text-gray-300 text-sm">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => [`$${v.toFixed(2)}`, '']}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #e5e7eb', fontSize: 12 }}
                  />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => <span style={{ fontSize: 12, color: '#6b7280' }}>{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Category breakdown */}
          <div className="rounded-2xl bg-white border border-gray-100 shadow-sm p-5 lg:col-span-2">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Category Breakdown</h3>
            <div className="space-y-3">
              {Object.entries(categoryTotals)
                .sort((a, b) => b[1] - a[1])
                .map(([cat, amt]) => {
                  const pct = total > 0 ? (amt / total) * 100 : 0
                  return (
                    <div key={cat}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: CATEGORY_COLORS[cat as Category] }}
                          />
                          <span className="text-sm text-gray-700">{cat}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-gray-400">{pct.toFixed(1)}%</span>
                          <span className="text-sm font-medium text-gray-900">
                            {formatCurrency(amt)}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-gray-100">
                        <div
                          className="h-1.5 rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: CATEGORY_COLORS[cat as Category],
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
