import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** A light tick under the finger. Phones only. */
export function tapped(): void {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}
