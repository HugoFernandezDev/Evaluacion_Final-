import type { ExportColumn } from '../../../shared/types/common.types';
import {
  assertArray,
  assertObject,
  buildStableId,
  readBoolean,
  readNumber,
  readOptionalString,
  readString,
} from '../../../shared/utils/decoders';
import { exportToExcel, exportToPdf } from '../../../shared/utils/exportUtils';
import { formatCurrency } from '../../../shared/utils/formatters';
import { encodePathParam, http, voidDecoder } from '../../../shared/utils/http';
import type { Supply, SupplyFormData } from '../types/supply.types';

const ENDPOINT = '/insumos';

const EXPORT_COLUMNS: ExportColumn<Supply>[] = [
  { header: 'CÓDIGO', getValue: (item) => item.id },
  { header: 'NOMBRE INSUMO', getValue: (item) => item.name },
  { header: 'CATEGORÍA', getValue: (item) => item.supplyType },
  { header: 'PRECIO (S/.)', getValue: (item) => formatCurrency(item.unitPrice) },
  { header: 'STOCK', getValue: (item) => item.stock },
  { header: 'UNIDAD', getValue: (item) => item.unitOfMeasure },
  { header: 'PROVEEDOR', getValue: (item) => item.supplier ?? '' },
];

export function decodeSupply(raw: unknown): Supply {
  const source = assertObject(raw, 'supply');
  const id =
    readOptionalString(source, 'id') ??
    readOptionalString(source, 'idInsumo') ??
    readOptionalString(source, '_id') ??
    buildStableId('supply', [readOptionalString(source, 'nombre'), readOptionalString(source, 'tipoInsumo')]);

  return {
    id,
    name: readString(source, 'nombre'),
    description: readOptionalString(source, 'descripcion'),
    unitPrice: readNumber(source, 'precio', 0),
    stock: readNumber(source, 'stock', 0),
    unitOfMeasure: readString(source, 'unidadMedida', 'kg'),
    supplyType: readString(source, 'tipoInsumo', 'FERTILIZANTE'),
    supplier: readOptionalString(source, 'proveedor'),
    presentation: readOptionalString(source, 'presentacion'),
    active: readBoolean(source, 'estado', true),
  };
}

function decodeSupplyList(raw: unknown): Supply[] {
  return assertArray(raw, 'supply list').map(decodeSupply);
}

export function toSupplyWirePayload(form: SupplyFormData): Record<string, unknown> {
  return {
    'nombre': form.name.trim(),
    'descripcion': form.description.trim(),
    'precio': form.unitPrice,
    'stock': form.stock,
    'unidadMedida': form.unitOfMeasure,
    'tipoInsumo': form.supplyType,
    'proveedor': form.supplier.trim(),
    'presentacion': form.presentation.trim(),
  };
}

export const supplyService = {
  list(signal?: AbortSignal): Promise<Supply[]> {
    return http.get<Supply[]>(ENDPOINT, decodeSupplyList, { signal });
  },

  listByStatus(active: boolean, signal?: AbortSignal): Promise<Supply[]> {
    return http.get<Supply[]>(`${ENDPOINT}/estado/${encodePathParam(String(active))}`, decodeSupplyList, {
      signal,
    });
  },

  create(form: SupplyFormData): Promise<Supply> {
    return http.post<Supply>(ENDPOINT, toSupplyWirePayload(form), decodeSupply);
  },

  update(id: string, form: SupplyFormData): Promise<Supply> {
    return http.put<Supply>(`${ENDPOINT}/${encodePathParam(id)}`, toSupplyWirePayload(form), decodeSupply);
  },

  deactivate(id: string): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/eliminar`, voidDecoder);
  },

  restore(id: string): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/restaurar`, voidDecoder);
  },

  exportExcel(items: Supply[]): Promise<void> {
    return exportToExcel(ENDPOINT, 'Insumos_AgroPacayales', items, EXPORT_COLUMNS);
  },

  exportPdf(items: Supply[]): Promise<void> {
    return exportToPdf(
      ENDPOINT,
      'Insumos_AgroPacayales',
      'Catálogo Oficial de Insumos Agrícolas',
      items,
      EXPORT_COLUMNS,
    );
  },
};
