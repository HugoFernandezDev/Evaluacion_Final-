import { useCallback, useMemo, useState } from 'react';
import { hasTransactionErrors } from '../../../shared/utils/transactionForm';
import type { Crop } from '../../crops/types/crop.types';
import type {
  EnrichedHarvestLine,
  HarvestHeaderErrors,
  HarvestHeaderState,
  HarvestLineState,
} from '../types/harvest.types';
import {
  DEFAULT_OPTIMAL_KILOS,
  DEFAULT_SPOILAGE_KILOS,
  enrichHarvestLine,
  getTodayIsoDate,
  summarizeHarvestLines,
  validateHarvestHeader,
} from '../utils/harvestCalculations';

/** Editable header and crop lines of a new harvest, with their totals and validation. */
export function useHarvestDraft(crops: Crop[]) {
  const [todayIso] = useState<string>(() => getTodayIsoDate());
  const [header, setHeader] = useState<HarvestHeaderState>(() => ({ harvestDate: todayIso, supervisor: '' }));
  const [lines, setLines] = useState<HarvestLineState[]>([]);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const setHeaderField = useCallback(
    <K extends keyof HarvestHeaderState>(field: K, value: HarvestHeaderState[K]) => {
      setHeader((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const addLine = useCallback((cropId: number) => {
    if (!cropId) return;
    setLines((prev) => {
      if (prev.some((line) => line.cropId === cropId)) return prev;
      return [...prev, { cropId, optimalKilos: DEFAULT_OPTIMAL_KILOS, spoilageKilos: DEFAULT_SPOILAGE_KILOS }];
    });
  }, []);

  const updateLine = useCallback(
    (cropId: number, field: 'optimalKilos' | 'spoilageKilos', value: number | '') => {
      setLines((prev) => prev.map((line) => (line.cropId === cropId ? { ...line, [field]: value } : line)));
    },
    [],
  );

  const removeLine = useCallback((cropId: number) => {
    setLines((prev) => prev.filter((line) => line.cropId !== cropId));
  }, []);

  const cropMap = useMemo(() => new Map(crops.map((crop) => [crop.id, crop])), [crops]);
  const enrichedLines = useMemo<EnrichedHarvestLine[]>(
    () => lines.map((line) => enrichHarvestLine(line, cropMap.get(line.cropId))),
    [lines, cropMap],
  );
  const totals = useMemo(() => summarizeHarvestLines(enrichedLines), [enrichedLines]);
  const headerErrors = useMemo<HarvestHeaderErrors>(
    () => validateHarvestHeader(header, todayIso),
    [header, todayIso],
  );
  const hasValidationErrors = useMemo(
    () => hasTransactionErrors(headerErrors, enrichedLines),
    [headerErrors, enrichedLines],
  );

  const markSubmitAttempt = useCallback(() => setAttemptedSubmit(true), []);
  const resetDraft = useCallback(() => {
    setHeader({ harvestDate: todayIso, supervisor: '' });
    setLines([]);
    setAttemptedSubmit(false);
  }, [todayIso]);

  return {
    header,
    setHeaderField,
    lines,
    enrichedLines,
    addLine,
    updateLine,
    removeLine,
    ...totals,
    headerErrors,
    attemptedSubmit,
    hasValidationErrors,
    markSubmitAttempt,
    resetDraft,
  };
}
