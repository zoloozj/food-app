import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { useGoBack } from '@/hooks/useGoBack'
import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'

import { OnboardingLayout } from '@/components/onboarding/OnboardingLayout'
import { Card } from '@/components/ui/Card'
import { Theme } from '@/lib/theme'
import { useOnboardingStore } from '@/lib/onboarding-store'

type SkillLevel = 'beginner' | 'intermediate' | 'advanced'

const FOOD_STYLES: { value: string; emoji: string; label: string }[] = [
  { value: 'mixed', emoji: '🍽️', label: 'Бүх төрлийн' },
  { value: 'mongol', emoji: '🥩', label: 'Монгол хоол' },
  { value: 'vegetarian', emoji: '🥗', label: 'Цагаан хоол' },
  { value: 'vegan', emoji: '🥕', label: 'Vegan' },
  { value: 'any', emoji: '🌎', label: 'Олон улсын' },
  { value: 'fitness', emoji: '💪', label: 'Фитнес' },
  { value: 'kids', emoji: '👶', label: 'Хүүхдийн' },
]

const SKILL_LEVELS: { value: SkillLevel; emoji: string; title: string; desc: string }[] = [
  { value: 'beginner', emoji: '🌱', title: 'Анхан шатны', desc: 'Хялбар жор илүү тохирно' },
  { value: 'intermediate', emoji: '🍳', title: 'Дунд', desc: 'Зарим арга мэднэ' },
  { value: 'advanced', emoji: '👨‍🍳', title: 'Туршлагатай', desc: 'Олон алхамтай жор чадна' },
]

const ALLERGIES: { value: string; label: string }[] = [
  { value: 'dairy', label: 'Сүү, сүүн бүтээгдэхүүн' },
  { value: 'eggs', label: 'Өндөг' },
  { value: 'nuts', label: 'Самар' },
  { value: 'gluten', label: 'Цавуулаг (глютен)' },
  { value: 'fish', label: 'Загас' },
]

