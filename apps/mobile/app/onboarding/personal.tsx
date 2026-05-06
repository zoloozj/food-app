import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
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

import { OnboardingProgress } from '../../components/OnboardingProgress'
import { useOnboardingStore } from '../../lib/onboarding-store'

type Gender = 'male' | 'female' | 'other'
type ActivityLevel = 'low' | 'medium' | 'high'

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'male', label: 'Эрэгтэй' },
  { value: 'female', label: 'Эмэгтэй' },
  { value: 'other', label: 'Хэлэхгүй' },
]

const ACTIVITY_OPTIONS: { value: ActivityLevel; emoji: string; label: string; sub: string }[] = [
  { value: 'low', emoji: '🪑', label: 'Бага идэвхтэй', sub: 'Суугаа ажил' },
  { value: 'medium', emoji: '🚶', label: 'Дунд', sub: 'Өдөр тутам алхдаг' },
  { value: 'high', emoji: '🏃', label: 'Их идэвхтэй', sub: 'Тогтмол спорт' },
]

function parseNum(val: string, min: number, max: number): number | undefined {
  const n = Number(val.replace(',', '.'))
  if (!Number.isFinite(n) || !val.trim()) return undefined
  if (n < min || n > max) return undefined
  return n
}

export default function PersonalScreen() {
  const router = useRouter()
  const { data, setData } = useOnboardingStore()

  const [gender, setGender] = useState<Gender | undefined>(data.gender)
  const [age, setAge] = useState(data.age ? String(data.age) : '')
  const [weight, setWeight] = useState(data.weight_kg ? String(data.weight_kg) : '')
  const [height, setHeight] = useState(data.height_cm ? String(data.height_cm) : '')
  const [activity, setActivity] = useState<ActivityLevel | undefined>(
    (data.activity_level as ActivityLevel | undefined),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const ageNum = parseNum(age, 15, 80)
  const weightNum = parseNum(weight, 40, 150)
  const heightNum = parseNum(height, 140, 210)
  const canContinue = !!ageNum && !!weightNum && !!heightNum && !!activity

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (!ageNum) errs.age = 'Нас 15–80 хооронд байна уу'
    if (!weightNum) errs.weight = 'Жин 40–150 кг хооронд байна уу'
    if (!heightNum) errs.height = 'Өндөр 140–210 см хооронд байна уу'
    if (!activity) errs.activity = 'Идэвхжилийн түвшин сонгоно уу'
    setErrors(errs)
    return Object.keys(errs).length === 0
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
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <OnboardingProgress current={2} total={5} />

          <Text style={styles.title}>Танай тухай</Text>
          <Text style={styles.subtitle}>
            Илчлэг, тэжээллэг чанарыг тооцоход хэрэгтэй
          </Text>

          {/* Gender */}
          <View style={styles.group}>
            <Text style={styles.label}>Хүйс</Text>
            <View style={styles.genderRow}>
              {GENDER_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  onPress={() => setGender(opt.value)}
                  style={({ pressed }) => [
                    styles.genderOption,
                    gender === opt.value && styles.genderOptionSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={gender === opt.value ? styles.genderTextSelected : styles.genderText}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Numbers */}
          <FieldInput
            error={errors.age}
            keyboardType="number-pad"
            label="Нас"
            onChangeText={setAge}
            placeholder="Жишээ: 25"
            suffix="нас"
            value={age}
          />
          <FieldInput
            error={errors.weight}
            keyboardType="decimal-pad"
            label="Жин"
            onChangeText={setWeight}
            placeholder="Жишээ: 70"
            suffix="кг"
            value={weight}
          />
          <FieldInput
            error={errors.height}
            keyboardType="decimal-pad"
            label="Өндөр"
            onChangeText={setHeight}
            placeholder="Жишээ: 170"
            suffix="см"
            value={height}
          />

          {/* Activity */}
          <View style={styles.group}>
            <Text style={styles.label}>Идэвхжилийн түвшин</Text>
            {errors.activity ? <Text style={styles.errorText}>{errors.activity}</Text> : null}
            <View style={styles.activityList}>
              {ACTIVITY_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.value}
                  onPress={() => setActivity(opt.value)}
                  style={({ pressed }) => [
                    styles.activityCard,
                    activity === opt.value && styles.activityCardSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.activityEmoji}>{opt.emoji}</Text>
                  <View style={styles.activityText}>
                    <Text
                      style={
                        activity === opt.value
                          ? styles.activityLabelSelected
                          : styles.activityLabel
                      }
                    >
                      {opt.label}
                    </Text>
                    <Text style={styles.activitySub}>{opt.sub}</Text>
                  </View>
                  {activity === opt.value && (
                    <View style={styles.activityCheck}>
                      <Text style={styles.activityCheckIcon}>✓</Text>
                    </View>
                  )}
                </Pressable>
              ))}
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
            disabled={!canContinue}
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.nextBtn,
              !canContinue && styles.nextBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.nextBtnText}>Үргэлжлүүлэх</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function FieldInput({
  label,
  value,
  onChangeText,
  placeholder,
  suffix,
  keyboardType,
  error,
}: {
  label: string
  value: string
  onChangeText: (v: string) => void
  placeholder: string
  suffix: string
  keyboardType: 'number-pad' | 'decimal-pad'
  error?: string
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <View style={styles.inputRow}>
        <TextInput
          keyboardType={keyboardType}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          style={styles.input}
          value={value}
        />
        <View style={styles.suffix}>
          <Text style={styles.suffixText}>{suffix}</Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF7ED' },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, paddingBottom: 20 },
  title: { fontSize: 26, fontWeight: '900', color: '#111827', marginTop: 12, marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 24, lineHeight: 20 },

  group: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '800', color: '#374151', marginBottom: 8 },
  errorText: { fontSize: 12, color: '#DC2626', marginBottom: 6 },

  genderRow: { flexDirection: 'row', gap: 10 },
  genderOption: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genderOptionSelected: { borderColor: '#F97316', backgroundColor: '#FFEDD5' },
  genderText: { fontSize: 13, fontWeight: '700', color: '#6B7280' },
  genderTextSelected: { fontSize: 13, fontWeight: '800', color: '#EA580C' },

  inputRow: { flexDirection: 'row', gap: 10 },
  input: {
    flex: 1,
    height: 50,
    borderWidth: 1.5,
    borderColor: '#FED7AA',
    borderRadius: 14,
    backgroundColor: '#FFFBF7',
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#111827',
  },
  suffix: {
    width: 52,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suffixText: { fontSize: 13, fontWeight: '700', color: '#6B7280' },

  activityList: { gap: 10 },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  activityCardSelected: { borderColor: '#F97316', backgroundColor: '#FFFBF7' },
  activityEmoji: { fontSize: 28 },
  activityText: { flex: 1 },
  activityLabel: { fontSize: 15, fontWeight: '700', color: '#374151' },
  activityLabelSelected: { fontSize: 15, fontWeight: '800', color: '#EA580C' },
  activitySub: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  activityCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCheckIcon: { fontSize: 12, fontWeight: '900', color: '#FFFFFF' },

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
  nextBtnDisabled: { backgroundColor: '#FDBA74' },
  nextBtnText: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  pressed: { opacity: 0.84 },
})
