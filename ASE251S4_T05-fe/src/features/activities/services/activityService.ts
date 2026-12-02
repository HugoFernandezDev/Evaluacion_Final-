import {
  assertArray,
  assertObject,
  buildStableId,
  readBoolean,
  readNumber,
  readOptionalNumber,
  readOptionalString,
  readString,
  readUnknownArray,
} from '../../../shared/utils/decoders';
import { encodePathParam, HttpError, http } from '../../../shared/utils/http';
import type {
  ActivityRequestPayload,
  ActivitySupplyDetail,
  CropActivity,
} from '../types/activity.types';

function decodeActivityDetail(raw: unknown, index: number): ActivitySupplyDetail {
  const source = assertObject(raw, 'activity supply detail');
  const detailId = readOptionalNumber(source, 'idDetalle') ?? readOptionalNumber(source, 'id');
  const supplyId = readString(source, 'idInsumo');

  return {
    id: detailId !== undefined ? `act-detail-${detailId}` : buildStableId('act-detail', [supplyId, index]),
    detailId,
    supplyId,
    supplyName: readOptionalString(source, 'nombreInsumo'),
    quantity: readNumber(source, 'cantidad', 0),
    unitPrice: readNumber(source, 'precioUnitario', 0),
    subtotal: readNumber(source, 'subtotal', 0),
  };
}

export function decodeCropActivity(raw: unknown): CropActivity {
  const source = assertObject(raw, 'crop activity');
  const id = readOptionalNumber(source, 'idActividad') ?? readNumber(source, 'id', 0);
  const detailsRaw = readUnknownArray(source, 'detalles');

  return {
    id,
    cropId: readNumber(source, 'idCultivo', 0),
    cropName: readOptionalString(source, 'nombreCultivo'),
    activityType: readString(source, 'tipoActividad'),
    description: readOptionalString(source, 'descripcion'),
    activityDate: readOptionalString(source, 'fechaActividad'),
    scheduledDate: readOptionalString(source, 'fechaProgramada'),
    completedDate: readOptionalString(source, 'fechaRealizada'),
    totalCost: readNumber(source, 'costoTotal', 0),
    active: readBoolean(source, 'estado', true),
    completed: readBoolean(source, 'completado', false),
    phytosanitaryAlert:
      readBoolean(source, 'alertaFitosanitariaIot', false) ||
      readBoolean(source, 'alertaFitosanitaria', false),
    details: detailsRaw.map((entry, index) => decodeActivityDetail(entry, index)),
  };
}

function decodeActivityList(raw: unknown): CropActivity[] {
  return assertArray(raw, 'crop activity list').map(decodeCropActivity);
}

export function toActivityWirePayload(payload: ActivityRequestPayload): Record<string, unknown> {
  return {
    'idCultivo': payload.cropId,
    'tipoActividad': payload.activityType,
    'descripcion': payload.description?.trim() || undefined,
    'detalles': payload.details.map((detail) => ({
      'idInsumo': detail.supplyId,
      'cantidad': detail.quantity,
    })),
  };
}

function shouldFallbackRoute(error: unknown): boolean {
  return error instanceof HttpError && (error.status === 404 || error.status === 405);
}

export const activityService = {
  async list(signal?: AbortSignal): Promise<CropActivity[]> {
    try {
      return await http.get<CropActivity[]>('/actividades-cultivos', decodeActivityList, { signal });
    } catch (error: unknown) {
      if (!shouldFallbackRoute(error)) throw error;
      return http.get<CropActivity[]>('/actividades', decodeActivityList, { signal });
    }
  },

  async getById(id: number, signal?: AbortSignal): Promise<CropActivity> {
    const encodedId = encodePathParam(id);
    try {
      return await http.get<CropActivity>(`/actividades/${encodedId}`, decodeCropActivity, { signal });
    } catch (error: unknown) {
      if (!shouldFallbackRoute(error)) throw error;
      return http.get<CropActivity>(`/actividades-cultivos/${encodedId}`, decodeCropActivity, {
        signal,
      });
    }
  },

  async create(payload: ActivityRequestPayload): Promise<CropActivity> {
    const wire = toActivityWirePayload(payload);
    try {
      return await http.post<CropActivity>('/actividades', wire, decodeCropActivity);
    } catch (error: unknown) {
      if (!shouldFallbackRoute(error)) throw error;
      return http.post<CropActivity>('/actividades-cultivos', wire, decodeCropActivity);
    }
  },

  async listByOperator(userId: string, signal?: AbortSignal): Promise<CropActivity[]> {
    const encodedUserId = encodePathParam(userId);
    return http.get<CropActivity[]>(
      `/actividades-cultivos/operario/${encodedUserId}`,
      decodeActivityList,
      { signal },
    );
  },

  async complete(activityId: number): Promise<CropActivity> {
    const encodedId = encodePathParam(activityId);
    return http.patch<CropActivity>(
      `/actividades-cultivos/${encodedId}/finalizar`,
      decodeCropActivity,
    );
  },
};
