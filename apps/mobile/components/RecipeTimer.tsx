import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'

import { hapticSelection } from '../lib/haptics'
import { useEffect, useMemo, useState } from 'react'
import { Alert, Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native'

type RecipeTimerProps = {
  minutes: number
  visible: boolean
  onClose: () => void
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function RecipeTimer({ minutes, visible, onClose }: RecipeTimerProps) {
  const initialSeconds = useMemo(() => Math.max(1, Math.round(minutes * 60)), [minutes])
  const [remaining, setRemaining] = useState(initialSeconds)
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    if (visible) {
      setRemaining(initialSeconds)
      setIsRunning(false)
      void activateKeepAwakeAsync('recipe-timer')
    } else {
      deactivateKeepAwake('recipe-timer')
    }
    return () => { deactivateKeepAwake('recipe-timer') }
  }, [initialSeconds, visible])

  useEffect(() => {
    if (!isRunning) return undefined

    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setIsRunning(false)
          Vibration.vibrate([0, 500, 250, 500])
          Alert.alert('Цаг дууслаа!', 'Хоолны алхам дууссан байна.')
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [isRunning])

  const progress = initialSeconds > 0 ? remaining / initialSeconds : 0
  const progressHeight = `${Math.round(progress * 100)}%` as `${number}%`

  async function toggle() {
    hapticSelection()
    setIsRunning((prev) => !prev)
  }

  async function reset() {
    hapticSelection()
    setRemaining(initialSeconds)
    setIsRunning(false)
  }

  async function close() {
    hapticSelection()
    setIsRunning(false)
    onClose()
  }

  return (
    <Modal animationType="slide" onRequestClose={close} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.title}>Таймер</Text>
            <Pressable onPress={close} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.timerWrap}>
            <View style={styles.progressCircle}>
              <View style={[styles.progressFill, { height: progressHeight }]} />
              <View style={styles.progressInner}>
                <Text style={styles.timeText}>{formatTime(remaining)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.controls}>
            <Pressable onPress={toggle} style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>{isRunning ? 'Зогсоох' : 'Эхлүүлэх'}</Text>
            </Pressable>
            <Pressable onPress={reset} style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
              <Text style={styles.secondaryText}>Дахин эхлүүлэх</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(17,24,39,0.42)',
  },
  modal: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#FFFFFF',
    padding: 24,
    paddingBottom: 34,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
  },
  closeBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
  },
  closeText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#6B7280',
  },
  timerWrap: {
    alignItems: 'center',
    paddingVertical: 26,
  },
  progressCircle: {
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 105,
    borderWidth: 12,
    borderColor: '#FED7AA',
    backgroundColor: '#FFF7ED',
  },
  progressFill: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: '#FDBA74',
  },
  progressInner: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 78,
    backgroundColor: '#FFFFFF',
  },
  timeText: {
    fontSize: 58,
    fontWeight: '900',
    color: '#111827',
  },
  controls: {
    gap: 12,
  },
  primaryBtn: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: '#F97316',
  },
  primaryText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#FFF7ED',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#EA580C',
  },
  pressed: {
    opacity: 0.82,
  },
})
