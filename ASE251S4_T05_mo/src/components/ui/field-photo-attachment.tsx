import React, { useEffect, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, RADIUS } from '../../constants';
import { showAlert } from '../../utils';
import { AppButton, AppIcon, StatusBadge, SurfaceCard } from '../common';

export interface StoredPhotoEvidence {
  uri: string;
  capturedAt: string;
  author: string;
  source: 'Cámara' | 'Galería';
}

export interface FieldPhotoAttachmentProps {
  storageKey: string;
  title?: string;
  subtitle?: string;
  authorName?: string;
  editable?: boolean;
  onCaptured?: (evidence: StoredPhotoEvidence) => void;
  onChange?: (evidence: StoredPhotoEvidence | null) => void;
}

const STORAGE_PREFIX = 'agropacayales_photo_evidence:';

export function FieldPhotoAttachment({
  storageKey,
  title = 'Evidencia Fotográfica de Campo',
  subtitle = 'Registro visual con sello de auditoría de cámara o galería',
  authorName = 'Evaluador',
  editable = true,
  onCaptured,
  onChange,
}: FieldPhotoAttachmentProps) {
  const [evidence, setEvidence] = useState<StoredPhotoEvidence | null>(null);
  const fullKey = `${STORAGE_PREFIX}${storageKey}`;

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(fullKey)
      .then((raw) => {
        if (!active) return;
        if (!raw) {
          onChange?.(null);
          return;
        }
        const parsed = JSON.parse(raw) as StoredPhotoEvidence;
        if (parsed && typeof parsed.uri === 'string') {
          setEvidence(parsed);
          onChange?.(parsed);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [fullKey]);

  const persistEvidence = async (next: StoredPhotoEvidence | null) => {
    setEvidence(next);
    onChange?.(next);
    try {
      if (next) {
        await AsyncStorage.setItem(fullKey, JSON.stringify(next));
        onCaptured?.(next);
      } else {
        await AsyncStorage.removeItem(fullKey);
      }
    } catch {
      // Ignore storage quota errors in private browsing
    }
  };

  const handlePick = async (mode: 'camera' | 'gallery') => {
    try {
      if (mode === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showAlert('Permiso requerido', 'Habilite el permiso de cámara para capturar la evidencia.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.72 });
        if (!res.canceled && res.assets[0]) {
          if (Platform.OS !== 'web') {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
          }
          await persistEvidence({
            uri: res.assets[0].uri,
            capturedAt: new Date().toLocaleString('es-PE'),
            author: authorName,
            source: 'Cámara',
          });
        }
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.72 });
      if (!res.canceled && res.assets[0]) {
        if (Platform.OS !== 'web') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        }
        await persistEvidence({
          uri: res.assets[0].uri,
          capturedAt: new Date().toLocaleString('es-PE'),
          author: authorName,
          source: 'Galería',
        });
      }
    } catch {
      showAlert('Cámara no disponible', 'En navegador web seleccione "Galería" para adjuntar la fotografía.');
    }
  };

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconBox}>
          <AppIcon name="camera-outline" size={20} color={COLORS.primaryDark} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </View>

      {evidence ? (
        <View style={styles.previewWrap}>
          <Image source={{ uri: evidence.uri }} style={styles.image} resizeMode="cover" />
          <View style={styles.metaBar}>
            <View style={styles.metaTop}>
              <StatusBadge label={evidence.source} tone="green" />
              <Text style={styles.stampText}>{evidence.capturedAt}</Text>
            </View>
            <Text style={styles.authorText}>Registrado por: {evidence.author}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyBox}>
          <AppIcon name="image-outline" size={18} color={COLORS.muted} />
          <Text style={styles.emptyText}>Sin fotografía adjunta en este registro.</Text>
        </View>
      )}

      {editable ? (
        <View style={styles.actionsRow}>
          <AppButton
            compact
            variant="primary"
            icon="camera-outline"
            title="Cámara"
            onPress={() => void handlePick('camera')}
            style={styles.flexBtn}
          />
          <AppButton
            compact
            variant="outline"
            icon="images-outline"
            title="Galería"
            onPress={() => void handlePick('gallery')}
            style={styles.flexBtn}
          />
          {evidence ? (
            <AppButton
              compact
              variant="danger"
              icon="trash-outline"
              title="Quitar"
              onPress={() => void persistEvidence(null)}
            />
          ) : null}
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  previewWrap: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  image: { width: '100%', height: 185, backgroundColor: COLORS.earthDark },
  metaBar: { padding: 10, gap: 4, backgroundColor: COLORS.surface },
  metaTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stampText: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  authorText: { fontSize: 12, color: COLORS.text, fontWeight: '600' },
  emptyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 12, color: COLORS.muted, flex: 1 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  flexBtn: { flex: 1 },
});
