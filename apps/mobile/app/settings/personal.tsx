import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'

import { SettingsForm } from '@/components/settings/SettingsForm'
import { useGoBack } from '@/hooks/useGoBack'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

type PersonalProfile = {
  age: number | null
  weight_kg: number | null
  height_cm: number | null
  activity_level: string | null
}

const ACTIVITIES = [
  { id: 'low', emoji: '🪑', title: 'Бага идэвхтэй', desc: 'Суугаа ажил' },
  { id: 'medium', emoji: '🚶', title: 'Дунд', desc: 'Өдөр тутам алхдаг' },
  { id: 'high', emoji: '🏃', title: 'Их', desc: 'Тогтмол спорт' },
]

function parseNumber(value: string): number | null {
  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) && value.trim() ? parsed : null
}

export default function PersonalSettings() {
  const goBack = useGoBack()
  const queryClient = useQueryClient()

  const [age, setAge] = useState('')
  const [weight, setWeight] = useState('')
  const [height, setHeight] = useState('')
  const [activity, setActivity] = useState<string | null>(null)

  const { data: profile } = useQuery<PersonalProfile | null>({
    queryKey: ['user-profile', 'settings', 'personal'],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) return null

      const { data } = await supabase
        .from('user_profiles')
        .select('age, weight_kg, height_cm, activity_level')
        .eq('id', user.id)
        .single()

      return data as PersonalProfile | null
    },
  })

  useEffect(() => {
    if (!profile) return
    setAge(profile.age?.toString() ?? '')
    setWeight(profile.weight_kg?.toString() ?? '')
    setHeight(profile.height_cm?.toString() ?? '')
    setActivity(profile.activity_level ?? null)
  }, [profile])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data: { session } } = await supabase.auth.getSession()
      const user = session?.user
      if (!user) throw new Error('No user')

      const { error } = await supabase
        .from('user_profiles')
        .update({
          age: parseNumber(age),
          weight_kg: parseNumber(weight),
          height_cm: parseNumber(height),
          activity_level: activity,
        })
        .eq('id', user.id)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      goBack()
    },
  })

  const isValid = Boolean(age.trim() && weight.trim() && height.trim() && activity)

  return (
    <SettingsForm
      onSave={() => saveMutation.mutate()}
      saving={saveMutation.isPending}
      saveDisabled={!isValid}
    >
      <Text
        style={{
          fontSize: Theme.font.sm,
          color: Theme.colors.textSecondary,
          marginBottom: Theme.space.lg,
          lineHeight: 20,
        }}
      >
        Илчлэг, тэжээллэг чанарыг таны зорилгод тохируулна
      </Text>

      <FormField label="Нас" value={age} onChange={setAge} placeholder="25" unit="нас" />
      <FormField label="Жин" value={weight} onChange={setWeight} placeholder="65" unit="кг" />
      <FormField label="Өндөр" value={height} onChange={setHeight} placeholder="170" unit="см" />

      <Text
        style={{
          fontSize: Theme.font.sm,
          fontFamily: Theme.font.familyMedium,
          color: Theme.colors.text,
          marginTop: Theme.space.md,
          marginBottom: Theme.space.md,
        }}
      >
        Идэвхжилийн түвшин
      </Text>

      {ACTIVITIES.map((item) => {
        const active = activity === item.id
        return (
          <Pressable
            key={item.id}
            onPress={() => setActivity(item.id)}
            accessibilityLabel={`${item.title}: ${item.desc}`}
            accessibilityRole="button"
            accessibilityHint="Идэвхжилийн түвшин сонгох"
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
                {item.title}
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

function FormField({
  label,
  value,
  onChange,
  placeholder,
  unit,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  unit: string
}) {
  return (
    <View style={{ marginBottom: Theme.space.lg }}>
      <Text
        style={{
          fontSize: Theme.font.sm,
          fontFamily: Theme.font.familyMedium,
          color: Theme.colors.text,
          marginBottom: 8,
        }}
      >
        {label}
      </Text>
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
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={Theme.colors.textMuted}
          keyboardType="numeric"
          accessibilityLabel={label}
          accessibilityHint={`${unit} оруулна уу`}
          style={{
            flex: 1,
            fontSize: Theme.font.lg,
            color: Theme.colors.text,
            fontFamily: Theme.font.family,
          }}
        />
        <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textMuted }}>{unit}</Text>
      </View>
    </View>
  )
}
