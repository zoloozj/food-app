import { useRouter } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { OnboardingProgress } from '../../components/OnboardingProgress'
import { useOnboardingStore } from '../../lib/onboarding-store'

type Goal = 'lose_weight' | 'gain_weight' | 'maintain' | 'general'

const GOALS: { value: Goal; emoji: string; label: string; features: string[] }[] = [
  {
    value: 'lose_weight',
    emoji: '🔥',
    label: 'Жин хасах',
    features: ['Илчлэг бага хоол', 'Уураг ихтэй'],
  },
  {
    value: 'gain_weight',
    emoji: '💪',
    label: 'Булчин нэмэх',
    features: ['Уураг өндөр', 'Илчлэг хангалттай'],
  },
  {
    value: 'maintain',
    emoji: '⚖️',
    label: 'Жин хадгалах',
    features: ['Тэнцвэртэй хооллолт'],
  },
  {
    value: 'general',
    emoji: '🌱',
    label: 'Эрүүл байх',
    features: ['Олон төрлийн хоол'],
  },
]

export default function GoalScreen() {
  const router = useRouter()
  const { data, setData } = useOnboardingStore()
  const [goal, setGoal] = useState<Goal>((data.goal as Goal | undefined) ?? 'maintain')

  function handleContinue() {
    setData({ goal })
    router.push('/onboarding/preferences')
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <OnboardingProgress current={3} total={5} />

        <Text style={styles.title}>Юу хийхийг хүсэж байна вэ?</Text>
        <Text style={styles.subtitle}>Зорилгод тохирсон жор санал болгоно</Text>

        <View style={styles.grid}>
          {GOALS.map((item) => {
            const selected = goal === item.value
            return (
              <Pressable
                key={item.value}
                onPress={() => setGoal(item.value)}
                style={({ pressed }) => [
                  styles.card,
                  selected && styles.cardSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.emoji}>{item.emoji}</Text>
                <Text style={[styles.cardLabel, selected && styles.cardLabelSelected]}>
                  {item.label}
                </Text>
                {item.features.map((f) => (
                  <Text key={f} style={[styles.feature, selected && styles.featureSelected]}>
                    • {f}
                  </Text>
                ))}
                {selected && (
                  <View style={styles.check}>
                    <Text style={styles.checkIcon}>✓</Text>
                  </View>
                )}
              </Pressable>
            )
          })}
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
  title: { fontSize: 26, fontWeight: '900', color: '#111827', marginTop: 12, marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 24, lineHeight: 20 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: {
    width: '47%',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    padding: 18,
    gap: 6,
    minHeight: 140,
  },
  cardSelected: { borderColor: '#F97316', backgroundColor: '#FFFBF7' },
  emoji: { fontSize: 32 },
  cardLabel: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 4 },
  cardLabelSelected: { color: '#EA580C' },
  feature: { fontSize: 12, color: '#9CA3AF' },
  featureSelected: { color: '#FB923C' },
  check: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkIcon: { fontSize: 11, fontWeight: '900', color: '#FFFFFF' },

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
