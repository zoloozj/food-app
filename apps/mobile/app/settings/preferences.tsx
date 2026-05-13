import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { Alert, Pressable, Text, TextInput, View } from 'react-native'

import { SettingsForm } from '@/components/settings/SettingsForm'
import { useGoBack } from '@/hooks/useGoBack'
import api from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

type PreferencesProfile = {
  food_style: string | null
  skill_level: string | null
  household_size: number | null
  allergies: string[] | null
}

const FOOD_STYLES = [
  { id: 'mixed', emoji: '🍽️', label: 'Бүх төрлийн' },
  { id: 'mongol', emoji: '🥟', label: 'Монгол' },
  { id: 'vegetarian', emoji: '🥗', label: 'Цагаан' },
  { id: 'vegan', emoji: '🥕', label: 'Vegan' },
  { id: 'any', emoji: '🌎', label: 'Олон улсын' },
  { id: 'fitness', emoji: '💪', label: 'Фитнес' },
  { id: 'kids', emoji: '👶', label: 'Хүүхдийн' },
]

const SKILL_LEVELS = [
  { id: 'beginner', emoji: '🌱', label: 'Анхан', desc: 'Хялбар жор' },
  { id: 'intermediate', emoji: '🍳', label: 'Дунд', desc: 'Зарим арга мэднэ' },
  { id: 'advanced', emoji: '👨‍🍳', label: 'Туршлагатай', desc: 'Бүх жорыг чадна' },
]

const ALLERGIES = [
  { id: 'dairy', label: 'Сүү бүтээгдэхүүн' },
  { id: 'eggs', label: 'Өндөг' },
  { id: 'nuts', label: 'Самар' },
  { id: 'gluten', label: 'Цавуулаг' },
  { id: 'fish', label: 'Загас' },
  { id: 'seafood', label: 'Далайн хоол' },
]

function parseHouseholdSize(value: string): number {
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed)) return 1
  return Math.min(Math.max(parsed, 1), 20)
}

