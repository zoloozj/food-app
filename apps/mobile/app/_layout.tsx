import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ErrorBoundary } from '../components/ErrorBoundary'
import { Theme } from '../lib/theme'
import { supabase } from '../lib/supabase'

// Splash-ийг font болон auth хоёулаа бэлэн болтол нуухгүй байлга.
// Үүнгүйгээр font/auth-аас өмнө (auth)/login screen мөчид харагддаг.
SplashScreen.preventAutoHideAsync().catch(() => {})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      retryDelay: 1000,
    },
  },
})

function AuthGuard({ onReady }: { onReady: () => void }) {
  const router = useRouter()
  const segments = useSegments()
  const segmentRef = useRef(segments[0])
  segmentRef.current = segments[0]
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  useEffect(() => {
    let mounted = true
    let readyFired = false

    function signalReady() {
      if (!readyFired) {
        readyFired = true
        onReadyRef.current()
      }
    }

    async function applyRouting(session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']) {
      const seg = segmentRef.current
      const inAuth = seg === '(auth)'
      const inOnboarding = seg === 'onboarding'

      if (!session) {
        if (inAuth || inOnboarding) router.replace('/(tabs)')
        return
      }

      const { data: profileRaw } = await supabase
        .from('user_profiles')
        .select('onboarded_at')
        .eq('id', session.user.id)
        .maybeSingle()
      const profile = profileRaw as { onboarded_at: string | null } | null

      if (!mounted) return

      if (!profile?.onboarded_at) {
        if (!inOnboarding) router.replace('/onboarding')
      } else if (inAuth || inOnboarding) {
        router.replace('/(tabs)')
      }
    }

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!mounted) return
      await applyRouting(session)
      signalReady()
      if (session) {
        void queryClient.invalidateQueries({ queryKey: ['session'] })
        void queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      }
    }

    void init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        queryClient.clear()
        const seg = segmentRef.current
        if (seg === 'onboarding') router.replace('/(tabs)')
        return
      }

      if (!session) return

      if (event === 'TOKEN_REFRESHED') return
      await applyRouting(session)
      void queryClient.invalidateQueries({ queryKey: ['session'] })
      void queryClient.invalidateQueries({ queryKey: ['user-profile'] })
    })

    return () => {
      mounted = false
      signalReady()
      subscription.unsubscribe()
    }
  }, [])

  return null
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'Inter': require('../assets/fonts/Inter_24pt-Regular.ttf'),
    'Inter-Medium': require('../assets/fonts/Inter_24pt-Medium.ttf'),
    'Inter-Semibold': require('../assets/fonts/Inter_24pt-SemiBold.ttf'),
  })
  const [authReady, setAuthReady] = useState(false)
  const handleAuthReady = useCallback(() => setAuthReady(true), [])

  useEffect(() => {
    if ((fontsLoaded || fontError) && authReady) {
      SplashScreen.hideAsync().catch(() => {})
    }
  }, [fontsLoaded, fontError, authReady])

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AuthGuard onReady={handleAuthReady} />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Theme.colors.bg } }}>
            <Stack.Screen
              name="chat"
              options={{
                headerShown: false,
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
          </Stack>
        </SafeAreaProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
