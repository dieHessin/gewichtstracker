import { supabase } from '@/lib/supabase'
import type { Entry } from '@/types/database'

export type MealCategory = 'A' | 'B' | 'C' | 'Kein Essen'

export interface EntryFormData {
  date: string
  weight: number | null
  breakfast: MealCategory | null
  lunch: MealCategory | null
  dinner: MealCategory | null
  snack: MealCategory | null
  reason_c: string | null
  water_liters: number | null
  active_minutes: number | null
}

/**
 * Upsert: if entry exists for date+user, update (keep existing weight if new weight is empty);
 * otherwise insert.
 */
export async function saveEntry(
  userId: string,
  data: EntryFormData
): Promise<{ data: Entry | null; error: Error | null }> {
  const { data: existing } = await supabase
    .from('entries')
    .select('*')
    .eq('user_id', userId)
    .eq('date', data.date)
    .maybeSingle()

  const payload = {
    user_id: userId,
    date: data.date,
    weight: data.weight ?? (existing?.weight ?? null),
    breakfast: data.breakfast ?? null,
    lunch: data.lunch ?? null,
    dinner: data.dinner ?? null,
    snack: data.snack ?? null,
    reason_c: data.reason_c ?? null,
    water_liters: data.water_liters ?? existing?.water_liters ?? 0,
    active_minutes: data.active_minutes ?? existing?.active_minutes ?? 0,
  }

  if (existing) {
    const { data: updated, error } = await supabase
      .from('entries')
      .update({
        weight: payload.weight,
        breakfast: payload.breakfast,
        lunch: payload.lunch,
        dinner: payload.dinner,
        snack: payload.snack,
        reason_c: payload.reason_c,
        water_liters: payload.water_liters,
        active_minutes: payload.active_minutes,
      })
      .eq('id', existing.id)
      .select()
      .single()
    return { data: updated ?? null, error: error ? new Error(error.message) : null }
  }

  const { data: inserted, error } = await supabase.from('entries').insert(payload).select().single()
  return { data: inserted ?? null, error: error ? new Error(error.message) : null }
}

export async function getEntries(userId: string): Promise<Entry[]> {
  const { data, error } = await supabase
    .from('entries')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function getEntriesInRange(
  userId: string,
  fromDate: string,
  toDate: string
): Promise<Entry[]> {
  const { data, error } = await supabase
    .from('entries')
    .select('*')
    .eq('user_id', userId)
    .gte('date', fromDate)
    .lte('date', toDate)
    .order('date', { ascending: true })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function deleteEntry(userId: string, entryId: string): Promise<void> {
  const { error } = await supabase.from('entries').delete().eq('id', entryId).eq('user_id', userId)
  if (error) throw new Error(error.message)
}

export async function getEntryByDate(userId: string, date: string): Promise<Entry | null> {
  const { data } = await supabase
    .from('entries')
    .select('*')
    .eq('user_id', userId)
    .eq('date', date)
    .maybeSingle()
  return data ?? null
}
