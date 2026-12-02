import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { invalidateData } from '../store';
import { showAlert } from './dialogs';

const PROFILE_PHOTO_PREFIX = 'agropacayales_user_avatar:';

export async function getUserProfilePhoto(userId?: string | null): Promise<string | null> {
  if (!userId) return null;
  try {
    return await AsyncStorage.getItem(`${PROFILE_PHOTO_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

export async function setUserProfilePhoto(userId: string, uri: string | null): Promise<void> {
  const key = `${PROFILE_PHOTO_PREFIX}${userId}`;
  try {
    if (uri) {
      await AsyncStorage.setItem(key, uri);
    } else {
      await AsyncStorage.removeItem(key);
    }
    invalidateData();
  } catch {
    // Ignore storage errors on restricted environments
  }
}

export async function pickProfilePhoto(mode: 'camera' | 'gallery'): Promise<string | null> {
  try {
    if (mode === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showAlert('Permiso requerido', 'Habilite el acceso a la cámara para tomar la foto de perfil.');
        return null;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.72,
      });
      if (!result.canceled && result.assets[0]) {
        if (Platform.OS !== 'web') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        }
        return result.assets[0].uri;
      }
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.72,
    });
    if (!result.canceled && result.assets[0]) {
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      }
      return result.assets[0].uri;
    }
    return null;
  } catch {
    showAlert('Cámara no disponible', 'En navegador web use "Galería" para seleccionar la foto de perfil.');
    return null;
  }
}
