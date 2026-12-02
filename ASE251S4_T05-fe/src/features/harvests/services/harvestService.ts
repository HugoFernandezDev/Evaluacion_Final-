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
import { http } from '../../../shared/utils/http';
import type { Harvest, HarvestDetail, HarvestRequestPayload } from '../types/harvest.types';

const ENDPOINT = '/harvest';

function decodeHarvestDetail(raw: unknown, index: number): HarvestDetail {
  const source = assertObject(raw, 'harvest detail');
  const detailId = readOptionalNumber(source, 'idDetalleHarvest') ?? readOptionalNumber(source, 'id');
  const cropId = readOptionalNumber(source, 'idCultivo');
  const optimalKilos = readNumber(source, 'kilosOptimos', 0);
  const spoilageKilos = readNumber(source, 'kilosMerma', 0);
  const totalKilos = readOptionalNumber(source, 'totalKilos') ?? Number((optimalKilos + spoilageKilos).toFixed(2));
  const spoilagePercentage =
    readOptionalNumber(source, 'porcentajeMerma') ??
    (totalKilos > 0 ? Number(((spoilageKilos / totalKilos) * 100).toFixed(2)) : 0);

  return {
    id: detailId !== undefined ? `detail-${detailId}` : buildStableId('harvest-detail', [cropId, index]),
    detailId,
    cropId,
    optimalKilos,
    spoilageKilos,
    totalKilos,
    spoilagePercentage,
  };
}

export function decodeHarvest(raw: unknown): Harvest {
  const source = assertObject(raw, 'harvest');
  const id = readOptionalNumber(source, 'idHarvest') ?? readNumber(source, 'id', 0);
  const detailsRaw = readUnknownArray(source, 'detalles');

  return {
    id,
    harvestDate: readString(source, 'fechaCosecha'),
    supervisor: readString(source, 'responsable'),
    notes: readOptionalString(source, 'observaciones'),
    active: readBoolean(source, 'estado', true),
    details: detailsRaw.map((entry, index) => decodeHarvestDetail(entry, index)),
  };
}

function decodeHarvestList(raw: unknown): Harvest[] {
  return assertArray(raw, 'harvest list').map(decodeHarvest);
}

export function toHarvestWirePayload(payload: HarvestRequestPayload): Record<string, unknown> {
  return {
    'responsable': payload.supervisor.trim(),
    'fechaCosecha': payload.harvestDate,
    'detalles': payload.details.map((detail) => ({
      'idCultivo': detail.cropId,
      'kilosOptimos': detail.optimalKilos,
      'kilosMerma': detail.spoilageKilos,
    })),
  };
}

export const harvestService = {
  list(signal?: AbortSignal): Promise<Harvest[]> {
    return http.get<Harvest[]>(ENDPOINT, decodeHarvestList, { signal });
  },

  create(payload: HarvestRequestPayload): Promise<Harvest> {
    return http.post<Harvest>(ENDPOINT, toHarvestWirePayload(payload), decodeHarvest);
  },
};
