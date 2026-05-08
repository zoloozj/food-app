import { useRouter } from 'expo-router'
import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'

import { supabase } from '../../lib/supabase'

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
      })

      if (signUpError) {
        setError('Бүртгэл үүсгэхэд алдаа гарлаа. Имэйлээ шалгаад дахин оролдоно уу')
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

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.card}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>🍽️</Text>
        </View>
        <Text style={styles.title}>Бүртгүүлэх</Text>
        <Text style={styles.subtitle}>Имэйл хаягаар шинэ бүртгэл үүсгэнэ</Text>

        <View style={styles.form}>
          <TextInput
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="Имэйл"
            placeholderTextColor="#9CA3AF"
            style={styles.input}
            value={email}
          />
          <TextInput
            autoComplete="new-password"
            onChangeText={setPassword}
            placeholder="Нууц үг"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            style={styles.input}
            value={password}
          />
          <TextInput
            autoComplete="new-password"
            onChangeText={setConfirmPassword}
            placeholder="Нууц үг давтах"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            style={styles.input}
            value={confirmPassword}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {success ? <Text style={styles.success}>{success}</Text> : null}
          <Pressable disabled={loading} onPress={handleSubmit} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Бүртгэл үүсгэх</Text>}
          </Pressable>
          <View style={styles.footer}>
            <Text style={styles.footerText}>Бүртгэлтэй юу?</Text>
            <Pressable onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.footerLink}>Нэвтрэх</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7ED',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: 28,
    shadowColor: '#9A3412',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 8,
  },
  logo: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 48,
    backgroundColor: '#F97316',
  },
  logoText: {
    fontSize: 48,
  },
  title: {
    marginTop: 22,
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
  },
  form: {
    width: '100%',
    marginTop: 32,
    gap: 14,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 16,
    backgroundColor: '#FFFBF7',
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#111827',
  },
  error: {
    color: '#DC2626',
    fontSize: 14,
    lineHeight: 20,
  },
  success: {
    color: '#047857',
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#F97316',
  },
  buttonPressed: {
    opacity: 0.82,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  footerText: {
    fontSize: 14,
    color: '#6B7280',
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F97316',
  },
})
