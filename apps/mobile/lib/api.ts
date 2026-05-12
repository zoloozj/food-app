import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { Platform } from 'react-native'

import { supabase } from './supabase'

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retryCount?: number
}

const MAX_RETRIES = 2
const RAW_API_URL = process.env.EXPO_PUBLIC_API_URL?.trim()
const WEB_API_URL = process.env.EXPO_PUBLIC_API_URL_WEB?.trim()

// On web, prefer the web-specific URL; fall back to localhost if the main URL is a LAN IP
const API_BASE_URL = Platform.OS === 'web'
  ? (WEB_API_URL ?? (RAW_API_URL && /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(RAW_API_URL) ? RAW_API_URL : 'http://localhost:3000'))
  : RAW_API_URL

let cachedAccessToken: string | null | undefined

if (Platform.OS !== 'web' && RAW_API_URL && /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(RAW_API_URL)) {
  console.warn(
    'EXPO_PUBLIC_API_URL points to localhost. Physical devices need a LAN IP or ngrok URL.',
  )
}

if (Platform.OS === 'web' && RAW_API_URL && !/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(RAW_API_URL)) {
  console.warn(
    `EXPO_PUBLIC_API_URL is a LAN IP (${RAW_API_URL}). Web browser may be blocked by CORS. Using: ${API_BASE_URL}`,
  )
}

supabase.auth
  .getSession()
  .then(({ data }) => {
    cachedAccessToken = data.session?.access_token ?? null
  })
  .catch(() => {
    cachedAccessToken = null
  })

supabase.auth.onAuthStateChange((_event, session) => {
  cachedAccessToken = session?.access_token ?? null
})

async function getAccessToken(): Promise<string | null> {
  if (cachedAccessToken !== undefined) return cachedAccessToken

  const {
    data: { session },
  } = await supabase.auth.getSession()
  cachedAccessToken = session?.access_token ?? null
  return cachedAccessToken
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function isRetryable(error: AxiosError): boolean {
  const status = error.response?.status
  return !status || status === 408 || status === 429 || status >= 500
}

function canRetryRequest(config: RetryableRequestConfig): boolean {
  const method = config.method?.toLowerCase()
  return method === 'get' || method === 'head' || method === 'options' || config.url === '/api/ai/search'
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
})

api.interceptors.request.use(async (config) => {
  const accessToken = await getAccessToken()

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Only attempt token refresh if we had a session
      if (cachedAccessToken) {
        const { data } = await supabase.auth.refreshSession()
        if (data.session) {
          cachedAccessToken = data.session.access_token
          const config = error.config as RetryableRequestConfig | undefined
          if (config) {
            config.headers = config.headers ?? {}
            config.headers.Authorization = `Bearer ${data.session.access_token}`
            config._retryCount = (config._retryCount ?? 0) + 1
            if (config._retryCount <= 1) return api(config)
          }
        } else {
          cachedAccessToken = null
          await supabase.auth.signOut()
        }
      }
    }

    const config = error.config as RetryableRequestConfig | undefined
    if (config && canRetryRequest(config) && isRetryable(error)) {
      const retryCount = config._retryCount ?? 0
      if (retryCount < MAX_RETRIES) {
        config._retryCount = retryCount + 1
        await delay(450 * config._retryCount)
        return api(config)
      }
    }

    return Promise.reject(error)
  },
)

export default api
