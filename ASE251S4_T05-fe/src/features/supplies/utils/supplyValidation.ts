import type { SupplyFormData } from '../types/supply.types';
import type { DraftValidation } from '../../../shared/types/common.types';

export interface SupplyDraft {
  name: string;
  description: string;
  unitPrice: string;
  stock: string;
  unitOfMeasure: string;
  supplyType: string;
  supplier: string;
  presentation: string;
}

export const SUPPLY_TYPES = ['FERTILIZANTE', 'PESTICIDA', 'HERBICIDA', 'FUNGICIDA', 'SEMILLA', 'OTRO'];
const MAX_TEXT_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 500;

export const EMPTY_SUPPLY_DRAFT: SupplyDraft = {
  name: '',
  description: '',
  unitPrice: '',
  stock: '0',
  unitOfMeasure: 'kg',
  supplyType: 'FERTILIZANTE',
  supplier: '',
  presentation: '',
};

export function validateSupplyDraft(
  draft: SupplyDraft,
): DraftValidation<SupplyFormData, keyof SupplyDraft> {
  const name = draft.name.trim();
  if (!name) {
    return { field: 'name', error: 'El nombre del insumo es obligatorio.' };
  }

  if (name.length < 2 || name.length > MAX_TEXT_LENGTH) {
    return { field: 'name', error: `El nombre debe tener entre 2 y ${MAX_TEXT_LENGTH} caracteres.` };
  }
  if (!SUPPLY_TYPES.includes(draft.supplyType)) {
    return { field: 'supplyType', error: 'Seleccione un tipo de insumo válido.' };
  }
  if (!draft.unitOfMeasure.trim()) {
    return { field: 'unitOfMeasure', error: 'Seleccione una unidad de medida.' };
  }

  const parsedPrice = Number(draft.unitPrice);
  if (draft.unitPrice.trim() === '' || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return { field: 'unitPrice', error: 'Ingrese un precio unitario numérico válido mayor a 0.' };
  }

  const parsedStock = Number(draft.stock);
  if (
    draft.stock.trim() === '' ||
    !Number.isFinite(parsedStock) ||
    !Number.isInteger(parsedStock) ||
    parsedStock < 0
  ) {
    return { field: 'stock', error: 'El stock disponible debe ser un número entero mayor o igual a 0.' };
  }

  for (const field of ['supplier', 'presentation'] as const) {
    if (draft[field].trim().length > MAX_TEXT_LENGTH) {
      return { field, error: `El campo no puede superar ${MAX_TEXT_LENGTH} caracteres.` };
    }
  }
  if (draft.description.trim().length > MAX_DESCRIPTION_LENGTH) {
    return {
      field: 'description',
      error: `La descripción no puede superar ${MAX_DESCRIPTION_LENGTH} caracteres.`,
    };
  }

  return {
    data: {
      name,
      description: draft.description.trim(),
      unitPrice: parsedPrice,
      stock: parsedStock,
      unitOfMeasure: draft.unitOfMeasure,
      supplyType: draft.supplyType,
      supplier: draft.supplier.trim(),
      presentation: draft.presentation.trim(),
    },
  };
}
