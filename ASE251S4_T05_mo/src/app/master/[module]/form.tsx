import { useEffect, useMemo, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { AppButton, AppIcon, FormField, StatusBadge, SurfaceCard } from '../../../components/common';
import { ErrorBanner, InvalidRouteFallback, LoadingSpinner } from '../../../components/ui';
import { COLORS, RADIUS } from '../../../constants';
import { useEntityForm } from '../../../hooks';
import { getMasterModule } from '../../../modules';
import { MasterService } from '../../../services';
import { invalidateData, useAuthStore } from '../../../store';
import {
  canManageMastersOrTransactions,
  createEmptyValues,
  normalizeRouteParam,
  safeGoBack,
  showAlert,
} from '../../../utils';
import { captureCurrentGps, type GpsReading } from '../../../utils/location';
import {
  getUserProfilePhoto,
  pickProfilePhoto,
  setUserProfilePhoto,
} from '../../../utils/profile-photo';

export default function MasterFormScreen() {
  const params = useLocalSearchParams<{ module?: string | string[]; id?: string | string[] }>();
  const moduleKey = normalizeRouteParam(params.module);
  const recordId = normalizeRouteParam(params.id);
  const moduleConfig = getMasterModule(moduleKey);
  const { session } = useAuthStore();
  const canManage = canManageMastersOrTransactions(session);

  const [gpsReading, setGpsReading] = useState<GpsReading | null>(null);
  const [capturingGps, setCapturingGps] = useState(false);
  const [profilePhotoUri, setProfilePhotoUri] = useState<string | null>(null);
  const [photoChanged, setPhotoChanged] = useState(false);

  useEffect(() => {
    if (moduleConfig?.key !== 'users' || !recordId) return;
    let active = true;
    void getUserProfilePhoto(recordId).then((uri) => {
      if (active) setProfilePhotoUri(uri);
    });
    return () => {
      active = false;
    };
  }, [moduleConfig?.key, recordId]);

  const initialValues = useMemo(
    () => createEmptyValues(moduleConfig?.fields ?? []),
    [moduleConfig],
  );

  const listFallback = moduleConfig
    ? { pathname: '/master/[module]' as const, params: { module: moduleConfig.key } }
    : ('/(tabs)' as const);

  const {
    isEditing,
    values,
    errors,
    loading,
    saving,
    apiError,
    setFieldValue,
    handleSubmit,
  } = useEntityForm({
    fields: moduleConfig?.fields ?? [],
    initialValues,
    recordId,
    enabled: Boolean(moduleConfig && canManage),
    loadRecord: (id, signal) => MasterService.getById(moduleConfig!, id, signal),
    mapRecordToValues: (record) => moduleConfig!.toFormValues(record),
    submitValues: async (formValues, editing) => {
      if (!moduleConfig) return;
      const payload = moduleConfig.toWritePayload(formValues);
      const saved =
        editing && recordId
          ? await MasterService.update(moduleConfig, recordId, payload)
          : await MasterService.create(moduleConfig, payload);
      if (moduleConfig.key === 'users' && photoChanged) {
        await setUserProfilePhoto(saved.id, profilePhotoUri);
      }
      invalidateData();

      showAlert(
        editing ? 'Cambios guardados' : 'Registro exitoso',
        `"${moduleConfig.buildSummary(saved).title}" se guardó correctamente.`,
      );
      safeGoBack(listFallback);
    },
  });

  if (!moduleConfig) {
    return (
      <InvalidRouteFallback
        message={`El catálogo maestro "${moduleKey ?? ''}" no es válido.`}
        onAction={() => router.replace('/(tabs)')}
      />
    );
  }

  if (!canManage) {
    return (
      <View style={styles.restrictedWrap}>
        <Stack.Screen options={{ title: 'Acceso Restringido' }} />
        <ErrorBanner
          message={`Acceso restringido: Su rol (${session?.role ?? 'Usuario'}) solo tiene permisos de consulta (modo lectura), no de registro o edición de catálogos maestros.`}
        />
        <AppButton title="Regresar" onPress={() => safeGoBack(listFallback)} />
      </View>
    );
  }

  if (loading) return <LoadingSpinner />;

  const handleCapturePlotGps = async () => {
    setCapturingGps(true);
    try {
      const reading = await captureCurrentGps();
      setGpsReading(reading);
      const cleanBase = (values.location ?? '').replace(/\s*\[GPS[^\]]*\]/g, '').trim();
      const coordTag = `[GPS ${reading.latitude.toFixed(5)}, ${reading.longitude.toFixed(5)}]`;
      setFieldValue('location', cleanBase ? `${cleanBase} ${coordTag}` : `Sector Cañete ${coordTag}`);
    } finally {
      setCapturingGps(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardView}
    >
      <Stack.Screen
        options={{ title: `${isEditing ? 'Editar' : 'Registrar'} ${moduleConfig.singular}` }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {moduleConfig.key === 'crops' ? (
          <SurfaceCard style={styles.gpsCard}>
            <View style={styles.gpsHeader}>
              <View style={styles.gpsIconWrap}>
                <AppIcon name="shield-checkmark-outline" size={20} color={COLORS.primaryDark} />
              </View>
              <View style={styles.gpsHeaderText}>
                <Text style={styles.gpsTitle}>Regla de Negocio: 1 Cultivo por Parcela Libre</Text>
                <Text style={styles.gpsSubtitle}>
                  Todo cultivo debe asignarse obligatoriamente a una parcela activa disponible. Al
                  guardar, la parcela quedará marcada como "En uso" y no podrá recibir otro cultivo
                  simultáneo.
                </Text>
              </View>
            </View>
          </SurfaceCard>
        ) : null}

        {moduleConfig.key === 'plots' ? (
          <SurfaceCard style={styles.gpsCard}>
            <View style={styles.gpsHeader}>
              <View style={styles.gpsIconWrap}>
                <AppIcon name="location" size={20} color={COLORS.primaryDark} />
              </View>
              <View style={styles.gpsHeaderText}>
                <Text style={styles.gpsTitle}>Georreferenciación GPS del Terreno</Text>
                <Text style={styles.gpsSubtitle}>
                  Captura latitud y longitud exactas para registrar la ubicación satelital del lote
                </Text>
              </View>
            </View>

            <AppButton
              compact
              variant="secondary"
              icon="navigate-outline"
              title={gpsReading ? 'Actualizar Coordenadas GPS' : 'Capturar Coordenadas GPS'}
              loading={capturingGps}
              onPress={handleCapturePlotGps}
            />

            {gpsReading ? (
              <View style={styles.gpsMetricsRow}>
                <View style={styles.gpsMetricTile}>
                  <Text style={styles.gpsMetricLabel}>LATITUD</Text>
                  <Text style={styles.gpsMetricVal}>{gpsReading.latitude.toFixed(5)}</Text>
                </View>
                <View style={styles.gpsMetricTile}>
                  <Text style={styles.gpsMetricLabel}>LONGITUD</Text>
                  <Text style={styles.gpsMetricVal}>{gpsReading.longitude.toFixed(5)}</Text>
                </View>
                <View style={styles.gpsMetricTile}>
                  <Text style={styles.gpsMetricLabel}>PRECISIÓN</Text>
                  <StatusBadge label={`±${gpsReading.accuracyMeters}m`} tone="green" />
                </View>
              </View>
            ) : null}
          </SurfaceCard>
        ) : null}

        {moduleConfig.key === 'users' ? (
          <SurfaceCard style={styles.photoCard}>
            <View style={styles.photoTopRow}>
              {profilePhotoUri ? (
                <Image source={{ uri: profilePhotoUri }} style={styles.avatarPreview} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <AppIcon name="person-outline" size={30} color={COLORS.indigo} />
                </View>
              )}
              <View style={styles.gpsHeaderText}>
                <Text style={styles.gpsTitle}>Foto de Perfil del Usuario</Text>
                <Text style={styles.gpsSubtitle}>
                  Se mostrará automáticamente en el inicio cuando el usuario inicie sesión
                </Text>
              </View>
            </View>
            <View style={styles.photoActionsRow}>
              <AppButton
                compact
                variant="primary"
                icon="camera-outline"
                title="Cámara"
                onPress={async () => {
                  const uri = await pickProfilePhoto('camera');
                  if (uri) {
                    setProfilePhotoUri(uri);
                    setPhotoChanged(true);
                  }
                }}
                style={styles.flexOne}
              />
              <AppButton
                compact
                variant="outline"
                icon="images-outline"
                title="Galería"
                onPress={async () => {
                  const uri = await pickProfilePhoto('gallery');
                  if (uri) {
                    setProfilePhotoUri(uri);
                    setPhotoChanged(true);
                  }
                }}
                style={styles.flexOne}
              />
              {profilePhotoUri ? (
                <AppButton
                  compact
                  variant="danger"
                  icon="trash-outline"
                  title="Quitar"
                  onPress={() => {
                    setProfilePhotoUri(null);
                    setPhotoChanged(true);
                  }}
                />
              ) : null}
            </View>
          </SurfaceCard>
        ) : null}

        <SurfaceCard>
          {moduleConfig.fields.map((field) => (
            <FormField
              key={field.key}
              field={field}
              value={values[field.key] ?? ''}
              onChange={(nextValue) => setFieldValue(field.key, nextValue)}
              error={errors[field.key]}
              isEditing={isEditing}
            />
          ))}
        </SurfaceCard>

        {apiError ? <ErrorBanner message={apiError} /> : null}

        <View style={styles.actionsColumn}>
          <AppButton
            title={isEditing ? 'Guardar cambios' : 'Registrar'}
            icon="checkmark-circle-outline"
            onPress={handleSubmit}
            loading={saving}
          />
          <AppButton title="Cancelar" variant="earth" onPress={() => safeGoBack(listFallback)} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1 },
  restrictedWrap: { flex: 1, padding: 20, justifyContent: 'center', gap: 14 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  gpsCard: { gap: 12, borderColor: COLORS.successBorder },
  gpsHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gpsIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsHeaderText: { flex: 1 },
  gpsTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  gpsSubtitle: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  gpsMetricsRow: { flexDirection: 'row', gap: 8 },
  gpsMetricTile: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 3,
  },
  gpsMetricLabel: { fontSize: 10, fontWeight: '700', color: COLORS.muted },
  gpsMetricVal: { fontSize: 13, fontWeight: '800', color: COLORS.text, fontVariant: ['tabular-nums'] },
  photoCard: { gap: 12, borderColor: COLORS.indigoSoft },
  photoTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarPreview: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.background,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.indigoSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionsRow: { flexDirection: 'row', gap: 8 },
  flexOne: { flex: 1 },
  actionsColumn: { gap: 10 },
});
