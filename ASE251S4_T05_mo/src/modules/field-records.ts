import { CROP_CONDITIONS, PHENOLOGICAL_STAGES, WEATHER_CONDITIONS } from '../constants';
import type { FieldRecordDto, FieldRecordModuleConfig, FieldRecordWriteDto } from '../types';
import {
  formatYesNo,
  parseBoolean,
  parseInteger,
  parseOptionalDecimal,
  readOptionalTrimmed,
  readTrimmed,
  toDisplayString,
} from '../utils';

export const FIELD_RECORD_MODULE: FieldRecordModuleConfig = {
  key: 'field-records',
  title: 'Fichas de Campo',
  singular: 'ficha de campo',
  icon: { name: 'clipboard-outline', family: 'ionicons' },
  endpoint: '/fichas-campo',
  fields: [
    { key: 'recordCode', label: 'Código de Ficha', type: 'text', maxLength: 50, placeholder: 'Ej. FC-2026-001' },
    { key: 'cropId', label: 'Cultivo evaluado', type: 'select', source: 'crops', required: true },
    { key: 'userId', label: 'Agrónomo / Evaluador', type: 'select', source: 'users', required: true },
    { key: 'recordDate', label: 'Fecha de evaluación', type: 'date', required: true, placeholder: 'AAAA-MM-DD' },
    { key: 'phenologicalStage', label: 'Etapa Fenológica', type: 'options', required: true, options: PHENOLOGICAL_STAGES },
    { key: 'cropStatus', label: 'Estado del Cultivo', type: 'options', required: true, options: CROP_CONDITIONS },
    { key: 'weatherCondition', label: 'Condición del Clima', type: 'options', required: true, options: WEATHER_CONDITIONS },
    { key: 'ambientTemperature', label: 'Temperatura ambiente (°C)', type: 'decimal', min: -5, max: 55, placeholder: '22.5' },
    { key: 'relativeHumidity', label: 'Humedad relativa (%)', type: 'decimal', min: 0, max: 100, placeholder: '65.0' },
    { key: 'needsIrrigation', label: '¿Requiere Riego Urgente?', type: 'boolean' },
    { key: 'needsFumigation', label: '¿Requiere Fumigación / Tratamiento?', type: 'boolean' },
    {
      key: 'diagnosis',
      label: 'Diagnóstico fitosanitario',
      type: 'multiline',
      maxLength: 1000,
      placeholder: 'Observaciones sobre plagas, vigor, follaje...',
    },
    {
      key: 'actionTaken',
      label: 'Acción tomada en campo',
      type: 'multiline',
      maxLength: 1000,
      placeholder: 'Medidas correctivas aplicadas en la visita...',
    },
    {
      key: 'pendingAction',
      label: 'Acciones pendientes / Recomendación',
      type: 'multiline',
      maxLength: 1000,
      placeholder: 'Indicaciones para el supervisor y operarios...',
    },
  ],
  toFormValues: (record: FieldRecordDto) => ({
    recordCode: record.recordCode ?? '',
    cropId: toDisplayString(record.cropId),
    userId: record.userId ?? '',
    recordDate: record.recordDate ?? '',
    phenologicalStage: record.phenologicalStage ?? '',
    cropStatus: record.cropStatus ?? '',
    weatherCondition: record.weatherCondition ?? '',
    ambientTemperature: toDisplayString(record.ambientTemperature),
    relativeHumidity: toDisplayString(record.relativeHumidity),
    needsIrrigation: String(record.needsIrrigation),
    needsFumigation: String(record.needsFumigation),
    diagnosis: record.diagnosis ?? '',
    actionTaken: record.actionTaken ?? '',
    pendingAction: record.pendingAction ?? '',
  }),
  toWritePayload: (values): FieldRecordWriteDto => ({
    recordCode: readOptionalTrimmed(values, 'recordCode'),
    cropId: parseInteger(values, 'cropId'),
    userId: readTrimmed(values, 'userId'),
    recordDate: readTrimmed(values, 'recordDate'),
    phenologicalStage: readTrimmed(values, 'phenologicalStage'),
    cropStatus: readTrimmed(values, 'cropStatus'),
    weatherCondition: readTrimmed(values, 'weatherCondition'),
    ambientTemperature: parseOptionalDecimal(values, 'ambientTemperature'),
    relativeHumidity: parseOptionalDecimal(values, 'relativeHumidity'),
    needsIrrigation: parseBoolean(values, 'needsIrrigation'),
    needsFumigation: parseBoolean(values, 'needsFumigation'),
    diagnosis: readOptionalTrimmed(values, 'diagnosis'),
    actionTaken: readOptionalTrimmed(values, 'actionTaken'),
    pendingAction: readOptionalTrimmed(values, 'pendingAction'),
  }),
  buildSummary: (record: FieldRecordDto) => {
    const code = record.recordCode || `Ficha #${record.id.slice(-6)}`;
    const cropLabel = record.cropName
      ? `Cultivo: ${record.cropName}`
      : record.cropId !== undefined
        ? `Cultivo #${record.cropId}`
        : 'Sin cultivo';

    const alerts = [
      record.needsIrrigation ? 'Riego' : null,
      record.needsFumigation ? 'Fumigación' : null,
    ]
      .filter((label): label is string => Boolean(label))
      .join(' + ');

    return {
      title: code,
      subtitle: `${cropLabel} · ${record.phenologicalStage ?? 'Evaluación'}`,
      badge: record.cropStatus ?? 'EVALUADO',
      value: record.recordDate ?? '',
      detail: alerts ? `Alerta: ${alerts}` : 'Condición estable',
    };
  },
  buildRows: (record: FieldRecordDto) => [
    ['Código', record.recordCode],
    ['Cultivo', record.cropName ?? (record.cropId !== undefined ? `#${record.cropId}` : '—')],
    ['Evaluador', record.evaluatorName ?? (record.userId ? `#${record.userId}` : '—')],
    ['Fecha de Registro', record.recordDate],
    ['Etapa Fenológica', record.phenologicalStage],
    ['Estado del Cultivo', record.cropStatus],
    ['Clima', record.weatherCondition],
    ['Temperatura Ambiente', record.ambientTemperature !== undefined ? `${record.ambientTemperature} °C` : '—'],
    ['Humedad Relativa', record.relativeHumidity !== undefined ? `${record.relativeHumidity} %` : '—'],
    ['Requiere Riego', formatYesNo(record.needsIrrigation)],
    ['Requiere Fumigación', formatYesNo(record.needsFumigation)],
    ['Diagnóstico', record.diagnosis],
    ['Acción Tomada', record.actionTaken],
    ['Acción Pendiente', record.pendingAction],
  ],
};
