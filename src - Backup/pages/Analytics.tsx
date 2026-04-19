import { useState, useMemo, useEffect } from 'react'
import { format, subDays } from 'date-fns'
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { useAuth } from '@/contexts/AuthProvider'
import { getEntriesInRange } from '@/services/entries'
import { buildChartData } from '@/services/analytics'
import type { Entry } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { cn } from '@/lib/utils'

type RangeKey = '7T' | '1M' | '3M' | '1J' | 'Alle'

const RANGES: { key: RangeKey; label: string; days: number | null }[] = [
  { key: '7T', label: '7T', days: 7 },
  { key: '1M', label: '1M', days: 30 },
  { key: '3M', label: '3M', days: 90 },
  { key: '1J', label: '1J', days: 365 },
  { key: 'Alle', label: 'Alle', days: null },
]

export function Analytics() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [range, setRange] = useState<RangeKey>('1M')
  const [entries, setEntries] = useState<Entry[]>([])
  const [showWeight, setShowWeight] = useState(true)
  const [showEwma, setShowEwma] = useState(true)

  const toDate = format(new Date(), 'yyyy-MM-dd')
  const fromDate = useMemo(() => {
    const d = RANGES.find((r) => r.key === range)
    if (!d?.days) return null
    return format(subDays(new Date(), d.days), 'yyyy-MM-dd')
  }, [range])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!fromDate) {
        const all = await getEntriesInRange(userId, '1900-01-01', toDate)
        if (!cancelled) setEntries(all)
        return
      }
      const list = await getEntriesInRange(userId, fromDate, toDate)
      if (!cancelled) setEntries(list)
    }
    load()
    return () => { cancelled = true }
  }, [userId, fromDate, toDate])

  const chartData = useMemo(() => buildChartData(entries), [entries])
  const avgWeight =
    chartData.length > 0
      ? chartData.reduce((s, d) => s + d.weight, 0) / chartData.length
      : null

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Verlauf</h1>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Gewichtsverlauf mit EWMA Trend</CardTitle>
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={cn(
                  'px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                  range === r.key
                    ? 'bg-white text-primary-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-800'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-500">
              Keine Daten für diesen Zeitraum.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-4 mb-3">
                <button
                  type="button"
                  onClick={() => setShowWeight((v) => !v)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    showWeight ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-400'
                  )}
                  title="Klicken zum Ein-/Ausblenden"
                >
                  <span
                    className="inline-block w-6 h-0.5 border-t-2 border-dashed border-orange-500"
                    style={{ opacity: showWeight ? 1 : 0.4 }}
                  />
                  Tatsächliches Gewicht
                </button>
                <button
                  type="button"
                  onClick={() => setShowEwma((v) => !v)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    showEwma ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-400'
                  )}
                  title="Klicken zum Ein-/Ausblenden"
                >
                  <span
                    className="inline-block w-6 h-0.5 border-t-2 border-green-500"
                    style={{ opacity: showEwma ? 1 : 0.4 }}
                  />
                  EWMA Trend
                </button>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12 }}
                      tickFormatter={(v) => v}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      tick={{ fontSize: 12 }}
                      tickFormatter={(v) => `${v} kg`}
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value} kg`, '']}
                      labelFormatter={(label) => label}
                      contentStyle={{ borderRadius: '12px' }}
                    />
                    {avgWeight != null && (
                      <ReferenceLine
                        y={avgWeight}
                        stroke="#94a3b8"
                        strokeDasharray="4 4"
                        label={{ value: 'Ø', position: 'right', fontSize: 12 }}
                      />
                    )}
                    {showEwma && (
                      <Area
                        type="monotone"
                        dataKey="ewma"
                        stroke="transparent"
                        fill="#86efac"
                        fillOpacity={0.3}
                      />
                    )}
                    {showWeight && (
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="#ea580c"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ r: 3 }}
                        name="Tatsächliches Gewicht"
                      />
                    )}
                    {showEwma && (
                      <Line
                        type="monotone"
                        dataKey="ewma"
                        stroke="#16a34a"
                        strokeWidth={2}
                        dot={{ r: 2 }}
                        name="EWMA Trend"
                      />
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
