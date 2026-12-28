import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** The token goes in the phone's keychain. Browsers have none, so there it is plain storage. */
const secure = Platform.OS !== 'web';
const TOKEN = 'besa7a.token';
/** Only readable while the phone is unlocked, and never copied to another phone or a backup. */
const HERE = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const readToken = (): Promise<string | null> =>
  secure ? SecureStore.getItemAsync(TOKEN) : AsyncStorage.getItem(TOKEN);

export async function writeToken(token: string | null): Promise<void> {
  if (secure) {
    await (token
      ? SecureStore.setItemAsync(TOKEN, token, HERE)
      : SecureStore.deleteItemAsync(TOKEN));
  } else {
    await (token ? AsyncStorage.setItem(TOKEN, token) : AsyncStorage.removeItem(TOKEN));
  }
}

export async function read<T>(key: string): Promise<T | null> {
  try {
    const text = await AsyncStorage.getItem(`besa7a.${key}`);
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
}

export const write = (key: string, value: unknown): Promise<void> =>
  value == null
    ? AsyncStorage.removeItem(`besa7a.${key}`)
    : AsyncStorage.setItem(`besa7a.${key}`, JSON.stringify(value));
