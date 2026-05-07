import { Pressable, View, type ViewStyle } from 'react-native'

import { Theme } from '@/lib/theme'

interface Props {
  children: React.ReactNode
  padding?: number
  onPress?: () => void
  style?: ViewStyle
  variant?: 'default' | 'elevated' | 'outlined'
}

export function Card({
  children,
  padding = Theme.space.lg,
  onPress,
  style,
  variant = 'default',
}: Props) {
  const baseStyle: ViewStyle = {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding,
  }

  if (variant === 'outlined') {
    baseStyle.borderWidth = 0.5
    baseStyle.borderColor = Theme.colors.border
  } else if (variant === 'elevated') {
    Object.assign(baseStyle, Theme.shadow.sm)
  } else {
    baseStyle.borderWidth = 0.5
    baseStyle.borderColor = Theme.colors.borderLight
  }

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          baseStyle,
          style,
          pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
        ]}
      >
        {children}
      </Pressable>
    )
  }

  return <View style={[baseStyle, style]}>{children}</View>
}
