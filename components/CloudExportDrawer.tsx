'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  X, CloudUpload, Zap, History, CalendarClock, Check,
  Copy, RefreshCw, Trash2, Plus, ChevronRight, Wifi,
  WifiOff, Loader2, Share2, Clock,
} from 'lucide-react'
import { format as fmtDate, formatDistanceToNow, parseISO } from 'date-fns'
import { Expense } from '@/lib/types'
import {
  TEMPLATES, INTEGRATIONS,
  ExportTemplate, ConnectedIntegration, ScheduledExport, ExportHistoryEntry, Frequency,
  loadHistory, saveHistory, loadConnections, saveConnections, loadSchedules, saveSchedules,
  resolveTemplateExpenses, runTemplateExport, makeHistoryEntry, makeSchedule,
} from '@/lib/cloudExport'
import { formatCurrency } from '@/lib/utils'

// ── Accent color map ──────────────────────────────────────────────────────────

const ACCENT: Record<string, { bg: string; text: string; border: string; badge: string }> = {
  emerald: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', badge: 'bg-emerald-100 text-emerald-700' },
  blue:    { bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-200',    badge: 'bg-blue-100 text-blue-700' },
  violet:  { bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-200',  badge: 'bg-violet-100 text-violet-700' },
  sky:     { bg: 'bg-sky-50',     text: 'text-sky-700',     border: 'border-sky-200',     badge: 'bg-sky-100 text-sky-700' },
  amber:   { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   badge: 'bg-amber-100 text-amber-700' },
  gray:    { bg: 'bg-gray-50',    text: 'text-gray-700',    border: 'border-gray-200',    badge: 'bg-gray-100 text-gray-600' },
}

const FORMAT_LABEL: Record<string, string> = { csv: 'CSV', json: 'JSON', pdf: 'PDF' }
const FREQ_LABEL: Record<Frequency, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' }

type Tab = 'templates' | 'connect' | 'schedule' | 'history'

interface Props {
  expenses: Expense[]
  open: boolean
  onClose: () => void
}

// ── Share panel ───────────────────────────────────────────────────────────────

function SharePanel({ token, onClose }: { token: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const shareCode = `https://app.expensetracker.io/s/${token}`

  function copy() {
    navigator.clipboard.writeText(shareCode).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="mt-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3 space-y-2">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">Share Link</p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={shareCode}
          className="flex-1 min-w-0 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-mono text-gray-700 focus:outline-none"
        />
        <button
          onClick={copy}
          className={`shrink-0 flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
            copied ? 'bg-emerald-100 text-emerald-700' : 'bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100'
          }`}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-gray-600">
          <X className="h-3 w-3" />
        </button>
      </div>
      <p className="text-[10px] text-indigo-400">Link expires in 30 days · Read-only access</p>
    </div>
  )
}

// ── Tab: Templates ────────────────────────────────────────────────────────────

function TemplatesTab({
  expenses,
  onExported,
}: {
  expenses: Expense[]
  onExported: (entry: ExportHistoryEntry) => void
}) {
  const [exporting, setExporting] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function handleExport(template: ExportTemplate) {
    setExporting(template.id)
    const resolved = resolveTemplateExpenses(expenses, template)
    await new Promise((r) => setTimeout(r, 700))
    runTemplateExport(resolved, template)
    const entry = makeHistoryEntry(template, resolved, null)
    onExported(entry)
    setExporting(null)
    setDone(template.id)
    setTimeout(() => setDone(null), 2500)
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {TEMPLATES.map((t) => {
        const a = ACCENT[t.accent]
        const isExporting = exporting === t.id
        const isDone = done === t.id
        const count = resolveTemplateExpenses(expenses, t).length
        return (
          <div
            key={t.id}
            className={`rounded-xl border ${a.border} ${a.bg} p-4 flex flex-col gap-3 transition-all`}
          >
            <div className="flex items-start justify-between">
              <span className="text-2xl leading-none">{t.emoji}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${a.badge}`}>
                {FORMAT_LABEL[t.format]}
              </span>
            </div>
            <div>
              <p className={`text-sm font-semibold ${a.text}`}>{t.name}</p>
              <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{t.description}</p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-gray-400">{count} record{count !== 1 ? 's' : ''}</p>
              <button
                onClick={() => handleExport(t)}
                disabled={isExporting || count === 0}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all disabled:cursor-not-allowed ${
                  isDone
                    ? 'bg-emerald-100 text-emerald-700'
                    : `bg-white border ${a.border} ${a.text} hover:${a.bg} disabled:opacity-40`
                }`}
              >
                {isExporting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : isDone ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <CloudUpload className="h-3 w-3" />
                )}
                {isDone ? 'Done' : 'Export'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Tab: Connect ──────────────────────────────────────────────────────────────

function ConnectTab({
  connections,
  onChange,
}: {
  connections: ConnectedIntegration[]
  onChange: (c: ConnectedIntegration[]) => void
}) {
  const [busy, setBusy] = useState<string | null>(null)

  function getConn(id: string) {
    return connections.find((c) => c.integrationId === id) ?? null
  }

  async function toggle(id: string) {
    setBusy(id)
    await new Promise((r) => setTimeout(r, 1200))
    const existing = getConn(id)
    if (existing) {
      onChange(connections.filter((c) => c.integrationId !== id))
    } else {
      onChange([
        ...connections,
        { integrationId: id, connectedAt: new Date().toISOString(), lastSync: null, status: 'idle' },
      ])
    }
    setBusy(null)
  }

  return (
    <div className="space-y-2">
      {INTEGRATIONS.map((intg) => {
        const conn = getConn(intg.id)
        const isConnected = !!conn
        const isConnecting = busy === intg.id
        return (
          <div
            key={intg.id}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3.5 hover:border-gray-300 transition-colors"
          >
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${intg.bgColor}`}>
              {intg.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-gray-900">{intg.name}</p>
                {isConnected && (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                )}
              </div>
              <p className="text-[11px] text-gray-500 truncate">{intg.description}</p>
              {conn?.lastSync && (
                <p className="text-[10px] text-gray-400 mt-0.5">
                  Synced {formatDistanceToNow(parseISO(conn.lastSync), { addSuffix: true })}
                </p>
              )}
            </div>
            <button
              onClick={() => toggle(intg.id)}
              disabled={isConnecting}
              className={`shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                isConnecting
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : isConnected
                  ? 'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {isConnecting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : isConnected ? (
                <WifiOff className="h-3 w-3" />
              ) : (
                <Wifi className="h-3 w-3" />
              )}
              {isConnecting ? 'Working…' : isConnected ? 'Disconnect' : 'Connect'}
            </button>
          </div>
        )
      })}
    </div>
  )
}

// ── Tab: Schedule ─────────────────────────────────────────────────────────────

function ScheduleTab({
  schedules,
  connections,
  onChange,
}: {
  schedules: ScheduledExport[]
  connections: ConnectedIntegration[]
  onChange: (s: ScheduledExport[]) => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ templateId: TEMPLATES[0].id, integrationId: '', frequency: 'weekly' as Frequency })

  const connectedIntegrations = INTEGRATIONS.filter((i) =>
    connections.some((c) => c.integrationId === i.id)
  )

  function create() {
    if (!form.integrationId) return
    onChange([...schedules, makeSchedule(form.templateId, form.integrationId, form.frequency)])
    setShowForm(false)
    setForm({ templateId: TEMPLATES[0].id, integrationId: '', frequency: 'weekly' })
  }

  function remove(id: string) {
    onChange(schedules.filter((s) => s.id !== id))
  }

  function toggle(id: string) {
    onChange(schedules.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)))
  }

  return (
    <div className="space-y-4">
      {schedules.length === 0 && !showForm && (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-8 text-center">
          <CalendarClock className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <p className="text-sm text-gray-400">No scheduled exports yet</p>
          <p className="text-xs text-gray-300 mt-1">Set up recurring exports to connected integrations</p>
        </div>
      )}

      {schedules.map((s) => {
        const template = TEMPLATES.find((t) => t.id === s.templateId)
        const integration = INTEGRATIONS.find((i) => i.id === s.integrationId)
        if (!template || !integration) return null
        return (
          <div
            key={s.id}
            className={`rounded-xl border p-4 transition-opacity ${s.enabled ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50 opacity-60'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{template.emoji}</span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{template.name}</p>
                  <p className="text-[11px] text-gray-500">
                    {FREQ_LABEL[s.frequency]} via {integration.emoji} {integration.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggle(s.id)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                    s.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {s.enabled ? 'Active' : 'Paused'}
                </button>
                <button onClick={() => remove(s.id)} className="p-1 rounded-lg text-gray-300 hover:text-red-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {s.enabled && (
              <div className="mt-3 flex items-center gap-1.5 text-[10px] text-gray-400">
                <Clock className="h-3 w-3" />
                Next run: {fmtDate(parseISO(s.nextRun), 'MMM d, yyyy · h:mm a')}
              </div>
            )}
          </div>
        )
      })}

      {showForm ? (
        <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50 p-4 space-y-3">
          <p className="text-xs font-semibold text-indigo-700">New Scheduled Export</p>
          <div className="space-y-2">
            <div>
              <label className="text-[10px] text-indigo-500 font-medium block mb-1">Template</label>
              <select
                value={form.templateId}
                onChange={(e) => setForm({ ...form, templateId: e.target.value })}
                className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>{t.emoji} {t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-indigo-500 font-medium block mb-1">Destination</label>
              {connectedIntegrations.length === 0 ? (
                <p className="text-xs text-indigo-400 italic">No integrations connected — go to Connect tab first</p>
              ) : (
                <select
                  value={form.integrationId}
                  onChange={(e) => setForm({ ...form, integrationId: e.target.value })}
                  className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <option value="">Select destination…</option>
                  {connectedIntegrations.map((i) => (
                    <option key={i.id} value={i.id}>{i.emoji} {i.name}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="text-[10px] text-indigo-500 font-medium block mb-1">Frequency</label>
              <div className="grid grid-cols-3 gap-2">
                {(['daily', 'weekly', 'monthly'] as Frequency[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setForm({ ...form, frequency: f })}
                    className={`rounded-lg py-2 text-xs font-medium transition-colors ${
                      form.frequency === f
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-100'
                    }`}
                  >
                    {FREQ_LABEL[f]}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 rounded-lg py-2 text-xs font-medium text-gray-600 hover:bg-indigo-100"
            >
              Cancel
            </button>
            <button
              onClick={create}
              disabled={!form.integrationId}
              className="flex-1 rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Create Schedule
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-200 py-3 text-xs font-semibold text-indigo-500 hover:border-indigo-400 hover:bg-indigo-50 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New Schedule
        </button>
      )}
    </div>
  )
}

// ── Tab: History ──────────────────────────────────────────────────────────────

function HistoryTab({
  history,
  onClear,
}: {
  history: ExportHistoryEntry[]
  onClear: () => void
}) {
  const [shareId, setShareId] = useState<string | null>(null)

  if (history.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
        <History className="h-8 w-8 text-gray-300 mx-auto mb-2" />
        <p className="text-sm text-gray-400">No export history yet</p>
        <p className="text-xs text-gray-300 mt-1">Your exports will appear here</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-gray-500">{history.length} export{history.length !== 1 ? 's' : ''}</p>
        <button onClick={onClear} className="text-xs text-red-400 hover:text-red-600 font-medium">
          Clear all
        </button>
      </div>
      {[...history].reverse().map((entry) => {
        const integration = INTEGRATIONS.find((i) => i.id === entry.integrationId)
        const isSharing = shareId === entry.id
        return (
          <div key={entry.id} className="rounded-xl border border-gray-200 bg-white p-3.5">
            <div className="flex items-start gap-3">
              <span className="text-xl leading-none mt-0.5">{entry.templateEmoji}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-gray-900">{entry.templateName}</p>
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500 uppercase">
                    {entry.format}
                  </span>
                  {entry.status === 'success' ? (
                    <span className="flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      <Check className="h-2.5 w-2.5" /> Success
                    </span>
                  ) : (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600">Failed</span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  <p className="text-[11px] text-gray-500">
                    {entry.recordCount} records · {formatCurrency(entry.totalCents)}
                  </p>
                  {integration && (
                    <p className="text-[11px] text-gray-400">via {integration.emoji} {integration.name}</p>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {formatDistanceToNow(parseISO(entry.timestamp), { addSuffix: true })}
                </p>
                {isSharing && (
                  <SharePanel
                    token={entry.shareToken}
                    onClose={() => setShareId(null)}
                  />
                )}
              </div>
              <button
                onClick={() => setShareId(isSharing ? null : entry.id)}
                className={`shrink-0 flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  isSharing
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                }`}
              >
                <Share2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Main drawer ───────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'templates', label: 'Templates', icon: Zap },
  { id: 'connect', label: 'Connect', icon: Wifi },
  { id: 'schedule', label: 'Schedule', icon: CalendarClock },
  { id: 'history', label: 'History', icon: History },
]

export function CloudExportDrawer({ expenses, open, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('templates')
  const [connections, setConnections] = useState<ConnectedIntegration[]>([])
  const [schedules, setSchedules] = useState<ScheduledExport[]>([])
  const [history, setHistory] = useState<ExportHistoryEntry[]>([])

  useEffect(() => {
    if (open) {
      setConnections(loadConnections())
      setSchedules(loadSchedules())
      setHistory(loadHistory())
    }
  }, [open])

  const updateConnections = useCallback((next: ConnectedIntegration[]) => {
    setConnections(next)
    saveConnections(next)
  }, [])

  const updateSchedules = useCallback((next: ScheduledExport[]) => {
    setSchedules(next)
    saveSchedules(next)
  }, [])

  const onExported = useCallback((entry: ExportHistoryEntry) => {
    setHistory((prev) => {
      const next = [...prev, entry]
      saveHistory(next)
      return next
    })
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    saveHistory([])
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    if (open) document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  const connectedCount = connections.length

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-br from-indigo-700 to-violet-700 px-5 py-5 shrink-0">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Cloud Export</h2>
              <p className="text-xs text-indigo-200 mt-0.5">Connect, schedule, and share your data</p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-indigo-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {/* Stats strip */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Expenses', value: expenses.length },
              { label: 'Connected', value: connectedCount },
              { label: 'Schedules', value: schedules.filter((s) => s.enabled).length },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl bg-white/10 px-3 py-2 text-center">
                <p className="text-lg font-bold text-white leading-none">{value}</p>
                <p className="text-[10px] text-indigo-200 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-white shrink-0">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors border-b-2 ${
                tab === id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-gray-400 hover:text-gray-600'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'templates' && (
            <TemplatesTab expenses={expenses} onExported={onExported} />
          )}
          {tab === 'connect' && (
            <ConnectTab connections={connections} onChange={updateConnections} />
          )}
          {tab === 'schedule' && (
            <ScheduleTab
              schedules={schedules}
              connections={connections}
              onChange={updateSchedules}
            />
          )}
          {tab === 'history' && (
            <HistoryTab history={history} onClear={clearHistory} />
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 px-4 py-3 bg-white shrink-0">
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-gray-400">
              {connectedCount > 0
                ? `${connectedCount} integration${connectedCount !== 1 ? 's' : ''} active`
                : 'No integrations connected'}
            </p>
            <button
              onClick={() => setTab('connect')}
              className="flex items-center gap-1 text-[10px] text-indigo-600 font-semibold hover:text-indigo-800"
            >
              {connectedCount === 0 ? 'Set up integrations' : 'Manage'}
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
