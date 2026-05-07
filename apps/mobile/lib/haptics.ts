import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

export function hapticSelection() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync()
}

export function hapticImpact(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) {
  if (Platform.OS !== 'web') void Haptics.impactAsync(style)
}

export function hapticNotification(type: Haptics.NotificationFeedbackType = Haptics.NotificationFeedbackType.Success) {
  if (Platform.OS !== 'web') void Haptics.notificationAsync(type)
}
