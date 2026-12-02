import React from 'react';
import { CatalogErrorState } from '../../../shared/components/CatalogErrorState';
import { CatalogLoadingState } from '../../../shared/components/CatalogLoadingState';
import { HarvestDetailTable } from '../components/HarvestDetailTable';
import { HarvestHeaderForm } from '../components/HarvestHeaderForm';
import { NewHarvestAlerts } from '../components/NewHarvestAlerts';
import { NewHarvestSuccess } from '../components/NewHarvestSuccess';
import { NewHarvestToolbar } from '../components/NewHarvestToolbar';
import { useNewHarvestPage } from '../hooks/useNewHarvestPage';

export const NewHarvestPage: React.FC = () => {
  const page = useNewHarvestPage();

  if (page.view === 'loading') {
    return <CatalogLoadingState message="Cargando catálogo de cultivos activos..." />;
  }

  if (page.view === 'catalogError') {
    return (
      <CatalogErrorState
        title="No se pudo cargar el catálogo de cultivos"
        message={page.catalogError ?? ''}
        onRetry={page.retryCatalogs}
      />
    );
  }

  if (page.view === 'success' && page.createdHarvest) {
    return (
      <NewHarvestSuccess
        harvest={page.createdHarvest}
        fallbackLineCount={page.lines.length}
        onReset={page.resetForm}
        onGoToList={page.goToList}
      />
    );
  }

  return (
    <div className="content-page transaction-page">
      <NewHarvestToolbar
        submitting={page.submitting}
        onBack={page.goToList}
        onConfirm={page.confirmHarvest}
      />
      <NewHarvestAlerts
        submitError={page.submitError}
        showValidationWarning={page.attemptedSubmit && page.hasValidationErrors}
      />
      <HarvestHeaderForm
        header={page.header}
        setHeaderField={page.setHeaderField}
        errors={page.headerErrors}
        showErrors={page.attemptedSubmit}
        disabled={page.submitting}
      />
      <HarvestDetailTable
        lines={page.enrichedLines}
        availableCrops={page.crops}
        addLine={page.addLine}
        updateLine={page.updateLine}
        removeLine={page.removeLine}
        totalGlobalKilos={page.totalGlobalKilos}
        totalOptimalKilos={page.totalOptimalKilos}
        totalSpoilageKilos={page.totalSpoilageKilos}
        globalSpoilagePercentage={page.globalSpoilagePercentage}
        showErrors={page.attemptedSubmit}
        disabled={page.submitting}
      />
    </div>
  );
};
