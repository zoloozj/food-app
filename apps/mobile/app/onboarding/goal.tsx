import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useGoBack } from '@/hooks/useGoBack'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Theme } from '@/lib/theme'
import { useOnboardingStore } from '@/lib/onboarding-store'

type Goal = 'lose_weight' | 'gain_weight' | 'maintain' | 'fitness' | 'general'

const GOALS: { value: Goal; emoji: string; title: string; features: string[] }[] = [
  {
    value: 'lose_weight',
    emoji: '🔥',
    title: 'Жин хасах',
    features: ['Илчлэг бага хоол', 'Уураг ихтэй'],
  },
  {
    value: 'gain_weight',
    emoji: '💪',
    title: 'Жин нэмэх',
    features: ['Уураг өндөр', 'Илчлэг хангалттай'],
  },
  {
    value: 'maintain',
    emoji: '⚖️',
    title: 'Жин хадгалах',
    features: ['Тэнцвэртэй хооллолт'],
  },
  {
    value: 'fitness',
    emoji: '🏋️',
    title: 'Фитнес',
    features: ['Дасгалтай уялдсан', 'Макро тэнцвэртэй'],
  },
  {
    value: 'general',
    emoji: '🌱',
    title: 'Эрүүл байх',
    features: ['Олон төрлийн хоол'],
  },
]

export default function GoalScreen() {
  const router = useRouter()
  const goBack = useGoBack()
  const { data, setData } = useOnboardingStore()
  const [goal, setGoal] = useState<Goal>((data.goal as Goal | undefined) ?? 'maintain')

  function handleContinue() {
    setData({ goal })
    router.push('/onboarding/preferences')
  }

  return (
    <OnboardingLayout
      step={3}
      total={5}
      title="Юу хийхийг хүсэж байна вэ?"
      subtitle="Зорилгод тохирсон жор, хооллолтын санал болгоно"
      onNext={handleContinue}
      onBack={goBack}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Theme.space.xxxl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.space.md }}>
          {GOALS.map((item) => {
            const selected = goal === item.value
            return (
              <Pressable
                key={item.value}
                onPress={() => setGoal(item.value)}
                accessibilityLabel={`${item.title}: ${item.features.join(', ')}`}
                accessibilityRole="button"
                accessibilityHint={selected ? 'Сонгогдсон' : 'Энэ зорилгыг сонгох'}
                accessibilityState={{ selected }}
                style={({ pressed }) => ({
                  width: '47%',
                  minHeight: 150,
                  borderRadius: Theme.radius.lg,
                  borderWidth: selected ? 2 : 0.5,
                  borderColor: selected ? Theme.colors.primary : Theme.colors.borderLight,
                  backgroundColor: selected ? Theme.colors.primaryLight : Theme.colors.surface,
                  padding: Theme.space.lg,
                  opacity: pressed ? 0.95 : 1,
                })}
              >
                <Text style={{ fontSize: 32, marginBottom: Theme.space.sm }}>{item.emoji}</Text>
                <Text
                  style={{
                    fontSize: Theme.font.base,
                    fontFamily: Theme.font.familyMedium,
                    color: selected ? Theme.colors.primaryText : Theme.colors.text,
                    marginBottom: Theme.space.sm,
                  }}
                >
                  {item.title}
                </Text>
                {item.features.map((feature) => (
                  <Text
                    key={feature}
                    style={{
                      fontSize: Theme.font.xs,
                      color: selected ? Theme.colors.primaryDark : Theme.colors.textMuted,
                      lineHeight: 18,
                    }}
                  >
                    {feature}
                  </Text>
                ))}
                {selected ? (
                  <View style={{ position: 'absolute', top: 12, right: 12 }}>
                    <Ionicons name="checkmark-circle" size={22} color={Theme.colors.primary} />
                  </View>
                ) : null}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
    </OnboardingLayout>
  )
}
