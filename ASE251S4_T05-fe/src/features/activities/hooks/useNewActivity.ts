import { useCallback } from 'react';
import { useTransactionSubmission } from '../../../shared/hooks/useTransactionSubmission';
import { invalidateData } from '../../../shared/utils/dataInvalidation';
import { activityService } from '../services/activityService';
import type { ActivityRequestPayload } from '../types/activity.types';
import { buildActivityPayload } from '../utils/activityCalculations';
import { useActivityCatalogs } from './useActivityCatalogs';
import { useActivityDraft } from './useActivityDraft';

const SUBMISSION_MESSAGES = {
  success: 'Labor registrada correctamente.',
  fallbackError: 'Error al registrar labor de campo.',
};

const createActivity = (payload: ActivityRequestPayload) => activityService.create(payload);

const SUBMISSION_OPTIONS = {
  refreshAfterSuccess: async () => {
    await activityService.list();
    invalidateData('activities');
  },
};

/** Coordinates the catalogs, the draft and the submission of a new field activity. */
export function useNewActivity() {
  const catalogs = useActivityCatalogs();
  const draft = useActivityDraft(catalogs.supplies);
  const { submit, resetSubmission, createdRecord, submitting, submitError } = useTransactionSubmission(
    createActivity,
    SUBMISSION_MESSAGES,
    SUBMISSION_OPTIONS,
  );
  const { header, lines, hasValidationErrors, markSubmitAttempt, resetDraft } = draft;

  const submitActivity = useCallback(async () => {
    markSubmitAttempt();
    if (hasValidationErrors) return;
    await submit(() => buildActivityPayload(header, lines));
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
    createdActivity: createdRecord,
    submitActivity,
    resetForm,
  };
}
