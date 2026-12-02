import { roundAmount } from '../../../shared/utils/transactionForm';
import type { Supply } from '../../supplies/types/supply.types';
import type {
  ActivityHeaderErrors,
  ActivityHeaderState,
  ActivityLineState,
  ActivityRequestPayload,
  EnrichedActivityLine,
} from '../types/activity.types';

export const MAX_ACTIVITY_DESCRIPTION_LENGTH = 250;
export const MIN_SUPPLY_QUANTITY = 1;
const DEFAULT_UNIT_OF_MEASURE = 'und';

export function validateActivityLine(
  quantity: number | '',
  availableStock: number,
  unitOfMeasure: string,
): string | undefined {
  if (quantity === '') {
    return 'Ingrese la cantidad del insumo.';
  }
  if (!Number.isInteger(quantity) || quantity < MIN_SUPPLY_QUANTITY) {
    return `La cantidad debe ser un entero mayor o igual a ${MIN_SUPPLY_QUANTITY}.`;
  }
  if (quantity > availableStock) {
    return `Supera el stock disponible (${availableStock} ${unitOfMeasure}).`;
  }
  return undefined;
}

export function enrichActivityLine(line: ActivityLineState, supply: Supply | undefined): EnrichedActivityLine {
  const unitPrice = supply?.unitPrice ?? 0;
  const availableStock = supply?.stock ?? 0;
  const unitOfMeasure = supply?.unitOfMeasure ?? DEFAULT_UNIT_OF_MEASURE;
  return {
    supplyId: line.supplyId,
    supplyName: supply?.name ?? 'Insumo no encontrado',
    supplyType: supply?.supplyType ?? '-',
    unitOfMeasure,
    unitPrice,
    availableStock,
    quantity: line.quantity,
    subtotal: line.quantity === '' ? 0 : roundAmount(unitPrice * line.quantity),
    error: validateActivityLine(line.quantity, availableStock, unitOfMeasure),
  };
}

export function validateActivityHeader(header: ActivityHeaderState): ActivityHeaderErrors {
  const errors: ActivityHeaderErrors = {};
  if (!header.cropId) errors.cropId = 'Debe seleccionar un cultivo.';
  if (!header.activityType) errors.activityType = 'Debe seleccionar el tipo de actividad.';
  if (header.description.length > MAX_ACTIVITY_DESCRIPTION_LENGTH) {
    errors.description = `La descripción no puede superar los ${MAX_ACTIVITY_DESCRIPTION_LENGTH} caracteres.`;
  }
  return errors;
}

export function buildActivityPayload(header: ActivityHeaderState, lines: ActivityLineState[]): ActivityRequestPayload {
  return {
    cropId: Number(header.cropId),
    activityType: header.activityType,
    description: header.description.trim() || undefined,
    details: lines.map((line) => ({
      supplyId: line.supplyId,
      quantity: Number(line.quantity),
    })),
  };
}
