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

    async function checkRouting() {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!mounted) return

      const inAuth = segments[0] === '(auth)'
      const inOnboarding = segments[0] === 'onboarding'

      if (!session) {
        if (!inAuth) router.replace('/(auth)/login')
        return
      }

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('onboarded_at')
        .eq('id', session.user.id)
        .maybeSingle()

      if (!mounted) return

      if (!profile?.onboarded_at) {
        if (!inOnboarding) router.replace('/onboarding')
      } else if (inAuth || inOnboarding) {
        router.replace('/(tabs)')
      }
    }

    void checkRouting()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const inAuth = segments[0] === '(auth)'
      const inOnboarding = segments[0] === 'onboarding'

      if (!session) {
        if (!inAuth) router.replace('/(auth)/login')
        return
      }

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('onboarded_at')
        .eq('id', session.user.id)
        .maybeSingle()

      if (!profile?.onboarded_at) {
        if (!inOnboarding) router.replace('/onboarding')
      } else if (inAuth || inOnboarding) {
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
