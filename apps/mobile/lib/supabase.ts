import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

declare const __DEV__: boolean

// Validates a required env var and returns its value.
// Throws with a clear message so ErrorBoundary can surface it — avoids silent
// undefined crashes from the ! assertion pattern.
function getEnvVar(key: string): string {
  const val = (process.env as Record<string, string | undefined>)[key]
  if (!val) {
    const msg =
      `[Chef AI] Missing required env variable: ${key}\n` +
      `Add it to apps/mobile/.env:\n  ${key}=<your-value>\n` +
      `See apps/mobile/.env.example for reference.`
    if (__DEV__) console.error(msg)
    throw new Error(msg)
  }
  return val
}

const WebStorageAdapter = {
  getItem: (key: string) => Promise.resolve(globalThis.localStorage?.getItem(key) ?? null),
  setItem: (key: string, value: string) => {
    globalThis.localStorage?.setItem(key, value)
    return Promise.resolve()
  },
  removeItem: (key: string) => {
    globalThis.localStorage?.removeItem(key)
    return Promise.resolve()
  },
}

const NativeSecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
}

const storageAdapter = Platform.OS === 'web' ? WebStorageAdapter : NativeSecureStoreAdapter

// Lazy singleton — client is created on first property access, not at import
// time. This means a missing .env throws during rendering (ErrorBoundary can
// catch it) rather than crashing the module before React mounts.
let _client: ReturnType<typeof createClient> | null = null

function getClient(): ReturnType<typeof createClient> {
  if (!_client) {
    _client = createClient(
      getEnvVar('EXPO_PUBLIC_SUPABASE_URL'),
      getEnvVar('EXPO_PUBLIC_SUPABASE_ANON_KEY'),
      {
        auth: {
          storage: storageAdapter,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      },
    )
  }
  return _client
}

export const supabase = new Proxy({} as ReturnType<typeof createClient>, {
  get(_target, prop: string | symbol) {
    return Reflect.get(getClient(), prop)
  },
})
