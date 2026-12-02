import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { AppButton, AppIcon, FormField, SurfaceCard } from '../../../components/common';
import {
  ErrorBanner,
  InvalidRouteFallback,
  LoadingSpinner,
  SectionTitle,
} from '../../../components/ui';
import { COLORS, RADIUS } from '../../../constants';
import { useTransactionForm } from '../../../hooks';
import { getTransactionModule } from '../../../modules';
import { invalidateData, useAuthStore } from '../../../store';
import {
  canManageMastersOrTransactions,
  normalizeRouteParam,
  safeGoBack,
  showAlert,
} from '../../../utils';

export default function TransactionFormScreen() {
  const params = useLocalSearchParams<{ module?: string | string[]; id?: string | string[] }>();
  const moduleKey = normalizeRouteParam(params.module);
  const recordId = normalizeRouteParam(params.id);
  const moduleConfig = getTransactionModule(moduleKey);
  const { session } = useAuthStore();
  const canManage = canManageMastersOrTransactions(session);

  const listFallback = moduleConfig
    ? { pathname: '/transaction/[module]' as const, params: { module: moduleConfig.key } }
    : ('/(tabs)' as const);

  const {
    isEditing,
    headerValues,
    headerErrors,
    detailRows,
    loading,
    saving,
    apiError,
    setHeaderFieldValue,
    setDetailFieldValue,
    addDetailRow,
    removeDetailRow,
    handleSubmit,
    supplyStockMap,
  } = useTransactionForm({
    moduleConfig: canManage ? moduleConfig : null,
    recordId,
    onSaved: (saved, editing) => {
      if (!moduleConfig) return;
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
        message={`El módulo transaccional "${moduleKey ?? ''}" no es válido.`}
        onAction={() => router.replace('/(tabs)')}
      />
    );
  }

  if (!canManage) {
    return (
      <View style={styles.restrictedWrap}>
        <Stack.Screen options={{ title: 'Acceso Restringido' }} />
        <ErrorBanner
          message={`Acceso restringido: Su rol (${session?.role ?? 'Usuario'}) cuenta únicamente con permisos de consulta (modo lectura), no de registro o modificación de transacciones.`}
        />
        <AppButton title="Regresar" onPress={() => safeGoBack(listFallback)} />
      </View>
    );
  }

  if (loading) return <LoadingSpinner />;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardView}
    >
      <Stack.Screen
        options={{ title: `${isEditing ? 'Editar' : 'Registrar'} ${moduleConfig.singular}` }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SurfaceCard>
          <SectionTitle>Cabecera</SectionTitle>
          {moduleConfig.headerFields.map((field) => (
            <FormField
              key={field.key}
              field={field}
              value={headerValues[field.key] ?? ''}
              error={headerErrors[field.key]}
              isEditing={isEditing}
              onChange={(nextValue) => setHeaderFieldValue(field.key, nextValue)}
            />
          ))}
        </SurfaceCard>

        <SurfaceCard>
          <SectionTitle>{moduleConfig.detailConfig.title}</SectionTitle>
          {detailRows.map((row, displayPosition) => {
            const stockInfo =
              moduleConfig.key === 'activities' && row.values.supplyId
                ? supplyStockMap[row.values.supplyId]
                : undefined;
            const qtyVal = Number(row.values.quantity);
            const exceedsStock =
              Boolean(stockInfo) && Number.isFinite(qtyVal) && qtyVal > (stockInfo?.stock ?? 0);

            return (
              <View key={row.rowId} style={styles.detailCard}>
                <View style={styles.detailHeader}>
                  <Text style={styles.detailIndex}>Ítem {displayPosition + 1}</Text>
                  {detailRows.length > 1 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ítem ${displayPosition + 1}`}
                      onPress={() => removeDetailRow(row.rowId)}
                    >
                      <Text style={styles.removeText}>Quitar</Text>
                    </Pressable>
                  ) : null}
                </View>
                {stockInfo ? (
                  <View style={[styles.stockPill, exceedsStock && styles.stockPillDanger]}>
                    <AppIcon
                      name={exceedsStock ? 'alert-circle-outline' : 'cube-outline'}
                      size={15}
                      color={exceedsStock ? COLORS.danger : COLORS.primaryDark}
                    />
                    <Text
                      style={[styles.stockPillText, exceedsStock && styles.stockPillTextDanger]}
                    >
                      {exceedsStock
                        ? `Excede stock disponible (máx. ${stockInfo.stock} ${stockInfo.unitOfMeasure})`
                        : `Stock disponible: ${stockInfo.stock} ${stockInfo.unitOfMeasure}`}
                    </Text>
                  </View>
                ) : null}
                {moduleConfig.detailConfig.fields.map((field) => (
                  <FormField
                    key={field.key}
                    field={field}
                    value={row.values[field.key] ?? ''}
                    error={row.errors[field.key]}
                    onChange={(nextValue) => setDetailFieldValue(row.rowId, field.key, nextValue)}
                    isEditing={isEditing}
                  />
                ))}
              </View>
            );
          })}
          <AppButton
            compact
            variant="secondary"
            icon="add-circle-outline"
            title="Agregar ítem"
            onPress={addDetailRow}
          />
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
  detailCard: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  detailIndex: { fontWeight: '800', color: COLORS.brown },
  removeText: { color: COLORS.danger, fontWeight: '700' },
  stockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
  },
  stockPillDanger: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.danger,
  },
  stockPillText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark, flex: 1 },
  stockPillTextDanger: { color: COLORS.danger },
  actionsColumn: { gap: 10 },
});
