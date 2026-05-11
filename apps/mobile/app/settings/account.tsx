import { useState } from 'react'
import { Alert, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { Button } from '@/components/ui/Button'
import { supabase } from '@/lib/supabase'
import { Theme } from '@/lib/theme'

export default function AccountScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const performDelete = async () => {
    setLoading(true)
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      const res = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/api/user/delete`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session?.access_token ?? ''}`,
        },
      })

      if (!res.ok) throw new Error('Delete failed')

      await supabase.auth.signOut()
      router.replace('/(auth)/login')
    } catch {
      Alert.alert('Алдаа', 'Устгахад алдаа гарлаа. Дахин оролдоно уу.')
    } finally {
      setLoading(false)
    }
  }

  const confirmDelete = () => {
    Alert.alert(
      'Сүүлийн баталгаажуулалт',
      'Та бүртгэлээ үнэхээр устгах гэж байна уу?',
      [
        { text: 'Үгүй', style: 'cancel' },
        { text: 'Тийм, устга', style: 'destructive', onPress: () => void performDelete() },
      ],
    )
  }

  const handleDeleteAccount = () => {
    Alert.alert(
      'Бүртгэлээ устгах',
      'Энэ үйлдэл буцаагдашгүй. Бүх өгөгдөл (профайл, дуртай жор, дэглэм) устах болно.',
      [
        { text: 'Цуцлах', style: 'cancel' },
        { text: 'Устгах', style: 'destructive', onPress: confirmDelete },
      ],
    )
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: Theme.space.xl }}>
        <Text
          style={{
            fontSize: Theme.font.xl,
            fontFamily: Theme.font.familyMedium,
            color: Theme.colors.text,
            marginBottom: Theme.space.lg,
          }}
        >
          Бүртгэлийн тохиргоо
        </Text>

        <View
          style={{
            backgroundColor: '#FEE2E2',
            borderRadius: Theme.radius.lg,
            padding: Theme.space.lg,
          }}
        >
          <Text
            style={{
              fontSize: Theme.font.base,
              fontFamily: Theme.font.familyMedium,
              color: '#991B1B',
              marginBottom: 8,
            }}
          >
            Аюултай бүс
          </Text>
          <Text
            style={{
              fontSize: Theme.font.sm,
              color: '#991B1B',
              lineHeight: 20,
              marginBottom: Theme.space.md,
            }}
          >
            Бүртгэлээ устгахад бүх өгөгдөл буцаах боломжгүйгээр устах болно.
          </Text>
          <Button
            title="Бүртгэлээ устгах"
            onPress={handleDeleteAccount}
            variant="danger"
            loading={loading}
            fullWidth
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
