import { useCallback } from 'react';
import { useTransactionSubmission } from '../../../shared/hooks/useTransactionSubmission';
import { invalidateData } from '../../../shared/utils/dataInvalidation';
import { assignmentService } from '../services/assignmentService';
import type { WorkerAssignmentRequestPayload } from '../types/assignment.types';
import { buildAssignmentPayload } from '../utils/assignmentCalculations';
import { useAssignmentCatalogs } from './useAssignmentCatalogs';
import { useAssignmentDraft } from './useAssignmentDraft';

const SUBMISSION_MESSAGES = {
  success: 'Asignación registrada correctamente.',
  fallbackError: 'Error al registrar la asignación de cuadrilla.',
};

const createAssignment = (payload: WorkerAssignmentRequestPayload) => assignmentService.create(payload);

const SUBMISSION_OPTIONS = {
  refreshAfterSuccess: async () => {
    await assignmentService.list();
    invalidateData('assignments');
  },
};

/** Coordinates the catalogs, the crew draft and the submission of a new worker assignment. */
export function useNewAssignment() {
  const catalogs = useAssignmentCatalogs();
  const draft = useAssignmentDraft(catalogs.users);
  const { submit, resetSubmission, createdRecord, submitting, submitError } = useTransactionSubmission(
    createAssignment,
    SUBMISSION_MESSAGES,
    SUBMISSION_OPTIONS,
  );
  const { header, lines, hasValidationErrors, markSubmitAttempt, resetDraft } = draft;

  const submitAssignment = useCallback(async () => {
    markSubmitAttempt();
    if (hasValidationErrors) return;
    await submit(() => buildAssignmentPayload(header, lines));
  }, [markSubmitAttempt, hasValidationErrors, submit, header, lines]);

  const resetForm = useCallback(() => {
    resetDraft();
    resetSubmission();
  }, [resetDraft, resetSubmission]);

  return {
    ...catalogs,
    ...draft,
    submitting,
    submitError,
    createdAssignment: createdRecord,
    submitAssignment,
    resetForm,
  };
}
