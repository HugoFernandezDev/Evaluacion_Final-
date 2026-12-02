import { ACTIVITY_TYPES } from '../constants';
import type {
  ActivityWriteDto,
  AssignmentWriteDto,
  HarvestWriteDto,
  TransactionModuleConfig,
  TransactionModuleKey,
} from '../types';
import {
  formatCurrency,
  formatKilos,
  formatNumber,
  parseDecimal,
  parseInteger,
  readOptionalTrimmed,
  readTrimmed,
  requireKind,
} from '../utils';

const harvestsModule: TransactionModuleConfig = {
  key: 'harvests',
  title: 'Cosechas',
  singular: 'cosecha',
  icon: { name: 'basket-outline', family: 'ionicons' },
  endpoint: '/harvest',
  listByStatusPath: () => null,
  deleteRoute: (id) => ({ path: `/harvest/eliminar/${id}`, method: 'PUT' }),
  restoreRoute: (id) => ({ path: `/harvest/restaurar/${id}`, method: 'PUT' }),
  headerFields: [
    { key: 'manager', label: 'Responsable', type: 'text', required: true, maxLength: 100, placeholder: 'Ej. Supervisor de Campo' },
    { key: 'harvestDate', label: 'Fecha de cosecha', type: 'date', required: true, placeholder: 'AAAA-MM-DD' },
  ],
  detailConfig: {
    title: 'Cultivos cosechados',
    fields: [
      { key: 'cropId', label: 'Cultivo', type: 'select', source: 'crops', required: true },
      { key: 'optimalKilos', label: 'Kilos óptimos', type: 'decimal', required: true, min: 0 },
      { key: 'lossKilos', label: 'Kilos de merma', type: 'decimal', required: true, min: 0 },
    ],
  },
  toFormState: (record) => {
    const harvest = requireKind(record, 'harvests');
    return {
      header: {
        manager: harvest.manager,
        harvestDate: harvest.harvestDate,
      },
      details: harvest.details.map((detail) => ({
        cropId: String(detail.cropId),
        optimalKilos: String(detail.optimalKilos),
        lossKilos: String(detail.lossKilos),
      })),
    };
  },
  toWritePayload: (header, details): HarvestWriteDto => ({
    manager: readTrimmed(header, 'manager'),
    harvestDate: readTrimmed(header, 'harvestDate'),
    details: details.map((row) => ({
      cropId: parseInteger(row, 'cropId'),
      optimalKilos: parseDecimal(row, 'optimalKilos'),
      lossKilos: parseDecimal(row, 'lossKilos'),
    })),
  }),
  buildSummary: (record) => {
    const harvest = requireKind(record, 'harvests');
    const totalKilos = harvest.details.reduce((sum, detail) => sum + detail.totalKilos, 0);
    return {
      title: `Cosecha #${harvest.id}`,
      subtitle: `Responsable: ${harvest.manager}`,
      badge: harvest.harvestDate || undefined,
      value: formatKilos(totalKilos),
      detail: `${harvest.details.length} cultivo(s)`,
    };
  },
  buildRows: (record) => {
    const harvest = requireKind(record, 'harvests');
    const optimalKilos = harvest.details.reduce((sum, detail) => sum + detail.optimalKilos, 0);
    const lossKilos = harvest.details.reduce((sum, detail) => sum + detail.lossKilos, 0);
    const total = optimalKilos + lossKilos;
    return [
      ['Responsable', harvest.manager],
      ['Fecha', harvest.harvestDate],
      ['Kilos óptimos', formatKilos(optimalKilos)],
      ['Kilos merma', formatKilos(lossKilos)],
      ['Merma %', total ? `${formatNumber((lossKilos / total) * 100, 1)} %` : '0 %'],
    ];
  },
  buildDetailRows: (record, resolveLabel) => {
    const harvest = requireKind(record, 'harvests');
    return harvest.details.map((detail) => ({
      id: detail.id,
      title: resolveLabel(String(detail.cropId)) ?? `Cultivo #${detail.cropId}`,
      subtitle: `Óptimo ${formatKilos(detail.optimalKilos)} · Merma ${formatKilos(detail.lossKilos)}`,
      value: formatKilos(detail.totalKilos),
    }));
  },
};

