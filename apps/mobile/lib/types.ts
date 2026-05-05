export interface Recipe {
  id: string
  name_mn: string
  name_en: string | null
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  suitable_for: string[]
  prep_minutes: number
  difficulty: 'easy' | 'medium' | 'hard'
  image_url: string | null
  description_mn: string | null
}

export interface UserProfile {
  id: string
  age: number | null
  weight_kg: number | null
  height_cm: number | null
  goal: string | null
  conditions: string[]
  allergies: string[]
  activity_level: string | null
  subscription_tier: 'free' | 'pro' | 'business'
}

export interface MealPlanDay {
  date: string
  breakfast: Recipe & { reason: string }
  lunch: Recipe & { reason: string }
  dinner: Recipe & { reason: string }
  total_calories: number
}

export type MealPlan = MealPlanDay[]

// DB-д хадгалагдах дэглэмийн бүтэц
export type StoredPlannedMeal = {
  recipe_id: string
  reason: string
  name_mn?: string
}

export type StoredPlanDay = {
  date: string
  breakfast: StoredPlannedMeal
  lunch: StoredPlannedMeal
  dinner: StoredPlannedMeal
  total_calories: number
}

export interface DBMealPlan {
  id: string
  user_id: string
  name_mn: string
  days: 7 | 30
  goal: string | null
  plan: StoredPlanDay[]
  is_active: boolean
  starts_at: string
  expires_at: string
  generated_at: string
  generated_by_ai: boolean
  meals_completed: number
  total_meals: number
  created_at: string
  updated_at: string | null
}