export default function PreferencesScreen() {
  const router = useRouter()
  const goBack = useGoBack()
  const { data, setData } = useOnboardingStore()

  const [foodStyles, setFoodStyles] = useState<string[]>(
    data.food_styles?.length ? data.food_styles : ['mixed'],
  )
  const [skillLevel, setSkillLevel] = useState<SkillLevel | undefined>(
    data.skill_level as SkillLevel | undefined,
  )
  const [householdSize, setHouseholdSize] = useState(data.household_size ?? 1)
  const [allergies, setAllergies] = useState<string[]>(data.allergies ?? [])
  const [skillError, setSkillError] = useState(false)

  function toggleFoodStyle(value: string) {
    setFoodStyles((prev) => {
      if (prev.includes(value)) {
        const next = prev.filter((s) => s !== value)
        return next.length === 0 ? [value] : next
      }
      if (prev.length >= 3) return prev
      return [...prev, value]
    })
  }

  function toggleAllergy(value: string) {
    setAllergies((prev) =>
      prev.includes(value) ? prev.filter((allergy) => allergy !== value) : [...prev, value],
    )
  }

  function handleContinue() {
    if (!skillLevel) {
      setSkillError(true)
      return
    }
    setSkillError(false)
    setData({
      food_styles: foodStyles,
      skill_level: skillLevel,
      household_size: householdSize,
      allergies,
    })
    router.push('/onboarding/health')
  }

  return (
    <OnboardingLayout
      step={4}
      total={5}
      title="Ямар хоол идэх дуртай вэ?"
      subtitle="AI таны амт, ур чадвар, гэр бүлийн хэмжээнд тааруулна"
      onNext={handleContinue}
      onBack={goBack}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Theme.space.xxxl }}
        showsVerticalScrollIndicator={false}
      >
        <SectionLabel label="Хоолны хэв маяг (3 хүртэл сонгоно уу)" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.space.sm }}>
          {FOOD_STYLES.map((option) => {
            const selected = foodStyles.includes(option.value)
            return (
              <Pressable
                key={option.value}
                onPress={() => toggleFoodStyle(option.value)}
                accessibilityLabel={option.label}
                accessibilityRole="button"
                accessibilityHint={selected ? 'Сонгогдсон. Болиулахын тулд дар' : 'Хоолны хэв маяг сонгох'}
                accessibilityState={{ selected }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Theme.space.xs,
                  paddingHorizontal: Theme.space.md,
                  paddingVertical: 10,
                  borderRadius: Theme.radius.full,
                  borderWidth: selected ? 2 : 0.5,
                  borderColor: selected ? Theme.colors.primary : Theme.colors.borderLight,
                  backgroundColor: selected ? Theme.colors.primaryLight : Theme.colors.surface,
                  opacity: pressed ? 0.92 : 1,
                })}
              >
                <Text style={{ fontSize: 16 }}>{option.emoji}</Text>
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    fontFamily: Theme.font.familyMedium,
                    color: selected ? Theme.colors.primaryText : Theme.colors.textSecondary,
                  }}
                >
                  {option.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <View style={{ height: Theme.space.xxl }} />

        <SectionLabel label="Хоол хийх ур чадвар" />
        {skillError ? <ErrorText message="Ур чадварын түвшин сонгоно уу" /> : null}
        <View style={{ gap: Theme.space.sm }}>
          {SKILL_LEVELS.map((option) => {
            const selected = skillLevel === option.value
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  setSkillLevel(option.value)
                  setSkillError(false)
                }}
                accessibilityLabel={`${option.title}: ${option.desc}`}
                accessibilityRole="button"
                accessibilityHint={selected ? 'Сонгогдсон' : 'Ур чадварын түвшин сонгох'}
                accessibilityState={{ selected }}
                style={({ pressed }) => ({
                  backgroundColor: selected ? Theme.colors.primaryLight : Theme.colors.surface,
                  borderRadius: Theme.radius.lg,
                  borderWidth: selected ? 2 : 0.5,
                  borderColor: selected ? Theme.colors.primary : Theme.colors.borderLight,
                  padding: Theme.space.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  opacity: pressed ? 0.95 : 1,
                })}
              >
                <Text style={{ fontSize: 28, marginRight: Theme.space.md }}>{option.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: Theme.font.base,
                      fontFamily: Theme.font.familyMedium,
                      color: Theme.colors.text,
                    }}
                  >
                    {option.title}
                  </Text>
                  <Text
                    style={{
                      fontSize: Theme.font.sm,
                      color: Theme.colors.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    {option.desc}
                  </Text>
                </View>
                {selected ? (
                  <Ionicons name="checkmark-circle" size={22} color={Theme.colors.primary} />
                ) : null}
              </Pressable>
            )
          })}
        </View>

        <View style={{ height: Theme.space.xxl }} />

        <SectionLabel label="Хэдэн хүний хоол хийх вэ?" />
        <Card
          padding={Theme.space.md}
          style={{
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.space.lg,
          }}
        >
          <StepperButton
            icon="remove"
            onPress={() => setHouseholdSize((value) => Math.max(1, value - 1))}
          />
          <Text
            style={{
              fontSize: Theme.font.lg,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              minWidth: 74,
              textAlign: 'center',
            }}
          >
            {householdSize} хүн
          </Text>
          <StepperButton
            icon="add"
            onPress={() => setHouseholdSize((value) => Math.min(8, value + 1))}
          />
        </Card>

        <View style={{ height: Theme.space.xxl }} />

        <SectionLabel label="Хоол хориг, харшил (заавал биш)" />
        <View style={{ gap: Theme.space.md }}>
          {ALLERGIES.map((option) => {
            const checked = allergies.includes(option.value)
            return (
              <CheckRow
                key={option.value}
                label={option.label}
                checked={checked}
                onPress={() => toggleAllergy(option.value)}
              />
            )
          })}
        </View>
      </ScrollView>
    </OnboardingLayout>
  )
}

function SectionLabel({ label }: { label: string }) {
  return (
    <Text
      style={{
        fontSize: Theme.font.sm,
        fontFamily: Theme.font.familyMedium,
        color: Theme.colors.text,
        marginBottom: Theme.space.md,
      }}
    >
      {label}
    </Text>
  )
}

function StepperButton({
  icon,
  onPress,
}: {
  icon: 'add' | 'remove'
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={icon === 'add' ? 'Нэмэх' : 'Хасах'}
      accessibilityRole="button"
      accessibilityHint="Гэр бүлийн хэмжээг өөрчлөх"
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: Theme.radius.md,
        backgroundColor: Theme.colors.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Ionicons name={icon} size={20} color={Theme.colors.text} />
    </Pressable>
  )
}

function CheckRow({
  label,
  checked,
  onPress,
}: {
  label: string
  checked: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityHint={checked ? 'Сонгосон. Болиулахын тулд дар' : 'Харшлын сонголт нэмэх'}
      accessibilityState={{ checked }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.space.md,
        opacity: pressed ? 0.85 : 1,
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
        {checked ? <Ionicons name="checkmark" size={16} color={Theme.colors.textInverse} /> : null}
      </View>
      <Text
        style={{
          flex: 1,
          fontSize: Theme.font.base,
          color: Theme.colors.text,
        }}
      >
        {label}
      </Text>
    </Pressable>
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
