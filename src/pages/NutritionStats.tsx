import { useState, useEffect, useMemo } from 'react'
import { format, startOfISOWeek, addWeeks, addDays } from 'date-fns'
import { de } from 'date-fns/locale'
import { Calendar } from 'lucide-react'
import { useAuth } from '@/contexts/AuthProvider'
import { getEntries } from '@/services/entries'
import {
  buildMealMatrix,
  buildMealMatrixByMonth,
  type MealMatrixRow,
  type MealMatrixMonthRow,
} from '@/services/analytics'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { cn } from '@/lib/utils'

function getWeekDateRange(year: number, week: number): string {
  const week1Monday = startOfISOWeek(new Date(year, 0, 1))
  const monday = addWeeks(week1Monday, week - 1)
  const sunday = addDays(monday, 6)
  return `${format(monday, 'dd.MM.', { locale: de })} - ${format(sunday, 'dd.MM.', { locale: de })}`
}

export function NutritionStats() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [entries, setEntries] = useState<Awaited<ReturnType<typeof getEntries>>>([])
  const [view, setView] = useState<'week' | 'month'>('week')

  useEffect(() => {
    let cancelled = false
    getEntries(userId).then((list) => {
      if (!cancelled) setEntries(list)
    })
    return () => { cancelled = true }
  }, [userId])

  const weekData = useMemo(() => buildMealMatrix(entries), [entries])
  const monthData = useMemo(() => buildMealMatrixByMonth(entries), [entries])

  const rows = view === 'week' ? weekData : monthData

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Ernährungsstatistik</h1>
        <p className="text-slate-500 text-sm mt-1">
          Hier ist der aktuelle Stand deiner Fitness-Reise.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <CardTitle>Mahlzeiten-Statistik</CardTitle>
            <p className="text-slate-500 text-sm mt-1">
              {view === 'week'
                ? 'Zusammenfassung nach Kalenderwochen'
                : 'Zusammenfassung nach Monaten'}
            </p>
          </div>
          <div className="flex rounded-xl border border-slate-200 overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setView('week')}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors',
                view === 'week'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              <Calendar className="w-4 h-4" />
              Woche
            </button>
            <button
              type="button"
              onClick={() => setView('month')}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors',
                view === 'month'
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              <Calendar className="w-4 h-4" />
              Monat
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="text-left py-3 px-4 font-semibold text-slate-600 uppercase tracking-wider">
                  {view === 'week' ? 'Kalenderwoche' : 'Monat'}
                </th>
                <th className="text-right py-3 px-4 font-semibold text-slate-600 uppercase tracking-wider">
                  Gesunde Mahlzeiten (Kat. A)
                </th>
                <th className="text-right py-3 px-4 font-semibold text-slate-600 uppercase tracking-wider">
                  Neutrale Mahlzeiten (Kat. B)
                </th>
                <th className="text-right py-3 px-4 font-semibold text-slate-600 uppercase tracking-wider">
                  Cheat Mahlzeiten (Kat. C)
                </th>
                <th className="text-right py-3 px-4 font-semibold text-slate-600 uppercase tracking-wider">
                  Mahlzeiten
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const total = row.countA + row.countB + row.countC
                const weekRow = row as MealMatrixRow
                const monthRow = row as MealMatrixMonthRow
                const periodLabel =
                  view === 'week'
                    ? `KW ${weekRow.week} (${getWeekDateRange(weekRow.year, weekRow.week)})`
                    : monthRow.label

                return (
                  <tr key={view === 'week' ? `w-${weekRow.year}-${weekRow.week}` : `m-${monthRow.year}-${monthRow.month}`} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-medium text-slate-800">{periodLabel}</td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center justify-center min-w-[2rem] h-8 rounded-full bg-green-100 text-green-800 font-medium px-2">
                        {row.countA}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center justify-center min-w-[2rem] h-8 rounded-full bg-amber-100 text-amber-800 font-medium px-2">
                        {row.countB}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="inline-flex items-center justify-center min-w-[2rem] h-8 rounded-full bg-red-100 text-red-800 font-medium px-2">
                        {row.countC}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-800 font-medium">{total}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="text-slate-500 py-8 text-center">Keine Mahlzeiten-Daten.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
