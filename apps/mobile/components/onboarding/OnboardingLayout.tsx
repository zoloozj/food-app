import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { Theme } from '@/lib/theme'

interface Props {
  step: number
  total: number
  title: string
  subtitle?: string
  children: ReactNode
  onNext: () => void
  onBack?: () => void
  nextLabel?: string
  nextDisabled?: boolean
  loading?: boolean
  showSkip?: boolean
}

export function OnboardingLayout({
  step,
  total,
  title,
  subtitle,
  children,
  onNext,
  onBack,
  nextLabel = 'Үргэлжлүүлэх',
  nextDisabled = false,
  loading = false,
  showSkip = false,
}: Props) {
  const router = useRouter()

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top', 'bottom']}>
      <View
        style={{
          paddingHorizontal: Theme.space.xl,
          paddingVertical: Theme.space.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {onBack ? (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => ({
              width: 40,
              height: 40,
              justifyContent: 'center',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Ionicons name="chevron-back" size={24} color={Theme.colors.text} />
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}

        <View style={{ flex: 1, marginHorizontal: Theme.space.lg }}>
          <View
            style={{
              height: 4,
              backgroundColor: Theme.colors.borderLight,
              borderRadius: 2,
            }}
          >
            <View
              style={{
                height: '100%',
                width: `${(step / total) * 100}%`,
                backgroundColor: Theme.colors.primary,
                borderRadius: 2,
              }}
            />
          </View>
        </View>

        {showSkip ? (
          <Pressable onPress={() => router.replace('/(tabs)')} style={{ minWidth: 40 }}>
            <Text
              style={{
                fontSize: Theme.font.sm,
                color: Theme.colors.textMuted,
                fontFamily: Theme.font.familyMedium,
                textAlign: 'right',
              }}
            >
              Алгасах
            </Text>
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <View style={{ flex: 1, paddingHorizontal: Theme.space.xl, paddingTop: Theme.space.lg }}>
        <Text
          style={{
            fontSize: Theme.font.xxl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            letterSpacing: 0,
            marginBottom: subtitle ? 6 : Theme.space.xl,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={{
              fontSize: Theme.font.base,
              color: Theme.colors.textSecondary,
              marginBottom: Theme.space.xxl,
              lineHeight: 24,
            }}
          >
            {subtitle}
          </Text>
        ) : null}

        {children}
      </View>

      <View
        style={{
          paddingHorizontal: Theme.space.xl,
          paddingTop: Theme.space.md,
          paddingBottom: Theme.space.lg,
          borderTopWidth: 0.5,
          borderTopColor: Theme.colors.borderLight,
          backgroundColor: Theme.colors.surface,
        }}
      >
        <Button
          title={nextLabel}
          onPress={onNext}
          variant="primary"
          size="lg"
          fullWidth
          disabled={nextDisabled}
          loading={loading}
        />
      </View>
    </SafeAreaView>
  )
}
