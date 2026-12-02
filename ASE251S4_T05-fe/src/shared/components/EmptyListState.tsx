import React from 'react';
import { AlertCircle, SearchX } from 'lucide-react';

export interface EmptyListStateProps {
  /** True when the collection has records, even if none match the current filters. */
  hasRecords: boolean;
  hasActiveFilters: boolean;
  emptyMessage: string;
  noMatchesMessage: string;
  onClearFilters: () => void;
  framed?: boolean;
}

const BASE_STYLE: React.CSSProperties = { padding: 48, textAlign: 'center', color: 'var(--text-dim)' };
const FRAMED_STYLE: React.CSSProperties = { ...BASE_STYLE, background: '#fff', borderRadius: 8 };

/** Tells an empty collection apart from a search without matches and offers a way back to the full list. */
export const EmptyListState: React.FC<EmptyListStateProps> = ({
  hasRecords,
  hasActiveFilters,
  emptyMessage,
  noMatchesMessage,
  onClearFilters,
  framed = false,
}) => {
  const isNoMatches = hasRecords && hasActiveFilters;
  const Icon = isNoMatches ? SearchX : AlertCircle;

  return (
    <div role="status" style={framed ? FRAMED_STYLE : BASE_STYLE}>
      <Icon size={36} aria-hidden="true" style={{ margin: '0 auto 12px', opacity: 0.5 }} />
      <p style={{ marginBottom: isNoMatches ? 12 : 0 }}>{isNoMatches ? noMatchesMessage : emptyMessage}</p>
      {isNoMatches && (
        <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
          Limpiar filtros
        </button>
      )}
    </div>
  );
};
