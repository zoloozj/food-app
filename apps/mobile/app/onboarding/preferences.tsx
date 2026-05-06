import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { OnboardingProgress } from '../../components/OnboardingProgress'
import { useOnboardingStore } from '../../lib/onboarding-store'

type FoodStyle = 'mixed' | 'mongol' | 'vegetarian' | 'vegan' | 'any'
type SkillLevel = 'beginner' | 'intermediate' | 'advanced'

const FOOD_STYLES: { value: FoodStyle; emoji: string; label: string }[] = [
  { value: 'mixed', emoji: '🍖', label: 'Бүх төрлийн' },
  { value: 'mongol', emoji: '🥩', label: 'Монгол хоол' },
  { value: 'vegetarian', emoji: '🥗', label: 'Цагаан хоол' },
  { value: 'vegan', emoji: '🥕', label: 'Vegan' },
  { value: 'any', emoji: '🌎', label: 'Олон улсын' },
]

const SKILL_LEVELS: { value: SkillLevel; emoji: string; label: string; sub: string }[] = [
  { value: 'beginner', emoji: '🌱', label: 'Анхан шатны', sub: 'Хялбар жор' },
  { value: 'intermediate', emoji: '🍳', label: 'Дунд', sub: 'Зарим арга мэднэ' },
  { value: 'advanced', emoji: '👨‍🍳', label: 'Туршлагатай', sub: 'Бүх жорыг чадна' },
]

const ALLERGIES: { value: string; label: string }[] = [
  { value: 'dairy', label: 'Сүү бүтээгдэхүүн' },
  { value: 'eggs', label: 'Өндөг' },
  { value: 'nuts', label: 'Самар' },
  { value: 'gluten', label: 'Цайвар (глютен)' },
  { value: 'fish', label: 'Загас' },
]

export default function PreferencesScreen() {
  const router = useRouter()
  const { data, setData } = useOnboardingStore()

  const [foodStyle, setFoodStyle] = useState<FoodStyle>(
    (data.food_style as FoodStyle | undefined) ?? 'mixed',
  )
  const [skillLevel, setSkillLevel] = useState<SkillLevel | undefined>(
    data.skill_level as SkillLevel | undefined,
  )
  const [householdSize, setHouseholdSize] = useState(data.household_size ?? 1)
  const [allergies, setAllergies] = useState<string[]>(data.allergies ?? [])
  const [skillError, setSkillError] = useState(false)

  function toggleAllergy(value: string) {
    setAllergies((prev) =>
      prev.includes(value) ? prev.filter((a) => a !== value) : [...prev, value],
    )
  }

  function handleContinue() {
    if (!skillLevel) {
      setSkillError(true)
      return
    }
    setSkillError(false)
    setData({ food_style: foodStyle, skill_level: skillLevel, household_size: householdSize, allergies })
    router.push('/onboarding/health')
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <OnboardingProgress current={4} total={5} />

        <Text style={styles.title}>Ямар хоол идэх дуртай вэ?</Text>

        {/* Food style */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Хоолны хэв маяг</Text>
          <View style={styles.chipRow}>
            {FOOD_STYLES.map((opt) => {
              const selected = foodStyle === opt.value
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setFoodStyle(opt.value)}
                  style={({ pressed }) => [
                    styles.chip,
                    selected && styles.chipSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.chipEmoji}>{opt.emoji}</Text>
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {opt.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        {/* Skill level */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Хоол хийх ур чадвар</Text>
          {skillError && (
            <Text style={styles.errorText}>Ур чадварын түвшин сонгоно уу</Text>
          )}
          <View style={styles.skillList}>
            {SKILL_LEVELS.map((opt) => {
              const selected = skillLevel === opt.value
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => { setSkillLevel(opt.value); setSkillError(false) }}
                  style={({ pressed }) => [
                    styles.skillCard,
                    selected && styles.skillCardSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.skillEmoji}>{opt.emoji}</Text>
                  <View style={styles.skillText}>
                    <Text style={[styles.skillLabel, selected && styles.skillLabelSelected]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.skillSub}>{opt.sub}</Text>
                  </View>
                  {selected && (
                    <View style={styles.check}>
                      <Text style={styles.checkIcon}>✓</Text>
                    </View>
                  )}
                </Pressable>
              )
            })}
          </View>
        </View>

        {/* Household size */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Хэдэн хүний хоол хийх вэ?</Text>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => setHouseholdSize((n) => Math.max(1, n - 1))}
              style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}
            >
              <Text style={styles.stepBtnText}>−</Text>
            </Pressable>
            <Text style={styles.stepValue}>{householdSize} хүн</Text>
            <Pressable
              onPress={() => setHouseholdSize((n) => Math.min(8, n + 1))}
              style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}
            >
              <Text style={styles.stepBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        {/* Allergies */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Хоол хориг (заавал биш)</Text>
          <View style={styles.checkboxList}>
            {ALLERGIES.map((opt) => {
              const checked = allergies.includes(opt.value)
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => toggleAllergy(opt.value)}
                  style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}
                >
                  <View style={checked ? styles.checkboxSelected : styles.checkbox}>
                    {checked && <Text style={styles.checkmark}>✓</Text>}
                  </View>
                  <Text style={styles.checkboxText}>{opt.label}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Text style={styles.backBtnText}>Буцах</Text>
        </Pressable>
        <Pressable
          onPress={handleContinue}
          style={({ pressed }) => [styles.nextBtn, pressed && styles.pressed]}
        >
          <Text style={styles.nextBtnText}>Үргэлжлүүлэх</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF7ED' },
  content: { paddingHorizontal: 24, paddingBottom: 20 },
  title: { fontSize: 26, fontWeight: '900', color: '#111827', marginTop: 12, marginBottom: 20 },

  section: { marginBottom: 24 },
  sectionLabel: { fontSize: 14, fontWeight: '800', color: '#374151', marginBottom: 12 },
  errorText: { fontSize: 12, color: '#DC2626', marginBottom: 8 },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  chipSelected: { borderColor: '#F97316', backgroundColor: '#FFEDD5' },
  chipEmoji: { fontSize: 16 },
  chipText: { fontSize: 13, fontWeight: '700', color: '#374151' },
  chipTextSelected: { color: '#EA580C' },

  skillList: { gap: 10 },
  skillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 14,
  },
  skillCardSelected: { borderColor: '#F97316', backgroundColor: '#FFFBF7' },
  skillEmoji: { fontSize: 26 },
  skillText: { flex: 1 },
  skillLabel: { fontSize: 14, fontWeight: '700', color: '#374151' },
  skillLabelSelected: { color: '#EA580C' },
  skillSub: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: { fontSize: 11, fontWeight: '900', color: '#FFFFFF' },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    padding: 14,
    alignSelf: 'flex-start',
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 22, fontWeight: '700', color: '#374151' },
  stepValue: { fontSize: 17, fontWeight: '800', color: '#111827', minWidth: 64, textAlign: 'center' },

  checkboxList: { gap: 14 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  checkboxSelected: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: { fontSize: 13, fontWeight: '900', color: '#FFFFFF' },
  checkboxText: { fontSize: 15, color: '#374151', fontWeight: '600' },

  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingBottom: 16,
    paddingTop: 8,
  },
  backBtn: {
    height: 52,
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontSize: 15, fontWeight: '800', color: '#374151' },
  nextBtn: {
    height: 52,
    flex: 2,
    borderRadius: 16,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  pressed: { opacity: 0.84 },
})
