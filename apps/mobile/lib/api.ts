import axios from 'axios'

import { supabase } from './supabase'

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 30000,
})

api.interceptors.request.use(async (config) => {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session) {
    config.headers.Authorization = `Bearer ${session.access_token}`
  }

  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error: { response?: { status?: number } }) => {
    if (error.response?.status === 401) {
      await supabase.auth.signOut()
    }

    return Promise.reject(error)
  },
)

export default api
