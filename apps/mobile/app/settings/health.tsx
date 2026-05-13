import { Ionicons } from '@expo/vector-icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { SettingsForm } from '@/components/settings/SettingsForm'
import { useGoBack } from '@/hooks/useGoBack'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

type HealthProfile = {
  conditions: string[] | null
}

const CONDITIONS = [
  { id: 'diabetes', label: 'Чихрийн шижин', desc: 'Цардуул, чихэр хязгаарлана' },
  { id: 'hypertension', label: 'Цусны даралт ихсэлт', desc: 'Давс хязгаарлана' },
  { id: 'anemia', label: 'Цус багадалт', desc: 'Төмрийн агуулга өндөр' },
  { id: 'liver', label: 'Элэгний өвчин', desc: 'Тосорхог хоолоос зайлсхийнэ' },
  { id: 'kidney', label: 'Бөөрний өвчин', desc: 'Уураг, кали хязгаарлана' },
  { id: 'digestive', label: 'Ходоод гэдэсний асуудал', desc: 'Хурц, исгэлэн хоол хязгаарлана' },
]

export default function HealthSettings() {
  const goBack = useGoBack()
  const queryClient = useQueryClient()
  const [conditions, setConditions] = useState<string[]>([])

  const { data: profile } = useQuery<HealthProfile | null>({
    queryKey: ['user-profile', 'settings', 'health'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) return null

      const { data } = await supabase
        .from('user_profiles')
        .select('conditions')
        .eq('id', user.id)
        .single()

      return data as HealthProfile | null
    },
  })

  useEffect(() => {
    if (profile) setConditions(profile.conditions ?? [])
  }, [profile])

  function toggle(id: string) {
    setConditions((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) throw new Error('No user')

      const { error } = await supabase
        .from('user_profiles')
        .update({ conditions })
        .eq('id', user.id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      goBack()
    },
  })

  return (
    <SettingsForm onSave={() => saveMutation.mutate()} saving={saveMutation.isPending}>
      <View
        style={{
          backgroundColor: Theme.colors.primaryLight,
          borderRadius: Theme.radius.lg,
          padding: Theme.space.md,
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 8,
          marginBottom: Theme.space.xl,
        }}
      >
        <Ionicons name="lock-closed" size={16} color={Theme.colors.primaryText} />
        <Text
          style={{
            flex: 1,
            fontSize: Theme.font.sm,
            color: Theme.colors.primaryText,
            lineHeight: 20,
          }}
        >
          Энэ мэдээлэл бусдад харагдахгүй. AI зөвхөн жор санал болгоход ашиглана.
        </Text>
      </View>

      {CONDITIONS.map((item) => {
        const active = conditions.includes(item.id)
        return (
          <Pressable
            key={item.id}
            onPress={() => toggle(item.id)}
            accessibilityLabel={`${item.label}: ${item.desc}`}
            accessibilityRole="button"
            accessibilityHint={active ? 'Сонгогдсон, дарж болиулна' : 'Дарж сонгоно'}
            accessibilityState={{ checked: active }}
            style={({ pressed }) => ({
              backgroundColor: active ? Theme.colors.primaryLight : Theme.colors.surface,
              borderRadius: Theme.radius.lg,
              borderWidth: active ? 2 : 0.5,
              borderColor: active ? Theme.colors.primary : Theme.colors.borderLight,
              padding: Theme.space.lg,
              marginBottom: Theme.space.sm,
              flexDirection: 'row',
              alignItems: 'center',
              opacity: pressed ? 0.95 : 1,
            })}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: active ? Theme.colors.primary : Theme.colors.border,
                backgroundColor: active ? Theme.colors.primary : 'transparent',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: Theme.space.md,
              }}
            >
              {active ? <Ionicons name="checkmark" size={16} color={Theme.colors.textInverse} /> : null}
            </View>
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
    </SettingsForm>
  )
}
