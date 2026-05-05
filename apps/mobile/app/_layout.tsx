import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Stack, useRouter, useSegments } from 'expo-router'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { supabase } from '../lib/supabase'

const queryClient = new QueryClient()

function AuthGuard() {
  const router = useRouter()
  const segments = useSegments()

  useEffect(() => {
    let mounted = true

    async function syncSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!mounted) {
        return
      }

      const inAuthGroup = segments[0] === '(auth)'

      if (!session && !inAuthGroup) {
        router.replace('/(auth)/login')
      }

      if (session && inAuthGroup) {
        router.replace('/(tabs)')
      }
    }

    void syncSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const inAuthGroup = segments[0] === '(auth)'

      if (!session && !inAuthGroup) {
        router.replace('/(auth)/login')
      }

      if (session && inAuthGroup) {
        router.replace('/(tabs)')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [router, segments])

  return null
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <AuthGuard />
        <Stack screenOptions={{ headerShown: false }} />
      </SafeAreaProvider>
    </QueryClientProvider>
  )
}
