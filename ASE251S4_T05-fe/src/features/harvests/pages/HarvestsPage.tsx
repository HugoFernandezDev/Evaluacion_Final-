import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Plus, Search, Truck } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatDate, formatKilos, formatPercent } from '../../../shared/utils/formatters';
import { useHarvests } from '../hooks/useHarvests';
import type { Harvest } from '../types/harvest.types';
import { MAX_SPOILAGE_PERCENT } from '../utils/harvestCalculations';

export const HarvestsPage: React.FC = () => {
  const navigate = useNavigate();
  const { harvests, loading, loadError, loadHarvests } = useHarvests();
  const [selectedHarvest, setSelectedHarvest] = useState<Harvest | null>(null);

  const matchesQuery = useCallback((item: Harvest, query: string) => {
    return (
      item.supervisor.toLowerCase().includes(query) ||
      item.harvestDate.toLowerCase().includes(query) ||
      String(item.id).includes(query)
    );
  }, []);

  const {
    searchTerm,
    setSearchTerm,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedItems,
    totalItems,
    totalPages,
    hasActiveFilters,
    clearFilters,
  } = useFilteredPagination({
    items: harvests,
    matchesQuery,
  });

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <Truck size={28} color="var(--emerald-400)" />
            Registro de Cosechas
          </h1>
          <p className="page-subtitle">
            Control de rendimientos, kilos óptimos y cálculo de mermas por lote
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/harvests/new')}
          id="btn-new-harvest"
        >
          <Plus size={18} />
          <span>Nueva Cosecha</span>
        </button>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadHarvests()} />
      )}

      <div className="table-controls">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por responsable, fecha o ID..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar cosechas"
          />
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
            Cargando cosechas registradas...
          </div>
        ) : loadError ? null : paginatedItems.length === 0 ? (
          <EmptyListState
            hasRecords={harvests.length > 0}
            hasActiveFilters={hasActiveFilters}
            emptyMessage="No se encontraron registros de cosecha."
            noMatchesMessage="No se encontraron cosechas que coincidan con la búsqueda."
            onClearFilters={clearFilters}
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table" id="harvests-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Fecha de Cosecha</th>
                  <th>Responsable</th>
                  <th>Lotes / Detalles</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((harvest) => (
                  <tr key={harvest.id}>
                    <td className="font-mono">#{harvest.id}</td>
                    <td>{formatDate(harvest.harvestDate)}</td>
                    <td>
                      <strong>{harvest.supervisor}</strong>
                    </td>
                    <td>
                      <span className="badge badge-info">
                        {harvest.details.length > 0
                          ? `${harvest.details.length} lotes`
                          : 'Sin lotes'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${harvest.active ? 'badge-active' : 'badge-inactive'}`}
                      >
                        {harvest.active ? 'Activa' : 'Archivada'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="btn-icon"
                        title="Ver detalles de rendimientos"
                        aria-label={`Ver detalles de cosecha ${harvest.id}`}
                        onClick={() => setSelectedHarvest(harvest)}
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      <Modal
        isOpen={Boolean(selectedHarvest)}
        onClose={() => setSelectedHarvest(null)}
        title={
          selectedHarvest
            ? `Detalles de Rendimiento de Cosecha #${selectedHarvest.id}`
            : 'Detalles de Cosecha'
        }
        maxWidth={700}
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedHarvest(null)}
          >
            Cerrar
          </button>
        }
      >
        {selectedHarvest && (
          <div>
            <div
              className="modal-meta-grid"
              style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}
            >
              <div>
                <strong>Responsable:</strong> {selectedHarvest.supervisor}
              </div>
              <div>
                <strong>Fecha:</strong> {formatDate(selectedHarvest.harvestDate)}
              </div>
            </div>

            <h4>Producción de Lotes y Porcentaje de Merma</h4>
            {selectedHarvest.details.length > 0 ? (
              <div className="table-responsive" style={{ marginTop: 10 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Kilos Óptimos</th>
                      <th>Kilos Merma</th>
                      <th>Total Kilos</th>
                      <th>% Merma</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedHarvest.details.map((detail) => (
                      <tr key={detail.id}>
                        <td>{formatKilos(detail.optimalKilos)}</td>
                        <td style={{ color: '#ef4444' }}>{formatKilos(detail.spoilageKilos)}</td>
                        <td>
                          <strong>{formatKilos(detail.totalKilos)}</strong>
                        </td>
                        <td>
                          <span
                            className={
                              detail.spoilagePercentage > MAX_SPOILAGE_PERCENT
                                ? 'badge badge-inactive'
                                : 'badge badge-active'
                            }
                          >
                            {formatPercent(detail.spoilagePercentage, 1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: '#94a3b8', marginTop: 8 }}>Sin lotes detallados.</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
