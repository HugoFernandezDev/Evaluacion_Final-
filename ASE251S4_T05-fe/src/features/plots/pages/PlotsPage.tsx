import React, { useCallback, useState } from 'react';
import { FileSpreadsheet, FileText, MapPin, Plus, Search, Sprout } from 'lucide-react';
import { StatusFilterTabs } from '../../../shared/components/StatusFilterTabs';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatNumber } from '../../../shared/utils/formatters';
import type { RenderGrowthPreview } from '../../../shared/types/growthPreview.types';
import { PlotModal } from '../components/PlotModal';
import { PlotTable } from '../components/PlotTable';
import { usePlots } from '../hooks/usePlots';
import type { Plot, PlotFormData } from '../types/plot.types';

export interface PlotsPageProps {
  renderGrowthPreview: RenderGrowthPreview;
}

export const PlotsPage: React.FC<PlotsPageProps> = ({ renderGrowthPreview }) => {
  const {
    plots,
    loading,
    loadError,
    notice,
    loadPlots,
    savePlot,
    togglePlotStatus,
    exportExcel,
    exportPdf,
    dismissNotice,
  } = usePlots();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<Plot | null>(null);
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);
  const [visualizedPlot, setVisualizedPlot] = useState<Plot | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    plot: Plot | null;
    action: 'delete' | 'restore';
  }>({ isOpen: false, plot: null, action: 'delete' });

  const getIsActive = useCallback((item: Plot) => item.active, []);
  const matchesQuery = useCallback((item: Plot, query: string) => {
    return (
      item.id.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query) ||
      (item.location ?? '').toLowerCase().includes(query) ||
      (item.currentCrop ?? '').toLowerCase().includes(query) ||
      (item.supervisor ?? '').toLowerCase().includes(query)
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
    items: plots,
    getIsActive,
    matchesQuery,
  });

  const handleSave = async (data: PlotFormData) => {
    await savePlot(data, editingPlot?.id);
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog.plot) return;
    await togglePlotStatus(confirmDialog.plot, confirmDialog.action);
  };

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <MapPin size={28} color="var(--emerald-400)" />
            Sectores y Parcelas de Cultivo
            <span className="author-chip">Zonificación de Suelos</span>
          </h1>
          <p className="page-subtitle">
            Control de lotes de terreno, riego por goteo, tipos de suelo y zonificación agronómica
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
              title="Descargar reporte oficial en formato PDF"
            >
              <FileText size={16} />
              <span>Exportar PDF</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingPlot(null);
              setIsModalOpen(true);
            }}
            id="btn-new-plot"
          >
            <Plus size={18} />
            <span>Nueva Parcela</span>
          </button>
        </div>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadPlots()} />
      )}
      {notice && (
        <FeedbackBanner tone={notice.tone} message={notice.message} onDismiss={dismissNotice} />
      )}

      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Buscar por código, nombre, ubicación, cultivo o responsable..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar parcelas"
            id="search-plots"
          />
        </div>

        <div className="filter-actions">
          <StatusFilterTabs
            value={statusFilter}
            onChange={setStatusFilter}
            counts={{ ALL: plots.length, ACTIVE: activeCount, INACTIVE: inactiveCount }}
            labels={{ ALL: 'Todas', ACTIVE: 'Activas', INACTIVE: 'Inactivas' }}
          />
        </div>
      </div>

      <PlotTable
        items={paginatedItems}
        totalCatalogCount={plots.length}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        loading={loading}
        loadError={loadError}
        onEdit={(plot) => {
          setEditingPlot(plot);
          setIsModalOpen(true);
        }}
        onDelete={(plot) => setConfirmDialog({ isOpen: true, plot, action: 'delete' })}
        onRestore={(plot) => setConfirmDialog({ isOpen: true, plot, action: 'restore' })}
        onViewDetails={setSelectedPlot}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      <Modal
        isOpen={Boolean(selectedPlot)}
        onClose={() => setSelectedPlot(null)}
        title="Ficha Técnica de Parcela Agrícola"
        maxWidth={640}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 10 }}>
            <div>
              {selectedPlot?.currentCrop && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setVisualizedPlot(selectedPlot);
                    setSelectedPlot(null);
                  }}
                >
                  <Sprout size={16} />
                  <span>Ver Ciclo Fenológico del Cultivo</span>
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedPlot(null)}
            >
              Cerrar
            </button>
          </div>
        }
      >
        {selectedPlot && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7' }}>
                  {selectedPlot.id}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Superficie Total</span>
                <span className="modal-meta-value font-mono" style={{ fontSize: '1.1rem', color: '#16a34a' }}>
                  {formatNumber(selectedPlot.areaHectares, 2)} ha
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Tipo de Suelo</span>
                <span className="modal-meta-value">{selectedPlot.soilType}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Estado de Riego</span>
                <span className="modal-meta-value">{selectedPlot.irrigationStatus}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Responsable Técnico</span>
                <span className="modal-meta-value">{selectedPlot.supervisor || 'Sin asignar'}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Producción Estimada</span>
                <span className="modal-meta-value font-mono">
                  {selectedPlot.estimatedProduction || 'N/A'}
                </span>
              </div>
            </div>

            <div>
              <span className="modal-meta-label">Nombre del Lote / Sector</span>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                {selectedPlot.name}
              </div>

              <span className="modal-meta-label">Ubicación Catastral</span>
              <div style={{ color: '#475569', marginBottom: 12 }}>
                {selectedPlot.location || 'Fundo Central AgroPacayales S.A.C.'}
              </div>

              <span className="modal-meta-label">Cultivo Sembrado</span>
              <div style={{ color: '#0f172a', fontWeight: 600, marginBottom: 12 }}>
                {selectedPlot.currentCrop || 'En descanso / Barbecho'}
              </div>

              <span className="modal-meta-label">Observaciones y Estado Fitotécnico</span>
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
                {selectedPlot.notes ||
                  'Lote monitoreado mediante fichas técnicas de campo e inspecciones agronómicas.'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {visualizedPlot &&
        renderGrowthPreview(
          {
            cropName: visualizedPlot.currentCrop || 'Palta Hass',
            variety: visualizedPlot.currentCrop
              ? `${visualizedPlot.currentCrop} Comercial`
              : 'Variedad Certificada',
            plotLabel: visualizedPlot.id,
            plantingDate: visualizedPlot.lastPlantingDate,
          },
          () => setVisualizedPlot(null),
        )}

      <PlotModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPlot(null);
        }}
        onSave={handleSave}
        initialData={editingPlot}
      />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmAction}
        title={confirmDialog.action === 'delete' ? 'Desactivar Parcela' : 'Restaurar Parcela'}
        message={
          confirmDialog.action === 'delete'
            ? `¿Deseas dar de baja lógica la parcela "${confirmDialog.plot?.name ?? ''}"? Quedará inactiva para nuevas siembras.`
            : `¿Deseas reactivar la parcela "${confirmDialog.plot?.name ?? ''}" en el registro agrícola?`
        }
        confirmText={confirmDialog.action === 'delete' ? 'Sí, Desactivar' : 'Sí, Reactivar'}
        isDanger={confirmDialog.action === 'delete'}
      />
    </div>
  );
};
