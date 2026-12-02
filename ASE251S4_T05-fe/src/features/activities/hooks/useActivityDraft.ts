import { useCallback, useMemo, useState } from 'react';
import { hasTransactionErrors, sumSubtotals } from '../../../shared/utils/transactionForm';
import type { Supply } from '../../supplies/types/supply.types';
import type {
  ActivityHeaderErrors,
  ActivityHeaderState,
  ActivityLineState,
  EnrichedActivityLine,
} from '../types/activity.types';
import { enrichActivityLine, validateActivityHeader } from '../utils/activityCalculations';

const EMPTY_HEADER: ActivityHeaderState = { cropId: '', activityType: '', description: '' };
const INITIAL_SUPPLY_QUANTITY = 1;

/** Editable header and supply lines of a new activity, with their totals and validation. */
export function useActivityDraft(supplies: Supply[]) {
  const [header, setHeader] = useState<ActivityHeaderState>(EMPTY_HEADER);
  const [lines, setLines] = useState<ActivityLineState[]>([]);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const setHeaderField = useCallback(
    <K extends keyof ActivityHeaderState>(field: K, value: ActivityHeaderState[K]) => {
      setHeader((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const addLine = useCallback((supplyId: string) => {
    if (!supplyId) return;
    setLines((prev) => {
      if (prev.some((line) => line.supplyId === supplyId)) return prev;
      return [...prev, { supplyId, quantity: INITIAL_SUPPLY_QUANTITY }];
    });
  }, []);

  const updateQuantity = useCallback((supplyId: string, quantity: number | '') => {
    setLines((prev) => prev.map((line) => (line.supplyId === supplyId ? { ...line, quantity } : line)));
  }, []);

  const removeLine = useCallback((supplyId: string) => {
    setLines((prev) => prev.filter((line) => line.supplyId !== supplyId));
  }, []);

  const supplyMap = useMemo(() => new Map(supplies.map((supply) => [supply.id, supply])), [supplies]);
  const enrichedLines = useMemo<EnrichedActivityLine[]>(
    () => lines.map((line) => enrichActivityLine(line, supplyMap.get(line.supplyId))),
    [lines, supplyMap],
  );
  const totalCost = useMemo(() => sumSubtotals(enrichedLines), [enrichedLines]);
  const headerErrors = useMemo<ActivityHeaderErrors>(() => validateActivityHeader(header), [header]);
  const hasValidationErrors = useMemo(
    () => hasTransactionErrors(headerErrors, enrichedLines),
    [headerErrors, enrichedLines],
  );

  const markSubmitAttempt = useCallback(() => setAttemptedSubmit(true), []);
  const resetDraft = useCallback(() => {
    setHeader(EMPTY_HEADER);
    setLines([]);
    setAttemptedSubmit(false);
  }, []);

  return {
    header,
    setHeaderField,
    lines,
    enrichedLines,
    addLine,
    updateQuantity,
    removeLine,
    totalCost,
    headerErrors,
    attemptedSubmit,
    hasValidationErrors,
    markSubmitAttempt,
    resetDraft,
  };
}
