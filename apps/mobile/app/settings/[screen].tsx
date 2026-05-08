import { Ionicons } from '@expo/vector-icons'
import { useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Card } from '@/components/ui/Card'
import { Theme } from '@/lib/theme'

const SCREEN_TITLES: Record<string, string> = {
  notifications: 'Мэдэгдэл',
  help: 'Тусламж',
  about: 'Апп тухай',
}

export default function SettingsPlaceholderScreen() {
  const { screen } = useLocalSearchParams<{ screen?: string }>()
  const key = typeof screen === 'string' ? screen : ''
  const title = SCREEN_TITLES[key] ?? 'Тохиргоо'
  const isAbout = key === 'about'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['bottom']}>
      <View style={{ flex: 1, justifyContent: 'center', padding: Theme.space.xl }}>
        <Card padding={Theme.space.xxl} style={{ alignItems: 'center' }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: Theme.colors.primaryLight,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: Theme.space.lg,
            }}
          >
            <Ionicons name="construct-outline" size={26} color={Theme.colors.primary} />
          </View>
          <Text
            style={{
              fontSize: Theme.font.xl,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              textAlign: 'center',
              marginBottom: Theme.space.sm,
            }}
          >
            {title}
          </Text>
          <Text
            style={{
              fontSize: Theme.font.base,
              color: Theme.colors.textSecondary,
              textAlign: 'center',
              lineHeight: 24,
            }}
          >
            {isAbout
              ? 'Хоолны AI - Эрүүл хооллолтын ухаалаг туслах. v1.0.0'
              : 'Энэ тохиргооны дэлгэрэнгүй хуудас дараагийн шинэчлэлтээр нэмэгдэнэ.'}
          </Text>
        </Card>
      </View>
    </SafeAreaView>
  )
}
