import * as Haptics from 'expo-haptics'
import { Pressable, StyleSheet, Text, View } from 'react-native'

type PortionControlProps = {
  basePortion: number
  current: number
  onChange: (n: number) => void
}

export function PortionControl({ basePortion, current, onChange }: PortionControlProps) {
  const min = 1
  const max = 20

  async function update(next: number) {
    await Haptics.selectionAsync()
    onChange(Math.min(max, Math.max(min, next)))
  }

  return (
    <View style={styles.row}>
      <Pressable
        disabled={current <= min}
        onPress={() => void update(current - 1)}
        style={({ pressed }) => [styles.btn, current <= min && styles.btnDisabled, pressed && styles.pressed]}
      >
        <Text style={styles.btnText}>−</Text>
      </Pressable>
      <View style={styles.labelWrap}>
        <Text style={styles.label}>{current} хүн</Text>
        {basePortion !== current ? <Text style={styles.baseLabel}>үндсэн {basePortion}</Text> : null}
      </View>
      <Pressable
        disabled={current >= max}
        onPress={() => void update(current + 1)}
        style={({ pressed }) => [styles.btn, current >= max && styles.btnDisabled, pressed && styles.pressed]}
      >
        <Text style={styles.btnText}>+</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    backgroundColor: '#FED7AA',
  },
  btnText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  labelWrap: {
    minWidth: 62,
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  baseLabel: {
    marginTop: 1,
    fontSize: 10,
    color: '#9CA3AF',
  },
  pressed: {
    opacity: 0.8,
  },
})
