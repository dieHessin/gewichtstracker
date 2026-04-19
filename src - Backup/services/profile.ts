import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/database'

export async function updateProfile(
  userId: string,
  data: {
    start_weight?: number
    main_goal_weight?: number
    height_cm?: number | null
    weekly_budget?: number
    water_goal_liters?: number
  }
): Promise<{ error: Error | null }> {
  const { error } = await supabase
    .from('profiles')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
  return { error: error ? new Error(error.message) : null }
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
  return data ?? null
}
