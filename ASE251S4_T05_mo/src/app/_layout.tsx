import React, { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingSpinner } from '../components/ui';
import { COLORS } from '../constants';
import { AuthProvider, useAuthStore } from '../store';

// Keep the native splash visible until the stored session has been restored.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { session, isHydrating } = useAuthStore();
  const segments = useSegments();

  useEffect(() => {
    if (!isHydrating) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [isHydrating]);

  useEffect(() => {
    if (isHydrating) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [session, isHydrating, segments]);

  if (isHydrating) {
    return (
      <View style={styles.hydratingContainer}>
        <LoadingSpinner />
        <Text style={styles.hydratingText}>Cargando sesión...</Text>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.earthDarkest },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '800', fontSize: 18 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="field-records/[id]" options={{ title: 'Detalle de Ficha' }} />
      <Stack.Screen name="field-records/form" options={{ title: 'Ficha de Campo' }} />
      <Stack.Screen name="master/[module]/index" options={{ title: 'Catálogo Maestro' }} />
      <Stack.Screen name="master/[module]/[id]" options={{ title: 'Detalle de Registro' }} />
      <Stack.Screen name="master/[module]/form" options={{ title: 'Formulario Maestro' }} />
      <Stack.Screen name="transaction/[module]/index" options={{ title: 'Transacciones' }} />
      <Stack.Screen name="transaction/[module]/[id]" options={{ title: 'Detalle de Transacción' }} />
      <Stack.Screen name="transaction/[module]/form" options={{ title: 'Formulario Transaccional' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const content = (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="light" />
          {Platform.OS === 'web' ? (
            <View style={styles.webOuter}>
              <View style={styles.webPhoneFrame}>
                <View style={styles.phoneHeaderBezel}>
                  <View style={styles.phoneSpeaker} />
                  <View style={styles.phoneCamera} />
                </View>
                <View style={styles.phoneContent}>
                  <RootNavigator />
                </View>
                <View style={styles.phoneBottomBezel}>
                  <View style={styles.homeIndicator} />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.nativeContainer}>
              <RootNavigator />
            </View>
          )}
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );

  return content;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  nativeContainer: { flex: 1, backgroundColor: COLORS.background },
  hydratingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    gap: 12,
  },
  hydratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.muted,
  },
  webOuter: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  webPhoneFrame: {
    width: '100%',
    maxWidth: 430,
    flex: 1,
    maxHeight: 920,
    backgroundColor: COLORS.background,
    borderRadius: 38,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#334155',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.45,
    shadowRadius: 36,
    elevation: 20,
    flexDirection: 'column',
  },
  phoneHeaderBezel: {
    height: 22,
    backgroundColor: COLORS.earthDarkest,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  phoneSpeaker: {
    width: 64,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  phoneCamera: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  phoneContent: {
    flex: 1,
    overflow: 'hidden',
  },
  phoneBottomBezel: {
    height: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeIndicator: {
    width: 112,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
  },
});
