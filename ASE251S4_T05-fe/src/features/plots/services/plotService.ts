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
import { encodePathParam, http, voidDecoder } from '../../../shared/utils/http';
import type { Plot, PlotFormData } from '../types/plot.types';

const ENDPOINT = '/parcelas';

const EXPORT_COLUMNS: ExportColumn<Plot>[] = [
  { header: 'CÓDIGO', getValue: (item) => item.id },
  { header: 'NOMBRE DE PARCELA', getValue: (item) => item.name },
  { header: 'UBICACIÓN', getValue: (item) => item.location ?? '' },
  { header: 'ÁREA (HA)', getValue: (item) => item.areaHectares },
  { header: 'TIPO DE SUELO', getValue: (item) => item.soilType },
  { header: 'RESPONSABLE', getValue: (item) => item.supervisor ?? '' },
  { header: 'ESTADO RIEGO', getValue: (item) => item.irrigationStatus },
  { header: 'CULTIVO ACTUAL', getValue: (item) => item.currentCrop ?? '' },
  { header: 'PRODUCCIÓN ESTIMADA', getValue: (item) => item.estimatedProduction ?? '' },
];

export function decodePlot(raw: unknown): Plot {
  const source = assertObject(raw, 'plot');
  const id =
    readOptionalString(source, 'id') ??
    readOptionalString(source, 'idParcela') ??
    readOptionalString(source, '_id') ??
    buildStableId('plot', [readOptionalString(source, 'nombre'), readOptionalString(source, 'ubicacion')]);

  return {
    id,
    name: readString(source, 'nombre'),
    location: readOptionalString(source, 'ubicacion'),
    areaHectares: readNumber(source, 'areaHectareas', 0),
    soilType: readString(source, 'tipoSuelo', 'Franco'),
    supervisor: readOptionalString(source, 'responsable'),
    irrigationStatus: readString(source, 'estadoRiego', 'Pendiente'),
    currentCrop: readOptionalString(source, 'cultivoActual'),
    estimatedProduction: readOptionalString(source, 'produccionEstimada'),
    lastPlantingDate: readOptionalString(source, 'fechaUltimaSiembra'),
    notes: readOptionalString(source, 'observaciones'),
    active: readBoolean(source, 'estado', true),
  };
}

function decodePlotList(raw: unknown): Plot[] {
  return assertArray(raw, 'plot list').map(decodePlot);
}

export function toPlotWirePayload(form: PlotFormData): Record<string, unknown> {
  return {
    'nombre': form.name.trim(),
    'ubicacion': form.location.trim(),
    'areaHectareas': form.areaHectares,
    'tipoSuelo': form.soilType,
    'responsable': form.supervisor.trim(),
    'estadoRiego': form.irrigationStatus,
    'cultivoActual': form.currentCrop.trim(),
    'produccionEstimada': form.estimatedProduction.trim(),
    'observaciones': form.notes.trim(),
  };
}

export const plotService = {
  list(signal?: AbortSignal): Promise<Plot[]> {
    return http.get<Plot[]>(ENDPOINT, decodePlotList, { signal });
  },

  listByStatus(active: boolean, signal?: AbortSignal): Promise<Plot[]> {
    return http.get<Plot[]>(`${ENDPOINT}/estado/${encodePathParam(String(active))}`, decodePlotList, {
      signal,
    });
  },

  create(form: PlotFormData): Promise<Plot> {
    return http.post<Plot>(ENDPOINT, toPlotWirePayload(form), decodePlot);
  },

  update(id: string, form: PlotFormData): Promise<Plot> {
    return http.put<Plot>(`${ENDPOINT}/${encodePathParam(id)}`, toPlotWirePayload(form), decodePlot);
  },

  deactivate(id: string): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/eliminar`, voidDecoder);
  },

  restore(id: string): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/restaurar`, voidDecoder);
  },

  exportExcel(items: Plot[]): Promise<void> {
    return exportToExcel(ENDPOINT, 'Parcelas_AgroPacayales', items, EXPORT_COLUMNS);
  },

  exportPdf(items: Plot[]): Promise<void> {
    return exportToPdf(
      ENDPOINT,
      'Parcelas_AgroPacayales',
      'Catálogo de Parcelas y Sectores Agrícolas',
      items,
      EXPORT_COLUMNS,
    );
  },
};
