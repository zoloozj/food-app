import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native'

type PlanOption = {
  days: 7 | 30
  title: string
  subtitle: string
  badge?: string
}

const PLAN_OPTIONS: PlanOption[] = [
  {
    days: 7,
    title: '7 хоногийн дэглэм',
    subtitle: 'Долоо хоногийн хоолны төлөвлөгөө. Хурдан үүсгэнэ.',
  },
  {
    days: 30,
    title: 'Сарын дэглэм',
    subtitle: '30 хоногийн дэлгэрэнгүй төлөвлөгөө. Бүрэн Pro онцлог.',
    badge: 'PREMIUM',
  },
]

type Props = {
  visible: boolean
  onClose: () => void
  onCreated: (mealPlanId: string) => void
  onGenerate: (days: 7 | 30) => Promise<void>
}

export default function CreateMealPlanModal({ visible, onClose, onCreated, onGenerate }: Props) {
  const [selectedDays, setSelectedDays] = useState<7 | 30>(7)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleCreate() {
    setLoading(true)
    setError('')
    try {
      await onGenerate(selectedDays)
      onClose()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Дэглэм үүсгэхэд алдаа гарлаа'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible={visible}>
      <Pressable onPress={loading ? undefined : onClose} style={styles.overlay}>
        <Pressable style={styles.sheet}>
          <Text style={styles.title}>Хэдэн хоногийн дэглэм үүсгэх вэ?</Text>
          <Text style={styles.subtitle}>
            Таны зорилго, эрүүл мэнд дээр тулгуурласан хоолны дэглэм AI-ийн тусламжтайгаар үүснэ.
          </Text>

          <View style={styles.options}>
            {PLAN_OPTIONS.map((option) => (
              <Pressable
                key={option.days}
                onPress={() => setSelectedDays(option.days)}
                style={[styles.optionCard, selectedDays === option.days && styles.optionCardSelected]}
              >
                <View style={styles.optionHeader}>
                  <Text
                    style={[
                      styles.optionTitle,
                      selectedDays === option.days && styles.optionTitleSelected,
                    ]}
                  >
                    {option.title}
                  </Text>
                  {option.badge ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{option.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
                <View
                  style={[
                    styles.radioOuter,
                    selectedDays === option.days && styles.radioOuterSelected,
                  ]}
                >
                  {selectedDays === option.days && <View style={styles.radioInner} />}
                </View>
              </Pressable>
            ))}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#F97316" size="small" />
              <Text style={styles.loadingText}>
                AI чиний {selectedDays} хоногийн дэглэмийг үүсгэж байна...
              </Text>
            </View>
          ) : null}

          <Pressable
            disabled={loading}
            onPress={handleCreate}
            style={({ pressed }) => [
              styles.createButton,
              loading && styles.createButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.createButtonText}>
              {loading ? 'Үүсгэж байна...' : 'Үүсгэх'}
            </Text>
          </Pressable>

          <Pressable
            disabled={loading}
            onPress={onClose}
            style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
          >
            <Text style={styles.cancelButtonText}>Цуцлах</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 21,
    marginBottom: 24,
  },
  options: {
    gap: 12,
    marginBottom: 20,
  },
  optionCard: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 18,
    backgroundColor: '#FAFAFA',
  },
  optionCardSelected: {
    borderColor: '#F97316',
    backgroundColor: '#FFF7ED',
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  optionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#374151',
  },
  optionTitleSelected: {
    color: '#EA580C',
  },
  optionSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  badge: {
    borderRadius: 6,
    backgroundColor: '#F97316',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },
  radioOuterSelected: {
    borderColor: '#F97316',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#F97316',
  },
  errorText: {
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    padding: 12,
    color: '#DC2626',
    fontSize: 13,
    marginBottom: 12,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  loadingText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7280',
  },
  createButton: {
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  createButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  createButtonText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  cancelButton: {
    height: 46,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6B7280',
  },
  pressed: {
    opacity: 0.84,
  },
})
