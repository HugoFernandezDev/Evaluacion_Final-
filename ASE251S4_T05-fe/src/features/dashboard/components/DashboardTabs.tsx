import React from 'react';
import { DASHBOARD_TABS } from '../constants/dashboardTabs';
import type { DashboardSection } from '../hooks/useDashboard';

export interface DashboardTabsProps {
  activeSection: DashboardSection;
  onChange: (section: DashboardSection) => void;
}

export const DashboardTabs: React.FC<DashboardTabsProps> = ({ activeSection, onChange }) => (
  <div className="table-controls dashboard-tabs-bar">
    <div className="estado-tabs dashboard-tabs" role="tablist" aria-label="Secciones del dashboard">
      {DASHBOARD_TABS.map((tab) => (
        <button
          key={tab.section}
          type="button"
          role="tab"
          aria-selected={activeSection === tab.section}
          className={`tab-btn ${activeSection === tab.section ? 'active' : ''}`}
          onClick={() => onChange(tab.section)}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  </div>
);
