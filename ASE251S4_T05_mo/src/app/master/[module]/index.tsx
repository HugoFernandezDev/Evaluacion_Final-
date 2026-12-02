import { useMemo, useState } from 'react';
import { FlatList, Linking, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  AppButton,
  AppIcon,
  ListItemCard,
  SearchInput,
  StatusBadge,
  StatusTabs,
  SurfaceCard,
} from '../../../components/common';
import { ErrorBanner, InvalidRouteFallback, LoadingSpinner, QrCameraScanner } from '../../../components/ui';
import { COLORS, RADIUS } from '../../../constants';
import { useFetch } from '../../../hooks';
import { getMasterModule } from '../../../modules';
import { ApiClientService, MasterService } from '../../../services';
import { useAuthStore } from '../../../store';
import {
  canManageMastersOrTransactions,
  normalizeRouteParam,
  showAlert,
} from '../../../utils';

export default function MasterListScreen() {
  const params = useLocalSearchParams<{ module?: string | string[] }>();
  const moduleKey = normalizeRouteParam(params.module);
  const moduleConfig = getMasterModule(moduleKey);
  const { session } = useAuthStore();
  const canManage = canManageMastersOrTransactions(session);

  const [active, setActive] = useState(true);
  const [query, setQuery] = useState('');
  const [importing, setImporting] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrCodeInput, setQrCodeInput] = useState('');
  const [qrError, setQrError] = useState<string | null>(null);

  const { data, loading, error, reload } = useFetch(
    (signal) => {
      if (!moduleConfig) return Promise.resolve([]);
      return MasterService.list(moduleConfig, active, signal);
    },
    [moduleConfig?.key, active],
    { enabled: Boolean(moduleConfig) },
  );

  const filteredRecords = useMemo(() => {
    if (!moduleConfig) return [];
    const normalizedQuery = query.trim().toLowerCase();
    const list = data ?? [];
    return normalizedQuery
      ? list.filter((record) =>
          JSON.stringify(moduleConfig.buildSummary(record)).toLowerCase().includes(normalizedQuery),
        )
      : list;
  }, [data, query, moduleConfig]);

  if (!moduleConfig) {
    return (
      <InvalidRouteFallback
        message={`El catálogo maestro "${moduleKey ?? ''}" no es válido.`}
        onAction={() => router.replace('/(tabs)')}
      />
    );
  }

  const handleImport = async () => {
    if (!canManage) return;
    setImporting(true);
    try {
      const result = await MasterService.importFile(moduleConfig);
      if (result) {
        const errorDetails = result.errors.length
          ? `\n\n${result.errors.slice(0, 5).join('\n')}`
          : '';
        showAlert(
          'Importación finalizada',
          `Filas: ${result.totalRows}\nImportadas: ${result.importedCount}\nFallidas: ${result.failedCount}${errorDetails}`,
        );
        await reload();
      }
    } catch (err) {
      showAlert('No se pudo importar', err instanceof Error ? err.message : 'Error al importar');
    } finally {
      setImporting(false);
    }
  };

  const handleScanSupplyQr = (overrideCode?: string) => {
    const raw = (overrideCode ?? qrCodeInput).trim();
    if (!raw) {
      setQrError('Ingrese o escanee el código QR del lote de almacén.');
      return;
    }
    const parts = raw.split('|');
    const candidateId = parts.length >= 3 && parts[0] === 'AGRO' ? parts[2] : raw;
    const match = (data ?? []).find(
      (item) =>
        item.id === candidateId ||
        moduleConfig.buildSummary(item).title.toLowerCase() === raw.toLowerCase(),
    );
    if (!match) {
      setQrError('No se encontró un insumo activo con ese código QR en almacén.');
      return;
    }
    setQrError(null);
    setQrOpen(false);
    router.push({
      pathname: '/master/[module]/[id]',
      params: { module: moduleConfig.key, id: match.id },
    });
  };

  const firstSampleQr = useMemo(() => {
    const first = (data ?? [])[0];
    if (!first) return '';
    return `AGRO|INSUMO|${first.id}|${moduleConfig.buildSummary(first).title}`;
  }, [data, moduleConfig]);

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: moduleConfig.title,
          headerRight: () => (!canManage ? <StatusBadge label="Solo lectura" tone="earth" /> : null),
        }}
      />

      <View style={styles.header}>
        <StatusTabs active={active} onChange={setActive} />
        <SearchInput value={query} onChange={setQuery} placeholder={`Buscar en ${moduleConfig.title.toLowerCase()}...`} />
        {moduleConfig.key === 'crops' ? (
          <View style={styles.ruleBanner}>
            <AppIcon name="shield-checkmark-outline" size={18} color={COLORS.primaryDark} />
            <Text style={styles.ruleBannerText}>
              Regla de negocio 1:1 — Todo cultivo pertenece a una parcela activa disponible. Al
              crearlo, la parcela pasa a En uso; al desactivarlo, se libera automáticamente.
            </Text>
          </View>
        ) : (
          <View style={styles.actionsRow}>
            {canManage ? (
              <AppButton
                compact
                variant="earth"
                icon="cloud-upload-outline"
                title="Importar"
                onPress={handleImport}
                loading={importing}
                style={styles.flexBtn}
              />
            ) : null}
            <AppButton
              compact
              variant="outline"
              icon="download-outline"
              title="Excel"
              onPress={() =>
                Linking.openURL(
                  ApiClientService.buildDownloadUrl(
                    `${moduleConfig.endpoint}/exportar/excel?estado=${active ? 'activos' : 'inactivos'}`,
                  ),
                )
              }
              style={styles.flexBtn}
            />
            <AppButton
              compact
              variant="outline"
              icon="document-text-outline"
              title="PDF"
              onPress={() =>
                Linking.openURL(
                  ApiClientService.buildDownloadUrl(
                    `${moduleConfig.endpoint}/exportar/pdf?estado=${active ? 'activos' : 'inactivos'}`,
                  ),
                )
              }
              style={styles.flexBtn}
            />
            {moduleConfig.key === 'supplies' ? (
              <AppButton
                compact
                variant={qrOpen ? 'primary' : 'secondary'}
                icon="qr-code-outline"
                title="QR"
                onPress={() => {
                  setQrOpen((prev) => !prev);
                  setQrError(null);
                }}
              />
            ) : null}
          </View>
        )}

        {moduleConfig.key === 'supplies' && qrOpen ? (
          <SurfaceCard style={styles.qrScannerCard}>
            <View style={styles.qrScannerHead}>
              <AppIcon name="scan-outline" size={18} color={COLORS.info} />
              <Text style={styles.qrScannerTitle}>Lector QR de Trazabilidad de Insumos</Text>
            </View>
            <QrCameraScanner
              onScanned={(decoded) => {
                setQrCodeInput(decoded);
                handleScanSupplyQr(decoded);
              }}
            />
            <TextInput
              value={qrCodeInput}
              onChangeText={(txt) => {
                setQrCodeInput(txt);
                if (qrError) setQrError(null);
              }}
              placeholder="O pegue manualmente: AGRO|INSUMO|ID|NOMBRE"
              placeholderTextColor={COLORS.placeholder}
              style={styles.qrInput}
            />
            {qrError ? <Text style={styles.qrErrorText}>{qrError}</Text> : null}
            <View style={styles.actionsRow}>
              {firstSampleQr ? (
                <AppButton
                  compact
                  variant="earth"
                  icon="flash-outline"
                  title="Probar Demo"
                  onPress={() => {
                    setQrCodeInput(firstSampleQr);
                    handleScanSupplyQr(firstSampleQr);
                  }}
                  style={styles.flexBtn}
                />
              ) : null}
              <AppButton
                compact
                variant="primary"
                icon="checkmark-circle-outline"
                title="Abrir Lote"
                onPress={() => handleScanSupplyQr()}
                style={styles.flexBtn}
              />
            </View>
          </SurfaceCard>
        ) : null}
      </View>

      {loading && !data ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={filteredRecords}
          keyExtractor={(record) => record.id}
          contentContainerStyle={[styles.listContent, !canManage && styles.readOnlyListContent]}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={reload}
              tintColor={COLORS.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeaderRow}>
              <Text style={styles.counter}>
                {filteredRecords.length} registro(s) {active ? 'activos' : 'eliminados'}
              </Text>
              {!canManage ? <Text style={styles.readOnlyNotice}>Modo consulta técnica</Text> : null}
            </View>
          }
          ListEmptyComponent={
            error ? (
              <ErrorBanner message={error} />
            ) : (
              <Text style={styles.emptyText}>No hay registros para mostrar</Text>
            )
          }
          renderItem={({ item }) => (
            <ListItemCard
              summary={moduleConfig.buildSummary(item)}
              inactive={!active}
              onPress={() =>
                router.push({
                  pathname: '/master/[module]/[id]',
                  params: { module: moduleConfig.key, id: item.id },
                })
              }
            />
          )}
        />
      )}

      {active && canManage ? (
        <View style={styles.footer}>
          <AppButton
            title={`Registrar ${moduleConfig.singular}`}
            icon="add-circle-outline"
            onPress={() =>
              router.push({
                pathname: '/master/[module]/form',
                params: { module: moduleConfig.key },
              })
            }
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: {
    padding: 16,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  actionsRow: { flexDirection: 'row', gap: 8 },
  flexBtn: { flex: 1 },
  ruleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  ruleBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  qrScannerCard: {
    padding: 12,
    gap: 8,
    backgroundColor: COLORS.background,
    borderColor: COLORS.infoSoft,
  },
  qrScannerHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qrScannerTitle: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  qrInput: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12,
    color: COLORS.text,
  },
  qrErrorText: { fontSize: 11, color: COLORS.danger, fontWeight: '600' },
  listContent: { padding: 16, paddingTop: 12, paddingBottom: 104 },
  readOnlyListContent: { paddingBottom: 30 },
  separator: { height: 10 },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  counter: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  readOnlyNotice: { color: COLORS.muted, fontSize: 11, fontStyle: 'italic' },
  emptyText: { textAlign: 'center', color: COLORS.muted, marginTop: 30 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
