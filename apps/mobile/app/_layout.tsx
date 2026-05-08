import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useFonts } from 'expo-font'
import { Stack, useRouter, useSegments } from 'expo-router'
import { useEffect, useRef } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { Theme } from '../lib/theme'
import { supabase } from '../lib/supabase'

const queryClient = new QueryClient()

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

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!mounted) return
      await applyRouting(session)
    }

    void init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth event:', event)
      if (event === 'SIGNED_OUT' || !session) {
        queryClient.clear()
        if (segmentRef.current !== '(auth)') router.replace('/(auth)/login')
        return
      }

      if (event === 'TOKEN_REFRESHED') return
      await applyRouting(session)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  return null
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    'Inter': require('../assets/fonts/Inter_24pt-Regular.ttf'),
    'Inter-Medium': require('../assets/fonts/Inter_24pt-Medium.ttf'),
    'Inter-Semibold': require('../assets/fonts/Inter_24pt-SemiBold.ttf'),
  })

  if (!fontsLoaded) return null

  return (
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
  )
}
