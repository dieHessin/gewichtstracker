import type { Entry } from '@/types/database'
import { format, getISOWeek, getYear, getMonth, startOfISOWeek, endOfISOWeek } from 'date-fns'
import { de } from 'date-fns/locale'

/** Current ISO week (Monday–Sunday) as date strings. */
export function getCurrentWeekBounds(): { start: string; end: string } {
  const now = new Date()
  const start = startOfISOWeek(now)
  const end = endOfISOWeek(now)
  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
  }
}

/**
 * C-Budget used this week: each C (meal or snack) = -1; B+B (lunch B and dinner B same day) = -1.
 * Returns total points consumed (to subtract from weekly_budget).
 */
export function computeCBudgetUsed(entries: Entry[], weekStart: string, weekEnd: string): number {
  const inWeek = entries.filter(
    (e) => e.date >= weekStart && e.date <= weekEnd
  )
  let used = 0
  for (const e of inWeek) {
    const lunch = e.lunch ?? null
    const dinner = e.dinner ?? null
    const breakfast = e.breakfast ?? null
    const snack = e.snack ?? null
    if (breakfast === 'C') used += 1
    if (lunch === 'C') used += 1
    if (dinner === 'C') used += 1
    if (snack === 'C') used += 1
    if (lunch === 'B' && dinner === 'B') used += 1
  }
  return used
}

const ALPHA = 0.2

/**
 * Exponential Weighted Moving Average for smoothing weight series.
 */
export function computeEWMA(entries: { date: string; weight: number | null }[]): number[] {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  const result: number[] = []
  let ema: number | null = null
  for (const e of sorted) {
    if (e.weight == null) continue
    if (ema == null) {
      ema = e.weight
    } else {
      ema = ALPHA * e.weight + (1 - ALPHA) * ema
    }
    result.push(Number(ema.toFixed(2)))
  }
  return result
}

/**
 * Build chart data: date, weight, ewma (aligned by index with entries that have weight).
 */
export function buildChartData(entries: Entry[]) {
  const withWeight = entries
    .filter((e): e is Entry & { weight: number } => e.weight != null)
    .sort((a, b) => a.date.localeCompare(b.date))
  const ewmaValues = computeEWMA(withWeight.map((e) => ({ date: e.date, weight: e.weight })))
  return withWeight.map((e, i) => ({
    date: e.date,
    label: format(new Date(e.date), 'dd.MM.', { locale: de }),
    weight: e.weight,
    ewma: ewmaValues[i],
  }))
}

/**
 * Trend: average of last N days vs previous N days. Returns diff in kg (positive = gained).
 */
export function trendDiff(
  entries: Entry[],
  days: number
): { currentAvg: number; previousAvg: number; diff: number; hasData: boolean } {
  const today = format(new Date(), 'yyyy-MM-dd')
  const sorted = [...entries]
    .filter((e) => e.weight != null && e.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))

  const lastN = sorted.slice(0, days).map((e) => e.weight as number)
  const prevN = sorted.slice(days, days * 2).map((e) => e.weight as number)

  const currentAvg = lastN.length ? lastN.reduce((a, b) => a + b, 0) / lastN.length : 0
  const previousAvg = prevN.length ? prevN.reduce((a, b) => a + b, 0) / prevN.length : 0
  const diff = currentAvg && previousAvg ? currentAvg - previousAvg : 0
  return {
    currentAvg,
    previousAvg,
    diff,
    hasData: lastN.length >= Math.min(2, days) && prevN.length >= Math.min(2, days),
  }
}

/**
 * Meal matrix by ISO week: count A, B, C per week.
 */
export interface MealMatrixRow {
  year: number
  week: number
  label: string
  countA: number
  countB: number
  countC: number
}

export function buildMealMatrix(entries: Entry[]): MealMatrixRow[] {
  const byWeek = new Map<string, { A: number; B: number; C: number }>()
  for (const e of entries) {
    const d = new Date(e.date + 'T12:00:00')
    const year = getYear(d)
    const week = getISOWeek(d)
    const key = `${year}-W${week}`
    if (!byWeek.has(key)) byWeek.set(key, { A: 0, B: 0, C: 0 })
    const row = byWeek.get(key)!
    const b = e.breakfast ?? null
    const s = e.snack ?? null
    if (e.lunch === 'A' || e.dinner === 'A' || b === 'A' || s === 'A') row.A++
    if (e.lunch === 'B' || e.dinner === 'B' || b === 'B' || s === 'B') row.B++
    if (e.lunch === 'C' || e.dinner === 'C' || b === 'C' || s === 'C') row.C++
  }
  const sortedKeys = [...byWeek.keys()].sort().reverse()
  return sortedKeys.map((key) => {
    const [y, w] = key.split('-')
    const year = parseInt(y!, 10)
    const week = parseInt(w!.replace('W', ''), 10)
    const row = byWeek.get(key)!
    return {
      year,
      week,
      label: `KW ${week}/${year}`,
      countA: row.A,
      countB: row.B,
      countC: row.C,
    }
  })
}

/**
 * Meal matrix by month: count A, B, C per calendar month.
 */
export interface MealMatrixMonthRow {
  year: number
  month: number
  label: string
  countA: number
  countB: number
  countC: number
}

export function buildMealMatrixByMonth(entries: Entry[]): MealMatrixMonthRow[] {
  const byMonth = new Map<string, { A: number; B: number; C: number }>()
  for (const e of entries) {
    const d = new Date(e.date + 'T12:00:00')
    const year = getYear(d)
    const month = getMonth(d) + 1
    const key = `${year}-${month}`
    if (!byMonth.has(key)) byMonth.set(key, { A: 0, B: 0, C: 0 })
    const row = byMonth.get(key)!
    const b = e.breakfast ?? null
    const s = e.snack ?? null
    if (e.lunch === 'A' || e.dinner === 'A' || b === 'A' || s === 'A') row.A++
    if (e.lunch === 'B' || e.dinner === 'B' || b === 'B' || s === 'B') row.B++
    if (e.lunch === 'C' || e.dinner === 'C' || b === 'C' || s === 'C') row.C++
  }
  const sortedKeys = [...byMonth.keys()].sort().reverse()
  return sortedKeys.map((key) => {
    const [y, m] = key.split('-')
    const year = parseInt(y!, 10)
    const month = parseInt(m!, 10)
    const row = byMonth.get(key)!
    const date = new Date(year, month - 1, 1)
    const label = format(date, 'MMMM yyyy', { locale: de })
    const labelCapitalized = label.charAt(0).toUpperCase() + label.slice(1)
    return {
      year,
      month,
      label: labelCapitalized,
      countA: row.A,
      countB: row.B,
      countC: row.C,
    }
  })
}
