import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
  SectionTitle,
} from '../../../components/ui';
import { COLORS, RADIUS } from '../../../constants';
import { useCatalogOptions, useFetch } from '../../../hooks';
import { getTransactionModule } from '../../../modules';
import { TransactionService } from '../../../services';
import { invalidateData, useAuthStore } from '../../../store';
import {
  canManageMastersOrTransactions,
  confirmAction,
  normalizeRouteParam,
  safeGoBack,
  showAlert,
} from '../../../utils';

export default function TransactionDetailScreen() {
  const params = useLocalSearchParams<{ module?: string | string[]; id?: string | string[] }>();
  const moduleKey = normalizeRouteParam(params.module);
  const recordId = normalizeRouteParam(params.id);
  const moduleConfig = getTransactionModule(moduleKey);
  const { session } = useAuthStore();
  const canManage = canManageMastersOrTransactions(session);

  const isValidRoute = Boolean(moduleConfig && recordId);
  const { data: record, setData, error } = useFetch(
    (signal) => {
      if (!moduleConfig || !recordId) return Promise.resolve(null);
      return TransactionService.getById(moduleConfig, recordId, signal);
    },
    [moduleConfig?.key, recordId],
    { enabled: isValidRoute },
  );

  const catalogSource = moduleConfig?.detailConfig.fields.find(
    (field) => field.type === 'select',
  )?.source;
  const { options: catalogOptions } = useCatalogOptions(
    catalogSource === 'crops' ? 'allCrops' : catalogSource,
  );
  const [processing, setProcessing] = useState(false);

  if (!moduleConfig || !recordId) {
    return (
      <InvalidRouteFallback
        message="Parámetros de ruta inválidos o incompletos para la transacción."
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
  const resolveLabel = (value: string) =>
    catalogOptions.find((option) => option.value === value)?.label;
  const detailRows = moduleConfig.buildDetailRows(record, resolveLabel);
  const isActive = record.active;

  const listFallback = {
    pathname: '/transaction/[module]' as const,
    params: { module: moduleConfig.key },
  };

  const handleDelete = async () => {
    if (!canManage) return;
    const confirmed = await confirmAction(
      `Eliminar ${moduleConfig.singular}`,
      `¿Desea dar de baja "${summary.title}"? Podrá restaurarla luego.`,
    );
    if (!confirmed) return;

    setProcessing(true);
    try {
      await TransactionService.remove(moduleConfig, recordId);
      invalidateData();
      showAlert('Dado de baja', `"${summary.title}" pasó a la lista de eliminados.`);
      safeGoBack(listFallback);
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
      setData(await TransactionService.restore(moduleConfig, recordId));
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
        <View style={styles.iconCircle}>
          {renderIconDefinition(moduleConfig.icon, 30, COLORS.primaryDark)}
        </View>
        <Text style={styles.title}>{summary.title}</Text>
        {summary.value ? <Text style={styles.value}>{summary.value}</Text> : null}
        <View style={styles.badgeRow}>
          <StatusBadge
            label={isActive ? 'Activo' : 'Dado de baja'}
            tone={isActive ? 'green' : 'red'}
          />
          {summary.badge ? <StatusBadge label={summary.badge} tone="earth" /> : null}
          {!canManage ? <StatusBadge label="Solo lectura" tone="earth" /> : null}
        </View>
      </SurfaceCard>

      <SurfaceCard>
        <SectionTitle>Cabecera</SectionTitle>
        {moduleConfig.buildRows(record).map(([label, value]) => (
          <DataRow key={label} label={label} value={value} />
        ))}
        <DataRow label="Creado" value={record.createdAt} />
        <DataRow label="Actualizado" value={record.updatedAt} />
      </SurfaceCard>

      <SurfaceCard>
        <SectionTitle>
          {moduleConfig.detailConfig.title} ({detailRows.length})
        </SectionTitle>
        {detailRows.map((row) => (
          <View key={row.id} style={styles.detailRow}>
            <View style={styles.detailTextColumn}>
              <Text style={styles.detailTitle}>{row.title}</Text>
              <Text style={styles.detailSubtitle}>{row.subtitle}</Text>
            </View>
            {row.value ? <Text style={styles.detailValue}>{row.value}</Text> : null}
          </View>
        ))}
      </SurfaceCard>

      {canManage ? (
        isActive ? (
          <View style={styles.actionsColumn}>
            <AppButton
              title="Editar"
              icon="create-outline"
              onPress={() =>
                router.push({
                  pathname: '/transaction/[module]/form',
                  params: { module: moduleConfig.key, id: recordId },
                })
              }
            />
            <AppButton
              title="Dar de baja"
              icon="trash-outline"
              variant="danger"
              onPress={handleDelete}
              loading={processing}
            />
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
            Modo Consulta: Su rol ({session ? session.role : 'Usuario'}) cuenta únicamente con permisos de lectura para esta transacción.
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
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginTop: 6 },
  value: { fontSize: 17, fontWeight: '800', color: COLORS.primaryDark, marginTop: 4 },
  featureCard: { gap: 12 },
  featureHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextCol: { flex: 1 },
  featureTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  featureSub: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  qrWrap: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  qrLabel: {
    fontSize: 11,
    color: COLORS.muted,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    fontVariant: ['tabular-nums'],
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  detailTextColumn: { flex: 1 },
  detailTitle: { fontWeight: '700', color: COLORS.text },
  detailSubtitle: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  detailValue: { fontWeight: '800', color: COLORS.primaryDark },
  actionsColumn: { gap: 10 },
  readOnlyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.brownSoft,
    borderColor: COLORS.brownLight,
    padding: 14,
  },
  readOnlyText: {
    flex: 1,
    color: COLORS.brownDark,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
