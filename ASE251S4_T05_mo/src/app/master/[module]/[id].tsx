import { useEffect, useState } from 'react';
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  AppButton,
  AppIcon,
  renderIconDefinition,
  StatusBadge,
  SurfaceCard,
} from '../../../components/common';
import {
  DataRow,
  ErrorBanner,
  InvalidRouteFallback,
  LoadingSpinner,
  QrCodeMatrix,
  SectionTitle,
} from '../../../components/ui';
import { COLORS, RADIUS } from '../../../constants';
import { useFetch } from '../../../hooks';
import { getMasterModule } from '../../../modules';
import { MasterService } from '../../../services';
import { invalidateData, useAuthStore, useDataRevision } from '../../../store';
import {
  canManageMastersOrTransactions,
  confirmAction,
  normalizeRouteParam,
  safeGoBack,
  showAlert,
} from '../../../utils';
import { captureCurrentGps, extractCoordinatesFromText, type GpsReading } from '../../../utils/location';
import { getUserProfilePhoto } from '../../../utils/profile-photo';
import { downloadQrLabelPng, printQrLabel } from '../../../utils/qr-actions';

export default function MasterDetailScreen() {
  const params = useLocalSearchParams<{ module?: string | string[]; id?: string | string[] }>();
  const moduleKey = normalizeRouteParam(params.module);
  const recordId = normalizeRouteParam(params.id);
  const moduleConfig = getMasterModule(moduleKey);
  const { session } = useAuthStore();
  const dataRevision = useDataRevision();
  const canManage = canManageMastersOrTransactions(session);

  const isValidRoute = Boolean(moduleConfig && recordId);
  const { data: record, setData, error } = useFetch(
    (signal) => {
      if (!moduleConfig || !recordId) return Promise.resolve(null);
      return MasterService.getById(moduleConfig, recordId, signal);
    },
    [moduleConfig?.key, recordId],
    { enabled: isValidRoute },
  );
  const [processing, setProcessing] = useState(false);
  const [liveGps, setLiveGps] = useState<GpsReading | null>(null);
  const [locating, setLocating] = useState(false);
  const [userPhotoUri, setUserPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    if (moduleConfig?.key !== 'users' || !recordId) return;
    let active = true;
    void getUserProfilePhoto(recordId).then((uri) => {
      if (active) setUserPhotoUri(uri);
    });
    return () => {
      active = false;
    };
  }, [moduleConfig?.key, recordId, dataRevision]);

  if (!moduleConfig || !recordId) {
    return (
      <InvalidRouteFallback
        message="Parámetros de ruta inválidos o incompletos para el catálogo maestro."
        onAction={() => router.replace('/(tabs)')}
      />
    );
  }

  if (error) {
    return (
      <View style={styles.errorWrap}>
        <ErrorBanner message={error} />
      </View>
    );
  }

  if (!record) return <LoadingSpinner />;

  const summary = moduleConfig.buildSummary(record);
  const isActive = record.active;
  const parsedCoords = extractCoordinatesFromText(summary.subtitle);
  const displayCoords = liveGps
    ? { latitude: liveGps.latitude, longitude: liveGps.longitude }
    : parsedCoords ?? { latitude: -13.07642, longitude: -76.38518 };

  const supplyQrPayload = `AGRO|INSUMO|${recordId}|${summary.title}`;

  const handleVerifyPlotGps = async () => {
    setLocating(true);
    try {
      setLiveGps(await captureCurrentGps());
    } finally {
      setLocating(false);
    }
  };

  const handleDelete = async () => {
    if (!canManage) return;
    const confirmed = await confirmAction(
      `Eliminar ${moduleConfig.singular}`,
      `¿Desea eliminar "${summary.title}"? Podrá restaurarlo desde la pestaña Eliminados.`,
    );
    if (!confirmed) return;

    setProcessing(true);
    try {
      await MasterService.remove(moduleConfig, recordId);
      invalidateData();
      showAlert('Eliminado', `"${summary.title}" pasó a la lista de eliminados.`);
      safeGoBack({ pathname: '/master/[module]', params: { module: moduleConfig.key } });
    } catch (err) {
      showAlert('No se pudo eliminar', err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setProcessing(false);
    }
  };

  const handleRestore = async () => {
    if (!canManage) return;
    setProcessing(true);
    try {
      setData(await MasterService.restore(moduleConfig, recordId));
      invalidateData();
      showAlert('Restaurado', `"${summary.title}" está activo nuevamente.`);
    } catch (err) {
      showAlert('No se pudo restaurar', err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `Detalle de ${moduleConfig.singular}` }} />

      <SurfaceCard style={styles.hero}>
        {moduleConfig.key === 'users' && userPhotoUri ? (
          <Image source={{ uri: userPhotoUri }} style={styles.userAvatarHero} />
        ) : (
          <View style={styles.iconCircle}>
            {renderIconDefinition(moduleConfig.icon, 30, COLORS.primaryDark)}
          </View>
        )}
        <Text style={styles.title}>{summary.title}</Text>
        {summary.subtitle ? <Text style={styles.subtitle}>{summary.subtitle}</Text> : null}
        {summary.value ? <Text style={styles.heroValue}>{summary.value}</Text> : null}
        <View style={styles.badgeRow}>
          <StatusBadge label={isActive ? 'Activo' : 'Eliminado'} tone={isActive ? 'green' : 'red'} />
          {summary.badge ? <StatusBadge label={summary.badge} tone="earth" /> : null}
          {!canManage ? <StatusBadge label="Solo lectura" tone="earth" /> : null}
        </View>
      </SurfaceCard>

      {moduleConfig.key === 'plots' ? (
        <SurfaceCard style={styles.featureCard}>
          <View style={styles.featureHeader}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.primarySoft }]}>
              <AppIcon name="location" size={20} color={COLORS.primaryDark} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>Ubicación Satelital GPS del Terreno</Text>
              <Text style={styles.featureSub}>
                {liveGps
                  ? `${liveGps.source} · ±${liveGps.accuracyMeters}m (${liveGps.capturedAt})`
                  : parsedCoords
                    ? 'Coordenadas registradas en la parcela'
                    : 'Punto georreferenciado del Fundo Pacayales'}
              </Text>
            </View>
          </View>

          <View style={styles.coordsRow}>
            <View style={styles.coordBox}>
              <Text style={styles.coordLabel}>LATITUD</Text>
              <Text style={styles.coordValue}>{displayCoords.latitude.toFixed(5)}</Text>
            </View>
            <View style={styles.coordBox}>
              <Text style={styles.coordLabel}>LONGITUD</Text>
              <Text style={styles.coordValue}>{displayCoords.longitude.toFixed(5)}</Text>
            </View>
          </View>

          <View style={styles.inlineBtns}>
            <AppButton
              compact
              variant="secondary"
              icon="navigate-outline"
              title="Verificar GPS Aquí"
              loading={locating}
              onPress={handleVerifyPlotGps}
              style={styles.flexOne}
            />
            <AppButton
              compact
              variant="outline"
              icon="map-outline"
              title="Google Maps"
              onPress={() =>
                void Linking.openURL(
                  `https://www.google.com/maps/search/?api=1&query=${displayCoords.latitude},${displayCoords.longitude}`,
                )
              }
              style={styles.flexOne}
            />
          </View>
        </SurfaceCard>
      ) : null}

      {moduleConfig.key === 'supplies' ? (
        <SurfaceCard style={styles.featureCard}>
          <View style={styles.featureHeader}>
            <View style={[styles.featureIcon, { backgroundColor: COLORS.infoSoft }]}>
              <AppIcon name="qr-code" size={20} color={COLORS.info} />
            </View>
            <View style={styles.featureTextCol}>
              <Text style={styles.featureTitle}>Etiqueta QR de Trazabilidad de Almacén</Text>
              <Text style={styles.featureSub}>
                Identificador verificable desde el lector QR del catálogo de insumos
              </Text>
            </View>
          </View>

          <View style={styles.qrCenter}>
            <QrCodeMatrix value={supplyQrPayload} size={168} />
            <Text style={styles.qrCodeLabel} selectable>
              {supplyQrPayload}
            </Text>
          </View>

          <View style={styles.inlineBtns}>
            <AppButton
              compact
              variant="secondary"
              icon="download-outline"
              title="Descargar PNG"
              onPress={() =>
                void downloadQrLabelPng({
                  payload: supplyQrPayload,
                  title: summary.title,
                  subtitle: summary.subtitle,
                  detail: summary.detail,
                  fileName: `qr_${recordId}`,
                })
              }
              style={styles.flexOne}
            />
            <AppButton
              compact
              variant="outline"
              icon="print-outline"
              title="Imprimir Etiqueta"
              onPress={() =>
                void printQrLabel({
                  payload: supplyQrPayload,
                  title: summary.title,
                  subtitle: summary.subtitle,
                  detail: summary.detail,
                })
              }
              style={styles.flexOne}
            />
          </View>
        </SurfaceCard>
      ) : null}

      <SurfaceCard>
        <SectionTitle>Información del Registro</SectionTitle>
        {moduleConfig.buildRows(record).map(([label, value]) => (
          <DataRow key={label} label={label} value={value} />
        ))}
      </SurfaceCard>

      <SurfaceCard>
        <SectionTitle>Auditoría</SectionTitle>
        <DataRow label="Creado" value={record.createdAt} />
        <DataRow label="Actualizado" value={record.updatedAt} />
        <DataRow label="Eliminado" value={record.deletedAt} />
        <DataRow label="Restaurado" value={record.restoredAt} />
      </SurfaceCard>

      {canManage ? (
        isActive ? (
          <View style={styles.actionsColumn}>
            <AppButton
              title="Editar"
              icon="create-outline"
              onPress={() =>
                router.push({
                  pathname: '/master/[module]/form',
                  params: { module: moduleConfig.key, id: recordId },
                })
              }
            />
            <AppButton
              title="Eliminar"
              icon="trash-outline"
              variant="danger"
              onPress={handleDelete}
              loading={processing}
            />
            {moduleConfig.deleteNote ? (
              <Text style={styles.deleteNote}>{moduleConfig.deleteNote}</Text>
            ) : null}
          </View>
        ) : (
          <AppButton
            title="Restaurar"
            icon="refresh-outline"
            onPress={handleRestore}
            loading={processing}
          />
        )
      ) : (
        <SurfaceCard style={styles.readOnlyCard}>
          <AppIcon name="eye-outline" size={20} color={COLORS.brownDark} />
          <Text style={styles.readOnlyText}>
            Modo Consulta: Su rol ({session ? session.role : 'Usuario'}) cuenta únicamente con permisos de lectura para este catálogo.
          </Text>
        </SurfaceCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  errorWrap: { padding: 16 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  hero: { alignItems: 'center', backgroundColor: COLORS.surface, borderColor: COLORS.border },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  userAvatarHero: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    borderColor: COLORS.primary,
    marginBottom: 4,
    backgroundColor: COLORS.background,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginTop: 6 },
  subtitle: { color: COLORS.muted, marginTop: 3, textAlign: 'center', fontSize: 13 },
  heroValue: { fontSize: 17, fontWeight: '800', color: COLORS.primaryDark, marginTop: 6 },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  featureCard: { gap: 12 },
  featureHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextCol: { flex: 1 },
  featureTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  featureSub: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  coordsRow: { flexDirection: 'row', gap: 10 },
  coordBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  coordLabel: { fontSize: 10, fontWeight: '700', color: COLORS.muted },
  coordValue: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginTop: 2, fontVariant: ['tabular-nums'] },
  inlineBtns: { flexDirection: 'row', gap: 8 },
  flexOne: { flex: 1 },
  qrCenter: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  qrCodeLabel: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    fontVariant: ['tabular-nums'],
  },
  actionsColumn: { gap: 10 },
  deleteNote: { color: COLORS.muted, fontSize: 12, textAlign: 'center' },
  readOnlyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.brownSoft,
    borderColor: COLORS.border,
    padding: 14,
  },
  readOnlyText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
