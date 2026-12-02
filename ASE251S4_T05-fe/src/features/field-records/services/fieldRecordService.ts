import {
  assertArray,
  assertObject,
  buildStableId,
  readBoolean,
  readOptionalNumber,
  readOptionalString,
  readString,
} from '../../../shared/utils/decoders';
import { encodePathParam, http } from '../../../shared/utils/http';
import type { FieldRecord } from '../types/fieldRecord.types';

const ENDPOINT = '/fichas-campo';

export function decodeFieldRecord(raw: unknown): FieldRecord {
  const source = assertObject(raw, 'field record');
  const recordCode = readOptionalString(source, 'codigoFicha');
  const id =
    readOptionalString(source, 'id') ??
    readOptionalString(source, '_id') ??
    recordCode ??
    buildStableId('field-record', [
      readOptionalString(source, 'nombreCultivo'),
      readOptionalString(source, 'fechaRegistro'),
      readOptionalString(source, 'responsableTecnico'),
    ]);

  return {
    id,
    recordCode: recordCode ?? id,
    cropId: readOptionalNumber(source, 'idCultivo'),
    cropName: readOptionalString(source, 'nombreCultivo'),
    userId: readOptionalString(source, 'idUsuario'),
    technicalSupervisor: readString(source, 'responsableTecnico', 'Ing. Agrónomo'),
    recordDate: readString(source, 'fechaRegistro'),
    phenologicalStage: readString(source, 'etapaFenologica', 'Monitoreo'),
    ambientTemperature: readOptionalNumber(source, 'temperaturaAmb'),
    relativeHumidity: readOptionalNumber(source, 'humedadRelativa'),
    weatherCondition: readOptionalString(source, 'condicionClima'),
    cropStatus: readOptionalString(source, 'estadoCultivo'),
    needsIrrigation: readBoolean(source, 'necesitaRiego', false),
    needsFumigation: readBoolean(source, 'necesitaFumigacion', false),
    diagnosis: readOptionalString(source, 'diagnostico'),
    actionTaken: readOptionalString(source, 'accionTomada'),
    pendingAction: readOptionalString(source, 'accionPendiente'),
    notes: readOptionalString(source, 'observaciones'),
    active: readBoolean(source, 'estado', true),
  };
}

function decodeFieldRecordList(raw: unknown): FieldRecord[] {
  return assertArray(raw, 'field record list').map(decodeFieldRecord);
}

export const fieldRecordService = {
  list(signal?: AbortSignal): Promise<FieldRecord[]> {
    return http.get<FieldRecord[]>(ENDPOINT, decodeFieldRecordList, { signal });
  },

  getById(id: string, signal?: AbortSignal): Promise<FieldRecord> {
    return http.get<FieldRecord>(`${ENDPOINT}/${encodePathParam(id)}`, decodeFieldRecord, { signal });
  },
};
