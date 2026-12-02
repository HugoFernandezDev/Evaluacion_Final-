import { DEFAULT_USER_ROLE } from '../../../shared/constants/roles';
import { roundAmount } from '../../../shared/utils/transactionForm';
import type { User } from '../../users/types/user.types';
import type {
  AssignmentHeaderErrors,
  AssignmentHeaderState,
  AssignmentLineState,
  EnrichedAssignmentLine,
  WorkerAssignmentRequestPayload,
} from '../types/assignment.types';

export const MIN_LABOR_COST = 0.01;
export const MAX_LABOR_COST = 5000;
export const DEFAULT_LABOR_COST = 60;
export const MAX_CREW_SIZE = 30;
export const MIN_WORKED_HOURS = 0.1;
export const MAX_WORKED_HOURS = 24;
export const DEFAULT_WORKED_HOURS = 8;
export const MAX_ASSIGNMENT_NOTES_LENGTH = 250;

export function validateLaborCost(laborCost: number): string | undefined {
  if (!Number.isFinite(laborCost) || laborCost < MIN_LABOR_COST) {
    return 'El costo de mano de obra debe ser al menos S/. 0.01.';
  }
  if (laborCost > MAX_LABOR_COST) {
    return 'El costo no puede superar S/. 5,000.00 por jornada.';
  }
  return undefined;
}

export function enrichAssignmentLine(line: AssignmentLineState, user: User | undefined): EnrichedAssignmentLine {
  const numericCost = line.laborCost === '' ? Number.NaN : line.laborCost;
  return {
    userId: line.userId,
    fullName: user ? `${user.firstName} ${user.lastName}`.trim() : 'Usuario no encontrado',
    role: user?.role ?? DEFAULT_USER_ROLE,
    phone: user?.phone ?? '-',
    laborCost: line.laborCost,
    subtotal: Number.isFinite(numericCost) ? roundAmount(numericCost) : 0,
    error:
      line.laborCost === ''
        ? 'Ingrese el costo de mano de obra.'
        : validateLaborCost(numericCost),
  };
}

export function validateAssignmentHeader(header: AssignmentHeaderState): AssignmentHeaderErrors {
  const errors: AssignmentHeaderErrors = {};
  if (!header.activityId) {
    errors.activityId = 'Debe seleccionar una actividad activa.';
  }
  const hours = Number(header.hoursWorked);
  if (header.hoursWorked === '' || !Number.isFinite(hours) || hours < MIN_WORKED_HOURS || hours > MAX_WORKED_HOURS) {
    errors.hoursWorked = `Las horas deben estar entre ${MIN_WORKED_HOURS} y ${MAX_WORKED_HOURS} horas por jornal.`;
  }
  if (header.notes.length > MAX_ASSIGNMENT_NOTES_LENGTH) {
    errors.notes = `La observación no puede superar los ${MAX_ASSIGNMENT_NOTES_LENGTH} caracteres.`;
  }
  return errors;
}

export function buildAssignmentPayload(
  header: AssignmentHeaderState,
  lines: AssignmentLineState[],
): WorkerAssignmentRequestPayload {
  return {
    activityId: Number(header.activityId),
    hoursWorked: Number(header.hoursWorked),
    notes: header.notes.trim() || undefined,
    details: lines.map((line) => ({
      userId: line.userId,
      laborCost: Number(line.laborCost),
    })),
  };
}
