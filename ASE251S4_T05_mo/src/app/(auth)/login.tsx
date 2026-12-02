import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton, AppIcon, TextField } from '../../components/common';
import { BASE_URL, COLORS, RADIUS, SHADOW } from '../../constants';
import { useAuthStore } from '../../store';

export default function LoginScreen() {
  const { signIn } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const handleSubmit = async () => {
    if (isSubmittingRef.current) return;
    if (!email.trim() || !password) {
      setErrorMessage('Ingrese correo y contraseña');
      return;
    }

    isSubmittingRef.current = true;
    setLoading(true);
    setErrorMessage(null);
    try {
      await signIn(email, password);
      router.replace('/(tabs)');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo iniciar sesión');
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.logo}>
              <AppIcon name="leaf" size={42} color={COLORS.primary} />
            </View>
            <Text style={styles.brand}>AgroPacayales</Text>
            <Text style={styles.tagline}>Gestión agrícola inteligente</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.welcome}>Bienvenido</Text>
            <Text style={styles.subtitle}>Inicie sesión para gestionar el campo</Text>
            <TextField
              label="Correo"
              required
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                if (errorMessage) setErrorMessage(null);
              }}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="usuario@agro.com"
              autoComplete="email"
            />
            <TextField
              label="Contraseña"
              required
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                if (errorMessage) setErrorMessage(null);
              }}
              secureTextEntry
              placeholder="••••••"
              onSubmitEditing={handleSubmit}
            />
            {errorMessage ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {errorMessage}
              </Text>
            ) : null}
            <AppButton title="Iniciar sesión" onPress={handleSubmit} loading={loading} />
          </View>

          <Text style={styles.apiInfo}>API: {BASE_URL}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.earthDarkest },
  keyboardView: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  hero: { alignItems: 'center', marginBottom: 22 },
  logo: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: COLORS.earthDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  brand: { fontSize: 28, fontWeight: '900', color: COLORS.white, letterSpacing: 0.4 },
  tagline: { color: COLORS.brownLight, marginTop: 4, fontWeight: '600', fontSize: 13 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: 22,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOW,
  },
  welcome: { fontSize: 21, fontWeight: '800', color: COLORS.text },
  subtitle: { color: COLORS.muted, marginTop: 2, marginBottom: 18, fontSize: 13 },
  errorText: {
    color: COLORS.danger,
    backgroundColor: COLORS.dangerSoft,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  apiInfo: { color: COLORS.brownLight, fontSize: 11, textAlign: 'center', marginTop: 18, opacity: 0.8 },
});
