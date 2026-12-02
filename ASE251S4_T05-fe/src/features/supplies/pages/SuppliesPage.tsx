import React, { useCallback, useState } from 'react';
import { FileSpreadsheet, FileText, Package, Plus, Search } from 'lucide-react';
import { StatusFilterTabs } from '../../../shared/components/StatusFilterTabs';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatCurrency } from '../../../shared/utils/formatters';
import { SupplyModal } from '../components/SupplyModal';
import { SupplyTable } from '../components/SupplyTable';
import { useSupplies } from '../hooks/useSupplies';
import type { Supply, SupplyFormData } from '../types/supply.types';

export const SuppliesPage: React.FC = () => {
  const {
    supplies,
    loading,
    loadError,
    notice,
    loadSupplies,
    saveSupply,
    toggleSupplyStatus,
    exportExcel,
    exportPdf,
    dismissNotice,
  } = useSupplies();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupply, setEditingSupply] = useState<Supply | null>(null);
  const [selectedSupply, setSelectedSupply] = useState<Supply | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    supply: Supply | null;
    action: 'delete' | 'restore';
  }>({ isOpen: false, supply: null, action: 'delete' });

  const getIsActive = useCallback((item: Supply) => item.active, []);
  const matchesQuery = useCallback((item: Supply, query: string) => {
    return (
      item.id.toLowerCase().includes(query) ||
      item.name.toLowerCase().includes(query) ||
      (item.supplier ?? '').toLowerCase().includes(query) ||
      item.supplyType.toLowerCase().includes(query)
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
    items: supplies,
    getIsActive,
    matchesQuery,
  });

  const handleSave = async (data: SupplyFormData) => {
    await saveSupply(data, editingSupply?.id);
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog.supply) return;
    await toggleSupplyStatus(confirmDialog.supply, confirmDialog.action);
  };

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <Package size={28} color="var(--emerald-400)" />
            Almacén y Catálogo de Insumos
            <span className="author-chip">Catálogo GlobalG.A.P.</span>
          </h1>
          <p className="page-subtitle">
            Catálogo y stock de fertilizantes, semillas y pesticidas con persistencia políglota
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="export-btn-group">
            <button
              type="button"
              className="btn-export btn-export-excel"
              onClick={() => void exportExcel(filteredItems)}
              title="Descargar catálogo en formato Excel"
            >
              <FileSpreadsheet size={16} />
              <span>Exportar Excel</span>
            </button>
            <button
              type="button"
              className="btn-export btn-export-pdf"
              onClick={() => void exportPdf(filteredItems)}
              title="Descargar catálogo en formato PDF"
            >
              <FileText size={16} />
              <span>Exportar PDF</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingSupply(null);
              setIsModalOpen(true);
            }}
            id="btn-new-supply"
          >
            <Plus size={18} />
            <span>Nuevo Insumo</span>
          </button>
        </div>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadSupplies()} />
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
            placeholder="Buscar por código, nombre, proveedor o categoría..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar insumos"
            id="search-supplies"
          />
        </div>

        <div className="filter-actions">
          <StatusFilterTabs
            value={statusFilter}
            onChange={setStatusFilter}
            counts={{ ALL: supplies.length, ACTIVE: activeCount, INACTIVE: inactiveCount }}
            labels={{ ALL: 'Todos', ACTIVE: 'Activos', INACTIVE: 'Inactivos' }}
          />
        </div>
      </div>

      <SupplyTable
        items={paginatedItems}
        totalCatalogCount={supplies.length}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        loading={loading}
        loadError={loadError}
        onViewDetails={setSelectedSupply}
        onEdit={(supply) => {
          setEditingSupply(supply);
          setIsModalOpen(true);
        }}
        onDelete={(supply) => setConfirmDialog({ isOpen: true, supply, action: 'delete' })}
        onRestore={(supply) => setConfirmDialog({ isOpen: true, supply, action: 'restore' })}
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
        isOpen={Boolean(selectedSupply)}
        onClose={() => setSelectedSupply(null)}
        title="Detalles Técnicos del Insumo"
        maxWidth={650}
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedSupply(null)}
          >
            Cerrar
          </button>
        }
      >
        {selectedSupply && (
          <div>
            <div className="modal-meta-grid">
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código del Insumo</span>
                <span className="modal-meta-value font-mono">{selectedSupply.id}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Categoría Agrícola</span>
                <span className="modal-meta-value">{selectedSupply.supplyType}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Stock Disponible</span>
                <span className="modal-meta-value">
                  {selectedSupply.stock} {selectedSupply.unitOfMeasure}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Precio Unitario</span>
                <span className="modal-meta-value">{formatCurrency(selectedSupply.unitPrice)}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Valorización de Inventario</span>
                <span className="modal-meta-value" style={{ color: '#059669' }}>
                  {formatCurrency(selectedSupply.unitPrice * selectedSupply.stock)}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Proveedor Oficial</span>
                <span className="modal-meta-value">
                  {selectedSupply.supplier || 'AgroPacayales S.A.C.'}
                </span>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <span className="modal-meta-label">Nombre Completo</span>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                {selectedSupply.name}
              </div>

              <span className="modal-meta-label">Presentación y Embalaje</span>
              <div style={{ color: '#475569', marginBottom: 12 }}>
                {selectedSupply.presentation || 'Empaque industrial certificado'}
              </div>

              <span className="modal-meta-label">Descripción Agronómica</span>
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
                {selectedSupply.description ||
                  'Insumo agrícola certificado para exportación según directrices GlobalG.A.P. y SENASA.'}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <SupplyModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSupply(null);
        }}
        onSave={handleSave}
        initialData={editingSupply}
      />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmAction}
        title={confirmDialog.action === 'delete' ? 'Desactivar Insumo' : 'Restaurar Insumo'}
        message={
          confirmDialog.action === 'delete'
            ? `¿Deseas dar de baja lógica el insumo "${confirmDialog.supply?.name ?? ''}"? El registro se conservará como inactivo.`
            : `¿Deseas reactivar el insumo "${confirmDialog.supply?.name ?? ''}" para su uso en campo?`
        }
        confirmText={confirmDialog.action === 'delete' ? 'Sí, Desactivar' : 'Sí, Reactivar'}
        isDanger={confirmDialog.action === 'delete'}
      />
    </div>
  );
};
