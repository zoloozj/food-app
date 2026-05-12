import { create } from 'zustand'

interface OnboardingData {
  gender?: 'male' | 'female' | 'other'
  age?: number
  weight_kg?: number
  height_cm?: number
  activity_level?: string
  goal?: string
  food_styles?: string[]
  skill_level?: string
  household_size?: number
  allergies?: string[]
  conditions?: string[]
}

interface OnboardingStore {
  step: number
  data: OnboardingData
  setData: (data: Partial<OnboardingData>) => void
  reset: () => void
}

export const useOnboardingStore = create<OnboardingStore>((set) => ({
  step: 1,
  data: {
    household_size: 1,
    allergies: [],
    conditions: [],
  },
  setData: (data) => set((state) => ({ data: { ...state.data, ...data } })),
  reset: () => set({ step: 1, data: { household_size: 1, allergies: [], conditions: [] } }),
}))
