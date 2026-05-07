import { useRouter } from 'expo-router'
import { memo, useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import api from '../../lib/api'
import { useOnboardingStore } from '../../lib/onboarding-store'
import { useAppStore } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import type { UserProfile } from '../../lib/types'

type GoalOption = { value: string; label: string }
type ActivityOption = { value: string; label: string }
type FoodStyleOption = { value: string; label: string }
type SkillOption = { value: string; label: string }

const goalOptions: GoalOption[] = [
  { value: 'lose_weight', label: 'Жин хасах' },
  { value: 'gain_weight', label: 'Булчин нэмэх' },
  { value: 'maintain', label: 'Жин хадгалах' },
  { value: 'general', label: 'Эрүүл байх' },
]

const activityOptions: ActivityOption[] = [
  { value: 'low', label: '🪑 Бага' },
  { value: 'medium', label: '🚶 Дунд' },
  { value: 'high', label: '🏃 Их' },
]

const foodStyleOptions: FoodStyleOption[] = [
  { value: 'mixed', label: '🍖 Бүх төрлийн' },
  { value: 'mongol', label: '🥩 Монгол' },
  { value: 'vegetarian', label: '🥗 Цагаан' },
  { value: 'vegan', label: '🥕 Vegan' },
  { value: 'any', label: '🌎 Олон улсын' },
]

const skillOptions: SkillOption[] = [
  { value: 'beginner', label: '🌱 Анхан шатны' },
  { value: 'intermediate', label: '🍳 Дунд' },
  { value: 'advanced', label: '👨‍🍳 Туршлагатай' },
]

const conditionOptions = [
  { value: 'diabetes', label: 'Чихрийн шижин' },
  { value: 'hypertension', label: 'Цусны даралт' },
  { value: 'anemia', label: 'Цус багадалт' },
  { value: 'kidney', label: 'Бөөрний өвчин' },
  { value: 'liver', label: 'Элэгний өвчин' },
  { value: 'digestive', label: 'Ходоод гэдэс' },
]

const allergyOptions = [
  { value: 'dairy', label: 'Сүү бүтээгдэхүүн' },
  { value: 'eggs', label: 'Өндөг' },
  { value: 'nuts', label: 'Самар' },
  { value: 'gluten', label: 'Цайвар (глютен)' },
  { value: 'fish', label: 'Загас' },
]

function num(v: number | null | undefined) {
  return typeof v === 'number' ? String(v) : ''
}

function parseNum(v: string): number | null {
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) && v.trim() ? n : null
}

const PROFILE_SELECT =
  'id,age,weight_kg,height_cm,goal,conditions,allergies,activity_level,subscription_tier,food_style,skill_level,household_size,onboarded_at'

