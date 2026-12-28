import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A light tick under the finger. Phones only. */
export function tapped(): void {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

/** Something ended: a rest, a plank, the whole session. Felt with the phone on the floor. */
export function finished(): void {
  if (Platform.OS === 'web') return;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}
