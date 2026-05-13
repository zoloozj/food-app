import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  BackHandler,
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

import { useBiometricAuth } from '../../hooks/useBiometricAuth'
import { supabase } from '../../lib/supabase'
import { Theme } from '../../lib/theme'

async function signIn(emailVal: string, passwordVal: string): Promise<boolean> {
  const { error } = await supabase.auth.signInWithPassword({
    email: emailVal.trim().toLowerCase(),
    password: passwordVal,
  })
  return !error
}

export default function LoginScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [biometricLoading, setBiometricLoading] = useState(false)
  const [error, setError] = useState('')

  const {
    isAvailable,
    hasSavedCredentials,
    biometricType,
    saveCredentials,
    clearCredentials,
    authenticateWithBiometric,
  } = useBiometricAuth()

  const showBiometricButton = isAvailable && hasSavedCredentials

  // Android hardware back товч дарахад апп-аас гарна (root screen учраас)
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        BackHandler.exitApp()
        return true
      })
      return () => sub.remove()
    }, []),
  )

  // Эхлэхэд хадгалсан credential байвал биометрикийг автоматаар дуудна
  useEffect(() => {
    if (isAvailable && hasSavedCredentials) {
      void handleBiometricLogin()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAvailable, hasSavedCredentials])

  async function handleBiometricLogin() {
    if (biometricLoading || loading) return
    setBiometricLoading(true)
    setError('')

    try {
      const credentials = await authenticateWithBiometric()
      if (!credentials) return

      const ok = await signIn(credentials.email, credentials.password)
      if (!ok) {
        setError('Хадгалсан нэвтрэх мэдээлэл хүчингүй болжээ')
        await clearCredentials()
      }
    } catch {
      setError('Биометрик нэвтрэлт амжилтгүй боллоо')
    } finally {
      setBiometricLoading(false)
    }
  }

  async function handleSubmit() {
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !password) {
      setError('Имэйл болон нууц үгээ оруулна уу')
      return
    }

    setLoading(true)
    setError('')

    try {
      const ok = await signIn(normalizedEmail, password)


      if (!ok) {
        setError('Имэйл эсвэл нууц үг буруу байна')
        return
      }

      // Амжилттай нэвтэрсний дараа credential хадгалах санал
      if (isAvailable && !hasSavedCredentials) {
        const label = biometricType === 'face' ? 'Face ID' : 'Fingerprint'
        Alert.alert(
          `${label}-ээр нэвтрэх`,
          `Дараагийн удаа ${label}-ээр хурдан нэвтрэхийн тулд мэдээллийг хадгалах уу?`,
          [
            { text: 'Үгүй', style: 'cancel' },
            {
              text: 'Тийм',
              onPress: () => void saveCredentials(normalizedEmail, password),
            },
          ],
        )
      }
    } catch {
      setError('Нэвтрэх үед алдаа гарлаа')
    } finally {
      setLoading(false)
    }
  }

  const biometricIcon = biometricType === 'face' ? 'scan-outline' : 'finger-print-outline'
  const biometricLabel = biometricType === 'face' ? 'Face ID' : 'Fingerprint'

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
              Chef AI
            </Text>
            <Text style={{ fontSize: Theme.font.base, color: Theme.colors.textSecondary }}>
              Эрүүл хооллолтын AI туслах
            </Text>
          </View>

          {/* Biometric quick-login (хадгалсан credential байвал) */}
          {showBiometricButton ? (
            <View style={{ alignItems: 'center', marginBottom: Theme.space.xxl }}>
              <Pressable
                onPress={() => void handleBiometricLogin()}
                disabled={biometricLoading || loading}
                accessibilityLabel={`${biometricLabel}-ээр нэвтрэх`}
                accessibilityRole="button"
                accessibilityHint="Хадгалсан биометрик мэдээллээр нэвтэрнэ"
                accessibilityState={{ disabled: biometricLoading || loading, busy: biometricLoading }}
                style={({ pressed }) => ({
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: pressed ? Theme.colors.primaryLight : Theme.colors.surface,
                  borderWidth: 1.5,
                  borderColor: Theme.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: Theme.space.sm,
                })}
              >
                {biometricLoading ? (
                  <ActivityIndicator color={Theme.colors.primary} />
                ) : (
                  <Ionicons name={biometricIcon} size={36} color={Theme.colors.primary} />
                )}
              </Pressable>
              <Text
                style={{
                  fontSize: Theme.font.sm,
                  color: Theme.colors.textSecondary,
                  fontFamily: Theme.font.familyMedium,
                }}
              >
                {biometricLabel}-ээр нэвтрэх
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Theme.space.sm,
                  marginTop: Theme.space.xl,
                  marginBottom: Theme.space.xs,
                }}
              >
                <View style={{ flex: 1, height: 0.5, backgroundColor: Theme.colors.borderLight }} />
                <Text style={{ fontSize: Theme.font.xs, color: Theme.colors.textMuted }}>
                  эсвэл имэйлээр нэвтрэх
                </Text>
                <View style={{ flex: 1, height: 0.5, backgroundColor: Theme.colors.borderLight }} />
              </View>
            </View>
          ) : null}

          {/* Form */}
          <View style={{ gap: Theme.space.md }}>
            <TextInput
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="Имэйл"
              placeholderTextColor={Theme.colors.textMuted}
              accessibilityLabel="Имэйл хаяг"
              accessibilityHint="Бүртгэлтэй имэйл хаягаа оруулна уу"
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
              onSubmitEditing={() => void handleSubmit()}
              placeholder="Нууц үг"
              placeholderTextColor={Theme.colors.textMuted}
              returnKeyType="done"
              secureTextEntry
              accessibilityLabel="Нууц үг"
              accessibilityHint="Бүртгэлтэй нууц үгээ оруулна уу"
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
              disabled={loading || biometricLoading}
              onPress={() => void handleSubmit()}
              accessibilityLabel="Нэвтрэх"
              accessibilityRole="button"
              accessibilityHint="Имэйл болон нууц үгээр системд нэвтэрнэ"
              accessibilityState={{ disabled: loading || biometricLoading, busy: loading }}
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
              <Pressable
                onPress={() => router.push('/(auth)/signup')}
                accessibilityLabel="Бүртгүүлэх"
                accessibilityRole="link"
                accessibilityHint="Шинэ бүртгэл үүсгэх хуудас руу очно"
              >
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

            {/* Хадгалсан мэдээлэл устгах */}
            {hasSavedCredentials ? (
              <Pressable
                accessibilityLabel="Хадгалсан нэвтрэлт устгах"
                accessibilityRole="button"
                accessibilityHint="Биометрикээр хадгалсан нэвтрэлтийн мэдээллийг устгана"
                onPress={() => {
                  Alert.alert(
                    'Мэдээлэл устгах',
                    `Хадгалсан ${biometricLabel} нэвтрэлтийн мэдээллийг устгах уу?`,
                    [
                      { text: 'Цуцлах', style: 'cancel' },
                      {
                        text: 'Устгах',
                        style: 'destructive',
                        onPress: () => void clearCredentials(),
                      },
                    ],
                  )
                }}
                style={{ alignItems: 'center', paddingVertical: Theme.space.sm }}
              >
                <Text
                  style={{
                    fontSize: Theme.font.xs,
                    color: Theme.colors.textMuted,
                  }}
                >
                  Хадгалсан нэвтрэлт устгах
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
