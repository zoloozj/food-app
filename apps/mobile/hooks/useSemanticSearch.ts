import { useMutation } from '@tanstack/react-query'

import api from '../lib/api'

export type SearchRecipeResult = {
  id: string
  name_mn: string
  category: string
  categories: string[]
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  calories: number
  suitable_for: string[]
  prep_minutes: number
  difficulty: 'easy' | 'medium' | 'hard'
  image_url: string | null
  description_mn: string | null
  similarity: number
  reason?: string
}

type SearchResponse = {
  recipes: SearchRecipeResult[]
  query: string
  is_limited: boolean
  error?: string
}

type SearchParams = {
  query: string
  meal_type?: string
  difficulty?: string
  categories?: string[]
  suitable_for?: string
  limit?: number
}

export function useSemanticSearch() {
  return useMutation({
    mutationFn: async (params: SearchParams): Promise<SearchResponse> => {
      const res = await api.post<SearchResponse>('/api/ai/search', params)
      return res.data
    },
  })
}
