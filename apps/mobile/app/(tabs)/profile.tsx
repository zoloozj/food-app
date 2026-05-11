import { Ionicons } from '@expo/vector-icons'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'expo-router'
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useAppStore } from '@/lib/store'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'
import type { UserProfile } from '@/lib/types'

const GOAL_LABELS: Record<string, string> = {
  lose_weight: 'Жин хасах',
  gain_weight: 'Жин нэмэх',
  maintain: 'Жин хадгалах',
  fitness: 'Фитнес',
  general: 'Эрүүл байх',
}

const FOOD_STYLE_LABELS: Record<string, string> = {
  mixed: 'Бүх төрлийн',
  mongol: 'Монгол',
  vegetarian: 'Цагаан хоол',
  vegan: 'Vegan',
  any: 'Олон улсын',
}

type ProfileWithEmail = Partial<UserProfile> & {
  email?: string | null
}

type SettingsRowIcon = React.ComponentProps<typeof Ionicons>['name']

export default function ProfileScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const clear = useAppStore((state) => state.clear)

  const { data: profile, isLoading } = useQuery<ProfileWithEmail | null>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return null

      const { data } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()

      return { ...(data ?? {}), email: user.email }
    },
  })

  const showSignOutError = () => {
    if (Platform.OS === 'web') {
      const webAlert = (globalThis as unknown as { alert?: (message: string) => void }).alert
      webAlert?.('Гарах боломжгүй байна')
      return
    }

    Alert.alert('Алдаа', 'Гарах боломжгүй байна')
  }

  const performSignOut = async () => {
    try {
      console.log('Signing out...')
      const { error } = await supabase.auth.signOut()

      if (error) {
        console.error('Sign out error:', error)
        showSignOutError()
        return
      }

      clear()
      queryClient.clear()
      router.replace('/(auth)/login')
    } catch (error) {
      console.error('Unexpected sign out error:', error)
      showSignOutError()
    }
  }

  const handleSignOut = () => {
    if (Platform.OS === 'web') {
      const confirm = (globalThis as unknown as { confirm?: (message: string) => boolean }).confirm
      if (!confirm || confirm('Та гарахдаа итгэлтэй байна уу?')) {
        void performSignOut()
      }
      return
    }

    Alert.alert('Гарах', 'Та гарахдаа итгэлтэй байна уу?', [
      { text: 'Цуцлах', style: 'cancel' },
      {
        text: 'Гарах',
        style: 'destructive',
        onPress: performSignOut,
      },
    ])
  }

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: Theme.colors.bg,
        }}
      >
        <ActivityIndicator color={Theme.colors.primary} />
      </View>
    )
  }

  const isPro = profile?.subscription_tier === 'pro'
  const initial = profile?.email?.[0]?.toUpperCase() ?? '?'

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View
          style={{
            paddingHorizontal: Theme.space.xl,
            paddingTop: Theme.space.md,
            paddingBottom: Theme.space.xl,
          }}
        >
          <Text
            style={{
              fontSize: Theme.font.xxl,
              fontFamily: Theme.font.familyMedium,
              color: Theme.colors.text,
              letterSpacing: 0,
              marginBottom: Theme.space.xl,
            }}
          >
            Профайл
          </Text>

          <Card padding={Theme.space.lg} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: Theme.colors.primaryLight,
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: Theme.space.md,
              }}
            >
              <Text
                style={{
                  fontSize: Theme.font.xl,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.primaryText,
                }}
              >
                {initial}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: Theme.font.base,
                  fontFamily: Theme.font.familyMedium,
                  color: Theme.colors.text,
                  marginBottom: 4,
                }}
              >
                {profile?.email ?? 'Хэрэглэгч'}
              </Text>
              <Badge label={isPro ? 'Pro' : 'Үнэгүй'} variant={isPro ? 'accent' : 'default'} />
            </View>
            {!isPro ? (
              <Button
                title="Pro болох"
                onPress={() => Alert.alert('Pro', 'Pro төлөвлөгөө удахгүй нэмэгдэнэ.')}
                variant="primary"
                size="sm"
              />
            ) : null}
          </Card>
        </View>

        <SettingsSection title="Хувийн тохируулга">
          <SettingsRow
            icon="person-outline"
            label="Хувийн мэдээлэл"
            value={profile?.age ? `${profile.age} нас` : 'Бөглөөгүй'}
            onPress={() => router.push('/settings/personal')}
          />
          <SettingsRow
            icon="flag-outline"
            label="Зорилго"
            value={profile?.goal ? GOAL_LABELS[profile.goal] ?? 'Сонгоогүй' : 'Сонгоогүй'}
            onPress={() => router.push('/settings/goal')}
          />
          <SettingsRow
            icon="restaurant-outline"
            label="Хоолны хэв маяг"
            value={
              profile?.food_style
                ? FOOD_STYLE_LABELS[profile.food_style] ?? 'Бүх төрлийн'
                : 'Бүх төрлийн'
            }
            onPress={() => router.push('/settings/preferences')}
          />
          <SettingsRow
            icon="medkit-outline"
            label="Эрүүл мэндийн нөхцөл"
            value={
              profile?.conditions?.length ? `${profile.conditions.length} нөхцөл` : 'Байхгүй'
            }
            onPress={() => router.push('/settings/health')}
            isLast
          />
        </SettingsSection>

        <SettingsSection title="Бусад">
          <SettingsRow
            icon="notifications-outline"
            label="Мэдэгдэл"
            value="Идэвхтэй"
            onPress={() => router.push('/settings/notifications')}
          />
          <SettingsRow
            icon="help-circle-outline"
            label="Тусламж"
            onPress={() => router.push('/settings/help')}
          />
          <SettingsRow
            icon="information-circle-outline"
            label="Апп тухай"
            value="Chef AI v1.0.0"
            onPress={() => router.push('/settings/about')}
          />
          <SettingsRow
            icon="shield-checkmark-outline"
            label="Нууцлалын бодлого"
            onPress={() => router.push('/settings/privacy')}
          />
          <SettingsRow
            icon="trash-outline"
            label="Бүртгэл устгах"
            onPress={() => router.push('/settings/account')}
            isLast
          />
        </SettingsSection>

        <View style={{ paddingHorizontal: Theme.space.xl, marginTop: Theme.space.lg }}>
          <Card onPress={handleSignOut} padding={Theme.space.lg}>
            <Text
              style={{
                fontSize: Theme.font.base,
                fontFamily: Theme.font.familyMedium,
                color: Theme.colors.danger,
                textAlign: 'center',
              }}
            >
              Гарах
            </Text>
          </Card>
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: Theme.space.lg }}>
      <Text
        style={{
          fontSize: Theme.font.xs,
          color: Theme.colors.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0,
          paddingHorizontal: Theme.space.xl,
          marginBottom: Theme.space.sm,
        }}
      >
        {title}
      </Text>
      <View
        style={{
          marginHorizontal: Theme.space.xl,
          backgroundColor: Theme.colors.surface,
          borderRadius: Theme.radius.lg,
          borderWidth: 0.5,
          borderColor: Theme.colors.borderLight,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  )
}

function SettingsRow({
  icon,
  label,
  value,
  onPress,
  isLast = false,
}: {
  icon: SettingsRowIcon
  label: string
  value?: string
  onPress: () => void
  isLast?: boolean
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        padding: Theme.space.lg,
        borderBottomWidth: isLast ? 0 : 0.5,
        borderBottomColor: Theme.colors.borderLight,
        backgroundColor: pressed ? Theme.colors.surfaceMuted : 'transparent',
      })}
    >
      <Ionicons name={icon} size={20} color={Theme.colors.textSecondary} />
      <Text
        style={{
          flex: 1,
          fontSize: Theme.font.base,
          color: Theme.colors.text,
          marginLeft: Theme.space.md,
        }}
      >
        {label}
      </Text>
      {value ? (
        <Text
          numberOfLines={1}
          style={{
            maxWidth: 120,
            fontSize: Theme.font.sm,
            color: Theme.colors.textMuted,
            marginRight: 8,
          }}
        >
          {value}
        </Text>
      ) : null}
      <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
    </Pressable>
  )
}
