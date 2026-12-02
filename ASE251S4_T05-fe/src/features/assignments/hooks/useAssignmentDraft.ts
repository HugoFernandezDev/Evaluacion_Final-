import { useCallback, useMemo, useState } from 'react';
import { hasTransactionErrors, sumSubtotals } from '../../../shared/utils/transactionForm';
import type { User } from '../../users/types/user.types';
import type {
  AssignmentHeaderErrors,
  AssignmentHeaderState,
  AssignmentLineState,
  EnrichedAssignmentLine,
} from '../types/assignment.types';
import {
  DEFAULT_LABOR_COST,
  DEFAULT_WORKED_HOURS,
  enrichAssignmentLine,
  MAX_CREW_SIZE,
  validateAssignmentHeader,
} from '../utils/assignmentCalculations';

const EMPTY_HEADER: AssignmentHeaderState = { activityId: '', hoursWorked: DEFAULT_WORKED_HOURS, notes: '' };

/** Editable header and crew lines of a new assignment, with their totals and validation. */
export function useAssignmentDraft(users: User[]) {
  const [header, setHeader] = useState<AssignmentHeaderState>(EMPTY_HEADER);
  const [lines, setLines] = useState<AssignmentLineState[]>([]);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);

  const setHeaderField = useCallback(
    <K extends keyof AssignmentHeaderState>(field: K, value: AssignmentHeaderState[K]) => {
      setHeader((prev) => ({ ...prev, [field]: value }));
    },
    [],
  );

  const addLine = useCallback((userId: string) => {
    if (!userId) return;
    setLines((prev) => {
      if (prev.some((line) => line.userId === userId) || prev.length >= MAX_CREW_SIZE) return prev;
      return [...prev, { userId, laborCost: DEFAULT_LABOR_COST }];
    });
  }, []);

  const updateLaborCost = useCallback((userId: string, laborCost: number | '') => {
    setLines((prev) => prev.map((line) => (line.userId === userId ? { ...line, laborCost } : line)));
  }, []);

  const removeLine = useCallback((userId: string) => {
    setLines((prev) => prev.filter((line) => line.userId !== userId));
  }, []);

  const userMap = useMemo(() => new Map(users.map((user) => [user.id, user])), [users]);
  const enrichedLines = useMemo<EnrichedAssignmentLine[]>(
    () => lines.map((line) => enrichAssignmentLine(line, userMap.get(line.userId))),
    [lines, userMap],
  );
  const totalLaborCost = useMemo(() => sumSubtotals(enrichedLines), [enrichedLines]);
  const headerErrors = useMemo<AssignmentHeaderErrors>(() => validateAssignmentHeader(header), [header]);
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
    updateLaborCost,
    removeLine,
    totalLaborCost,
    headerErrors,
    attemptedSubmit,
    hasValidationErrors,
    markSubmitAttempt,
    resetDraft,
  };
}
