import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { SettingsForm } from '@/components/settings/SettingsForm'
import { useGoBack } from '@/hooks/useGoBack'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

type GoalProfile = {
  goal: string | null
}

const GOALS = [
  { id: 'lose_weight', emoji: '🔥', title: 'Жин хасах', desc: 'Илчлэг бага, уураг ихтэй' },
  { id: 'gain_weight', emoji: '💪', title: 'Жин нэмэх', desc: 'Илчлэг өндөр, тэжээллэг' },
  { id: 'maintain', emoji: '⚖️', title: 'Жин хадгалах', desc: 'Тэнцвэртэй хооллолт' },
  { id: 'fitness', emoji: '🏋️', title: 'Фитнес', desc: 'Уураг өндөр, спортын дараах' },
  { id: 'general', emoji: '🌱', title: 'Эрүүл байх', desc: 'Олон төрлийн хоол' },
]

export default function GoalSettings() {
  const goBack = useGoBack()
  const queryClient = useQueryClient()
  const [goal, setGoal] = useState<string | null>(null)

  const { data: profile } = useQuery<GoalProfile | null>({
    queryKey: ['user-profile', 'settings', 'goal'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) return null

      const { data } = await supabase
        .from('user_profiles')
        .select('goal')
        .eq('id', user.id)
        .single()

      return data as GoalProfile | null
    },
  })

  useEffect(() => {
    if (profile) setGoal(profile.goal ?? null)
  }, [profile])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) throw new Error('No user')

      const { error } = await supabase.from('user_profiles').update({ goal }).eq('id', user.id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      goBack()
    },
  })

  return (
    <SettingsForm
      onSave={() => saveMutation.mutate()}
      saving={saveMutation.isPending}
      saveDisabled={!goal}
    >
      <Text
        style={{
          fontSize: Theme.font.sm,
          color: Theme.colors.textSecondary,
          marginBottom: Theme.space.lg,
          lineHeight: 20,
        }}
      >
        AI таны зорилгод тохирсон жор санал болгоно
      </Text>

      {GOALS.map((item) => {
        const active = goal === item.id
        return (
          <Pressable
            key={item.id}
            onPress={() => setGoal(item.id)}
            accessibilityLabel={`${item.title}: ${item.desc}`}
            accessibilityRole="button"
            accessibilityHint="Зорилго сонгох"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => ({
              backgroundColor: active ? Theme.colors.primaryLight : Theme.colors.surface,
              borderRadius: Theme.radius.lg,
              borderWidth: active ? 2 : 0.5,
              borderColor: active ? Theme.colors.primary : Theme.colors.borderLight,
              padding: Theme.space.lg,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: Theme.space.sm,
              opacity: pressed ? 0.95 : 1,
            })}
          >
            <Text style={{ fontSize: 32, marginRight: Theme.space.md }}>{item.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: Theme.font.base,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                  marginBottom: 2,
                }}
              >
                {item.title}
              </Text>
              <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textSecondary }}>
                {item.desc}
              </Text>
            </View>
          </Pressable>
        )
      })}
    </SettingsForm>
  )
}
