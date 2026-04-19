import { useState, useEffect } from 'react'
import { format } from 'date-fns'
import { de } from 'date-fns/locale'
import { Link } from 'react-router-dom'
import { Pencil, Trash2, Download } from 'lucide-react'
import { useAuth } from '@/contexts/AuthProvider'
import { getEntries, deleteEntry } from '@/services/entries'
import type { Entry } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

const MEAL_LABELS: Record<string, string> = {
  A: 'A',
  B: 'B',
  C: 'C',
  'Kein Essen': 'Kein Essen',
}

export function History() {
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const list = await getEntries(userId)
      if (!cancelled) setEntries(list)
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  async function handleDelete(entry: Entry) {
    if (!confirm('Eintrag wirklich löschen?')) return
    await deleteEntry(userId, entry.id)
    setEntries((prev) => prev.filter((e) => e.id !== entry.id))
  }

  function exportCSV() {
    const headers = ['Datum', 'Gewicht (kg)', 'Frühstück', 'Mittag', 'Abend', 'Snack', 'Wasser (L)', 'Aktive Min.']
    const rows = entries.map((e) => [
      format(new Date(e.date + 'T12:00:00'), 'dd.MM.yyyy', { locale: de }),
      e.weight ?? '',
      e.breakfast ?? '',
      e.lunch ?? '',
      e.dinner ?? '',
      e.snack ?? '',
      e.water_liters ?? '',
      e.active_minutes ?? '',
    ])
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gewicht-mahlzeiten-${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-500">
        Laden...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">Historie</h1>
        <Button variant="secondary" size="sm" onClick={exportCSV} className="flex items-center gap-2">
          <Download className="w-4 h-4" />
          CSV Export
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Alle Einträge</CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80">
                <th className="text-left py-3 px-4 font-medium text-slate-600">Datum</th>
                <th className="text-right py-3 px-4 font-medium text-slate-600">Gewicht</th>
                <th className="text-center py-3 px-4 font-medium text-slate-600">Früh</th>
                <th className="text-center py-3 px-4 font-medium text-slate-600">Mittag</th>
                <th className="text-center py-3 px-4 font-medium text-slate-600">Abend</th>
                <th className="text-center py-3 px-4 font-medium text-slate-600">Snack</th>
                <th className="text-right py-3 px-4 font-medium text-slate-600">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const Badge = ({ v }: { v: string | null }) =>
                  v ? (
                    <span
                      className={cn(
                        'inline-block px-2 py-0.5 rounded-full text-xs font-medium',
                        v === 'A' && 'bg-green-100 text-green-800',
                        v === 'B' && 'bg-amber-100 text-amber-800',
                        v === 'C' && 'bg-red-100 text-red-800',
                        v === 'Kein Essen' && 'bg-slate-100 text-slate-600'
                      )}
                    >
                      {MEAL_LABELS[v] ?? v}
                    </span>
                  ) : (
                    '—'
                  )
                return (
                <tr key={entry.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                  <td className="py-3 px-4 text-slate-800">
                    {format(new Date(entry.date + 'T12:00:00'), 'dd.MM.yyyy', { locale: de })}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-800">
                    {entry.weight != null ? `${entry.weight} kg` : '—'}
                  </td>
                  <td className="py-3 px-4 text-center"><Badge v={entry.breakfast ?? null} /></td>
                  <td className="py-3 px-4 text-center"><Badge v={entry.lunch ?? null} /></td>
                  <td className="py-3 px-4 text-center"><Badge v={entry.dinner ?? null} /></td>
                  <td className="py-3 px-4 text-center"><Badge v={entry.snack ?? null} /></td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/?date=${entry.date}`} title="Bearbeiten">
                        <Button variant="ghost" size="sm">
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(entry)}
                        title="Löschen"
                        className="text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
          {entries.length === 0 && (
            <p className="text-slate-500 py-8 text-center">Noch keine Einträge.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
