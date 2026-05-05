import { useEffect, useState } from 'react'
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

import { useAppStore } from '../../lib/store'
import { supabase } from '../../lib/supabase'
import type { UserProfile } from '../../lib/types'

type GoalOption = {
  value: 'lose_weight' | 'gain_weight' | 'maintain' | 'fitness'
  label: string
}

type EditableProfile = Pick<UserProfile, 'id' | 'age' | 'weight_kg' | 'height_cm' | 'goal' | 'conditions' | 'allergies' | 'activity_level'>

const goalOptions: GoalOption[] = [
  { value: 'lose_weight', label: 'Жин хасах' },
  { value: 'gain_weight', label: 'Жин нэмэх' },
  { value: 'maintain', label: 'Жин хадгалах' },
  { value: 'fitness', label: 'Фитнес' },
]

const conditionOptions = [
  { value: 'diabetes', label: 'Чихрийн шижин' },
  { value: 'hypertension', label: 'Цусны даралт' },
  { value: 'anemia', label: 'Цус багадалт' },
]

function numberString(value: number | null | undefined) {
  return typeof value === 'number' ? String(value) : ''
}

function parseOptionalNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && value.trim() ? parsed : null
}

export default function ProfileScreen() {
  const { clear, setUserProfile } = useAppStore()
  const [userId, setUserId] = useState('')
  const [email, setEmail] = useState('')
  const [subscriptionTier, setSubscriptionTier] = useState<UserProfile['subscription_tier']>('free')
  const [age, setAge] = useState('')
  const [weightKg, setWeightKg] = useState('')
  const [heightCm, setHeightCm] = useState('')
  const [goal, setGoal] = useState<GoalOption['value']>('maintain')
  const [conditions, setConditions] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadProfile() {
      setLoading(true)
      setError('')

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) {
          setError('Нэвтрэх шаардлагатай')
          return
        }

        setUserId(user.id)
        setEmail(user.email ?? '')

        const { data } = await supabase.from('user_profiles').select('*').eq('id', user.id).single()
        const profile = data as UserProfile | null

        if (profile) {
          setUserProfile(profile)
          setSubscriptionTier(profile.subscription_tier)
          setAge(numberString(profile.age))
          setWeightKg(numberString(profile.weight_kg))
          setHeightCm(numberString(profile.height_cm))
          setGoal((profile.goal as GoalOption['value'] | null) ?? 'maintain')
          setConditions(profile.conditions ?? [])
        }
      } catch {
        setError('Профайл татахад алдаа гарлаа')
      } finally {
        setLoading(false)
      }
    }

    void loadProfile()
  }, [setUserProfile])

  function toggleCondition(value: string) {
    setConditions((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]))
  }

  async function saveProfile() {
    if (!userId) {
      setError('Нэвтрэх шаардлагатай')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const profile: EditableProfile = {
      id: userId,
      age: parseOptionalNumber(age),
      weight_kg: parseOptionalNumber(weightKg),
      height_cm: parseOptionalNumber(heightCm),
      goal,
      conditions,
      allergies: [],
      activity_level: 'medium',
    }

    try {
      const { error: saveError } = await supabase.from('user_profiles').upsert(profile)

      if (saveError) {
        setError('Хадгалах үед алдаа гарлаа')
        return
      }

      setUserProfile({ ...profile, subscription_tier: subscriptionTier })
      setMessage('Амжилттай хадгаллаа')
    } catch {
      setError('Хадгалах үед алдаа гарлаа')
    } finally {
      setSaving(false)
    }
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
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboard}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Профайл</Text>

          <View style={styles.userCard}>
            <View>
              <Text style={styles.cardLabel}>Хэрэглэгч</Text>
              <Text style={styles.email}>{email}</Text>
            </View>
            <Text style={subscriptionTier === 'pro' ? styles.proBadge : styles.freeBadge}>{subscriptionTier === 'pro' ? 'Pro' : 'Үнэгүй'}</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Миний мэдээлэл</Text>
            <ProfileInput keyboardType="number-pad" label="Нас" onChangeText={setAge} value={age} />
            <ProfileInput keyboardType="decimal-pad" label="Жин кг" onChangeText={setWeightKg} value={weightKg} />
            <ProfileInput keyboardType="decimal-pad" label="Өндөр см" onChangeText={setHeightCm} value={heightCm} />

            <View style={styles.group}>
              <Text style={styles.label}>Зорилго</Text>
              <View style={styles.optionGrid}>
                {goalOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setGoal(option.value)}
                    style={({ pressed }) => [styles.option, goal === option.value && styles.optionSelected, pressed && styles.pressed]}
                  >
                    <Text style={goal === option.value ? styles.optionTextSelected : styles.optionText}>{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.group}>
              <Text style={styles.label}>Нөхцөл</Text>
              <View style={styles.checkboxList}>
                {conditionOptions.map((option) => {
                  const selected = conditions.includes(option.value)

                  return (
                    <Pressable key={option.value} onPress={() => toggleCondition(option.value)} style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}>
                      <View style={selected ? styles.checkboxSelected : styles.checkbox}>
                        {selected ? <Text style={styles.checkmark}>✓</Text> : null}
                      </View>
                      <Text style={styles.checkboxText}>{option.label}</Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {message ? <Text style={styles.successText}>{message}</Text> : null}

            <Pressable disabled={saving} onPress={saveProfile} style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>Хадгалах</Text>}
            </Pressable>
            <Pressable onPress={signOut} style={({ pressed }) => [styles.logoutButton, pressed && styles.pressed]}>
              <Text style={styles.logoutButtonText}>Гарах</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function ProfileInput({
  keyboardType,
  label,
  onChangeText,
  value,
}: {
  keyboardType: 'number-pad' | 'decimal-pad'
  label: string
  onChangeText: (value: string) => void
  value: string
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput keyboardType={keyboardType} onChangeText={onChangeText} placeholder={label} placeholderTextColor="#9CA3AF" style={styles.input} value={value} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF7ED',
  },
  keyboard: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 36,
  },
  title: {
    marginBottom: 18,
    fontSize: 30,
    fontWeight: '900',
    color: '#111827',
  },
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
  cardLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9CA3AF',
  },
  email: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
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
  sectionTitle: {
    marginBottom: 16,
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
  },
  group: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '800',
    color: '#374151',
  },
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
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  option: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  optionSelected: {
    borderColor: '#F97316',
    backgroundColor: '#FFEDD5',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6B7280',
  },
  optionTextSelected: {
    fontSize: 13,
    fontWeight: '800',
    color: '#EA580C',
  },
  checkboxList: {
    gap: 12,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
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
  checkmark: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  checkboxText: {
    fontSize: 15,
    color: '#374151',
  },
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
  saveButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  logoutButton: {
    height: 52,
    marginTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#FEF2F2',
  },
  logoutButtonText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#DC2626',
  },
  pressed: {
    opacity: 0.84,
  },
})
