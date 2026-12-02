import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

function canUseWebSessionStorage(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof window.sessionStorage !== 'undefined'
  );
}

/**
 * Platform-aware secure key-value storage.
 * Uses iOS Keychain / Android Keystore via expo-secure-store on native devices
 * and browser sessionStorage on web (never AsyncStorage or volatile global token maps).
 */
export class SecureStorageService {
  static async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return canUseWebSessionStorage() ? window.sessionStorage.getItem(key) : null;
    }

    const available = await SecureStore.isAvailableAsync();
    if (!available) {
      return null;
    }
    return SecureStore.getItemAsync(key);
  }

  static async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (canUseWebSessionStorage()) {
        window.sessionStorage.setItem(key, value);
      }
      return;
    }

    const available = await SecureStore.isAvailableAsync();
    if (!available) {
      throw new Error('Almacenamiento seguro no disponible en este dispositivo.');
    }
    await SecureStore.setItemAsync(key, value);
  }

  static async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (canUseWebSessionStorage()) {
        window.sessionStorage.removeItem(key);
      }
      return;
    }

    const available = await SecureStore.isAvailableAsync();
    if (!available) {
      return;
    }
    await SecureStore.deleteItemAsync(key);
  }
}
