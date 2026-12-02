import React from 'react';
import { Edit2, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { formatCurrency } from '../../../shared/utils/formatters';
import type { Supply } from '../types/supply.types';

export interface SupplyTableProps {
  items: Supply[];
  totalCatalogCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onEdit: (supply: Supply) => void;
  onDelete: (supply: Supply) => void;
  onRestore: (supply: Supply) => void;
  onViewDetails?: (supply: Supply) => void;
  loading: boolean;
  loadError?: string | null;
}

function getTypeBadgeClass(supplyType: string): string {
  switch (supplyType) {
    case 'FERTILIZANTE':
      return 'badge-success';
    case 'PESTICIDA':
    case 'HERBICIDA':
      return 'badge-warning';
    case 'FUNGICIDA':
      return 'badge-danger';
    default:
      return 'badge-info';
  }
}

export const SupplyTable: React.FC<SupplyTableProps> = ({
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
        Cargando insumos agrícolas...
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
        emptyMessage="Aún no existen insumos registrados en el catálogo."
        noMatchesMessage="No hay insumos que coincidan con la búsqueda o filtro aplicado."
        onClearFilters={onClearFilters}
      />
    );
  }

  return (
    <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
      <table className="data-table" id="supplies-table">
        <thead>
          <tr>
            <th>Código / ID</th>
            <th>Nombre y Presentación</th>
            <th>Tipo</th>
            <th>Precio Unit.</th>
            <th>Stock Actual</th>
            <th>Proveedor</th>
            <th>Estado</th>
            <th style={{ textAlign: 'center' }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <span className="code-pill font-mono">{item.id}</span>
              </td>
              <td>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                {item.presentation && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                    {item.presentation}
                  </div>
                )}
              </td>
              <td>
                <span className={`badge ${getTypeBadgeClass(item.supplyType)}`}>
                  {item.supplyType}
                </span>
              </td>
              <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                {formatCurrency(item.unitPrice)}
              </td>
              <td>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    color: item.stock < 30 ? 'var(--accent-rose)' : 'var(--emerald-600)',
                  }}
                >
                  {item.stock} {item.unitOfMeasure}
                </span>
              </td>
              <td style={{ color: 'var(--text-secondary)' }}>
                {item.supplier || 'AgroPacayales Central'}
              </td>
              <td>
                {item.active ? (
                  <span className="badge badge-active">Activo</span>
                ) : (
                  <span className="badge badge-inactive">Inactivo</span>
                )}
              </td>
              <td style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                  {onViewDetails && (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onViewDetails(item)}
                      title="Ver detalles completos del insumo"
                      aria-label={`Ver detalles de ${item.name}`}
                      style={{ color: '#0284c7' }}
                    >
                      <Eye size={17} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => onEdit(item)}
                    title="Editar insumo"
                    aria-label={`Editar ${item.name}`}
                  >
                    <Edit2 size={16} color="var(--primary)" />
                  </button>
                  {item.active ? (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onDelete(item)}
                      title="Desactivar insumo"
                      aria-label={`Desactivar ${item.name}`}
                    >
                      <Trash2 size={16} color="var(--accent-rose)" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onRestore(item)}
                      title="Restaurar insumo"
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
