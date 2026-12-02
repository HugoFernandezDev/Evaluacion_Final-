import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import jsQR from 'jsqr';
import { COLORS, RADIUS } from '../../constants';
import { decodeQrFromImageUri } from '../../utils/qr-actions';
import { AppButton, AppIcon } from '../common';

export interface QrCameraScannerProps {
  onScanned: (decodedValue: string) => void;
}

export function QrCameraScanner({ onScanned }: QrCameraScannerProps) {
  const [cameraActive, setCameraActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const videoContainerRef = useRef<View | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onScannedRef = useRef(onScanned);
  onScannedRef.current = onScanned;

  const stopCamera = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!cameraActive || Platform.OS !== 'web' || typeof document === 'undefined') {
      return undefined;
    }

    let cancelled = false;
    const containerNode = videoContainerRef.current as unknown as HTMLElement | null;
    if (!containerNode) return undefined;

    const video = document.createElement('video');
    video.setAttribute('playsinline', 'true');
    video.muted = true;
    video.style.width = '100%';
    video.style.height = '100%';
    video.style.objectFit = 'cover';
    video.style.borderRadius = '10px';
    containerNode.innerHTML = '';
    containerNode.appendChild(video);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const startStream = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setStatusMessage('El navegador no permite cámara aquí. Use "Leer Imagen QR".');
          setCameraActive(false);
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play();
        setStatusMessage('Apunte la cámara hacia la etiqueta QR del insumo...');

        timerRef.current = setInterval(() => {
          if (!ctx || video.readyState < 2 || video.videoWidth === 0) return;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(frame.data, frame.width, frame.height, {
            inversionAttempts: 'dontInvert',
          });
          if (decoded?.data) {
            stopCamera();
            setStatusMessage(`QR leído: ${decoded.data}`);
            onScannedRef.current(decoded.data);
          }
        }, 220);
      } catch {
        setStatusMessage('No se pudo activar la cámara (revise permisos) o use "Leer Imagen QR".');
        setCameraActive(false);
      }
    };

    void startStream();

    return () => {
      cancelled = true;
      stopCamera();
      containerNode.innerHTML = '';
    };
  }, [cameraActive]);

  const handleScanFromImage = async () => {
    setStatusMessage(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) return;
    const decoded = await decodeQrFromImageUri(result.assets[0].uri);
    if (decoded) {
      setStatusMessage(`QR leído desde imagen: ${decoded}`);
      onScanned(decoded);
    } else {
      setStatusMessage('No se detectó un código QR válido en la imagen seleccionada.');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.controlsRow}>
        <AppButton
          compact
          variant={cameraActive ? 'danger' : 'primary'}
          icon={cameraActive ? 'stop-circle-outline' : 'camera-outline'}
          title={cameraActive ? 'Detener Cámara' : 'Escanear con Cámara'}
          onPress={() => {
            setStatusMessage(null);
            if (cameraActive) {
              stopCamera();
            } else {
              setCameraActive(true);
            }
          }}
          style={styles.flexBtn}
        />
        <AppButton
          compact
          variant="outline"
          icon="image-outline"
          title="Leer Imagen QR"
          onPress={() => void handleScanFromImage()}
          style={styles.flexBtn}
        />
      </View>

      {cameraActive ? (
        <View style={styles.cameraBox}>
          <View ref={videoContainerRef} style={styles.videoSurface} />
          <View pointerEvents="none" style={styles.reticleOverlay}>
            <View style={styles.reticleFrame} />
          </View>
        </View>
      ) : null}

      {statusMessage ? (
        <View style={styles.statusRow}>
          <AppIcon name="scan-outline" size={14} color={COLORS.primaryDark} />
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  controlsRow: { flexDirection: 'row', gap: 8 },
  flexBtn: { flex: 1 },
  cameraBox: {
    height: 196,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    position: 'relative',
  },
  videoSurface: {
    width: '100%',
    height: '100%',
  },
  reticleOverlay: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reticleFrame: {
    width: 132,
    height: 132,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    backgroundColor: 'transparent',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  statusText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
});