export default function PreferencesSettings() {
  const goBack = useGoBack()
  const queryClient = useQueryClient()

  const [foodStyles, setFoodStyles] = useState<string[]>(['mixed'])
  const [skillLevel, setSkillLevel] = useState<string | null>(null)
  const [householdSize, setHouseholdSize] = useState('1')
  const [allergies, setAllergies] = useState<string[]>([])

  const { data: profile, isLoading: profileLoading } = useQuery<PreferencesProfile | null>({
    queryKey: ['user-profile', 'settings', 'preferences'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) return null

      const { data } = await supabase
        .from('user_profiles')
        .select('food_style, skill_level, household_size, allergies')
        .eq('id', session.user.id)
        .single()

      return data as PreferencesProfile | null
    },
  })

  useEffect(() => {
    if (!profile) return
    setFoodStyles(profile.food_style ? profile.food_style.split(',').filter(Boolean) : ['mixed'])
    setSkillLevel(profile.skill_level ?? 'beginner')
    setHouseholdSize(profile.household_size?.toString() ?? '1')
    setAllergies(profile.allergies ?? [])
  }, [profile])

  function toggleFoodStyle(id: string) {
    setFoodStyles((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((s) => s !== id)
        return next.length === 0 ? [id] : next
      }
      if (prev.length >= 3) return prev
      return [...prev, id]
    })
  }

  function toggleAllergy(id: string) {
    setAllergies((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      await api.put('/api/user/profile', {
        food_style: foodStyles.join(','),
        skill_level: skillLevel,
        household_size: parseHouseholdSize(householdSize),
        allergies,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      goBack()
    },
    onError: () => {
      Alert.alert('Алдаа', 'Хадгалахад алдаа гарлаа. Дахин оролдоно уу.')
    },
  })

  return (
    <SettingsForm
      onSave={() => saveMutation.mutate()}
      saving={saveMutation.isPending}
      saveDisabled={profileLoading || foodStyles.length === 0}
    >
      <SectionTitle>Хоолны хэв маяг (3 хүртэл)</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Theme.space.xl }}>
        {FOOD_STYLES.map((item) => {
          const active = foodStyles.includes(item.id)
          return (
            <Pressable
              key={item.id}
              onPress={() => toggleFoodStyle(item.id)}
              accessibilityLabel={item.label}
              accessibilityRole="button"
              accessibilityHint={active ? 'Сонгогдсон, дарж болиулна' : 'Дарж сонгоно'}
              accessibilityState={{ selected: active }}
              style={({ pressed }) => ({
                backgroundColor: active ? Theme.colors.primaryLight : Theme.colors.surface,
                borderRadius: Theme.radius.full,
                paddingHorizontal: Theme.space.md,
                paddingVertical: 10,
                borderWidth: active ? 2 : 0.5,
                borderColor: active ? Theme.colors.primary : Theme.colors.borderLight,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                opacity: pressed ? 0.9 : 1,
              })}
            >
              <Text style={{ fontSize: 16 }}>{item.emoji}</Text>
              <Text
                style={{
                  fontSize: Theme.font.sm,
                  color: Theme.colors.text,
                  fontFamily: Theme.font.familyMedium,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          )
        })}
      </View>

      <SectionTitle>Хоол хийх ур чадвар</SectionTitle>
      {SKILL_LEVELS.map((item) => {
        const active = skillLevel === item.id
        return (
          <Pressable
            key={item.id}
            onPress={() => setSkillLevel(item.id)}
            accessibilityLabel={`${item.label}: ${item.desc}`}
            accessibilityRole="button"
            accessibilityHint="Хоол хийх ур чадварын түвшин сонгох"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => ({
              backgroundColor: active ? Theme.colors.primaryLight : Theme.colors.surface,
              borderRadius: Theme.radius.lg,
              borderWidth: active ? 2 : 0.5,
              borderColor: active ? Theme.colors.primary : Theme.colors.borderLight,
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
                {item.label}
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
          </Pressable>
        )
      })}

      <View style={{ marginTop: Theme.space.lg }}>
        <SectionTitle>Хэдэн хүний хоол хийдэг вэ?</SectionTitle>
        <View
          style={{
            backgroundColor: Theme.colors.surface,
            borderRadius: Theme.radius.md,
            borderWidth: 0.5,
            borderColor: Theme.colors.borderLight,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Theme.space.md,
            height: 52,
          }}
        >
          <TextInput
            value={householdSize}
            onChangeText={setHouseholdSize}
            keyboardType="numeric"
            placeholder="1"
            placeholderTextColor={Theme.colors.textMuted}
            accessibilityLabel="Гэр бүлийн хэмжээ"
            accessibilityHint="Хэдэн хүний хоол хийдгийг оруулна уу"
            style={{
              flex: 1,
              fontSize: Theme.font.lg,
              color: Theme.colors.text,
              fontFamily: Theme.font.family,
            }}
          />
          <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textMuted }}>хүн</Text>
        </View>
      </View>

      <View style={{ marginTop: Theme.space.xl }}>
        <SectionTitle>Хоол хориг</SectionTitle>
        <Text
          style={{
            fontSize: Theme.font.sm,
            color: Theme.colors.textSecondary,
            marginBottom: Theme.space.md,
            marginTop: -8,
          }}
        >
          Хязгаарлалтаа сонгоно уу (заавал биш)
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ALLERGIES.map((item) => {
            const active = allergies.includes(item.id)
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleAllergy(item.id)}
                accessibilityLabel={item.label}
                accessibilityRole="button"
                accessibilityHint={active ? 'Сонгогдсон, дарж болиулна' : 'Дарж сонгоно'}
                accessibilityState={{ checked: active }}
                style={({ pressed }) => ({
                  backgroundColor: active ? '#FEE2E2' : Theme.colors.surface,
                  borderRadius: Theme.radius.full,
                  paddingHorizontal: Theme.space.md,
                  paddingVertical: 10,
                  borderWidth: active ? 2 : 0.5,
                  borderColor: active ? Theme.colors.danger : Theme.colors.borderLight,
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    color: active ? '#991B1B' : Theme.colors.text,
                    fontFamily: Theme.font.familyMedium,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            )
          })}
        </View>
      </View>
    </SettingsForm>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        fontSize: Theme.font.base,
        fontFamily: Theme.font.familyMedium,
        color: Theme.colors.text,
        marginBottom: Theme.space.md,
      }}
    >
      {children}
    </Text>
  )
}