export default function ProfileScreen() {
  const router = useRouter()
  const clear = useAppStore((s) => s.clear)
  const cachedProfile = useAppStore((s) => s.userProfile)
  const setUserProfile = useAppStore((s) => s.setUserProfile)
  const resetOnboarding = useOnboardingStore((s) => s.reset)

  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [subscriptionTier, setSubscriptionTier] = useState<UserProfile['subscription_tier']>('free')
  const [age, setAge] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [goal, setGoal] = useState('maintain')
  const [activityLevel, setActivityLevel] = useState('medium')
  const [foodStyle, setFoodStyle] = useState('mixed')
  const [skillLevel, setSkillLevel] = useState('')
  const [householdSize, setHouseholdSize] = useState(1)
  const [conditions, setConditions] = useState<string[]>([])
  const [allergies, setAllergies] = useState<string[]>([])
  const [loading, setLoading] = useState(!cachedProfile)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function applyProfile(profile: UserProfile) {
    setUserProfile(profile)
    setSubscriptionTier(profile.subscription_tier)
    setAge(num(profile.age))
    setWeightKg(num(profile.weight_kg))
    setHeightCm(num(profile.height_cm))
    setGoal(profile.goal ?? 'maintain')
    setActivityLevel(profile.activity_level ?? 'medium')
    setFoodStyle(profile.food_style ?? 'mixed')
    setSkillLevel(profile.skill_level ?? '')
    setHouseholdSize(profile.household_size ?? 1)
    setConditions(profile.conditions ?? [])
    setAllergies(profile.allergies ?? [])
  }

  useEffect(() => {
    let mounted = true

    async function loadProfile() {
      if (!cachedProfile) setLoading(true)
      setError('')
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        const user = session?.user
        if (!user) { setError('Нэвтрэх шаардлагатай'); return }

        setUserId(user.id)
        setEmail(user.email ?? '')

        if (cachedProfile) {
          applyProfile(cachedProfile)
        }

        const { data, error: profileError } = await supabase
          .from('user_profiles')
          .select(PROFILE_SELECT)
          .eq('id', user.id)
          .maybeSingle()

        if (profileError) throw profileError
        if (!mounted) return

        const profile = data as UserProfile | null
        if (profile) {
          applyProfile(profile)
        }
      } catch {
        if (mounted) setError('Профайл татахад алдаа гарлаа')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    void loadProfile()

    return () => {
      mounted = false
    }
  }, [])

  const toggleCondition = useCallback((v: string) => {
    setConditions((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]))
  }, [])

  const toggleAllergy = useCallback((v: string) => {
    setAllergies((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]))
  }, [])

  async function saveProfile() {
    if (!userId) { setError('Нэвтрэх шаардлагатай'); return }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await api.put('/api/user/profile', {
        age: parseNum(age),
        weight_kg: parseNum(weightKg),
        height_cm: parseNum(heightCm),
        goal,
        activity_level: activityLevel,
        food_style: foodStyle,
        skill_level: skillLevel || null,
        household_size: householdSize,
        conditions,
        allergies,
      })
      setMessage('Амжилттай хадгаллаа')
    } catch {
      setError('Хадгалах үед алдаа гарлаа')
    } finally {
      setSaving(false)
    }
  }

  async function restartOnboarding() {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const user = session?.user
    if (!user) return
    await supabase.from('user_profiles').update({ onboarded_at: null } as never).eq('id', user.id)
    resetOnboarding()
    router.replace('/onboarding')
  }

  async function signOut() {
    clear()
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator color="#F97316" />
        <Text style={styles.loadingText}>Профайл ачаалж байна...</Text>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Профайл</Text>

          {/* User card */}
          <View style={styles.userCard}>
            <View>
              <Text style={styles.cardLabel}>Хэрэглэгч</Text>
              <Text style={styles.email}>{email}</Text>
            </View>
            <Text style={subscriptionTier === 'pro' ? styles.proBadge : styles.freeBadge}>
              {subscriptionTier === 'pro' ? 'Pro' : 'Үнэгүй'}
            </Text>
          </View>

          {/* Personal info */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Миний мэдээлэл</Text>
            <ProfileInput keyboardType="number-pad" label="Нас" onChangeText={setAge} value={age} />
            <ProfileInput keyboardType="decimal-pad" label="Жин кг" onChangeText={setWeightKg} value={weightKg} />
            <ProfileInput keyboardType="decimal-pad" label="Өндөр см" onChangeText={setHeightCm} value={heightCm} />

            <OptionGroup
              label="Идэвхжилийн түвшин"
              onSelect={setActivityLevel}
              options={activityOptions}
              value={activityLevel}
            />
            <OptionGroup
              label="Зорилго"
              onSelect={setGoal}
              options={goalOptions}
              value={goal}
            />
          </View>

          {/* Preferences */}
          <View style={[styles.formCard, styles.formCardGap]}>
            <Text style={styles.sectionTitle}>Хоолны хэв маяг</Text>
            <OptionGroup
              label="Хэв маяг"
              onSelect={setFoodStyle}
              options={foodStyleOptions}
              value={foodStyle}
            />
            <OptionGroup
              label="Хоол хийх ур чадвар"
              onSelect={setSkillLevel}
              options={skillOptions}
              value={skillLevel}
            />
            <View style={styles.group}>
              <Text style={styles.label}>Хэдэн хүний хоол (хүн)</Text>
              <View style={styles.stepper}>
                <Pressable
                  onPress={() => setHouseholdSize((n) => Math.max(1, n - 1))}
                  style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Text style={styles.stepValue}>{householdSize}</Text>
                <Pressable
                  onPress={() => setHouseholdSize((n) => Math.min(8, n + 1))}
                  style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Health */}
          <View style={[styles.formCard, styles.formCardGap]}>
            <Text style={styles.sectionTitle}>Эрүүл мэнд</Text>
            <CheckboxGroup
              label="Хоол хориг (аллерги)"
              onToggle={toggleAllergy}
              options={allergyOptions}
              values={allergies}
            />
            <CheckboxGroup
              label="Нөхцөл"
              onToggle={toggleCondition}
              options={conditionOptions}
              values={conditions}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {message ? <Text style={styles.successText}>{message}</Text> : null}

            <Pressable
              disabled={saving}
              onPress={saveProfile}
              style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
            >
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>Хадгалах</Text>}
            </Pressable>
          </View>

          {/* Account actions */}
          <View style={[styles.formCard, styles.formCardGap]}>
            <Pressable
              onPress={restartOnboarding}
              style={({ pressed }) => [styles.restartButton, pressed && styles.pressed]}
            >
              <Text style={styles.restartButtonText}>↩ Onboarding дахин эхлүүлэх</Text>
            </Pressable>
            <Pressable
              onPress={signOut}
              style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}
            >
              <Text style={styles.logoutButtonText}>Гарах</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const ProfileInput = memo(function ProfileInput({
  keyboardType,
  label,
  onChangeText,
  value,
}: {
  keyboardType: 'number-pad' | 'decimal-pad'
  label: string
  onChangeText: (v: string) => void
  value: string
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor="#9CA3AF"
        style={styles.input}
        value={value}
      />
    </View>
  )
})

