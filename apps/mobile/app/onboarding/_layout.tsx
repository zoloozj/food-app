import { Stack } from 'expo-router'

import { Theme } from '@/lib/theme'

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: Theme.colors.bg },
      }}
    />
  )
}