const activitiesModule: TransactionModuleConfig = {
  key: 'activities',
  title: 'Actividades',
  singular: 'actividad',
  icon: { name: 'tractor', family: 'material' },
  endpoint: '/actividades-cultivos',
  listByStatusPath: (active) => `/actividades-cultivos/estado/${active}`,
  deleteRoute: (id) => ({ path: `/actividades-cultivos/${id}/eliminar`, method: 'PATCH' }),
  restoreRoute: (id) => ({ path: `/actividades-cultivos/${id}/restaurar`, method: 'PATCH' }),
  headerFields: [
    { key: 'cropId', label: 'Cultivo', type: 'select', source: 'crops', required: true },
    { key: 'activityType', label: 'Tipo de actividad', type: 'options', required: true, options: ACTIVITY_TYPES },
    { key: 'description', label: 'Descripción', type: 'multiline' },
  ],
  detailConfig: {
    title: 'Insumos consumidos',
    fields: [
      { key: 'supplyId', label: 'Insumo', type: 'select', source: 'supplies', required: true },
      { key: 'quantity', label: 'Cantidad', type: 'integer', required: true, min: 1 },
    ],
  },
  toFormState: (record) => {
    const activity = requireKind(record, 'activities');
    return {
      header: {
        cropId: String(activity.cropId),
        activityType: activity.activityType,
        description: activity.description ?? '',
      },
      details: activity.details.map((detail) => ({
        supplyId: detail.supplyId,
        quantity: String(detail.quantity),
      })),
    };
  },
  toWritePayload: (header, details): ActivityWriteDto => ({
    cropId: parseInteger(header, 'cropId'),
    activityType: readTrimmed(header, 'activityType'),
    description: readOptionalTrimmed(header, 'description'),
    details: details.map((row) => ({
      supplyId: readTrimmed(row, 'supplyId'),
      quantity: parseInteger(row, 'quantity'),
    })),
  }),
  buildSummary: (record) => {
    const activity = requireKind(record, 'activities');
    return {
      title: activity.activityType,
      subtitle: `Cultivo: ${activity.cropName ?? activity.cropId}`,
      badge: activity.completed ? 'Completada' : 'Pendiente',
      value: formatCurrency(activity.totalCost),
      detail: activity.activityDate,
    };
  },
  buildRows: (record) => {
    const activity = requireKind(record, 'activities');
    return [
      ['Cultivo', activity.cropName],
      ['Tipo', activity.activityType],
      ['Descripción', activity.description],
      ['Fecha', activity.activityDate],
      ['Costo total', formatCurrency(activity.totalCost)],
      ['Completada', activity.completed ? 'Sí' : 'No'],
    ];
  },
  buildDetailRows: (record) => {
    const activity = requireKind(record, 'activities');
    return activity.details.map((detail) => ({
      id: detail.id,
      title: detail.supplyName ?? detail.supplyId,
      subtitle: `${detail.quantity} × ${formatCurrency(detail.unitPrice)}`,
      value: formatCurrency(detail.subtotal),
    }));
  },
};

const assignmentsModule: TransactionModuleConfig = {
  key: 'assignments',
  title: 'Asignaciones',
  singular: 'asignación',
  icon: { name: 'person-add-outline', family: 'ionicons' },
  endpoint: '/asignaciones-trabajadores',
  listByStatusPath: (active) => `/asignaciones-trabajadores/estado/${active}`,
  deleteRoute: (id) => ({ path: `/asignaciones-trabajadores/${id}/eliminar`, method: 'PATCH' }),
  restoreRoute: (id) => ({ path: `/asignaciones-trabajadores/${id}/restaurar`, method: 'PATCH' }),
  headerFields: [
    { key: 'activityId', label: 'Actividad', type: 'select', source: 'activities', required: true },
    { key: 'hoursWorked', label: 'Horas trabajadas', type: 'decimal', required: true, min: 0.5, max: 24 },
    { key: 'notes', label: 'Observación', type: 'multiline' },
  ],
  detailConfig: {
    title: 'Trabajadores',
    fields: [
      { key: 'userId', label: 'Trabajador', type: 'select', source: 'users', required: true },
      { key: 'laborCost', label: 'Costo mano de obra (S/)', type: 'decimal', required: true, min: 0 },
    ],
  },
  toFormState: (record) => {
    const assignment = requireKind(record, 'assignments');
    return {
      header: {
        activityId: String(assignment.activityId),
        hoursWorked: String(assignment.hoursWorked),
        notes: assignment.notes ?? '',
      },
      details: assignment.details.map((detail) => ({
        userId: detail.userId,
        laborCost: String(detail.laborCost),
      })),
    };
  },
  toWritePayload: (header, details): AssignmentWriteDto => ({
    activityId: parseInteger(header, 'activityId'),
    hoursWorked: parseDecimal(header, 'hoursWorked'),
    notes: readOptionalTrimmed(header, 'notes'),
    details: details.map((row) => ({
      userId: readTrimmed(row, 'userId'),
      laborCost: parseDecimal(row, 'laborCost'),
    })),
  }),
  buildSummary: (record) => {
    const assignment = requireKind(record, 'assignments');
    return {
      title: `${assignment.activityType ?? 'Actividad'} · ${assignment.cropName ?? ''}`,
      subtitle: `${formatNumber(assignment.hoursWorked)} h trabajadas`,
      badge: `${assignment.details.length} trabajador(es)`,
      value: formatCurrency(assignment.totalLaborCost),
      detail: assignment.assignmentDate,
    };
  },
  buildRows: (record) => {
    const assignment = requireKind(record, 'assignments');
    return [
      ['Actividad', `${assignment.activityType ?? ''} (#${assignment.activityId})`],
      ['Cultivo', assignment.cropName],
      ['Fecha', assignment.assignmentDate],
      ['Horas', formatNumber(assignment.hoursWorked)],
      ['Costo mano de obra', formatCurrency(assignment.totalLaborCost)],
      ['Observación', assignment.notes],
    ];
  },
  buildDetailRows: (record) => {
    const assignment = requireKind(record, 'assignments');
    return assignment.details.map((detail) => ({
      id: detail.id,
      title: detail.workerFullName ?? detail.userId,
      subtitle: 'Mano de obra',
      value: formatCurrency(detail.laborCost),
    }));
  },
};

export const TRANSACTION_MODULES: Record<TransactionModuleKey, TransactionModuleConfig> = {
  harvests: harvestsModule,
  activities: activitiesModule,
  assignments: assignmentsModule,
};

const isTransactionModuleKey = (moduleKey: string): moduleKey is TransactionModuleKey => moduleKey in TRANSACTION_MODULES;

export function getTransactionModule(moduleKey: string | null): TransactionModuleConfig | null {
  if (!moduleKey) return null;
  if (isTransactionModuleKey(moduleKey)) {
    return TRANSACTION_MODULES[moduleKey];
  }
  return null;
}
