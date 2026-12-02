import { toLocalIsoDate } from '../../../shared/utils/formatters';
import { roundAmount } from '../../../shared/utils/transactionForm';
import type { Crop } from '../../crops/types/crop.types';
import type {
  EnrichedHarvestLine,
  HarvestHeaderErrors,
  HarvestHeaderState,
  HarvestLineState,
  HarvestRequestPayload,
} from '../types/harvest.types';

/** Spoilage above this share of the total weight is rejected, matching the backend rule. */
export const MAX_SPOILAGE_PERCENT = 20;
export const DEFAULT_OPTIMAL_KILOS = 100;
export const DEFAULT_SPOILAGE_KILOS = 5;
export const MIN_SUPERVISOR_LENGTH = 3;

const PERCENT_SCALE = 100;

export interface HarvestTotals {
  totalGlobalKilos: number;
  totalOptimalKilos: number;
  totalSpoilageKilos: number;
  globalSpoilagePercentage: number;
}

function toNumericKilos(value: number | ''): number {
  return typeof value === 'number' ? value : 0;
}

export function computeSpoilagePercentage(spoilageKilos: number, totalKilos: number): number {
  return totalKilos > 0 ? roundAmount((spoilageKilos / totalKilos) * PERCENT_SCALE) : 0;
}

export function getTodayIsoDate(): string {
  return toLocalIsoDate();
}

export function validateHarvestLine(line: HarvestLineState, totalKilos: number, spoilagePercentage: number): string | undefined {
  if (typeof line.optimalKilos !== 'number' || line.optimalKilos < 0) {
    return 'Los kilos óptimos deben ser mayor o igual a 0.';
  }
  if (typeof line.spoilageKilos !== 'number' || line.spoilageKilos < 0) {
    return 'Los kilos merma deben ser mayor o igual a 0.';
  }
  if (totalKilos <= 0) {
    return 'La suma de kilos óptimos y merma debe ser mayor a 0 kg.';
  }
  if (spoilagePercentage > MAX_SPOILAGE_PERCENT) {
    return `La merma (${spoilagePercentage}%) excede el límite permitido del ${MAX_SPOILAGE_PERCENT}%.`;
  }
  return undefined;
}

export function enrichHarvestLine(line: HarvestLineState, crop: Crop | undefined): EnrichedHarvestLine {
  const numericOptimalKilos = toNumericKilos(line.optimalKilos);
  const numericSpoilageKilos = toNumericKilos(line.spoilageKilos);
  const totalKilos = roundAmount(numericOptimalKilos + numericSpoilageKilos);
  const spoilagePercentage = computeSpoilagePercentage(numericSpoilageKilos, totalKilos);
  return {
    cropId: line.cropId,
    cropName: crop?.name ?? 'Cultivo no encontrado',
    variety: crop?.variety || 'Sin variedad',
    plotLabel: crop?.plotName || crop?.plotId || '-',
    optimalKilos: line.optimalKilos,
    spoilageKilos: line.spoilageKilos,
    numericOptimalKilos,
    numericSpoilageKilos,
    totalKilos,
    spoilagePercentage,
    error: validateHarvestLine(line, totalKilos, spoilagePercentage),
  };
}

export function summarizeHarvestLines(lines: EnrichedHarvestLine[]): HarvestTotals {
  const totalGlobalKilos = roundAmount(lines.reduce((acc, line) => acc + line.totalKilos, 0));
  const totalOptimalKilos = roundAmount(lines.reduce((acc, line) => acc + line.numericOptimalKilos, 0));
  const totalSpoilageKilos = roundAmount(lines.reduce((acc, line) => acc + line.numericSpoilageKilos, 0));
  return {
    totalGlobalKilos,
    totalOptimalKilos,
    totalSpoilageKilos,
    globalSpoilagePercentage: computeSpoilagePercentage(totalSpoilageKilos, totalGlobalKilos),
  };
}

export function validateHarvestHeader(header: HarvestHeaderState, todayIso: string): HarvestHeaderErrors {
  const errors: HarvestHeaderErrors = {};
  if (!header.harvestDate) {
    errors.harvestDate = 'La fecha de cosecha es obligatoria.';
  } else if (header.harvestDate > todayIso) {
    errors.harvestDate = 'La fecha de cosecha no puede ser una fecha futura.';
  }
  const supervisor = header.supervisor.trim();
  if (!supervisor) {
    errors.supervisor = 'El responsable de la cosecha es obligatorio.';
  } else if (supervisor.length < MIN_SUPERVISOR_LENGTH) {
    errors.supervisor = `El nombre del responsable debe tener al menos ${MIN_SUPERVISOR_LENGTH} caracteres.`;
  }
  return errors;
}


export function buildHarvestPayload(header: HarvestHeaderState, lines: EnrichedHarvestLine[]): HarvestRequestPayload {
  return {
    supervisor: header.supervisor.trim(),
    harvestDate: header.harvestDate,
    details: lines.map((line) => ({
      cropId: line.cropId,
      optimalKilos: line.numericOptimalKilos,
      spoilageKilos: line.numericSpoilageKilos,
    })),
  };
}
