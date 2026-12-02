import { formatDate, parseLocalDate } from '../../../shared/utils/formatters';
import type { FieldRecord } from '../../field-records/types/fieldRecord.types';
import {
  STAGE_PROGRESS_PRESETS,
  STAGE_PROGRESS_UPPER_BOUNDS,
  TOTAL_PHENOLOGICAL_STAGES,
} from '../constants/phenologicalStages';

export type CropSpecies = 'AVOCADO' | 'BLUEBERRY' | 'ASPARAGUS' | 'GRAPE' | 'GENERIC';

export interface CropVigor {
  percent: number;
  label: string;
  color: string;
}

export interface InspectionSummary {
  temperature: string | null;
  weather: string;
  needsIrrigation: boolean;
  needsFumigation: boolean;
  diagnosis: string;
  recordCode: string;
  supervisor: string;
  evaluationDate: string;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const TEMPERATURE_DECIMALS = 1;

/** Typical days from planting to harvest; used only to estimate the harvest horizon. */
const CYCLE_DAYS_BY_SPECIES: Record<CropSpecies, number> = {
  AVOCADO: 240,
  BLUEBERRY: 150,
  ASPARAGUS: 120,
  GRAPE: 160,
  GENERIC: 140,
};

const SPECIES_KEYWORDS: ReadonlyArray<[CropSpecies, readonly string[]]> = [
  ['AVOCADO', ['palta', 'aguacate']],
  ['BLUEBERRY', ['arándano', 'blueberry', 'biloxi']],
  ['ASPARAGUS', ['espárrago', 'asparag']],
  ['GRAPE', ['uva', 'vid']],
];

/** Field staff write the stage as free text, so it is mapped to a representative progress. */
const STAGE_KEYWORD_PROGRESS: ReadonlyArray<[readonly string[], number]> = [
  [['semilla', 'siembra', 'germin'], 12],
  [['plántula', 'desarrollo', 'brote'], 32],
  [['floración', 'crecimiento', 'vegetativ'], 65],
  [['madurez', 'cosecha', 'fructific'], 92],
];
const DEFAULT_RECORD_PROGRESS = 55;

const VIGOR_BY_STATUS: ReadonlyArray<[readonly string[], CropVigor]> = [
  [['excelente', 'optimo', 'óptimo'], { percent: 96, label: 'Excelente / Óptimo', color: '#10B981' }],
  [['bueno'], { percent: 85, label: 'Buen Desarrollo', color: '#059669' }],
  [['regular', 'alerta'], { percent: 65, label: 'Bajo Monitoreo', color: '#d97706' }],
  [['crítico', 'critico', 'malo'], { percent: 40, label: 'Atención Prioritaria', color: '#e11d48' }],
];
const UNEVALUATED_VIGOR: CropVigor = { percent: 82, label: 'En Evaluación', color: '#10B981' };
const DEFAULT_VIGOR: CropVigor = { percent: 80, label: 'Follaje Favorable', color: '#10B981' };

function includesAny(text: string, keywords: readonly string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

export function detectCropSpecies(cropName: string): CropSpecies {
  const normalized = cropName.toLowerCase();
  const match = SPECIES_KEYWORDS.find(([, keywords]) => includesAny(normalized, keywords));
  return match ? match[0] : 'GENERIC';
}

export function estimateCycleDays(cropName: string): number {
  return CYCLE_DAYS_BY_SPECIES[detectCropSpecies(cropName)];
}

/** Picks the field record of this crop, falling back to the latest record when none matches. */
export function findLinkedRecord(records: readonly FieldRecord[], cropName: string): FieldRecord | null {
  if (records.length === 0) return null;
  const normalizedCrop = cropName.toLowerCase();
  return records.find((record) => (record.cropName ?? '').toLowerCase().includes(normalizedCrop)) ?? records[0];
}

export function progressFromRecord(record: FieldRecord): number {
  const stage = record.phenologicalStage.toLowerCase();
  const match = STAGE_KEYWORD_PROGRESS.find(([keywords]) => includesAny(stage, keywords));
  return match ? match[1] : DEFAULT_RECORD_PROGRESS;
}

export function stageFromProgress(progress: number): number {
  const index = STAGE_PROGRESS_UPPER_BOUNDS.findIndex((upperBound) => progress <= upperBound);
  return index === -1 ? TOTAL_PHENOLOGICAL_STAGES : index + 1;
}

export function presetProgressForStage(stage: number): number {
  return STAGE_PROGRESS_PRESETS[stage] ?? STAGE_PROGRESS_PRESETS[TOTAL_PHENOLOGICAL_STAGES];
}

export function computeAgeInDays(plantingDate: string, referenceTimestamp: number): number {
  if (!plantingDate) return 0;
  const planted = parseLocalDate(plantingDate);
  if (Number.isNaN(planted.getTime())) return 0;
  return Math.max(0, Math.ceil((referenceTimestamp - planted.getTime()) / MS_PER_DAY));
}

export function computeDaysUntilHarvest(ageInDays: number, cycleDays: number): number {
  return ageInDays <= 0 ? cycleDays : Math.max(0, cycleDays - ageInDays);
}

export function assessCropVigor(record: FieldRecord | null): CropVigor {
  if (!record) return UNEVALUATED_VIGOR;
  const status = (record.cropStatus ?? '').toLowerCase();
  const match = VIGOR_BY_STATUS.find(([keywords]) => includesAny(status, keywords));
  return match ? match[1] : DEFAULT_VIGOR;
}

export function buildInspectionSummary(record: FieldRecord | null): InspectionSummary {
  return {
    temperature:
      record?.ambientTemperature !== undefined
        ? `${record.ambientTemperature.toFixed(TEMPERATURE_DECIMALS)}°C`
        : null,
    weather: record?.weatherCondition || 'Soleado en fundo',
    needsIrrigation: Boolean(record?.needsIrrigation),
    needsFumigation: Boolean(record?.needsFumigation),
    diagnosis:
      record?.diagnosis ||
      'Monitoreo técnico de rutina: Lote con desarrollo vegetativo uniforme y sin presencia crítica de plagas.',
    recordCode: record?.recordCode || 'F-CAMPO-EVAL',
    supervisor: record?.technicalSupervisor || 'Ing. Agrónomo Residente',
    evaluationDate: record?.recordDate ? formatDate(record.recordDate) : 'Reciente',
  };
}
