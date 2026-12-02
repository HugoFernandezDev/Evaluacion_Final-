import { useCallback, useMemo, useState } from 'react';
import type { FieldRecord } from '../../field-records/types/fieldRecord.types';
import { PHENOLOGICAL_STAGES } from '../constants/phenologicalStages';
import {
  assessCropVigor,
  buildInspectionSummary,
  computeAgeInDays,
  computeDaysUntilHarvest,
  estimateCycleDays,
  findLinkedRecord,
  presetProgressForStage,
  progressFromRecord,
  stageFromProgress,
} from '../utils/cropGrowth';

/** REAL follows the latest field record; MANUAL lets the user explore the stages. */
export type GrowthViewMode = 'REAL' | 'MANUAL';

export interface UseCropGrowthOptions {
  cropName: string;
  plantingDate: string;
  initialStage: number;
  fieldRecords: readonly FieldRecord[];
}

export function useCropGrowth({ cropName, plantingDate, initialStage, fieldRecords }: UseCropGrowthOptions) {
  const [referenceTimestamp] = useState<number>(() => Date.now());
  const [manualProgress, setManualProgress] = useState<number>(() => presetProgressForStage(initialStage));
  const [mode, setMode] = useState<GrowthViewMode>('REAL');

  const linkedRecord = useMemo(() => findLinkedRecord(fieldRecords, cropName), [fieldRecords, cropName]);
  const stageProgress = mode === 'REAL' && linkedRecord ? progressFromRecord(linkedRecord) : manualProgress;
  const currentStage = stageFromProgress(stageProgress);
  const ageInDays = useMemo(
    () => computeAgeInDays(plantingDate, referenceTimestamp),
    [plantingDate, referenceTimestamp],
  );
  const cycleDays = useMemo(() => estimateCycleDays(cropName), [cropName]);
  const vigor = useMemo(() => assessCropVigor(linkedRecord), [linkedRecord]);
  const inspection = useMemo(() => buildInspectionSummary(linkedRecord), [linkedRecord]);

  const setProgress = useCallback((progress: number) => {
    setMode('MANUAL');
    setManualProgress(progress);
  }, []);

  const selectStage = useCallback(
    (stage: number) => setProgress(presetProgressForStage(stage)),
    [setProgress],
  );

  return {
    mode,
    setMode,
    stageProgress,
    currentStage,
    currentStageInfo: PHENOLOGICAL_STAGES[currentStage - 1],
    ageInDays,
    cycleDays,
    daysUntilHarvest: computeDaysUntilHarvest(ageInDays, cycleDays),
    vigor,
    inspection,
    setProgress,
    selectStage,
  };
}
