import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { AppButton, FormField, SurfaceCard } from '../../components/common';
import { ErrorBanner, FieldPhotoAttachment, LoadingSpinner, SectionTitle } from '../../components/ui';
import { useEntityForm } from '../../hooks';
import { FIELD_RECORD_MODULE } from '../../modules';
import { FieldRecordService } from '../../services';
import { invalidateData, useAuthStore } from '../../store';
import {
  canManageFieldRecords,
  createEmptyValues,
  normalizeRouteParam,
  safeGoBack,
  showAlert,
} from '../../utils';
import { captureCurrentGps, formatGpsStamp } from '../../utils/location';

export default function FieldRecordFormScreen() {
  const params = useLocalSearchParams<{ id?: string | string[]; gps?: string | string[] }>();
  const recordId = normalizeRouteParam(params.id);
  const initialGpsStamp = normalizeRouteParam(params.gps);
  const [locatingGps, setLocatingGps] = useState(false);
  const moduleConfig = FIELD_RECORD_MODULE;
  const { session } = useAuthStore();
  const canManage = canManageFieldRecords(session);

  const initialValues = useMemo(() => {
    const defaults = createEmptyValues(moduleConfig.fields);
    defaults.recordDate = new Date().toISOString().split('T')[0];
    defaults.phenologicalStage = 'CRECIMIENTO';
    defaults.cropStatus = 'OPTIMO';
    defaults.weatherCondition = 'SOLEADO';
    if (initialGpsStamp) {
      defaults.diagnosis = initialGpsStamp;
    }
    return defaults;
  }, [moduleConfig.fields, initialGpsStamp]);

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
    fields: moduleConfig.fields,
    initialValues,
    recordId,
    enabled: canManage,
    loadRecord: (id, signal) => FieldRecordService.getById(id, signal),
    mapRecordToValues: (record) => moduleConfig.toFormValues(record),
    submitValues: async (formValues, editing) => {
      const payload = moduleConfig.toWritePayload(formValues);
      const saved =
        editing && recordId
          ? await FieldRecordService.update(recordId, payload)
          : await FieldRecordService.create(payload);
      invalidateData();

      showAlert(
        editing ? 'Ficha actualizada' : 'Ficha registrada',
        `"${moduleConfig.buildSummary(saved).title}" se guardó correctamente.`,
      );
      safeGoBack('/(tabs)/field-records');
    },
  });

  if (!canManage) {
    return (
      <View style={styles.restrictedWrap}>
        <Stack.Screen options={{ title: 'Acceso Restringido' }} />
        <ErrorBanner
          message={`Acceso restringido: Su rol (${session?.role ?? 'Usuario'}) no cuenta con permisos para crear o modificar fichas técnicas de campo. Solo el agrónomo, técnico o supervisor pueden realizar esta acción.`}
        />
        <AppButton title="Regresar" onPress={() => safeGoBack('/(tabs)/field-records')} />
      </View>
    );
  }

  if (loading) return <LoadingSpinner />;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardView}
    >
      <Stack.Screen options={{ title: `${isEditing ? 'Editar' : 'Nueva'} Ficha de Campo` }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SurfaceCard>
          <SectionTitle>Datos de la Ficha Técnica</SectionTitle>
          <View style={styles.gpsActionRow}>
            <AppButton
              compact
              variant="secondary"
              icon="location-outline"
              title="Adjuntar Sello GPS en Diagnóstico"
              loading={locatingGps}
              onPress={async () => {
                setLocatingGps(true);
                try {
                  const reading = await captureCurrentGps();
                  const stamp = formatGpsStamp(reading);
                  const current = (values.diagnosis ?? '').trim();
                  setFieldValue('diagnosis', current ? `${stamp}\n${current}` : stamp);
                } finally {
                  setLocatingGps(false);
                }
              }}
            />
          </View>
          {moduleConfig.fields.map((field) => (
            <FormField
              key={field.key}
              field={field}
              value={values[field.key] ?? ''}
              error={errors[field.key]}
              isEditing={isEditing}
              onChange={(nextValue) => setFieldValue(field.key, nextValue)}
            />
          ))}
        </SurfaceCard>

        <FieldPhotoAttachment
          storageKey={`field-record-${recordId ?? 'draft'}`}
          title="Evidencia Fotográfica Fitosanitaria"
          subtitle="Fotografía del estado fenológico, follaje o incidencia en campo"
          authorName={session?.firstName ?? 'Agrónomo'}
        />

        {apiError ? <ErrorBanner message={apiError} /> : null}

        <View style={styles.actionsColumn}>
          <AppButton
            title={isEditing ? 'Guardar Cambios' : 'Registrar Ficha'}
            icon="checkmark-circle-outline"
            onPress={handleSubmit}
            loading={saving}
          />
          <AppButton
            title="Cancelar"
            variant="earth"
            onPress={() => safeGoBack('/(tabs)/field-records')}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardView: { flex: 1 },
  restrictedWrap: { flex: 1, padding: 20, justifyContent: 'center', gap: 14 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  gpsActionRow: { marginBottom: 12 },
  actionsColumn: { gap: 10 },
});
