import { useLanguage } from '../store';

/** SwiftUI and Compose need to be told: the app's language can differ from the phone's. */
export function useLayoutDirection(): 'leftToRight' | 'rightToLeft' {
  return useLanguage().rtl ? 'rightToLeft' : 'leftToRight';
}
