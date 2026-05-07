export const Theme = {
  colors: {
    // Background
    bg: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F5F5',

    // Text
    text: '#0A0A0A',
    textSecondary: '#6B6B6B',
    textMuted: '#9CA3AF',
    textInverse: '#FFFFFF',

    // Brand — Health green
    primary: '#1D9E75',
    primaryDark: '#0F6E56',
    primaryLight: '#E1F5EE',
    primaryText: '#0F2920',

    // Accent — orange (тэмдэглэхэд)
    accent: '#F97316',
    accentLight: '#FEF3E2',

    // Semantic
    success: '#1D9E75',
    warning: '#F59E0B',
    danger: '#DC2626',
    info: '#2563EB',

    // Border
    border: '#E5E5E5',
    borderLight: '#F0F0F0',

    // Macros (тэжээллэг чанар)
    protein: '#0EA5E9',
    carbs: '#F59E0B',
    fat: '#A855F7',
  },

  space: {
    xs: 4, sm: 8, md: 12, lg: 16,
    xl: 20, xxl: 24, xxxl: 32,
  },

  radius: {
    sm: 6, md: 10, lg: 14, xl: 20, full: 9999,
  },

  font: {
    family: 'Inter',
    familyMedium: 'Inter-Medium',
    familySemibold: 'Inter-Semibold',

    xs: 11, sm: 13, base: 15, md: 16,
    lg: 18, xl: 22, xxl: 28, xxxl: 36,
  },

  shadow: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
      elevation: 3,
    },
  },
}

export type ThemeType = typeof Theme
