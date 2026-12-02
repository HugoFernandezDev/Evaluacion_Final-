import React, { useCallback, useState } from 'react';
import { Eye, FileSpreadsheet, FileText, Search, Sprout } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { StatusFilterTabs } from '../../../shared/components/StatusFilterTabs';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatDate } from '../../../shared/utils/formatters';
import type { RenderGrowthPreview } from '../../../shared/types/growthPreview.types';
import { useCrops } from '../hooks/useCrops';
import type { Crop } from '../types/crop.types';

export interface CropsPageProps {
  renderGrowthPreview: RenderGrowthPreview;
}

export const CropsPage: React.FC<CropsPageProps> = ({ renderGrowthPreview }) => {
  const { crops, loading, loadError, notice, loadCrops, exportExcel, exportPdf, dismissNotice } =
    useCrops();

  const [selectedCrop, setSelectedCrop] = useState<Crop | null>(null);
  const [visualizedCrop, setVisualizedCrop] = useState<Crop | null>(null);

  const getIsActive = useCallback((item: Crop) => item.active, []);
  const matchesQuery = useCallback((item: Crop, query: string) => {
    return (
      item.name.toLowerCase().includes(query) ||
      item.variety.toLowerCase().includes(query) ||
      item.cropType.toLowerCase().includes(query) ||
      item.plotId.toLowerCase().includes(query) ||
      (item.plotName ?? '').toLowerCase().includes(query)
    );
  }, []);

  const {
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    filteredItems,
    paginatedItems,
    totalItems,
    totalPages,
    activeCount,
    inactiveCount,
    hasActiveFilters,
    clearFilters,
  } = useFilteredPagination({
    items: crops,
    getIsActive,
    matchesQuery,
  });

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <Sprout size={28} color="var(--emerald-400)" />
            Ciclos de Cultivo y Fenología Agronómica
            <span className="author-chip">AgroPacayales S.A.C.</span>
          </h1>
          <p className="page-subtitle">
            Gestión agronómica de ciclos productivos, condiciones de sombra, temperatura y fertirriego
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="export-btn-group">
            <button
              type="button"
              className="btn-export btn-export-excel"
              onClick={() => void exportExcel(filteredItems)}
              title="Descargar reporte oficial en formato Excel"
            >
              <FileSpreadsheet size={16} />
              <span>Exportar Excel</span>
            </button>
            <button
              type="button"
              className="btn-export btn-export-pdf"
              onClick={() => void exportPdf(filteredItems)}
              title="Descargar o imprimir reporte oficial en formato PDF"
            >
              <FileText size={16} />
              <span>Exportar PDF</span>
            </button>
          </div>
        </div>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadCrops()} />
      )}
      {notice && (
        <FeedbackBanner tone={notice.tone} message={notice.message} onDismiss={dismissNotice} />
      )}

      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <span className="kpi-label">Total Ciclos Registrados</span>
          <span className="kpi-value font-mono">{crops.length}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Cultivos en Producción Activa</span>
          <span className="kpi-value font-mono" style={{ color: 'var(--emerald-600)' }}>
            {activeCount}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Requieren Malla de Sombra</span>
          <span className="kpi-value font-mono" style={{ color: '#d97706' }}>
            {crops.filter((item) => item.requiresShade).length}
          </span>
        </div>
      </div>

      <div className="table-controls">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por cultivo, variedad o código de parcela..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar cultivos"
          />
        </div>

        <div className="filter-group">
          <StatusFilterTabs
            value={statusFilter}
            onChange={setStatusFilter}
            counts={{ ALL: crops.length, ACTIVE: activeCount, INACTIVE: inactiveCount }}
            labels={{ ALL: 'Todos', ACTIVE: 'Activos', INACTIVE: 'Inactivos' }}
            containerClassName="estado-tabs"
            tabClassName="tab-btn"
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
          <div className="status-dot" style={{ margin: '0 auto 12px', width: 12, height: 12 }} />
          Cargando ciclos de cultivo...
        </div>
      ) : loadError ? null : paginatedItems.length === 0 ? (
        <EmptyListState
          hasRecords={crops.length > 0}
          hasActiveFilters={hasActiveFilters}
          emptyMessage="No se encontraron ciclos de cultivo registrados."
          noMatchesMessage="No se encontraron cultivos con los filtros aplicados."
          onClearFilters={clearFilters}
          framed
        />
      ) : (
        <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
          <table className="data-table" id="crops-table">
            <thead>
              <tr>
                <th>Código / ID</th>
                <th>Cultivo y Variedad</th>
                <th>Tipo</th>
                <th>Parcela</th>
                <th>Siembra</th>
                <th>Temp. Ideal</th>
                <th>Sombra</th>
                <th>Estado</th>
                <th style={{ textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((crop) => (
                <tr key={crop.id}>
                  <td>
                    <span className="code-pill font-mono">
                      #CUL-{String(crop.id).padStart(3, '0')}
                    </span>
                  </td>
                  <td>
                    <strong style={{ color: 'var(--text-primary)' }}>{crop.name}</strong>
                    {crop.variety && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                        {crop.variety}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-info">{crop.cropType}</span>
                  </td>
                  <td>
                    <span className="font-mono" style={{ color: '#0284c7' }}>
                      {crop.plotName || crop.plotId || 'PARC-NOR-001'}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                    {crop.plantingDate ? formatDate(crop.plantingDate) : 'Activo'}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    {crop.idealTemperature ? `${crop.idealTemperature}°C` : '22.0°C'}
                  </td>
                  <td>
                    {crop.requiresShade ? (
                      <span className="badge badge-warning">Requiere Sombra</span>
                    ) : (
                      <span className="badge badge-info">Sol Directo</span>
                    )}
                  </td>
                  <td>
                    {crop.active ? (
                      <span className="badge badge-active">En Producción</span>
                    ) : (
                      <span className="badge badge-inactive">Cerrado</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => setVisualizedCrop(crop)}
                      title="Seguimiento Fenológico y Cuaderno de Campo"
                      aria-label={`Ver ciclo fenológico de ${crop.name}`}
                      style={{ color: 'var(--emerald-vibrant, #10B981)', marginRight: 6 }}
                    >
                      <Sprout size={18} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => setSelectedCrop(crop)}
                      title="Ver ficha técnica completa del cultivo"
                      aria-label={`Ver detalles de ${crop.name}`}
                      style={{ color: '#0284c7' }}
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

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      <Modal
        isOpen={Boolean(selectedCrop)}
        onClose={() => setSelectedCrop(null)}
        title="Ficha Agronómica de Ciclo de Cultivo"
        maxWidth={640}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 10 }}>
            {selectedCrop && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setVisualizedCrop(selectedCrop);
                  setSelectedCrop(null);
                }}
              >
                <Sprout size={16} />
                <span>Visualizar Ciclo Fenológico</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedCrop(null)}
            >
              Cerrar
            </button>
          </div>
        }
      >
        {selectedCrop && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7' }}>
                  #CUL-{String(selectedCrop.id).padStart(3, '0')}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Parcela Asignada</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7', fontWeight: 700 }}>
                  {selectedCrop.plotName || selectedCrop.plotId || 'PARC-NOR-001'}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Tipo Agronómico</span>
                <span className="modal-meta-value">{selectedCrop.cropType}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Frecuencia de Riego</span>
                <span className="modal-meta-value font-mono">
                  Cada {selectedCrop.irrigationFrequencyDays ?? 3} días (Goteo)
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Temperatura Óptima</span>
                <span className="modal-meta-value font-mono">
                  {selectedCrop.idealTemperature ?? 22.0}°C
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Fecha de Siembra</span>
                <span className="modal-meta-value font-mono">
                  {selectedCrop.plantingDate ? formatDate(selectedCrop.plantingDate) : 'Registrada'}
                </span>
              </div>
            </div>

            <div>
              <span className="modal-meta-label">Nombre del Cultivo</span>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                {selectedCrop.name}
              </div>
              {selectedCrop.variety && (
                <div style={{ color: '#475569', fontSize: '0.95rem', marginBottom: 12 }}>
                  Variedad Certificada: <strong>{selectedCrop.variety}</strong>
                </div>
              )}

              <span className="modal-meta-label">Requerimiento de Sombra</span>
              <div style={{ color: '#334155', marginBottom: 12 }}>
                {selectedCrop.requiresShade
                  ? 'Sí (Malla raschel 35%)'
                  : 'No (Plena exposición solar)'}
              </div>

              <span className="modal-meta-label">Observaciones de Fenología y Manejo</span>
              <div
                style={{
                  color: '#334155',
                  background: '#f8fafc',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: '0.9rem',
                }}
              >
                {selectedCrop.notes ||
                  'Cultivo tecnificado bajo estándares fitosanitarios para exportación internacional.'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {visualizedCrop &&
        renderGrowthPreview(
          {
            cropName: visualizedCrop.name,
            variety: visualizedCrop.variety,
            plotLabel: visualizedCrop.plotName || visualizedCrop.plotId || 'PARC-NOR-001',
            plantingDate: visualizedCrop.plantingDate,
          },
          () => setVisualizedCrop(null),
        )}
    </div>
  );
};
