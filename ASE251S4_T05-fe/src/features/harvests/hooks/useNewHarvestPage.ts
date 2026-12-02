import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNewHarvest } from './useNewHarvest';

export type NewHarvestView = 'loading' | 'catalogError' | 'success' | 'form';

const HARVESTS_ROUTE = '/harvests';

/** Decides which screen of the new-harvest flow is shown and exposes its navigation actions. */
export function useNewHarvestPage() {
  const navigate = useNavigate();
  const harvest = useNewHarvest();
  const { loadingCatalogs, catalogError, createdHarvest, loadCatalogs, submitHarvest } = harvest;

  let view: NewHarvestView = 'form';
  if (loadingCatalogs) view = 'loading';
  else if (catalogError) view = 'catalogError';
  else if (createdHarvest) view = 'success';

  const goToList = useCallback(() => navigate(HARVESTS_ROUTE), [navigate]);
  const retryCatalogs = useCallback(() => void loadCatalogs(), [loadCatalogs]);
  const confirmHarvest = useCallback(() => void submitHarvest(), [submitHarvest]);

  return { ...harvest, view, goToList, retryCatalogs, confirmHarvest };
}
