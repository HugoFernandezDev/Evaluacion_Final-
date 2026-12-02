import type { ExportColumn } from '../../../shared/types/common.types';
import {
  assertArray,
  assertObject,
  readBoolean,
  readNumber,
  readOptionalNumber,
  readOptionalObject,
  readOptionalString,
  readString,
} from '../../../shared/utils/decoders';
import { exportToExcel, exportToPdf } from '../../../shared/utils/exportUtils';
import { formatDate } from '../../../shared/utils/formatters';
import { encodePathParam, http, voidDecoder } from '../../../shared/utils/http';
import type { Crop, CropFormData } from '../types/crop.types';

const ENDPOINT = '/cultivos';

const EXPORT_COLUMNS: ExportColumn<Crop>[] = [
  { header: 'CÓDIGO', getValue: (item) => item.id },
  { header: 'CULTIVO', getValue: (item) => item.name },
  { header: 'TIPO', getValue: (item) => item.cropType },
  { header: 'VARIEDAD', getValue: (item) => item.variety },
  { header: 'PARCELA', getValue: (item) => item.plotName || item.plotId },
  { header: 'FRECUENCIA RIEGO (DÍAS)', getValue: (item) => item.irrigationFrequencyDays ?? '' },
  { header: 'TEMP IDEAL (°C)', getValue: (item) => item.idealTemperature ?? '' },
  { header: 'SIEMBRA', getValue: (item) => (item.plantingDate ? formatDate(item.plantingDate) : '') },
];

export function decodeCrop(raw: unknown): Crop {
  const source = assertObject(raw, 'crop');
  const nestedPlot = readOptionalObject(source, 'parcela');
  const id = readOptionalNumber(source, 'idCultivo') ?? readNumber(source, 'id', 0);

  return {
    id,
    name: readString(source, 'nombre'),
    cropType: readString(source, 'tipoCultivo', 'Frutal'),
    variety: readString(source, 'variedad'),
    plotId: readOptionalString(source, 'idParcela') ?? (nestedPlot ? readString(nestedPlot, 'id') : ''),
    plotName: nestedPlot ? readOptionalString(nestedPlot, 'nombre') : undefined,
    plantingDate: readOptionalString(source, 'fechaSiembra'),
    irrigationFrequencyDays: readOptionalNumber(source, 'frecuenciaRiegoDias'),
    idealTemperature: readOptionalNumber(source, 'temperaturaIdeal'),
    requiresShade: readBoolean(source, 'requiereSombra', false),
    notes: readOptionalString(source, 'observaciones'),
    active: readBoolean(source, 'estado', true),
  };
}

function decodeCropList(raw: unknown): Crop[] {
  return assertArray(raw, 'crop list').map(decodeCrop);
}

export function toCropWirePayload(form: CropFormData): Record<string, unknown> {
  return {
    'nombre': form.name.trim(),
    'tipoCultivo': form.cropType,
    'variedad': form.variety.trim(),
    'idParcela': form.plotId,
    'fechaSiembra': form.plantingDate,
    'frecuenciaRiegoDias': form.irrigationFrequencyDays,
    'temperaturaIdeal': form.idealTemperature,
    'requiereSombra': form.requiresShade,
    'observaciones': form.notes.trim(),
  };
}

export const cropService = {
  list(signal?: AbortSignal): Promise<Crop[]> {
    return http.get<Crop[]>(ENDPOINT, decodeCropList, { signal });
  },

  listByStatus(active: boolean, signal?: AbortSignal): Promise<Crop[]> {
    return http.get<Crop[]>(`${ENDPOINT}/estado/${encodePathParam(String(active))}`, decodeCropList, {
      signal,
    });
  },

  create(form: CropFormData): Promise<Crop> {
    return http.post<Crop>(ENDPOINT, toCropWirePayload(form), decodeCrop);
  },

  update(id: number, form: CropFormData): Promise<Crop> {
    return http.put<Crop>(`${ENDPOINT}/${encodePathParam(id)}`, toCropWirePayload(form), decodeCrop);
  },

  deactivate(id: number): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/eliminar`, voidDecoder);
  },

  restore(id: number): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/restaurar`, voidDecoder);
  },

  exportExcel(items: Crop[]): Promise<void> {
    return exportToExcel(ENDPOINT, 'Cultivos_AgroPacayales', items, EXPORT_COLUMNS);
  },

  exportPdf(items: Crop[]): Promise<void> {
    return exportToPdf(
      ENDPOINT,
      'Cultivos_AgroPacayales',
      'Ciclos de Cultivo y Fenología Agronómica',
      items,
      EXPORT_COLUMNS,
    );
  },
};
