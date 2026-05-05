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
