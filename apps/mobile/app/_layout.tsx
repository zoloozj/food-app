import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect, useRef } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { ErrorBoundary } from '../components/ErrorBoundary'
import { Theme } from '../lib/theme'
import { supabase } from '../lib/supabase'

// Native splash screen-ийг font дуусах хүртэл харуулсан хэвээр байлга.
// Үүнгүйгээр font ачаалах (~100-300ms) үед `return null` нь Expo Router-г
// алфавитын дарааллаар эхний route болох (auth)/login-г товч харуулдаг.
SplashScreen.preventAutoHideAsync().catch(() => {})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      retryDelay: 1000,
    },
  },
})

function AuthGuard() {
  const router = useRouter()
  const segments = useSegments()
  const segmentRef = useRef(segments[0])
  segmentRef.current = segments[0]

  useEffect(() => {
    let mounted = true

    async function applyRouting(session: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']) {
      const seg = segmentRef.current
      const inAuth = seg === '(auth)'
      const inOnboarding = seg === 'onboarding'

      if (!session) {
        // Guest хэрэглэгч tabs-д чөлөөтэй байна, гэхдээ (auth) эсвэл
        // onboarding дотор байвал tabs руу буцаана.
        if (inAuth || inOnboarding) router.replace('/(tabs)')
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

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!mounted) return
      await applyRouting(session)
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
      // Invalidate session-dependent queries so protected screens
      // immediately reflect the new auth state (fixes staleTime: Infinity issue)
      void queryClient.invalidateQueries({ queryKey: ['session'] })
      void queryClient.invalidateQueries({ queryKey: ['user-profile'] })
    })

    return () => {
      mounted = false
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

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {})
    }
  }, [fontsLoaded, fontError])

  if (!fontsLoaded && !fontError) return null

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SafeAreaProvider>
          <AuthGuard />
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
