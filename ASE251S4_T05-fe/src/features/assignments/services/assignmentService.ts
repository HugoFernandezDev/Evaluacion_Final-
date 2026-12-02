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
  AssignmentWorkerDetail,
  WorkerAssignment,
  WorkerAssignmentRequestPayload,
} from '../types/assignment.types';

const ENDPOINT = '/asignaciones';
const ALT_ENDPOINT = '/asignaciones-trabajadores';

function decodeAssignmentDetail(raw: unknown, index: number): AssignmentWorkerDetail {
  const source = assertObject(raw, 'assignment worker detail');
  const detailId = readOptionalNumber(source, 'idDetalle') ?? readOptionalNumber(source, 'id');
  const userId = readString(source, 'idUsuario');
  const laborCost =
    readOptionalNumber(source, 'costoManoObra') ?? readNumber(source, 'subtotal', 0);
  const subtotal = readOptionalNumber(source, 'subtotal') ?? laborCost;

  return {
    id: detailId !== undefined ? `asig-detail-${detailId}` : buildStableId('asig-detail', [userId, index]),
    detailId,
    userId,
    workerName: readOptionalString(source, 'nombreOperario'),
    crewRole: readOptionalString(source, 'rolEnCuadrilla'),
    hourlyCost: readOptionalNumber(source, 'costoHora'),
    laborCost,
    subtotal,
  };
}

export function decodeWorkerAssignment(raw: unknown): WorkerAssignment {
  const source = assertObject(raw, 'worker assignment');
  const id = readOptionalNumber(source, 'idAsignacion') ?? readNumber(source, 'id', 0);
  const detailsRaw = readUnknownArray(source, 'detalles');

  return {
    id,
    activityId: readOptionalNumber(source, 'idActividad'),
    activityType: readOptionalString(source, 'tipoActividad'),
    assignmentDate: readString(source, 'fechaAsignacion'),
    hoursWorked: readNumber(source, 'horasTrabajadas', 0),
    totalLaborCost: readNumber(source, 'costoTotalManoObra', 0),
    supervisor: readOptionalString(source, 'supervisorResponsable'),
    notes: readOptionalString(source, 'observacion'),
    active: readBoolean(source, 'estado', true),
    details: detailsRaw.map((entry, index) => decodeAssignmentDetail(entry, index)),
  };
}

function decodeAssignmentList(raw: unknown): WorkerAssignment[] {
  return assertArray(raw, 'worker assignment list').map(decodeWorkerAssignment);
}

export function toAssignmentWirePayload(
  payload: WorkerAssignmentRequestPayload,
): Record<string, unknown> {
  return {
    'idActividad': payload.activityId,
    'horasTrabajadas': payload.hoursWorked,
    'observacion': payload.notes?.trim() || undefined,
    'detalles': payload.details.map((detail) => ({
      'idUsuario': detail.userId,
      'costoManoObra': detail.laborCost,
    })),
  };
}

function shouldFallbackRoute(error: unknown): boolean {
  return error instanceof HttpError && (error.status === 404 || error.status === 405);
}

export const assignmentService = {
  async list(signal?: AbortSignal): Promise<WorkerAssignment[]> {
    try {
      return await http.get<WorkerAssignment[]>(ENDPOINT, decodeAssignmentList, { signal });
    } catch (error: unknown) {
      if (!shouldFallbackRoute(error)) throw error;
      return http.get<WorkerAssignment[]>(ALT_ENDPOINT, decodeAssignmentList, { signal });
    }
  },

  async getById(id: number, signal?: AbortSignal): Promise<WorkerAssignment> {
    const encodedId = encodePathParam(id);
    try {
      return await http.get<WorkerAssignment>(`${ENDPOINT}/${encodedId}`, decodeWorkerAssignment, {
        signal,
      });
    } catch (error: unknown) {
      if (!shouldFallbackRoute(error)) throw error;
      return http.get<WorkerAssignment>(`${ALT_ENDPOINT}/${encodedId}`, decodeWorkerAssignment, {
        signal,
      });
    }
  },

  async create(payload: WorkerAssignmentRequestPayload): Promise<WorkerAssignment> {
    const wire = toAssignmentWirePayload(payload);
    try {
      return await http.post<WorkerAssignment>(ENDPOINT, wire, decodeWorkerAssignment);
    } catch (error: unknown) {
      if (!shouldFallbackRoute(error)) throw error;
      return http.post<WorkerAssignment>(ALT_ENDPOINT, wire, decodeWorkerAssignment);
    }
  },
};
