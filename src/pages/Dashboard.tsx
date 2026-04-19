import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { de } from 'date-fns/locale'
import { useSearchParams, Link } from 'react-router-dom'
import { Settings, Droplets } from 'lucide-react'
import { useAuth } from '@/contexts/AuthProvider'
import { getEntries, getEntryByDate, saveEntry, type EntryFormData } from '@/services/entries'
import { trendDiff, getCurrentWeekBounds, computeCBudgetUsed } from '@/services/analytics'
import { getDayAnalysis } from '@/services/gemini'
import { getMilestones } from '@/services/milestones'
import type { Entry } from '@/types/database'
import type { MealCategory } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

const MEAL_CATEGORIES: { value: MealCategory; label: string; color: string }[] = [
  { value: 'A', label: 'A', color: 'bg-green-500 hover:bg-green-600 text-white' },
  { value: 'B', label: 'B', color: 'bg-amber-400 hover:bg-amber-500 text-white' },
  { value: 'C', label: 'C', color: 'bg-red-500 hover:bg-red-600 text-white' },
  { value: 'Kein Essen', label: '–', color: 'bg-slate-200 hover:bg-slate-300 text-slate-700' },
]

const defaultFormData = (date: string): EntryFormData => ({
  date,
  weight: null,
  breakfast: null,
  lunch: null,
  dinner: null,
  snack: null,
  reason_c: null,
  water_liters: null,
  active_minutes: null,
})

