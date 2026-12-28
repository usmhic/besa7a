import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';

/** What Android's back button and back gesture do on this screen. Without `onBack` they do what they always do. */
export function useBack(onBack: (() => void) | undefined): void {
  useEffect(() => {
    if (Platform.OS !== 'android' || !onBack) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => listener.remove();
  });
}
