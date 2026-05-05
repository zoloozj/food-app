import { create } from 'zustand'

import type { MealPlan, UserProfile } from './types'

interface AppStore {
  userProfile: UserProfile | null
  mealPlan: MealPlan | null
  setUserProfile: (profile: UserProfile) => void
  setMealPlan: (plan: MealPlan) => void
  clear: () => void
}

export const useAppStore = create<AppStore>((set) => ({
  userProfile: null,
  mealPlan: null,
  setUserProfile: (profile) => set({ userProfile: profile }),
  setMealPlan: (plan) => set({ mealPlan: plan }),
  clear: () => set({ userProfile: null, mealPlan: null }),
}))
