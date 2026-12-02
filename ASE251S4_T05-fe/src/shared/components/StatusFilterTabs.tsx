import React from 'react';
import { STATUS_FILTER_OPTIONS } from '../constants/statusFilters';
import type { StatusFilter } from '../constants/statusFilters';

export interface StatusFilterTabsProps {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
  counts: Record<StatusFilter, number>;
  labels: Record<StatusFilter, string>;
  containerClassName?: string;
  tabClassName?: string;
}

export const StatusFilterTabs: React.FC<StatusFilterTabsProps> = ({
  value,
  onChange,
  counts,
  labels,
  containerClassName = 'status-tabs',
  tabClassName = 'status-tab',
}) => (
  <div className={containerClassName} role="group" aria-label="Filtrar por estado">
    {STATUS_FILTER_OPTIONS.map((option) => (
      <button
        key={option}
        type="button"
        className={`${tabClassName} ${value === option ? 'active' : ''}`}
        aria-pressed={value === option}
        onClick={() => onChange(option)}
      >
        {labels[option]} ({counts[option]})
      </button>
    ))}
  </div>
);
