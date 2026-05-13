import * as Haptics from 'expo-haptics'
import { ActivityIndicator, Pressable, Text } from 'react-native'

import { Theme } from '@/lib/theme'

interface Props {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  icon?: React.ReactNode
  fullWidth?: boolean
  accessibilityHint?: string
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  fullWidth = false,
  accessibilityHint,
}: Props) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    onPress()
  }

  const bgColors = {
    primary: Theme.colors.primary,
    secondary: Theme.colors.surfaceMuted,
    ghost: 'transparent',
    danger: Theme.colors.danger,
  }

  const textColors = {
    primary: Theme.colors.textInverse,
    secondary: Theme.colors.text,
    ghost: Theme.colors.primary,
    danger: Theme.colors.textInverse,
  }

  const paddingH = size === 'sm' ? 14 : size === 'md' ? 18 : 22
  const paddingV = size === 'sm' ? 8 : size === 'md' ? 12 : 16
  const fontSize = size === 'sm' ? 13 : size === 'md' ? 15 : 17

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: bgColors[variant],
        borderRadius: Theme.radius.md,
        paddingHorizontal: paddingH,
        paddingVertical: paddingV,
        width: fullWidth ? '100%' : undefined,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      {loading ? (
        <ActivityIndicator color={textColors[variant]} size="small" />
      ) : (
        <>
          {icon}
          <Text style={{
            color: textColors[variant],
            fontSize,
            fontFamily: Theme.font.familyMedium,
          }}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  )
}
