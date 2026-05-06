import { StyleSheet, Text, View } from 'react-native'

type Props = {
  current: number
  total: number
}

export function OnboardingProgress({ current, total }: Props) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.barRow}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[styles.segment, i < current ? styles.segmentActive : styles.segmentInactive]}
          />
        ))}
      </View>
      <Text style={styles.label}>
        Алхам {current}/{total}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: 12,
    paddingBottom: 8,
    gap: 8,
  },
  barRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  segmentActive: {
    backgroundColor: '#F97316',
  },
  segmentInactive: {
    backgroundColor: '#E5E7EB',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
})
