import { Text, View } from 'react-native'

import { Theme } from '@/lib/theme'

type Variant = 'default' | 'success' | 'warning' | 'info' | 'accent' | 'danger'

interface Props {
  label: string
  variant?: Variant
  size?: 'sm' | 'md'
}

const variantStyles: Record<Variant, { bg: string; fg: string }> = {
  default: { bg: Theme.colors.surfaceMuted, fg: Theme.colors.textSecondary },
  success: { bg: Theme.colors.primaryLight, fg: Theme.colors.primaryText },
  warning: { bg: '#FEF3C7', fg: '#92400E' },
  info: { bg: '#DBEAFE', fg: '#1E40AF' },
  accent: { bg: Theme.colors.accentLight, fg: '#9A3412' },
  danger: { bg: '#FEE2E2', fg: '#991B1B' },
}

export function Badge({ label, variant = 'default', size = 'sm' }: Props) {
  const s = variantStyles[variant]
  const fontSize = size === 'sm' ? 11 : 13
  const paddingH = size === 'sm' ? 8 : 10
  const paddingV = size === 'sm' ? 3 : 4

  return (
    <View style={{
      backgroundColor: s.bg,
      paddingHorizontal: paddingH,
      paddingVertical: paddingV,
      borderRadius: Theme.radius.full,
      alignSelf: 'flex-start',
    }}>
      <Text style={{
        color: s.fg,
        fontSize,
        fontFamily: Theme.font.familyMedium,
      }}>
        {label}
      </Text>
    </View>
  )
}
