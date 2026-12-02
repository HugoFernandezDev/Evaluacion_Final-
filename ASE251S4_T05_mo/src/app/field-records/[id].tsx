import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { AppButton, AppIcon, StatusBadge, SurfaceCard } from '../../components/common';
import {
  DataRow,
  ErrorBanner,
  FieldPhotoAttachment,
  InvalidRouteFallback,
  LoadingSpinner,
  SectionTitle,
} from '../../components/ui';
import { COLORS, RADIUS } from '../../constants';
import { useFetch } from '../../hooks';
import { FIELD_RECORD_MODULE } from '../../modules';
import { FieldRecordService } from '../../services';
import { invalidateData, useAuthStore } from '../../store';
import {
  canManageFieldRecords,
  confirmAction,
  normalizeRouteParam,
  safeGoBack,
  showAlert,
} from '../../utils';

export default function FieldRecordDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const recordId = normalizeRouteParam(params.id);
  const moduleConfig = FIELD_RECORD_MODULE;
  const { session } = useAuthStore();
  const canManage = canManageFieldRecords(session);

  const { data: record, setData, error } = useFetch(
    (signal) => (recordId ? FieldRecordService.getById(recordId, signal) : Promise.resolve(null)),
    [recordId],
    { enabled: Boolean(recordId) },
  );
  const [processing, setProcessing] = useState(false);
  const [pushSentMessage, setPushSentMessage] = useState<string | null>(null);

  if (!recordId) {
    return (
      <InvalidRouteFallback
        message="Identificador de ficha de campo inválido o ausente."
        actionLabel="Volver a Fichas"
        onAction={() => router.replace('/(tabs)/field-records')}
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
  const cropStatus = record.cropStatus ?? 'EVALUADO';

  const handleArchive = async () => {
    if (!canManage) return;
    const confirmed = await confirmAction(
      'Dar de baja ficha',
      `¿Desea dar de baja "${summary.title}"? Podrá restaurarla luego.`,
    );
    if (!confirmed) return;

    setProcessing(true);
    try {
      await FieldRecordService.remove(recordId);
      invalidateData();
      showAlert('Ficha archivada', `"${summary.title}" pasó a la lista de eliminados.`);
      safeGoBack('/(tabs)/field-records');
    } catch (err) {
      showAlert('Error al archivar', err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setProcessing(false);
    }
  };

  const handleRestore = async () => {
    if (!canManage) return;
    setProcessing(true);
    try {
      setData(await FieldRecordService.restore(recordId));
      invalidateData();
      showAlert('Ficha restaurada', `"${summary.title}" está activa nuevamente.`);
    } catch (err) {
      showAlert('Error al restaurar', err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Detalle de Ficha de Campo' }} />

      <SurfaceCard style={styles.hero}>
        <View style={styles.iconWrap}>
          <AppIcon name="clipboard" size={32} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>{summary.title}</Text>
        <Text style={styles.subtitle}>{summary.subtitle}</Text>

        <View style={styles.badgeRow}>
          <StatusBadge label={isActive ? 'Activo' : 'Dado de baja'} tone={isActive ? 'green' : 'red'} />
          <StatusBadge
            label={cropStatus}
            tone={cropStatus === 'OPTIMO' ? 'green' : cropStatus === 'CRITICO' ? 'red' : 'earth'}
          />
          {!canManage ? <StatusBadge label="Solo lectura" tone="earth" /> : null}
        </View>
      </SurfaceCard>

      <SurfaceCard>
        <SectionTitle>Condición y Requerimientos</SectionTitle>
        <View style={styles.alertsGrid}>
          <View
            style={[
              styles.alertBox,
              record.needsIrrigation ? styles.alertBoxWarn : styles.alertBoxOk,
            ]}
          >
            <AppIcon
              name="water"
              size={20}
              color={record.needsIrrigation ? COLORS.warning : COLORS.primary}
            />
            <Text style={styles.alertTitle}>Riego</Text>
            <Text style={styles.alertStatus}>{record.needsIrrigation ? 'Urgente' : 'Normal'}</Text>
          </View>
          <View
            style={[
              styles.alertBox,
              record.needsFumigation ? styles.alertBoxDanger : styles.alertBoxOk,
            ]}
          >
            <AppIcon
              name="shield-checkmark"
              size={20}
              color={record.needsFumigation ? COLORS.danger : COLORS.primary}
            />
            <Text style={styles.alertTitle}>Fumigación</Text>
            <Text style={styles.alertStatus}>
              {record.needsFumigation ? 'Requerida' : 'Controlada'}
            </Text>
          </View>
        </View>
        <View style={styles.notifyRow}>
          <AppButton
            compact
            variant={record.needsIrrigation || record.needsFumigation ? 'primary' : 'secondary'}
            icon="notifications-outline"
            title="Emitir Alerta Fitosanitaria Push al Equipo"
            onPress={async () => {
              const urgency = [
                record.needsIrrigation ? 'Riego Urgente' : null,
                record.needsFumigation ? 'Fumigación' : null,
              ]
                .filter(Boolean)
                .join(' + ') || 'Seguimiento técnico';
              const msg = `Notificación enviada (${urgency}) para ${summary.title} · Evaluador: ${session?.firstName ?? 'Técnico'}`;
              setPushSentMessage(msg);
              if (Platform.OS !== 'web') {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
                try {
                  const perm = await Notifications.requestPermissionsAsync();
                  if (perm.granted) {
                    await Notifications.scheduleNotificationAsync({
                      content: { title: 'AgroPacayales · Alerta Fitosanitaria', body: msg },
                      trigger: null,
                    });
                  }
                } catch {
                  // Fallback to banner below
                }
              }
            }}
          />
          {pushSentMessage ? <Text style={styles.pushSentText}>{pushSentMessage}</Text> : null}
        </View>
      </SurfaceCard>

      <FieldPhotoAttachment
        storageKey={`field-record-${recordId}`}
        title="Evidencia Fotográfica de la Inspección"
        subtitle="Registro visual adjunto a esta ficha fitosanitaria"
        authorName={session?.firstName ?? 'Agrónomo'}
        editable={canManage && isActive}
      />

      <SurfaceCard>
        <SectionTitle>Datos de la Evaluación Técnica</SectionTitle>
        {moduleConfig.buildRows(record).map(([label, value]) => (
          <DataRow key={label} label={label} value={value} />
        ))}
      </SurfaceCard>

      <SurfaceCard>
        <SectionTitle>Diagnóstico y Recomendaciones</SectionTitle>
        <View style={styles.textSection}>
          <Text style={styles.textLabel}>Diagnóstico:</Text>
          <Text style={styles.textValue}>
            {record.diagnosis || 'Sin observaciones registradas'}
          </Text>
        </View>
        <View style={styles.textSection}>
          <Text style={styles.textLabel}>Acción Tomada:</Text>
          <Text style={styles.textValue}>
            {record.actionTaken || 'Sin acciones inmediatas'}
          </Text>
        </View>
        <View style={styles.textSection}>
          <Text style={styles.textLabel}>Acción Pendiente:</Text>
          <Text style={styles.textValue}>
            {record.pendingAction || 'Sin recomendaciones pendientes'}
          </Text>
        </View>
      </SurfaceCard>

      {canManage ? (
        isActive ? (
          <View style={styles.actionsColumn}>
            <AppButton
              title="Editar Ficha"
              icon="create-outline"
              onPress={() => router.push({ pathname: '/field-records/form', params: { id: recordId } })}
            />
            <AppButton
              title="Archivar Ficha"
              icon="trash-outline"
              variant="danger"
              onPress={handleArchive}
              loading={processing}
            />
          </View>
        ) : (
          <AppButton
            title="Restaurar Ficha"
            icon="refresh-outline"
            onPress={handleRestore}
            loading={processing}
          />
        )
      ) : (
        <SurfaceCard style={styles.readOnlyCard}>
          <AppIcon name="eye-outline" size={20} color={COLORS.brownDark} />
          <Text style={styles.readOnlyText}>
            Modo Consulta: Su rol ({session ? session.role : 'Usuario'}) cuenta únicamente con permisos de lectura para evaluaciones fitosanitarias.
          </Text>
        </SurfaceCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  errorWrap: { padding: 16 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  hero: { alignItems: 'center', backgroundColor: COLORS.card, borderColor: COLORS.border },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 20, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  subtitle: { color: COLORS.muted, marginTop: 3, textAlign: 'center', fontSize: 13 },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  alertsGrid: { flexDirection: 'row', gap: 12, marginTop: 4 },
  alertBox: {
    flex: 1,
    padding: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  alertBoxOk: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.border },
  alertBoxWarn: { backgroundColor: COLORS.warningSoft, borderColor: COLORS.warningBorder },
  alertBoxDanger: { backgroundColor: COLORS.dangerSoft, borderColor: COLORS.dangerBorder },
  alertTitle: { fontSize: 12, color: COLORS.muted, marginTop: 4, fontWeight: '600' },
  alertStatus: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  notifyRow: { marginTop: 12, gap: 8 },
  pushSentText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primarySoft,
    padding: 10,
    borderRadius: RADIUS.sm,
  },
  textSection: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  textLabel: { fontSize: 12, color: COLORS.muted, fontWeight: '700', marginBottom: 2 },
  textValue: { fontSize: 14, color: COLORS.text, lineHeight: 20 },
  actionsColumn: { gap: 10, marginTop: 4 },
  readOnlyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.brownSoft,
    borderColor: COLORS.brownLight,
    padding: 14,
    marginTop: 4,
  },
  readOnlyText: {
    flex: 1,
    color: COLORS.brownDark,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
