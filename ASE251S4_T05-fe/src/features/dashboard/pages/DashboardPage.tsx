import React, { useMemo, useState } from 'react';
import { ExternalLink, LayoutDashboard } from 'lucide-react';
import { ANALYTICS_BASE_URL } from '../../../shared/utils/http';
import { SectionState } from '../components/DashboardBlocks';
import { DashboardTabs } from '../components/DashboardTabs';
import { DASHBOARD_TABS } from '../constants/dashboardTabs';
import { FieldOperationsSection } from '../components/FieldOperationsSection';
import { GeneralSection } from '../components/GeneralSection';
import { HarvestSection } from '../components/HarvestSection';
import { InfrastructureOverview } from '../components/InfrastructureOverview';
import { WorkforceSection } from '../components/WorkforceSection';
import { useDashboard, type DashboardSection } from '../hooks/useDashboard';
import { buildGeneralDashboardView } from '../utils/dashboardSelectors';

export interface DashboardPageProps {
  /** Crop growth tracking supplied by the app shell, which is the only layer that knows the crops feature. */
  growthTrackingPanel?: React.ReactNode;
}

const ANALYTICS_DOCS_URL = `${ANALYTICS_BASE_URL.replace(/\/$/, '')}/docs/`;

export const DashboardPage: React.FC<DashboardPageProps> = ({ growthTrackingPanel }) => {
  const [activeSection, setActiveSection] = useState<DashboardSection>('general');
  const {
    sectionLoading,
    sectionErrors,
    generalData,
    fieldOperationsData,
    harvestOperationsData,
    workforceData,
    fieldFilters,
    setFieldFilters,
    resetFieldFilters,
    harvestFilters,
    setHarvestFilters,
    resetHarvestFilters,
    workforceFilters,
    setWorkforceFilters,
    resetWorkforceFilters,
    loadDashboard,
  } = useDashboard();
  const generalView = useMemo(() => buildGeneralDashboardView(generalData), [generalData]);
  const sectionLabel = DASHBOARD_TABS.find((tab) => tab.section === activeSection)?.label ?? '';

  const sectionStateProps = {
    loading: sectionLoading[activeSection],
    error: sectionErrors[activeSection],
    sectionLabel,
    onRetry: () => void loadDashboard(),
  };

  return (
    <div className="content-page">
      <div className="page-header dashboard-header">
        <div className="page-title-group">
          <h1>
            <LayoutDashboard size={28} color="var(--emerald-400)" />
            Centro de Inteligencia Analítica y Costos
            <span className="author-chip">Backend 2 Analítico • Flask + Pandas</span>
          </h1>
          <p className="page-subtitle">
            Monitoreo en tiempo real de indicadores PIT, costos operativos, cosechas, rendimiento y jornales
          </p>
        </div>
        <a href={ANALYTICS_DOCS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          <ExternalLink size={15} /> Swagger Analítico
        </a>
      </div>

      <DashboardTabs activeSection={activeSection} onChange={setActiveSection} />

      <div className="dashboard-stack" role="tabpanel" aria-label={sectionLabel}>
        {activeSection === 'general' && (
          <>
            <SectionState {...sectionStateProps} hasData={generalData !== null}>
              <GeneralSection
                view={generalView}
                monthlyHarvests={harvestOperationsData?.monthlySeries ?? []}
                plotsBySoil={workforceData?.plotsBySoil ?? []}
              />
            </SectionState>
            {growthTrackingPanel}
          </>
        )}
        {activeSection === 'fieldOperations' && (
          <SectionState {...sectionStateProps} hasData={fieldOperationsData !== null}>
            {fieldOperationsData && (
              <FieldOperationsSection
                data={fieldOperationsData}
                filters={fieldFilters}
                loading={sectionLoading.fieldOperations}
                onChangeFilters={setFieldFilters}
                onResetFilters={resetFieldFilters}
              />
            )}
          </SectionState>
        )}
        {activeSection === 'harvests' && (
          <SectionState {...sectionStateProps} hasData={harvestOperationsData !== null}>
            {harvestOperationsData && (
              <HarvestSection
                data={harvestOperationsData}
                filters={harvestFilters}
                loading={sectionLoading.harvests}
                onChangeFilters={setHarvestFilters}
                onResetFilters={resetHarvestFilters}
              />
            )}
          </SectionState>
        )}
        {activeSection === 'workforce' && (
          <SectionState {...sectionStateProps} hasData={workforceData !== null}>
            {workforceData && (
              <WorkforceSection
                data={workforceData}
                filters={workforceFilters}
                loading={sectionLoading.workforce}
                onChangeFilters={setWorkforceFilters}
                onResetFilters={resetWorkforceFilters}
              />
            )}
          </SectionState>
        )}
      </div>

      <InfrastructureOverview />
    </div>
  );
};
