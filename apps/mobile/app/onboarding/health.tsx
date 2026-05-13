import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useGoBack } from '@/hooks/useGoBack'
import { useState } from 'react'
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  ToastAndroid,
  View,
} from 'react-native'

import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Card } from '@/components/ui/Card'
import api from '@/lib/api'
import { Theme } from '@/lib/theme'
import { useOnboardingStore } from '@/lib/onboarding-store'

const CONDITIONS = [
  { value: 'diabetes', label: 'Чихрийн шижин' },
  { value: 'hypertension', label: 'Цусны даралт ихсэлт' },
  { value: 'anemia', label: 'Цус багадалт' },
  { value: 'kidney', label: 'Бөөрний өвчин' },
  { value: 'liver', label: 'Элэгний өвчин' },
  { value: 'digestive', label: 'Ходоод гэдэсний асуудал' },
]

export default function HealthScreen() {
  const router = useRouter()
  const goBack = useGoBack()
  const { data, reset } = useOnboardingStore()

  const [conditions, setConditions] = useState<string[]>(data.conditions ?? [])
  const [saving, setSaving] = useState(false)
  const [savingMessage, setSavingMessage] = useState('')
  const [error, setError] = useState('')

  function toggleCondition(value: string) {
    setConditions((prev) =>
      prev.includes(value) ? prev.filter((condition) => condition !== value) : [...prev, value],
    )
  }

  async function handleFinish() {
    setSaving(true)
    setError('')
    setSavingMessage('Хадгалж байна...')

    try {
      await api.put('/api/user/profile', {
        age: data.age,
        weight_kg: data.weight_kg,
        height_cm: data.height_cm,
        activity_level: data.activity_level,
        goal: data.goal,
        food_style: data.food_styles?.join(',') ?? 'mixed',
        skill_level: data.skill_level,
        household_size: data.household_size ?? 1,
        allergies: data.allergies ?? [],
        conditions,
        onboarded_at: new Date().toISOString(),
      })

      setSavingMessage('AI таны эхний саналыг бэлдэж байна...')
      await new Promise((resolve) => setTimeout(resolve, 1200))

      reset()

      if (Platform.OS === 'android') {
        ToastAndroid.show('Тавтай морилно уу! Эхний саналаа үзнэ үү', ToastAndroid.LONG)
      }

      router.replace('/(tabs)')
    } catch {
      setError('Хадгалахад алдаа гарлаа. Дахин оролдоно уу.')
      setSaving(false)
      setSavingMessage('')
    }
  }

  return (
    <>
      <OnboardingLayout
        step={5}
        total={5}
        title="Эрүүл мэндийн нөхцөл"
        subtitle="Хэрэв байгаа бол хоолны санал түүнд тохирно (заавал биш)"
        onNext={handleFinish}
        onBack={goBack}
        nextLabel="Дуусгах"
        loading={saving}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: Theme.space.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          <Card
            padding={Theme.space.md}
            style={{
              backgroundColor: '#DBEAFE',
              borderColor: '#BFDBFE',
              marginBottom: Theme.space.xxl,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Theme.space.sm,
            }}
          >
            <Ionicons name="lock-closed-outline" size={18} color={Theme.colors.info} />
            <Text
              style={{
                flex: 1,
                fontSize: Theme.font.sm,
                color: Theme.colors.info,
                lineHeight: 20,
              }}
            >
              Энэ мэдээлэл бусдад харагдахгүй
            </Text>
          </Card>

          <View style={{ gap: Theme.space.md }}>
            {CONDITIONS.map((option) => {
              const checked = conditions.includes(option.value)
              return (
                <Pressable
                  key={option.value}
                  onPress={() => toggleCondition(option.value)}
                  accessibilityLabel={option.label}
                  accessibilityRole="button"
                  accessibilityHint={checked ? 'Сонгосон. Болиулахын тулд дар' : 'Энэ нөхцөлийг сонгох'}
                  accessibilityState={{ checked }}
                  style={({ pressed }) => ({
                    backgroundColor: checked ? Theme.colors.primaryLight : Theme.colors.surface,
                    borderRadius: Theme.radius.lg,
                    borderWidth: checked ? 2 : 0.5,
                    borderColor: checked ? Theme.colors.primary : Theme.colors.borderLight,
                    padding: Theme.space.md,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Theme.space.md,
                    opacity: pressed ? 0.95 : 1,
                  })}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 8,
                      borderWidth: checked ? 0 : 0.5,
                      borderColor: Theme.colors.border,
                      backgroundColor: checked ? Theme.colors.primary : Theme.colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {checked ? (
                      <Ionicons name="checkmark" size={16} color={Theme.colors.textInverse} />
                    ) : null}
                  </View>
                  <Text
                    style={{
                      flex: 1,
                      fontSize: Theme.font.base,
                      color: Theme.colors.text,
                    }}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          {error ? (
            <Text
              style={{
                marginTop: Theme.space.xl,
                borderRadius: Theme.radius.lg,
                backgroundColor: '#FEF2F2',
                padding: Theme.space.md,
                color: Theme.colors.danger,
                fontSize: Theme.font.sm,
                lineHeight: 20,
              }}
            >
              {error}
            </Text>
          ) : null}
        </ScrollView>
      </OnboardingLayout>

      {saving ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: 'rgba(10,10,10,0.45)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: Theme.space.xl,
          }}
        >
          <Card padding={Theme.space.xxxl} style={{ alignItems: 'center', width: 260 }}>
            <ActivityIndicator color={Theme.colors.primary} size="large" />
            <Text
              style={{
                fontSize: Theme.font.sm,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.textSecondary,
                textAlign: 'center',
                lineHeight: 20,
                marginTop: Theme.space.lg,
              }}
            >
              {savingMessage}
            </Text>
          </Card>
        </View>
      ) : null}
    </>
  )
}
