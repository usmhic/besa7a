import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

/** Hands are full during a session, so the screen stays on. Some browsers refuse, which is fine. */
export function useScreenOn(): void {
  useEffect(() => {
    const on = activateKeepAwakeAsync('session').catch(() => undefined);
    return () => void on.then(() => deactivateKeepAwake('session')).catch(() => undefined);
  }, []);
}
