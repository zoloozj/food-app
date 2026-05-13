import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useGoBack } from '@/hooks/useGoBack'
import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'

import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Theme } from '@/lib/theme'
import { useOnboardingStore } from '@/lib/onboarding-store'

type Gender = 'male' | 'female' | 'other'
type ActivityLevel = 'low' | 'medium' | 'high'

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Эрэгтэй' },
  { value: 'female', label: 'Эмэгтэй' },
  { value: 'other', label: 'Хэлэхгүй' },
]

const ACTIVITY_OPTIONS: { value: ActivityLevel; emoji: string; title: string; desc: string }[] = [
  { value: 'low', emoji: '🪑', title: 'Бага идэвхтэй', desc: 'Суугаа ажил' },
  { value: 'medium', emoji: '🚶', title: 'Дунд', desc: 'Өдөр тутам алхдаг' },
  { value: 'high', emoji: '🏃', title: 'Их идэвхтэй', desc: 'Тогтмол спорт' },
]

function parseNum(val: string, min: number, max: number): number | undefined {
  const n = Number(val.replace(',', '.'))
  if (!Number.isFinite(n) || !val.trim()) return undefined
  if (n < min || n > max) return undefined
  return n
}

export default function PersonalScreen() {
  const router = useRouter()
  const goBack = useGoBack()
  const { data, setData } = useOnboardingStore()

  const [gender, setGender] = useState<Gender | undefined>(data.gender)
  const [age, setAge] = useState(data.age ? String(data.age) : '')
  const [weight, setWeight] = useState(data.weight_kg ? String(data.weight_kg) : '')
  const [height, setHeight] = useState(data.height_cm ? String(data.height_cm) : '')
  const [activity, setActivity] = useState<ActivityLevel | undefined>(
    data.activity_level as ActivityLevel | undefined,
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const ageNum = parseNum(age, 15, 80)
  const weightNum = parseNum(weight, 40, 150)
  const heightNum = parseNum(height, 140, 210)
  const canContinue = !!ageNum && !!weightNum && !!heightNum && !!activity

  function validate(): boolean {
    const nextErrors: Record<string, string> = {}
    if (!ageNum) nextErrors.age = 'Нас 15-80 хооронд байна уу'
    if (!weightNum) nextErrors.weight = 'Жин 40-150 кг хооронд байна уу'
    if (!heightNum) nextErrors.height = 'Өндөр 140-210 см хооронд байна уу'
    if (!activity) nextErrors.activity = 'Идэвхжилийн түвшин сонгоно уу'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleContinue() {
    if (!validate()) return
    setData({
      gender,
      age: ageNum,
      weight_kg: weightNum,
      height_cm: heightNum,
      activity_level: activity,
    })
    router.push('/onboarding/goal')
  }

  return (
    <OnboardingLayout
      step={2}
      total={5}
      title="Танай тухай"
      subtitle="Илчлэг, тэжээллэг чанарыг тооцоход хэрэгтэй"
      onNext={handleContinue}
      onBack={goBack}
      nextDisabled={!canContinue}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Theme.space.xxxl }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ marginBottom: Theme.space.lg }}>
          <Text
            style={{
              fontSize: Theme.font.sm,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              marginBottom: Theme.space.md,
            }}
          >
            Хүйс
          </Text>
          <View style={{ flexDirection: 'row', gap: Theme.space.sm }}>
            {GENDER_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                onPress={() => setGender(option.value)}
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityHint="Хүйсийн сонголт"
                accessibilityState={{ selected: gender === option.value }}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 46,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderRadius: Theme.radius.md,
                  backgroundColor:
                    gender === option.value ? Theme.colors.primaryLight : Theme.colors.surface,
                  borderWidth: gender === option.value ? 2 : 0.5,
                  borderColor:
                    gender === option.value ? Theme.colors.primary : Theme.colors.borderLight,
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    fontFamily: Theme.font.familyMedium,
                    color:
                      gender === option.value ? Theme.colors.primaryText : Theme.colors.textSecondary,
                  }}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <FormField
          label="Нас"
          value={age}
          onChange={setAge}
          placeholder="25"
          unit="нас"
          keyboardType="number-pad"
          error={errors.age}
        />

        <FormField
          label="Жин"
          value={weight}
          onChange={setWeight}
          placeholder="65"
          unit="кг"
          keyboardType="decimal-pad"
          error={errors.weight}
        />

        <FormField
          label="Өндөр"
          value={height}
          onChange={setHeight}
          placeholder="170"
          unit="см"
          keyboardType="decimal-pad"
          error={errors.height}
        />

        <Text
          style={{
            fontSize: Theme.font.sm,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: Theme.space.md,
            marginTop: Theme.space.lg,
          }}
        >
          Идэвхжилийн түвшин
        </Text>
        {errors.activity ? <ErrorText message={errors.activity} /> : null}

        {ACTIVITY_OPTIONS.map((item) => {
          const selected = activity === item.value
          return (
            <Pressable
              key={item.value}
              onPress={() => setActivity(item.value)}
              accessibilityLabel={`${item.title}: ${item.desc}`}
              accessibilityRole="button"
              accessibilityHint={selected ? 'Сонгогдсон' : 'Идэвхжилийн түвшин сонгох'}
              accessibilityState={{ selected }}
              style={({ pressed }) => ({
                backgroundColor: selected ? Theme.colors.primaryLight : Theme.colors.surface,
                borderRadius: Theme.radius.lg,
                borderWidth: selected ? 2 : 0.5,
                borderColor: selected ? Theme.colors.primary : Theme.colors.borderLight,
                padding: Theme.space.md,
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: Theme.space.sm,
                opacity: pressed ? 0.95 : 1,
              })}
            >
              <Text style={{ fontSize: 28, marginRight: Theme.space.md }}>{item.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: Theme.font.base,
                    fontFamily: Theme.font.familyMedium,
                    color: Theme.colors.text,
                  }}
                >
                  {item.title}
                </Text>
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    color: Theme.colors.textSecondary,
                    marginTop: 2,
                  }}
                >
                  {item.desc}
                </Text>
              </View>
              {selected ? (
                <Ionicons name="checkmark-circle" size={22} color={Theme.colors.primary} />
              ) : null}
            </Pressable>
          )
        })}
      </ScrollView>
    </OnboardingLayout>
  )
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  unit,
  keyboardType,
  error,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  unit: string
  keyboardType: 'number-pad' | 'decimal-pad'
  error?: string
}) {
  return (
    <View style={{ marginBottom: Theme.space.lg }}>
      <Text
        style={{
          fontSize: Theme.font.sm,
          fontFamily: Theme.font.familyMedium,
          color: Theme.colors.text,
          marginBottom: 8,
        }}
      >
        {label}
      </Text>
      {error ? <ErrorText message={error} /> : null}
      <View
        style={{
          backgroundColor: Theme.colors.surface,
          borderRadius: Theme.radius.md,
          borderWidth: 0.5,
          borderColor: error ? Theme.colors.danger : Theme.colors.borderLight,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: Theme.space.md,
          height: 52,
        }}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={Theme.colors.textMuted}
          keyboardType={keyboardType}
          accessibilityLabel={label}
          accessibilityHint={`${unit} оруулна уу`}
          style={{
            flex: 1,
            fontSize: Theme.font.lg,
            color: Theme.colors.text,
            fontFamily: Theme.font.family,
          }}
        />
        <Text
          style={{
            fontSize: Theme.font.sm,
            color: Theme.colors.textMuted,
          }}
        >
          {unit}
        </Text>
      </View>
    </View>
  )
}

function ErrorText({ message }: { message: string }) {
  return (
    <Text
      style={{
        fontSize: Theme.font.xs,
        color: Theme.colors.danger,
        marginBottom: Theme.space.sm,
      }}
    >
      {message}
    </Text>
  )
}
