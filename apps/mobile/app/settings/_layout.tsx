import { Stack } from 'expo-router'

import { Theme } from '@/lib/theme'

export default function SettingsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: Theme.colors.bg,
        },
        headerShadowVisible: false,
        headerTintColor: Theme.colors.text,
        headerTitleStyle: {
          fontFamily: Theme.font.familyMedium,
          fontSize: Theme.font.base,
        },
        headerBackTitle: 'Буцах',
        contentStyle: { backgroundColor: Theme.colors.bg },
      }}
    >
      <Stack.Screen name="personal" options={{ title: 'Хувийн мэдээлэл' }} />
      <Stack.Screen name="goal" options={{ title: 'Зорилго' }} />
      <Stack.Screen name="preferences" options={{ title: 'Хоолны хэв маяг' }} />
      <Stack.Screen name="health" options={{ title: 'Эрүүл мэнд' }} />
      <Stack.Screen name="[screen]" options={{ title: 'Тохиргоо' }} />
    </Stack>
  )
}
