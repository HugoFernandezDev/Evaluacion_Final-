import React from 'react';
import { Edit2, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { formatNumber } from '../../../shared/utils/formatters';
import type { Plot } from '../types/plot.types';

export interface PlotTableProps {
  items: Plot[];
  totalCatalogCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onEdit: (plot: Plot) => void;
  onDelete: (plot: Plot) => void;
  onRestore: (plot: Plot) => void;
  onViewDetails?: (plot: Plot) => void;
  loading: boolean;
  loadError?: string | null;
}

function renderIrrigationBadge(status: string): React.ReactNode {
  switch (status) {
    case 'Completo':
      return <span className="badge badge-success">Riego Completo</span>;
    case 'En Proceso':
      return <span className="badge badge-warning">En Proceso</span>;
    default:
      return <span className="badge badge-danger">Pendiente</span>;
  }
}

export const PlotTable: React.FC<PlotTableProps> = ({
  items,
  totalCatalogCount,
  hasActiveFilters,
  onClearFilters,
  onEdit,
  onDelete,
  onRestore,
  onViewDetails,
  loading,
  loadError = null,
}) => {
  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
        <div className="status-dot" style={{ margin: '0 auto 12px', width: 12, height: 12 }} />
        Cargando parcelas de cultivo...
      </div>
    );
  }

  if (loadError) {
    return null;
  }

  if (items.length === 0) {
    return (
      <EmptyListState
        hasRecords={totalCatalogCount > 0}
        hasActiveFilters={hasActiveFilters}
        emptyMessage="Aún no existen parcelas registradas."
        noMatchesMessage="No se encontraron parcelas con los criterios seleccionados."
        onClearFilters={onClearFilters}
      />
    );
  }

  return (
    <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
      <table className="data-table" id="plots-table">
        <thead>
          <tr>
            <th>Código / ID</th>
            <th>Nombre y Ubicación</th>
            <th>Superficie</th>
            <th>Tipo Suelo</th>
            <th>Cultivo Actual</th>
            <th>Riego</th>
            <th>Responsable</th>
            <th>Estado</th>
            <th style={{ textAlign: 'right' }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="code-pill">{item.id}</span>
              </td>
              <td>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                {item.location && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>{item.location}</div>
                )}
              </td>
              <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                {formatNumber(item.areaHectares, 2)} ha
              </td>
              <td>
                <span className="badge badge-info">{item.soilType}</span>
              </td>
              <td>
                {item.currentCrop ? (
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                    {item.currentCrop}
                  </span>
                ) : (
                  <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>En barbecho</span>
                )}
              </td>
              <td>{renderIrrigationBadge(item.irrigationStatus)}</td>
              <td style={{ color: 'var(--text-secondary)' }}>
                {item.supervisor || 'Sin asignar'}
              </td>
              <td>
                {item.active ? (
                  <span className="badge badge-success">Activo</span>
                ) : (
                  <span className="badge badge-danger">Inactivo</span>
                )}
              </td>
              <td style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                  {onViewDetails && (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onViewDetails(item)}
                      title="Ver detalles completos de la parcela"
                      aria-label={`Ver detalles de ${item.name}`}
                      style={{ color: '#0284c7' }}
                    >
                      <Eye size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => onEdit(item)}
                    title="Editar parcela"
                    aria-label={`Editar ${item.name}`}
                  >
                    <Edit2 size={16} color="var(--emerald-400)" />
                  </button>
                  {item.active ? (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onDelete(item)}
                      title="Desactivar parcela"
                      aria-label={`Desactivar ${item.name}`}
                    >
                      <Trash2 size={16} color="var(--accent-rose)" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onRestore(item)}
                      title="Restaurar parcela"
                      aria-label={`Restaurar ${item.name}`}
                    >
                      <RotateCcw size={16} color="var(--accent-cyan)" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
