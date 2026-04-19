import { supabase } from '@/lib/supabase'
import type { Milestone } from '@/types/database'

export async function getMilestones(userId: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .from('milestones')
    .select('*')
    .eq('user_id', userId)
    .order('target_weight', { ascending: true })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function createMilestone(
  userId: string,
  targetWeight: number
): Promise<{ data: Milestone | null; error: Error | null }> {
  const { data, error } = await supabase
    .from('milestones')
    .insert({ user_id: userId, target_weight: targetWeight })
    .select()
    .single()
  return { data: data ?? null, error: error ? new Error(error.message) : null }
}

export async function updateMilestone(
  userId: string,
  id: string,
  updates: { completed?: boolean; target_weight?: number }
): Promise<{ error: Error | null }> {
  const { error } = await supabase
    .from('milestones')
    .update(updates)
    .eq('id', id)
    .eq('user_id', userId)
  return { error: error ? new Error(error.message) : null }
}

export async function deleteMilestone(userId: string, id: string): Promise<void> {
  const { error } = await supabase.from('milestones').delete().eq('id', id).eq('user_id', userId)
  if (error) throw new Error(error.message)
}
