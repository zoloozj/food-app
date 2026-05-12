import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Theme } from '@/lib/theme'

type Props = {
  title?: string
  subtitle?: string
}

export function LoginGate({
  title = 'Нэвтрэх шаардлагатай',
  subtitle = 'Энэ хэсгийг ашиглахын тулд нэвтэрнэ үү',
}: Props) {
  const router = useRouter()

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Theme.space.xl }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: 36,
            backgroundColor: Theme.colors.primaryLight,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: Theme.space.xl,
          }}
        >
          <Ionicons name="person-outline" size={32} color={Theme.colors.primary} />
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
            fontSize: Theme.font.sm,
            color: Theme.colors.textSecondary,
            textAlign: 'center',
            marginBottom: Theme.space.xxxl,
            lineHeight: 20,
          }}
        >
          {subtitle}
        </Text>

        <Pressable
          onPress={() => router.push('/(auth)/login')}
          style={({ pressed }) => ({
            backgroundColor: Theme.colors.primary,
            borderRadius: Theme.radius.md,
            paddingVertical: Theme.space.md,
            paddingHorizontal: Theme.space.xl,
            width: '100%',
            alignItems: 'center',
            marginBottom: Theme.space.md,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text
            style={{
              fontSize: Theme.font.base,
              fontFamily: Theme.font.familyMedium,
              color: '#fff',
            }}
          >
            Нэвтрэх
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(auth)/signup')}
          style={({ pressed }) => ({
            backgroundColor: Theme.colors.surface,
            borderRadius: Theme.radius.md,
            paddingVertical: Theme.space.md,
            paddingHorizontal: Theme.space.xl,
            width: '100%',
            alignItems: 'center',
            borderWidth: 0.5,
            borderColor: Theme.colors.borderLight,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Text
            style={{
              fontSize: Theme.font.base,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
            }}
          >
            Бүртгүүлэх
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}
