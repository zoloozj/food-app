import { useRouter } from 'expo-router'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Theme } from '@/lib/theme'
import { supabase } from '@/lib/supabase'

const FEATURES = [
  { icon: '🍽️', title: 'Өдөр тутмын хоолны санал', desc: 'AI таны зорилгод тохирсон жор санал болгоно' },
  { icon: '📖', title: 'Дэлгэрэнгүй жор, хийх арга', desc: 'Орц, алхам, хоол хийх зөвлөгөө нэг дор' },
  { icon: '💚', title: 'Эрүүл мэндэд тохирсон', desc: 'Өвчин, харшил, хязгаарлалтыг харгалзана' },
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
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ paddingHorizontal: Theme.space.xl, paddingVertical: Theme.space.xxxl }}>
          <View style={{ alignItems: 'center', marginBottom: Theme.space.xxxl }}>
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: Theme.space.lg,
              }}
            >
              <Text style={{ fontSize: 56 }}>🍽️</Text>
            </View>
            <Text
              style={{
                fontSize: 32,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.text,
                letterSpacing: 0,
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              Тавтай морилно уу!
            </Text>
            <Text
              style={{
                fontSize: Theme.font.base,
                color: Theme.colors.textSecondary,
                textAlign: 'center',
                lineHeight: 24,
              }}
            >
              Хэдхэн минутад өөрт тохирсон{'\n'}хоолны зөвлөгчтэй болно
            </Text>
          </View>

          <Card padding={Theme.space.lg}>
            <View style={{ gap: Theme.space.lg }}>
              {FEATURES.map((feature) => (
                <View
                  key={feature.title}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: Theme.space.md,
                  }}
                >
                  <Text style={{ fontSize: 28 }}>{feature.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: Theme.font.base,
                        fontFamily: Theme.font.familyMedium,
                        color: Theme.colors.text,
                        marginBottom: 2,
                      }}
                    >
                      {feature.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: Theme.font.sm,
                        color: Theme.colors.textSecondary,
                        lineHeight: 20,
                      }}
                    >
                      {feature.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        </View>
      </ScrollView>

      <View
        style={{
          paddingHorizontal: Theme.space.xl,
          paddingBottom: Theme.space.lg,
          gap: Theme.space.sm,
        }}
      >
        <Button
          title="Эхлэх"
          onPress={() => router.push('/onboarding/personal')}
          variant="primary"
          size="lg"
          fullWidth
        />
        <Button title="Алгасах" onPress={handleSkip} variant="ghost" size="md" fullWidth />
      </View>
    </SafeAreaView>
  )
}
