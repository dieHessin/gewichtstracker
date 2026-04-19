export type MealCategory = 'A' | 'B' | 'C' | 'Kein Essen'

export interface Profile {
  id: string
  email: string | null
  start_weight: number
  main_goal_weight: number
  height_cm?: number | null
  weekly_budget?: number
  water_goal_liters?: number
  updated_at: string
}

export interface Entry {
  id: string
  user_id: string
  date: string
  weight: number | null
  lunch: MealCategory | null
  dinner: MealCategory | null
  created_at: string
  breakfast?: MealCategory | null
  snack?: MealCategory | null
  reason_c?: string | null
  water_liters?: number | null
  active_minutes?: number | null
}

export interface Milestone {
  id: string
  user_id: string
  target_weight: number | null
  completed: boolean
  created_at?: string
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Omit<Profile, 'updated_at'> & { updated_at?: string }; Update: Partial<Profile> }
      entries: { Row: Entry; Insert: Omit<Entry, 'id' | 'created_at'> & { id?: string; created_at?: string }; Update: Partial<Entry> }
      milestones: { Row: Milestone; Insert: Omit<Milestone, 'id'> & { id?: string }; Update: Partial<Milestone> }
    }
  }
}
