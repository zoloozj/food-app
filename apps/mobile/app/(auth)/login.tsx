import { useState } from 'react'
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { supabase } from '../../lib/supabase'
import { Theme } from '../../lib/theme'

export default function LoginScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit() {
    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail || !password) {
      setError('Имэйл болон нууц үгээ оруулна уу')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      })

      if (signInError) {
        setError('Имэйл эсвэл нууц үг буруу байна')
      }
    } catch {
      setError('Нэвтрэх үед алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Theme.colors.bg }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: Theme.space.xl,
            paddingVertical: Theme.space.xxxl,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={{ alignItems: 'center', marginBottom: Theme.space.xxxl }}>
            <View
              style={{
                width: 88,
                height: 88,
                borderRadius: Theme.radius.xl,
                backgroundColor: Theme.colors.primaryLight,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: Theme.space.lg,
                ...Theme.shadow.md,
              }}
            >
              <Image
                source={require('../../assets/icon.png')}
                style={{ width: 64, height: 64, borderRadius: Theme.radius.lg }}
              />
            </View>
            <Text
              style={{
                fontSize: Theme.font.xxl,
                fontFamily: Theme.font.familySemibold,
                color: Theme.colors.text,
                marginBottom: Theme.space.xs,
              }}
            >
              Chef AI
            </Text>
            <Text
              style={{
                fontSize: Theme.font.base,
                color: Theme.colors.textSecondary,
              }}
            >
              Эрүүл хооллолтын AI туслах
            </Text>
          </View>

          {/* Form */}
          <View style={{ gap: Theme.space.md }}>
            <TextInput
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="Имэйл"
              placeholderTextColor={Theme.colors.textMuted}
              style={{
                height: 52,
                borderWidth: 1,
                borderColor: error ? Theme.colors.danger : Theme.colors.border,
                borderRadius: Theme.radius.lg,
                backgroundColor: Theme.colors.surface,
                paddingHorizontal: Theme.space.lg,
                fontSize: Theme.font.base,
                color: Theme.colors.text,
              }}
              value={email}
            />
            <TextInput
              autoComplete="current-password"
              onChangeText={setPassword}
              onSubmitEditing={handleSubmit}
              placeholder="Нууц үг"
              placeholderTextColor={Theme.colors.textMuted}
              returnKeyType="done"
              secureTextEntry
              style={{
                height: 52,
                borderWidth: 1,
                borderColor: error ? Theme.colors.danger : Theme.colors.border,
                borderRadius: Theme.radius.lg,
                backgroundColor: Theme.colors.surface,
                paddingHorizontal: Theme.space.lg,
                fontSize: Theme.font.base,
                color: Theme.colors.text,
              }}
              value={password}
            />

            {error ? (
              <Text style={{ color: Theme.colors.danger, fontSize: Theme.font.sm }}>
                {error}
              </Text>
            ) : null}

            <Pressable
              disabled={loading}
              onPress={handleSubmit}
              style={({ pressed }) => ({
                height: 52,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: Theme.radius.lg,
                backgroundColor: pressed ? Theme.colors.primaryDark : Theme.colors.primary,
                marginTop: Theme.space.sm,
                opacity: loading ? 0.7 : 1,
              })}
            >
              {loading ? (
                <ActivityIndicator color={Theme.colors.textInverse} />
              ) : (
                <Text
                  style={{
                    fontSize: Theme.font.base,
                    fontFamily: Theme.font.familySemibold,
                    color: Theme.colors.textInverse,
                  }}
                >
                  Нэвтрэх
                </Text>
              )}
            </Pressable>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: Theme.space.xs,
                marginTop: Theme.space.sm,
              }}
            >
              <Text style={{ fontSize: Theme.font.sm, color: Theme.colors.textSecondary }}>
                Бүртгэлгүй юу?
              </Text>
              <Pressable onPress={() => router.push('/(auth)/signup')}>
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    fontFamily: Theme.font.familySemibold,
                    color: Theme.colors.primary,
                  }}
                >
                  Бүртгүүлэх
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
