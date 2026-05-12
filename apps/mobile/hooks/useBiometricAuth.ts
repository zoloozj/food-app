import * as LocalAuthentication from 'expo-local-authentication'
import * as SecureStore from 'expo-secure-store'
import { useCallback, useEffect, useState } from 'react'

const CREDENTIALS_KEY = 'chefai_saved_credentials'

type SavedCredentials = {
  email: string
  password: string
}

type BiometricState = {
  isAvailable: boolean
  hasSavedCredentials: boolean
  biometricType: 'face' | 'fingerprint' | 'none'
}

export type UseBiometricAuthReturn = BiometricState & {
  saveCredentials: (email: string, password: string) => Promise<void>
  clearCredentials: () => Promise<void>
  getSavedCredentials: () => Promise<SavedCredentials | null>
  authenticateWithBiometric: () => Promise<SavedCredentials | null>
}

async function detectBiometricType(): Promise<BiometricState['biometricType']> {
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync()
  if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) return 'face'
  if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) return 'fingerprint'
  return 'none'
}

export function useBiometricAuth(): UseBiometricAuthReturn {
  const [state, setState] = useState<BiometricState>({
    isAvailable: false,
    hasSavedCredentials: false,
    biometricType: 'none',
  })

  useEffect(() => {
    async function init() {
      const [hasHardware, isEnrolled, savedRaw, biometricType] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        SecureStore.getItemAsync(CREDENTIALS_KEY),
        detectBiometricType(),
      ])

      setState({
        isAvailable: hasHardware && isEnrolled,
        hasSavedCredentials: !!savedRaw,
        biometricType,
      })
    }

    void init()
  }, [])

  const saveCredentials = useCallback(async (email: string, password: string) => {
    await SecureStore.setItemAsync(
      CREDENTIALS_KEY,
      JSON.stringify({ email, password }),
    )
    setState((prev) => ({ ...prev, hasSavedCredentials: true }))
  }, [])

  const clearCredentials = useCallback(async () => {
    await SecureStore.deleteItemAsync(CREDENTIALS_KEY)
    setState((prev) => ({ ...prev, hasSavedCredentials: false }))
  }, [])

  const getSavedCredentials = useCallback(async (): Promise<SavedCredentials | null> => {
    try {
      const raw = await SecureStore.getItemAsync(CREDENTIALS_KEY)
      if (!raw) return null
      return JSON.parse(raw) as SavedCredentials
    } catch {
      return null
    }
  }, [])

  const authenticateWithBiometric = useCallback(async (): Promise<SavedCredentials | null> => {
    if (!state.isAvailable || !state.hasSavedCredentials) return null

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Chef AI-д нэвтрэх',
      cancelLabel: 'Цуцлах',
      fallbackLabel: 'Нууц үг ашиглах',
      disableDeviceFallback: false,
    })

    if (!result.success) return null
    return getSavedCredentials()
  }, [state.isAvailable, state.hasSavedCredentials, getSavedCredentials])

  return {
    ...state,
    saveCredentials,
    clearCredentials,
    getSavedCredentials,
    authenticateWithBiometric,
  }
}
