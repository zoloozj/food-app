import { useRouter } from 'expo-router'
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

import { supabase } from '../../lib/supabase'
import { Theme } from '../../lib/theme'

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export default function SignupScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit() {
    const normalizedEmail = email.trim().toLowerCase()

    if (!isValidEmail(normalizedEmail)) {
      setError('Зөв имэйл хаяг оруулна уу')
      setSuccess('')
      return
    }

    if (password.length < 8) {
      setError('Нууц үг хамгийн багадаа 8 тэмдэгт байх ёстой')
      setSuccess('')
      return
    }

    if (password !== confirmPassword) {
      setError('Нууц үг давхцахгүй байна')
      setSuccess('')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: 'chefai://onboarding',
        },
      })

      if (signUpError) {
        setError('Бүртгэл үүсгэхэд алдаа гарлаа. Имэйлээ шалгаад дахин оролдоно уу')
        return
      }

      // Supabase давхардсан email-д алдаа буцааддаггүй — identities хоосон байна
      if (data.user && data.user.identities?.length === 0) {
        setError('Энэ имэйл хаяг аль хэдийн бүртгэлтэй байна')
        return
      }

      if (data.session) {
        router.replace('/onboarding')
        return
      }

      setSuccess('Бүртгэл үүслээ. Имэйлээ шалгаж баталгаажуулаад нэвтэрнэ үү')
      setPassword('')
      setConfirmPassword('')
    } catch {
      setError('Бүртгэл үүсгэх үед алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = {
    height: 52,
    borderWidth: 1,
    borderColor: error ? Theme.colors.danger : Theme.colors.border,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: Theme.space.lg,
    fontSize: Theme.font.base,
    color: Theme.colors.text,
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
                accessibilityElementsHidden
                importantForAccessibility="no"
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
              Бүртгүүлэх
            </Text>
            <Text
              style={{
                fontSize: Theme.font.base,
                color: Theme.colors.textSecondary,
              }}
            >
              Имэйл хаягаар шинэ бүртгэл үүсгэнэ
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
              style={inputStyle}
              value={email}
              accessibilityLabel="Имэйл хаяг"
              accessibilityHint="Шинэ бүртгэлд ашиглах имэйл хаягаа оруулна уу"
            />
            <TextInput
              autoComplete="new-password"
              onChangeText={setPassword}
              placeholder="Нууц үг (8+ тэмдэгт)"
              placeholderTextColor={Theme.colors.textMuted}
              secureTextEntry
              style={inputStyle}
              value={password}
              accessibilityLabel="Нууц үг"
              accessibilityHint="Хамгийн багадаа 8 тэмдэгт бүхий нууц үг оруулна уу"
            />
            <TextInput
              autoComplete="new-password"
              onChangeText={setConfirmPassword}
              onSubmitEditing={handleSubmit}
              placeholder="Нууц үг давтах"
              placeholderTextColor={Theme.colors.textMuted}
              returnKeyType="done"
              secureTextEntry
              style={inputStyle}
              value={confirmPassword}
              accessibilityLabel="Нууц үг давтах"
              accessibilityHint="Дээр оруулсан нууц үгээ дахин оруулж баталгаажуулна уу"
            />

            {error ? (
              <Text style={{ color: Theme.colors.danger, fontSize: Theme.font.sm }}>
                {error}
              </Text>
            ) : null}

            {success ? (
              <View
                style={{
                  backgroundColor: Theme.colors.primaryLight,
                  borderRadius: Theme.radius.md,
                  padding: Theme.space.md,
                }}
              >
                <Text
                  style={{
                    color: Theme.colors.primaryDark,
                    fontSize: Theme.font.sm,
                    lineHeight: 20,
                  }}
                >
                  {success}
                </Text>
              </View>
            ) : null}

            <Pressable
              disabled={loading}
              onPress={handleSubmit}
              accessibilityLabel="Бүртгэл үүсгэх"
              accessibilityRole="button"
              accessibilityHint="Имэйл болон нууц үгээр шинэ бүртгэл үүсгэнэ"
              accessibilityState={{ disabled: loading, busy: loading }}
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
                  Бүртгэл үүсгэх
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
                Бүртгэлтэй юу?
              </Text>
              <Pressable
                onPress={() => router.replace('/(auth)/login')}
                accessibilityLabel="Нэвтрэх"
                accessibilityRole="link"
                accessibilityHint="Нэвтрэх хуудас руу очно"
              >
                <Text
                  style={{
                    fontSize: Theme.font.sm,
                    fontFamily: Theme.font.familySemibold,
                    color: Theme.colors.primary,
                  }}
                >
                  Нэвтрэх
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