const OptionGroup = memo(function OptionGroup({
  label,
  options,
  value,
  onSelect,
}: {
  label: string
  options: { value: string; label: string }[]
  value: string
  onSelect: (v: string) => void
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.optionGrid}>
        {options.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            style={({ pressed }) => [
              styles.option,
              value === opt.value && styles.optionSelected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={value === opt.value ? styles.optionTextSelected : styles.optionText}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
})

const CheckboxGroup = memo(function CheckboxGroup({
  label,
  options,
  values,
  onToggle,
}: {
  label: string
  options: { value: string; label: string }[]
  values: string[]
  onToggle: (v: string) => void
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.checkboxList}>
        {options.map((opt) => {
          const selected = values.includes(opt.value)
          return (
            <Pressable
              key={opt.value}
              onPress={() => onToggle(opt.value)}
              style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}
            >
              <View style={selected ? styles.checkboxSelected : styles.checkbox}>
                {selected ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <Text style={styles.checkboxText}>{opt.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
})

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF7ED' },
  flex: { flex: 1 },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF7ED' },
  loadingText: { marginTop: 12, color: '#6B7280' },
  scrollContent: { padding: 20, paddingBottom: 36 },
  title: { marginBottom: 18, fontSize: 30, fontWeight: '900', color: '#111827' },

  userCard: {
    marginBottom: 18,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  cardLabel: { fontSize: 13, fontWeight: '700', color: '#9CA3AF' },
  email: { marginTop: 4, fontSize: 16, fontWeight: '800', color: '#111827' },
  proBadge: {
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontSize: 13,
    fontWeight: '900',
    color: '#EA580C',
  },
  freeBadge: {
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 7,
    fontSize: 13,
    fontWeight: '900',
    color: '#6B7280',
  },
  formCard: {
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 18,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  formCardGap: { marginTop: 16 },
  sectionTitle: { marginBottom: 16, fontSize: 18, fontWeight: '900', color: '#111827' },
  group: { marginBottom: 16 },
  label: { marginBottom: 8, fontSize: 14, fontWeight: '800', color: '#374151' },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 15,
    backgroundColor: '#FFFBF7',
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#111827',
  },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionSelected: { borderColor: '#F97316', backgroundColor: '#FFEDD5' },
  optionText: { fontSize: 12, fontWeight: '700', color: '#6B7280' },
  optionTextSelected: { fontSize: 12, fontWeight: '800', color: '#EA580C' },

  stepper: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 20, fontWeight: '700', color: '#374151' },
  stepValue: { fontSize: 18, fontWeight: '800', color: '#111827', minWidth: 32, textAlign: 'center' },

  checkboxList: { gap: 12 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
  },
  checkboxSelected: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    backgroundColor: '#F97316',
  },
  checkmark: { fontSize: 14, fontWeight: '900', color: '#FFFFFF' },
  checkboxText: { fontSize: 14, color: '#374151' },

  errorText: {
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    padding: 12,
    color: '#DC2626',
  },
  successText: {
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    padding: 12,
    color: '#047857',
  },
  saveButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#F97316',
  },
  saveButtonText: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  restartButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#EFF6FF',
    marginBottom: 10,
  },
  restartButtonText: { fontSize: 14, fontWeight: '800', color: '#1D4ED8' },
  logoutButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#FEF2F2',
  },
  logoutButtonText: { fontSize: 15, fontWeight: '900', color: '#DC2626' },
  pressed: { opacity: 0.84 },
})
