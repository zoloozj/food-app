import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { OnboardingProgress } from '../../components/OnboardingProgress'
import api from '../../lib/api'
import { useOnboardingStore } from '../../lib/onboarding-store'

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
  const { data, reset } = useOnboardingStore()

  const [conditions, setConditions] = useState<string[]>(data.conditions ?? [])
  const [saving, setSaving] = useState(false)
  const [savingMessage, setSavingMessage] = useState('')
  const [error, setError] = useState('')

  function toggleCondition(value: string) {
    setConditions((prev) =>
      prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value],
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
        food_style: data.food_style,
        skill_level: data.skill_level,
        household_size: data.household_size ?? 1,
        allergies: data.allergies ?? [],
        conditions,
        onboarded_at: new Date().toISOString(),
      })

      setSavingMessage('AI чиний эхний санал бэлдэж байна...')

      // Brief pause for the welcome message
      await new Promise((resolve) => setTimeout(resolve, 1200))

      reset()

      if (Platform.OS === 'android') {
        ToastAndroid.show('Тавтай морилно уу! 🎉 Эхний саналаа үзнэ үү', ToastAndroid.LONG)
      }

      router.replace('/(tabs)')
    } catch {
      setError('Хадгалахад алдаа гарлаа. Дахин оролдоно уу.')
      setSaving(false)
      setSavingMessage('')
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <OnboardingProgress current={5} total={5} />

        <Text style={styles.title}>Эрүүл мэндийн нөхцөл</Text>
        <Text style={styles.subtitle}>
          Хэрэв байгаа бол хоол нь түүнд тохирно (заавал биш)
        </Text>

        <View style={styles.privacyNote}>
          <Text style={styles.privacyText}>🔒 Энэ мэдээлэл бусдад харагдахгүй</Text>
        </View>

        <View style={styles.checkboxList}>
          {CONDITIONS.map((opt) => {
            const checked = conditions.includes(opt.value)
            return (
              <Pressable
                key={opt.value}
                onPress={() => toggleCondition(opt.value)}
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

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          disabled={saving}
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Text style={styles.backBtnText}>Буцах</Text>
        </Pressable>
        <Pressable
          disabled={saving}
          onPress={handleFinish}
          style={({ pressed }) => [styles.finishBtn, pressed && styles.pressed]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.finishBtnText}>Дуусгах ✓</Text>
          )}
        </Pressable>
      </View>

      {/* Loading overlay */}
      {saving && (
        <View style={styles.overlay}>
          <View style={styles.overlayCard}>
            <ActivityIndicator color="#F97316" size="large" />
            <Text style={styles.overlayText}>{savingMessage}</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF7ED' },
  content: { paddingHorizontal: 24, paddingBottom: 20 },
  title: { fontSize: 26, fontWeight: '900', color: '#111827', marginTop: 12, marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 16, lineHeight: 20 },

  privacyNote: {
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 24,
  },
  privacyText: { fontSize: 13, color: '#1D4ED8', fontWeight: '600' },

  checkboxList: { gap: 16 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    flexShrink: 0,
  },
  checkboxSelected: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkmark: { fontSize: 14, fontWeight: '900', color: '#FFFFFF' },
  checkboxText: { fontSize: 15, color: '#374151', fontWeight: '600', flex: 1 },

  errorText: {
    marginTop: 20,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    padding: 14,
    color: '#DC2626',
    fontSize: 14,
  },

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
  finishBtn: {
    height: 52,
    flex: 2,
    borderRadius: 16,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishBtnText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  pressed: { opacity: 0.84 },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayCard: {
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    padding: 32,
    alignItems: 'center',
    gap: 16,
    width: 240,
  },
  overlayText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    textAlign: 'center',
    lineHeight: 20,
  },
})
