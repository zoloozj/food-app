import { Modal, Pressable, StyleSheet, Text, ToastAndroid, View, Platform } from 'react-native'

const PRO_FEATURES = [
  'Хөргөгчний горим — орцоор жор хайх',
  '7 хоног, сарын хоолны дэглэм',
  'Семантик хайлт — дурын асуулт',
]

function showUpgradeToast() {
  const message = 'Удахгүй нэмэгдэнэ!'
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT)
  }
}

type Props = {
  visible: boolean
  onClose: () => void
}

export default function UpgradeModal({ visible, onClose }: Props) {
  function handleUpgradePress() {
    showUpgradeToast()
    onClose()
  }

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <Pressable onPress={onClose} style={styles.overlay}>
        <Pressable style={styles.sheet}>
          {/* Star icon */}
          <View style={styles.iconWrapper}>
            <Text style={styles.icon}>⭐</Text>
          </View>

          <Text style={styles.title}>Pro эрхтэй болоорой!</Text>
          <Text style={styles.subtitle}>
            Эрүүл мэнд, хоол хүнсний AI дэмжлэг бүхий дэвшилтэт боломжуудыг нээ.
          </Text>

          {/* Feature list */}
          <View style={styles.featureList}>
            {PRO_FEATURES.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.checkBadge}>
                  <Text style={styles.checkIcon}>✓</Text>
                </View>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>

          {/* Price */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>₮9,900</Text>
            <Text style={styles.pricePeriod}> / сар</Text>
          </View>

          {/* CTA */}
          <Pressable
            onPress={handleUpgradePress}
            style={({ pressed }) => [styles.upgradeButton, pressed && styles.pressed]}
          >
            <Text style={styles.upgradeButtonText}>Pro болох</Text>
          </Pressable>

          {/* Dismiss */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <Text style={styles.closeButtonText}>Хаах</Text>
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
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 40,
  },
  iconWrapper: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  icon: {
    fontSize: 36,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
  },
  featureList: {
    gap: 14,
    marginBottom: 28,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkIcon: {
    fontSize: 13,
    fontWeight: '900',
    color: '#16A34A',
  },
  featureText: {
    flex: 1,
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginBottom: 20,
  },
  price: {
    fontSize: 32,
    fontWeight: '900',
    color: '#F97316',
  },
  pricePeriod: {
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: '600',
  },
  upgradeButton: {
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F97316',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  upgradeButtonText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  closeButton: {
    height: 48,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6B7280',
  },
  pressed: {
    opacity: 0.84,
  },
})
