import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthProvider'
import { updateProfile } from '@/services/profile'
import {
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
} from '@/services/milestones'
import { getEntries } from '@/services/entries'
import type { Milestone } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

export function Goals() {
  const { user, profile, refreshProfile } = useAuth()
  const userId = user?.id ?? ''
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [mainGoal, setMainGoal] = useState(profile?.main_goal_weight ?? 0)
  const [startWeight, setStartWeight] = useState(profile?.start_weight ?? 0)
  const [heightCm, setHeightCm] = useState(
    profile?.height_cm != null ? String(profile.height_cm) : ''
  )
  const [weeklyBudget, setWeeklyBudget] = useState(profile?.weekly_budget ?? 3)
  const [waterGoalLiters, setWaterGoalLiters] = useState(
    profile?.water_goal_liters != null ? String(profile.water_goal_liters) : '1.5'
  )
  const [newMilestone, setNewMilestone] = useState('')
  const [saving, setSaving] = useState(false)
  const [latestWeight, setLatestWeight] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const list = await getMilestones(userId)
      if (!cancelled) setMilestones(list)
    }
    load()
    return () => { cancelled = true }
  }, [userId])

  useEffect(() => {
    setMainGoal(profile?.main_goal_weight ?? 0)
    setStartWeight(profile?.start_weight ?? 0)
    setHeightCm(profile?.height_cm != null ? String(profile.height_cm) : '')
    setWeeklyBudget(profile?.weekly_budget ?? 3)
    setWaterGoalLiters(profile?.water_goal_liters != null ? String(profile.water_goal_liters) : '1.5')
  }, [profile])

  useEffect(() => {
    let cancelled = false
    getEntries(userId).then((entries) => {
      if (cancelled) return
      const withWeight = entries
        .filter((e) => e.weight != null)
        .sort((a, b) => b.date.localeCompare(a.date))
      setLatestWeight(withWeight[0]?.weight ?? null)
    })
    return () => { cancelled = true }
  }, [userId])

  const current = latestWeight ?? profile?.start_weight ?? 0
  const start = profile?.start_weight ?? 0
  const goal = profile?.main_goal_weight ?? 0
  const totalDiff = start - goal
  const progressPercent =
    totalDiff !== 0 ? Math.min(100, Math.max(0, ((start - current) / totalDiff) * 100)) : 0

  async function saveProfile() {
    setSaving(true)
    await updateProfile(userId, {
      start_weight: startWeight || undefined,
      main_goal_weight: mainGoal || undefined,
      height_cm: heightCm === '' ? null : Number(heightCm),
      weekly_budget: weeklyBudget || undefined,
      water_goal_liters: waterGoalLiters === '' ? undefined : Number(waterGoalLiters),
    })
    await refreshProfile()
    setSaving(false)
  }

  async function addMilestone() {
    const v = parseFloat(newMilestone)
    if (Number.isNaN(v)) return
    const { data } = await createMilestone(userId, v)
    if (data) {
      setMilestones((prev) => [...prev, data].sort((a, b) => (a.target_weight ?? 0) - (b.target_weight ?? 0)))
      setNewMilestone('')
    }
  }

  async function toggleMilestone(m: Milestone) {
    await updateMilestone(userId, m.id, { completed: !m.completed })
    setMilestones((prev) =>
      prev.map((x) => (x.id === m.id ? { ...x, completed: !x.completed } : x))
    )
  }

  async function removeMilestone(m: Milestone) {
    await deleteMilestone(userId, m.id)
    setMilestones((prev) => prev.filter((x) => x.id !== m.id))
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Ziele</h1>

      <Card>
        <CardHeader>
          <CardTitle>Hauptziel & Stammdaten</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Startgewicht (kg)</label>
              <input
                type="number"
                step="0.1"
                value={startWeight || ''}
                onChange={(e) => setStartWeight(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Zielgewicht (kg)</label>
              <input
                type="number"
                step="0.1"
                value={mainGoal || ''}
                onChange={(e) => setMainGoal(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Größe (cm)</label>
              <input
                type="number"
                step="1"
                min="0"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
                placeholder="z. B. 175"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Wochen-Budget (C-Joker)</label>
              <input
                type="number"
                min="1"
                max="10"
                value={weeklyBudget}
                onChange={(e) => setWeeklyBudget(Number(e.target.value) || 3)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Wasser-Tagesziel (L)</label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                value={waterGoalLiters}
                onChange={(e) => setWaterGoalLiters(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
                placeholder="z. B. 1.5"
              />
            </div>
          </div>
          <Button onClick={saveProfile} disabled={saving}>
            {saving ? 'Speichern…' : 'Speichern'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fortschritt zum Hauptziel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6">
            <div className="relative w-32 h-32 flex-shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="2"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="2"
                  strokeDasharray={`${progressPercent}, 100`}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold text-slate-800">{progressPercent.toFixed(0)} %</span>
              </div>
            </div>
            <div className="text-sm text-slate-600">
              <p>Aktuell: <strong>{current} kg</strong></p>
              <p>Ziel: <strong>{goal} kg</strong></p>
              <p>Noch: <strong>{(current - goal).toFixed(1)} kg</strong></p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Meilensteine</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <input
              type="number"
              step="0.1"
              placeholder="Zielgewicht (kg)"
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
              className="flex-1 px-4 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-primary-500"
            />
            <Button onClick={addMilestone} disabled={!newMilestone.trim()}>
              Hinzufügen
            </Button>
          </div>
          <ul className="space-y-2">
            {milestones.map((m) => (
              <li
                key={m.id}
                className={cn(
                  'flex items-center justify-between py-2 px-3 rounded-xl border border-slate-200',
                  m.completed && 'bg-green-50 border-green-200'
                )}
              >
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={m.completed}
                    onChange={() => toggleMilestone(m)}
                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className={cn(m.completed && 'line-through text-slate-500')}>
                    {m.target_weight} kg
                  </span>
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeMilestone(m)}
                  className="text-red-600 hover:bg-red-50"
                >
                  Entfernen
                </Button>
              </li>
            ))}
          </ul>
          {milestones.length === 0 && (
            <p className="text-slate-500 text-sm">Noch keine Meilensteine. Fügen Sie ein Zielgewicht hinzu.</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
