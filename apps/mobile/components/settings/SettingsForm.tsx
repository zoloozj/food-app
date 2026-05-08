import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Button } from '@/components/ui/Button'
import { Theme } from '@/lib/theme'

interface Props {
  children: ReactNode
  onSave: () => void
  saving?: boolean
  saveDisabled?: boolean
}

export function SettingsForm({ children, onSave, saving = false, saveDisabled = false }: Props) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: Theme.colors.bg }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: Theme.space.xl,
          paddingBottom: 100,
        }}
      >
        {children}
      </ScrollView>

      <SafeAreaView
        edges={['bottom']}
        style={{
          backgroundColor: Theme.colors.surface,
          borderTopWidth: 0.5,
          borderTopColor: Theme.colors.borderLight,
        }}
      >
        <View style={{ padding: Theme.space.lg }}>
          <Button
            title="Хадгалах"
            onPress={onSave}
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            disabled={saveDisabled}
          />
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  )
}
