import React, { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  PackageCheck,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';
import { useActivities } from '../hooks/useActivities';
import type { CropActivity } from '../types/activity.types';
import { ACTIVITY_TYPE_FILTERS } from '../constants/activityTypes';
import { ALL_OPTIONS_FILTER } from '../../../shared/constants/listFilters';

export const ActivitiesPage: React.FC = () => {
  const navigate = useNavigate();
  const { activities, loading, loadError, loadActivities } = useActivities();
  const [typeFilter, setTypeFilter] = useState<string>(ALL_OPTIONS_FILTER);
  const [selectedActivity, setSelectedActivity] = useState<CropActivity | null>(null);

  const typeFilteredActivities = useMemo(() => {
    if (typeFilter === ALL_OPTIONS_FILTER) return activities;
    return activities.filter((item) => item.activityType === typeFilter);
  }, [activities, typeFilter]);

  const matchesQuery = useCallback((item: CropActivity, query: string) => {
    return (
      String(item.id).includes(query) ||
      item.activityType.toLowerCase().includes(query) ||
      (item.cropName ?? '').toLowerCase().includes(query) ||
      (item.description ?? '').toLowerCase().includes(query)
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
    clearFilters,
  } = useFilteredPagination({
    items: typeFilteredActivities,
    matchesQuery,
  });

  const hasActiveFilters = searchTerm.trim().length > 0 || typeFilter !== ALL_OPTIONS_FILTER;

  const handleClearAllFilters = () => {
    setTypeFilter(ALL_OPTIONS_FILTER);
    clearFilters();
  };

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <Wrench size={28} color="var(--emerald-400)" />
            Labores de Campo y Mantenimiento Agrícola
            <span className="author-chip">Transaccional</span>
          </h1>
          <p className="page-subtitle">
            Transaccional de actividades agrícolas con consumo detallado de insumos
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/activities/new')}
          id="btn-new-activity"
        >
          <Plus size={18} />
          <span>Nueva Labor</span>
        </button>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadActivities()} />
      )}

      <div className="table-controls">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por tipo de labor, cultivo o descripción..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar labores de campo"
          />
        </div>

        <div className="filter-group">
          <div className="estado-tabs">
            {ACTIVITY_TYPE_FILTERS.map((typeOption) => (
              <button
                key={typeOption}
                type="button"
                className={`tab-btn ${typeFilter === typeOption ? 'active' : ''}`}
                onClick={() => {
                  setTypeFilter(typeOption);
                  setCurrentPage(1);
                }}
              >
                {typeOption === ALL_OPTIONS_FILTER ? 'Todas las Labores' : typeOption}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
          <div className="status-dot" style={{ margin: '0 auto 12px', width: 12, height: 12 }} />
          Cargando labores de campo...
        </div>
      ) : loadError ? null : paginatedItems.length === 0 ? (
        <EmptyListState
          hasRecords={activities.length > 0}
          hasActiveFilters={hasActiveFilters}
          emptyMessage="Aún no existen labores de campo registradas."
          noMatchesMessage="No se encontraron labores de campo con los filtros seleccionados."
          onClearFilters={handleClearAllFilters}
          framed
        />
      ) : (
        <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
          <table className="data-table" id="activities-table">
            <thead>
              <tr>
                <th>Código / ID</th>
                <th>Tipo de Labor</th>
                <th>Cultivo Asociado</th>
                <th>Fecha Programada</th>
                <th>Costo Total</th>
                <th>Alerta IoT</th>
                <th>Estado</th>
                <th style={{ textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((item) => {
                const rawDate = item.scheduledDate ?? item.activityDate;
                return (
                  <tr key={item.id}>
                    <td className="font-mono" style={{ fontWeight: 600, color: '#0284c7' }}>
                      #ACT-{String(item.id).padStart(3, '0')}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {item.activityType}
                      </div>
                      <div
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-dim)',
                          maxWidth: 260,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.description || 'Sin observaciones'}
                      </div>
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: '#ecfdf5',
                          color: '#065f46',
                          border: '1px solid #a7f3d0',
                        }}
                      >
                        {item.cropName || `Cultivo #${item.cropId}`}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.85rem' }}
                      >
                        <Clock size={13} color="var(--text-dim)" />
                        {rawDate ? formatDate(rawDate) : '-'}
                      </span>
                    </td>
                    <td className="font-mono" style={{ fontWeight: 600 }}>
                      {formatCurrency(item.totalCost)}
                    </td>
                    <td>
                      {item.phytosanitaryAlert ? (
                        <span className="badge badge-danger">
                          <AlertTriangle size={12} style={{ marginRight: 4 }} /> Alerta IoT
                        </span>
                      ) : (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} style={{ marginRight: 4 }} /> Normal
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${item.completed ? 'badge-active' : 'badge-inactive'}`}
                      >
                        {item.completed ? 'Completado' : 'En Proceso'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="btn-icon"
                        title="Ver detalles de la labor e insumos"
                        aria-label={`Ver detalles de labor ${item.id}`}
                        onClick={() => setSelectedActivity(item)}
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      <Modal
        isOpen={Boolean(selectedActivity)}
        onClose={() => setSelectedActivity(null)}
        title="Ficha Técnica de Labor de Campo"
        maxWidth={700}
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedActivity(null)}
          >
            Cerrar
          </button>
        }
      >
        {selectedActivity && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7' }}>
                  #ACT-{String(selectedActivity.id).padStart(3, '0')}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Tipo de Labor Cultural</span>
                <span className="modal-meta-value" style={{ fontWeight: 700, color: '#16a34a' }}>
                  {selectedActivity.activityType}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Costo Total Acumulado</span>
                <span className="modal-meta-value font-mono" style={{ fontSize: '1.15rem', color: '#0f172a' }}>
                  {formatCurrency(selectedActivity.totalCost)}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Cultivo Asignado</span>
                <span className="modal-meta-value">
                  {selectedActivity.cropName || `Cultivo #${selectedActivity.cropId}`}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Estado de Ejecución</span>
                <span className="modal-meta-value">
                  {selectedActivity.completed
                    ? 'Completada y Validada'
                    : 'En Ejecución / Programada'}
                </span>
              </div>
            </div>

            <div>
              <span className="modal-meta-label">Descripción Agronómica</span>
              <div
                style={{
                  color: '#334155',
                  background: '#f8fafc',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: '0.9rem',
                  marginBottom: 16,
                }}
              >
                {selectedActivity.description ||
                  'Labor cultural aplicada conforme a estándares fitosanitarios de AgroPacayales S.A.C.'}
              </div>
            </div>

            <div>
              <span
                className="modal-meta-label"
                style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}
              >
                <PackageCheck size={16} color="#16a34a" />
                Insumos Agrícolas Consumidos en esta Labor
              </span>
              {selectedActivity.details.length > 0 ? (
                <div
                  className="table-responsive"
                  style={{ border: '1px solid #e2e8f0', borderRadius: 8 }}
                >
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Código Insumo</th>
                        <th>Nombre Insumo</th>
                        <th style={{ textAlign: 'right' }}>Cantidad</th>
                        <th style={{ textAlign: 'right' }}>P. Unit.</th>
                        <th style={{ textAlign: 'right' }}>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedActivity.details.map((detail) => (
                        <tr key={detail.id}>
                          <td className="font-mono" style={{ color: '#0284c7' }}>
                            {detail.supplyId}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {detail.supplyName || 'Insumo Calibrado'}
                          </td>
                          <td style={{ textAlign: 'right' }} className="font-mono">
                            {detail.quantity}
                          </td>
                          <td style={{ textAlign: 'right' }} className="font-mono">
                            {formatCurrency(detail.unitPrice)}
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }} className="font-mono">
                            {formatCurrency(detail.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic', padding: 8 }}>
                  Esta labor no requirió aplicación directa de insumos químicos o biológicos.
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
