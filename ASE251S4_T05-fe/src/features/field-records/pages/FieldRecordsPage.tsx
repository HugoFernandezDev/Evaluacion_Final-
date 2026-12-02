import React, { useCallback, useMemo, useState } from 'react';
import { ClipboardList, Eye, Search } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatDate } from '../../../shared/utils/formatters';
import { useFieldRecords } from '../hooks/useFieldRecords';
import type { FieldRecord } from '../types/fieldRecord.types';
import { FIELD_RECORD_STAGE_FILTERS } from '../constants/fieldRecordStages';
import { ALL_OPTIONS_FILTER } from '../../../shared/constants/listFilters';

export const FieldRecordsPage: React.FC = () => {
  const { fieldRecords, loading, loadError, loadFieldRecords } = useFieldRecords();
  const [stageFilter, setStageFilter] = useState<string>(ALL_OPTIONS_FILTER);
  const [selectedRecord, setSelectedRecord] = useState<FieldRecord | null>(null);

  const stageFilteredRecords = useMemo(() => {
    if (stageFilter === ALL_OPTIONS_FILTER) return fieldRecords;
    return fieldRecords.filter((record) => record.phenologicalStage === stageFilter);
  }, [fieldRecords, stageFilter]);

  const matchesQuery = useCallback((record: FieldRecord, query: string) => {
    return (
      record.recordCode.toLowerCase().includes(query) ||
      record.technicalSupervisor.toLowerCase().includes(query) ||
      (record.cropName ?? '').toLowerCase().includes(query) ||
      (record.diagnosis ?? '').toLowerCase().includes(query)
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
    items: stageFilteredRecords,
    matchesQuery,
  });

  const hasActiveFilters = searchTerm.trim().length > 0 || stageFilter !== ALL_OPTIONS_FILTER;

  const handleClearAllFilters = () => {
    setStageFilter(ALL_OPTIONS_FILTER);
    clearFilters();
  };

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <ClipboardList size={28} color="var(--emerald-400)" />
            Fichas Técnicas de Campo y Fenología
            <span className="author-chip">AgroPacayales S.A.C.</span>
          </h1>
          <p className="page-subtitle">
            Diario agronómico, seguimiento de etapas fenológicas, clima y condiciones de cultivo
          </p>
        </div>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadFieldRecords()} />
      )}

      <div className="table-controls">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por código de ficha, agrónomo responsable o cultivo..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar fichas de campo"
          />
        </div>

        <div className="filter-group">
          <div className="estado-tabs">
            {FIELD_RECORD_STAGE_FILTERS.map((stage) => (
              <button
                key={stage}
                type="button"
                className={`tab-btn ${stageFilter === stage ? 'active' : ''}`}
                onClick={() => {
                  setStageFilter(stage);
                  setCurrentPage(1);
                }}
              >
                {stage === ALL_OPTIONS_FILTER ? 'Todas las Etapas' : stage}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
          <div className="status-dot" style={{ margin: '0 auto 12px', width: 12, height: 12 }} />
          Cargando fichas de campo...
        </div>
      ) : loadError ? null : paginatedItems.length === 0 ? (
        <EmptyListState
          hasRecords={fieldRecords.length > 0}
          hasActiveFilters={hasActiveFilters}
          emptyMessage="Aún no existen fichas de campo registradas."
          noMatchesMessage="No se encontraron fichas de campo con los filtros aplicados."
          onClearFilters={handleClearAllFilters}
          framed
        />
      ) : (
        <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
          <table className="data-table" id="field-records-table">
            <thead>
              <tr>
                <th>Código Ficha</th>
                <th>Fecha</th>
                <th>Cultivo Evaluado</th>
                <th>Etapa Fenológica</th>
                <th>Responsable Técnico</th>
                <th>Condición Clima</th>
                <th>Acción Requerida</th>
                <th style={{ textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((record) => (
                <tr key={record.id}>
                  <td>
                    <span className="code-pill font-mono" style={{ color: '#0284c7' }}>
                      {record.recordCode}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                    {formatDate(record.recordDate)}
                  </td>
                  <td>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {record.cropName || (record.cropId ? `Cultivo #${record.cropId}` : 'Sin asignar')}
                    </strong>
                  </td>
                  <td>
                    <span className="badge badge-info">{record.phenologicalStage}</span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{record.technicalSupervisor}</td>
                  <td>
                    <span style={{ fontSize: '0.85rem', color: '#475569' }}>
                      {record.weatherCondition || 'Soleado'} ({record.ambientTemperature ?? 22}°C)
                    </span>
                  </td>
                  <td>
                    {record.needsFumigation ? (
                      <span className="badge badge-danger">Fumigación</span>
                    ) : record.needsIrrigation ? (
                      <span className="badge badge-warning">Riego</span>
                    ) : (
                      <span className="badge badge-success">Conforme</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => setSelectedRecord(record)}
                      title="Ver ficha técnica agronómica completa"
                      aria-label={`Ver ficha ${record.recordCode}`}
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
        isOpen={Boolean(selectedRecord)}
        onClose={() => setSelectedRecord(null)}
        title="Ficha Técnica Agronómica de Campo"
        maxWidth={660}
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedRecord(null)}
          >
            Cerrar
          </button>
        }
      >
        {selectedRecord && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código de Ficha</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7' }}>
                  {selectedRecord.recordCode}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Fecha de Registro</span>
                <span className="modal-meta-value font-mono">
                  {formatDate(selectedRecord.recordDate)}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Cultivo Evaluado</span>
                <span className="modal-meta-value" style={{ fontWeight: 700, color: '#16a34a' }}>
                  {selectedRecord.cropName || `Cultivo #${selectedRecord.cropId ?? '-'}`}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Etapa Fenológica</span>
                <span className="modal-meta-value">{selectedRecord.phenologicalStage}</span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Condiciones Climáticas</span>
                <span className="modal-meta-value font-mono">
                  {selectedRecord.ambientTemperature ?? 22}°C • {selectedRecord.relativeHumidity ?? 70}% HR
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Responsable Técnico</span>
                <span className="modal-meta-value">{selectedRecord.technicalSupervisor}</span>
              </div>
            </div>

            <div>
              <span className="modal-meta-label">Diagnóstico Agronómico del Inspector</span>
              <div
                style={{
                  color: '#0f172a',
                  background: '#f8fafc',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: '0.9rem',
                  marginBottom: 12,
                }}
              >
                {selectedRecord.diagnosis ||
                  'Evaluación agronómica rutinaria de campo sin anomalías patógenas detectadas.'}
              </div>

              <span className="modal-meta-label">Acción Ejecutada en Campo</span>
              <div
                style={{
                  color: '#334155',
                  background: '#f1f5f9',
                  padding: 12,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  fontSize: '0.9rem',
                  marginBottom: 12,
                }}
              >
                {selectedRecord.actionTaken ||
                  'Muestreo aleatorio foliar y regulación de microaspersores.'}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="modal-meta-item">
                  <span className="modal-meta-label">Riego Requerido</span>
                  <span className="modal-meta-value">
                    {selectedRecord.needsIrrigation ? 'Sí, programado' : 'No requerido'}
                  </span>
                </div>
                <div className="modal-meta-item">
                  <span className="modal-meta-label">Fumigación Fitosanitaria</span>
                  <span className="modal-meta-value">
                    {selectedRecord.needsFumigation ? 'Sí, prioritaria' : 'No requerida'}
                  </span>
                </div>
              </div>

              <span className="modal-meta-label" style={{ marginTop: 12, display: 'block' }}>
                Observaciones Adicionales
              </span>
              <div style={{ color: '#475569', fontSize: '0.85rem' }}>
                {selectedRecord.notes ||
                  'Lote conforme a protocolos de buenas prácticas agrícolas GlobalG.A.P.'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
