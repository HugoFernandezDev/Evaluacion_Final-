import { useCallback } from 'react';
import { useTransactionSubmission } from '../../../shared/hooks/useTransactionSubmission';
import { invalidateData } from '../../../shared/utils/dataInvalidation';
import { harvestService } from '../services/harvestService';
import type { HarvestRequestPayload } from '../types/harvest.types';
import { buildHarvestPayload } from '../utils/harvestCalculations';
import { useHarvestCatalogs } from './useHarvestCatalogs';
import { useHarvestDraft } from './useHarvestDraft';

const SUBMISSION_MESSAGES = {
  success: 'Cosecha registrada correctamente.',
  fallbackError: 'Error al registrar la cosecha.',
};

const createHarvest = (payload: HarvestRequestPayload) => harvestService.create(payload);

const SUBMISSION_OPTIONS = {
  refreshAfterSuccess: async () => {
    await harvestService.list();
    invalidateData('harvests');
  },
};

/** Coordinates the crop catalog, the draft and the submission of a new harvest. */
export function useNewHarvest() {
  const catalogs = useHarvestCatalogs();
  const draft = useHarvestDraft(catalogs.crops);
  const { submit, resetSubmission, createdRecord, submitting, submitError } = useTransactionSubmission(
    createHarvest,
    SUBMISSION_MESSAGES,
    SUBMISSION_OPTIONS,
  );
  const { header, enrichedLines, hasValidationErrors, markSubmitAttempt, resetDraft } = draft;

  const submitHarvest = useCallback(async () => {
    markSubmitAttempt();
    if (hasValidationErrors) return;
    await submit(() => buildHarvestPayload(header, enrichedLines));
  }, [markSubmitAttempt, hasValidationErrors, submit, header, enrichedLines]);

  const resetForm = useCallback(() => {
    resetDraft();
    resetSubmission();
  }, [resetDraft, resetSubmission]);

  return {
    ...catalogs,
    ...draft,
    submitting,
    submitError,
    createdHarvest: createdRecord,
    submitHarvest,
    resetForm,
  };
}