export function Dashboard() {
  const [searchParams] = useSearchParams()
  const dateParam = searchParams.get('date')
  const today = format(new Date(), 'yyyy-MM-dd')
  const { user, profile } = useAuth()
  const [entries, setEntries] = useState<Entry[]>([])
  const [milestones, setMilestones] = useState<Awaited<ReturnType<typeof getMilestones>>>([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [form, setForm] = useState<EntryFormData>(() =>
    defaultFormData(dateParam || today)
  )

  const userId = user?.id ?? ''
  const weekBounds = getCurrentWeekBounds()
  const cUsed = computeCBudgetUsed(entries, weekBounds.start, weekBounds.end)
  const budget = profile?.weekly_budget ?? 3
  const cRemaining = Math.max(0, budget - cUsed)

  const waterGoal = profile?.water_goal_liters ?? 1.5
  const waterToday = form.water_liters ?? 0
  const waterPct = waterGoal > 0 ? Math.min(100, (waterToday / waterGoal) * 100) : 0

  useEffect(() => {
    let cancelled = false
    async function load() {
      const list = await getEntries(userId)
      if (!cancelled) setEntries(list)
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    let cancelled = false
    getMilestones(userId).then((list) => {
      if (!cancelled) setMilestones(list)
    })
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    getEntryByDate(userId, form.date).then((entry) => {
      if (entry) {
        setForm((f) => ({
          ...f,
          weight: entry.weight ?? null,
          breakfast: entry.breakfast ?? null,
          lunch: entry.lunch ?? null,
          dinner: entry.dinner ?? null,
          snack: entry.snack ?? null,
          reason_c: entry.reason_c ?? null,
          water_liters: entry.water_liters ?? null,
          active_minutes: entry.active_minutes ?? null,
        }))
      } else {
        setForm((f) => defaultFormData(f.date))
      }
    })
  }, [userId, form.date])

  const sortedByDate = [...entries].sort((a, b) => b.date.localeCompare(a.date))
  const currentWeight = sortedByDate.find((e) => e.weight != null)?.weight ?? null
  const startWeight = profile?.start_weight ?? 0
  const goalWeight = profile?.main_goal_weight ?? 0
  const totalDiff = startWeight - goalWeight
  const progressPct =
    totalDiff !== 0 && currentWeight != null
      ? Math.min(100, Math.max(0, ((startWeight - currentWeight) / totalDiff) * 100))
      : 0

  const trend7 = trendDiff(entries, 7)
  const trend14 = trendDiff(entries, 14)
  const trend30 = trendDiff(entries, 30)

  async function handleSave() {
    setSaving(true)
    setMessage(null)
    const { data, error } = await saveEntry(userId, form)
    setSaving(false)
    if (error) {
      setMessage({ type: 'error', text: error.message })
      return
    }
    setMessage({ type: 'success', text: 'Gespeichert.' })
    if (data) {
      setEntries((prev) => {
        const rest = prev.filter((e) => e.id !== data.id && e.date !== data.date)
        return [data, ...rest]
      })
    }
  }

  function addWater(liters: number) {
    setForm((f) => ({
      ...f,
      water_liters: (f.water_liters ?? 0) + liters,
    }))
  }

  const last7Entries = sortedByDate.slice(0, 7)
  const hasAnyC = form.breakfast === 'C' || form.lunch === 'C' || form.dinner === 'C' || form.snack === 'C'

  const [coachModalOpen, setCoachModalOpen] = useState(false)
  const [coachFeedback, setCoachFeedback] = useState('')
  const [coachLoading, setCoachLoading] = useState(false)
  const [coachError, setCoachError] = useState<string | null>(null)

  async function handleTagesAnalyse() {
    setCoachLoading(true)
    setCoachError(null)
    setCoachFeedback('')
    setCoachModalOpen(true)
    const trend7Text = trend7.hasData
      ? `${trend7.diff <= 0 ? 'Abnahme' : 'Zunahme'}: ${trend7.diff <= 0 ? '' : '+'}${trend7.diff.toFixed(1)} kg`
      : 'Keine Trenddaten'
    const meals = `Frühstück ${form.breakfast ?? '–'}, Mittag ${form.lunch ?? '–'}, Abend ${form.dinner ?? '–'}, Snack ${form.snack ?? '–'}`
    try {
      const text = await getDayAnalysis({
        trend7Text,
        waterToday: waterToday,
        waterGoal,
        meals,
        budgetUsed: cUsed,
        budgetLimit: budget,
      })
      setCoachFeedback(text)
    } catch (e) {
      setCoachError(e instanceof Error ? e.message : 'Unbekannter Fehler')
    } finally {
      setCoachLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header: Datum, Einstellungen, Ziel-Fortschritt */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-slate-500 text-sm">
            {format(new Date(), 'EEEE, d. MMMM yyyy', { locale: de })}
          </p>
          <Link
            to="/goals"
            className="inline-flex items-center gap-2 text-slate-600 hover:text-primary-600 mt-1"
          >
            <Settings className="w-4 h-4" />
            Einstellungen
          </Link>
        </div>
        <div className="flex-1 max-w-md">
          <p className="text-xs text-slate-500 mb-1">Ziel-Fortschritt</p>
          <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {startWeight} kg → {currentWeight ?? '–'} kg → {goalWeight || '–'} kg
          </p>
          {(() => {
            const next = milestones.find((m) => !m.completed && (m.target_weight ?? 0) > 0)
            if (next) {
              return (
                <p className="text-xs text-primary-600 mt-0.5">
                  Nächster Meilenstein: {next.target_weight} kg
                </p>
              )
            }
            return null
          })()}
        </div>
      </div>

      {/* Gewicht: großes Eingabefeld + Trend-Matrix */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Gewicht heute (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="z. B. 72.5"
              value={form.weight ?? ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  weight: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
              className="w-full max-w-xs text-2xl px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className={cn('rounded-xl p-3 text-center', trend7.hasData && (trend7.diff <= 0 ? 'bg-green-50' : 'bg-red-50'))}>
              <p className="text-xs text-slate-500">7 Tage</p>
              {trend7.hasData ? (
                <span className={cn('font-semibold', trend7.diff <= 0 ? 'text-green-600' : 'text-red-600')}>
                  {trend7.diff <= 0 ? '' : '+'}{trend7.diff.toFixed(1)} kg
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
            <div className={cn('rounded-xl p-3 text-center', trend14.hasData && (trend14.diff <= 0 ? 'bg-green-50' : 'bg-red-50'))}>
              <p className="text-xs text-slate-500">14 Tage</p>
              {trend14.hasData ? (
                <span className={cn('font-semibold', trend14.diff <= 0 ? 'text-green-600' : 'text-red-600')}>
                  {trend14.diff <= 0 ? '' : '+'}{trend14.diff.toFixed(1)} kg
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
            <div className={cn('rounded-xl p-3 text-center', trend30.hasData && (trend30.diff <= 0 ? 'bg-green-50' : 'bg-red-50'))}>
              <p className="text-xs text-slate-500">30 Tage</p>
              {trend30.hasData ? (
                <span className={cn('font-semibold', trend30.diff <= 0 ? 'text-green-600' : 'text-red-600')}>
                  {trend30.diff <= 0 ? '' : '+'}{trend30.diff.toFixed(1)} kg
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* C-Budget (Wochen-Joker) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Wochen-Joker (C)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold text-slate-800">
            {cRemaining} <span className="text-slate-500 font-normal text-lg">/ {budget} übrig</span>
          </p>
          <div className="flex gap-2 mt-2">
            {Array.from({ length: budget }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center text-lg',
                  i < cRemaining ? 'bg-amber-400 text-amber-900' : 'bg-slate-200 text-slate-400'
                )}
                title={i < cRemaining ? 'Verfügbar' : 'Verbraucht'}
              >
                ★
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Mahlzeiten + Datum (Heute) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Mahlzeiten</CardTitle>
          <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">
            {form.date === today ? 'Heute' : format(new Date(form.date + 'T12:00:00'), 'dd.MM.yyyy', { locale: de })}
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          <input type="hidden" value={form.date} readOnly />
          {[
            { key: 'breakfast' as const, label: 'Frühstück' },
            { key: 'lunch' as const, label: 'Mittagessen' },
            { key: 'dinner' as const, label: 'Abendessen' },
            { key: 'snack' as const, label: 'Snack' },
          ].map(({ key, label }) => (
            <div key={key}>
              <p className="text-sm font-medium text-slate-700 mb-2">{label}</p>
              <div className="flex gap-2 flex-wrap">
                {MEAL_CATEGORIES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setForm((f) => ({ ...f, [key]: opt.value }))
                    }
                    className={cn(
                      'w-12 h-12 rounded-xl font-semibold transition-colors',
                      opt.color,
                      form[key] === opt.value && 'ring-2 ring-offset-2 ring-slate-400'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {hasAnyC && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Grund für C? (z. B. Stress, Feier)
              </label>
              <input
                type="text"
                value={form.reason_c ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, reason_c: e.target.value || null }))}
                placeholder="Optional"
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Wasser */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Droplets className="w-5 h-5 text-blue-500" />
            Wasser
          </CardTitle>
          <span className="text-blue-600 font-medium">
            {waterToday.toFixed(1)} / {waterGoal} L
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${waterPct}%` }}
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="secondary" size="sm" onClick={() => addWater(1.5)}>+1,5 L</Button>
            <Button variant="secondary" size="sm" onClick={() => addWater(0.7)}>+0,7 L</Button>
            <Button variant="secondary" size="sm" onClick={() => addWater(0.3)}>+0,3 L</Button>
            <input
              type="number"
              step="0.1"
              min="0"
              placeholder="Manuell (L)"
              value={form.water_liters ?? ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  water_liters: e.target.value === '' ? null : Number(e.target.value),
                }))
              }
              className="w-24 px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Aktivität */}
      <Card>
        <CardContent className="pt-5">
          <label className="block text-sm font-medium text-slate-700 mb-2">Aktive Minuten heute</label>
          <input
            type="number"
            min="0"
            step="5"
            value={form.active_minutes ?? ''}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                active_minutes: e.target.value === '' ? null : Number(e.target.value),
              }))
            }
            className="w-full max-w-xs px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
            placeholder="z. B. 30"
          />
        </CardContent>
      </Card>

      {/* Datum + Speichern */}
      <Card>
        <CardContent className="pt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Datum für Eintrag</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
            />
          </div>
          {message && (
            <div
              className={cn(
                'rounded-lg px-4 py-2 text-sm',
                message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              )}
            >
              {message.text}
            </div>
          )}
          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
            {saving ? 'Speichern…' : 'Speichern'}
          </Button>
          {import.meta.env.VITE_GEMINI_API_KEY && (
            <Button
              variant="secondary"
              onClick={handleTagesAnalyse}
              disabled={coachLoading}
              className="ml-2"
            >
              {coachLoading ? 'Analysiere…' : 'Tages-Analyse (Smart Coach)'}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Modal: Tages-Analyse */}
      {coachModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => !coachLoading && setCoachModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-3">Tages-Analyse</h3>
            {coachLoading && (
              <p className="text-slate-500">Coach analysiert …</p>
            )}
            {coachError && (
              <p className="text-red-600 text-sm mb-4">{coachError}</p>
            )}
            {!coachLoading && coachFeedback && (
              <p className="text-slate-700 whitespace-pre-wrap">{coachFeedback}</p>
            )}
            <div className="mt-4 flex justify-end">
              <Button variant="secondary" onClick={() => setCoachModalOpen(false)}>
                Schließen
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Letzte 7 Tage */}
      <Card>
        <CardHeader>
          <CardTitle>Letzte 7 Tage</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="text-left py-2 px-3 font-medium text-slate-600">Datum</th>
                <th className="text-right py-2 px-3 font-medium text-slate-600">Gewicht</th>
                <th className="text-left py-2 px-3 font-medium text-slate-600">Mahlzeiten</th>
              </tr>
            </thead>
            <tbody>
              {last7Entries.map((e) => {
                const badges = [
                  e.breakfast ?? '–',
                  e.lunch ?? '–',
                  e.dinner ?? '–',
                  e.snack ?? '–',
                ].join(' | ')
                return (
                  <tr key={e.id} className="border-b border-slate-100">
                    <td className="py-2 px-3 text-slate-800">
                      {format(new Date(e.date + 'T12:00:00'), 'dd.MM.yyyy', { locale: de })}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-800">
                      {e.weight != null ? `${e.weight} kg` : '—'}
                    </td>
                    <td className="py-2 px-3 text-slate-600 font-mono text-xs">{badges}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {last7Entries.length === 0 && (
            <p className="text-slate-500 py-4 text-center text-sm">Noch keine Einträge.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
