import { useRouter } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { OnboardingProgress } from '../../components/OnboardingProgress'
import { supabase } from '../../lib/supabase'

const FEATURES = [
  'Өдөр тутмын хоолны санал',
  'Бэлэн жор, хийх арга',
  'Эрүүл мэндэд тохирсон',
]

export default function OnboardingIntro() {
  const router = useRouter()

  async function handleSkip() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      await supabase
        .from('user_profiles')
        .upsert({ id: user.id, onboarded_at: new Date().toISOString() })
    }
    router.replace('/(tabs)')
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <OnboardingProgress current={1} total={5} />

        <View style={styles.hero}>
          <Text style={styles.heroEmoji}>🍽️</Text>
          <Text style={styles.title}>Тавтай морилно уу!</Text>
          <Text style={styles.subtitle}>
            Та хэдхэн минутад өөрт тохирсон хоолны зөвлөгчтэй болно
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureTitle}>Юу авах вэ?</Text>
          {FEATURES.map((feat) => (
            <View key={feat} style={styles.featureRow}>
              <View style={styles.checkBadge}>
                <Text style={styles.checkIcon}>✓</Text>
              </View>
              <Text style={styles.featureText}>{feat}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push('/onboarding/personal')}
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
        >
          <Text style={styles.primaryBtnText}>Эхлэх</Text>
        </Pressable>
        <Pressable
          onPress={handleSkip}
          style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
        >
          <Text style={styles.skipBtnText}>Алгасах</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF7ED' },
  content: { paddingHorizontal: 24, paddingBottom: 24, flexGrow: 1 },
  hero: { alignItems: 'center', paddingVertical: 36, gap: 14 },
  heroEmoji: { fontSize: 72 },
  title: { fontSize: 30, fontWeight: '900', color: '#111827', textAlign: 'center' },
  subtitle: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  featureCard: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    padding: 20,
    gap: 14,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  featureTitle: { fontSize: 16, fontWeight: '800', color: '#374151', marginBottom: 4 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkIcon: { fontSize: 13, fontWeight: '900', color: '#16A34A' },
  featureText: { flex: 1, fontSize: 15, color: '#374151', fontWeight: '600' },
  actions: { paddingHorizontal: 24, paddingBottom: 12, gap: 4 },
  primaryBtn: {
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  skipBtn: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtnText: { fontSize: 14, fontWeight: '700', color: '#9CA3AF' },
  pressed: { opacity: 0.84 },
})
