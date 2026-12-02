import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Eye, Plus, Search, UserCheck, Users } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatCurrency, formatDate } from '../../../shared/utils/formatters';
import { useAssignments } from '../hooks/useAssignments';
import type { WorkerAssignment } from '../types/assignment.types';

export const AssignmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { assignments, loading, loadError, loadAssignments } = useAssignments();
  const [selectedAssignment, setSelectedAssignment] = useState<WorkerAssignment | null>(null);

  const matchesQuery = useCallback((item: WorkerAssignment, query: string) => {
    return (
      String(item.id).includes(query) ||
      (item.supervisor ?? '').toLowerCase().includes(query) ||
      (item.activityType ?? '').toLowerCase().includes(query) ||
      (item.notes ?? '').toLowerCase().includes(query)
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
    items: assignments,
    matchesQuery,
  });

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <UserCheck size={28} color="var(--emerald-400)" />
            Asignación de Personal y Cuadrillas
            <span className="author-chip">Transaccional</span>
          </h1>
          <p className="page-subtitle">
            Transaccional de cuadrillas de campo, horas laboradas y costos de mano de obra
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate('/assignments/new')}
          id="btn-new-assignment"
        >
          <Plus size={18} />
          <span>Nueva Asignación</span>
        </button>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadAssignments()} />
      )}

      <div className="table-controls">
        <div className="search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar por supervisor, labor de campo o ID de asignación..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar asignaciones"
          />
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-dim)' }}>
          <div className="status-dot" style={{ margin: '0 auto 12px', width: 12, height: 12 }} />
          Cargando asignaciones de personal...
        </div>
      ) : loadError ? null : paginatedItems.length === 0 ? (
        <EmptyListState
          hasRecords={assignments.length > 0}
          hasActiveFilters={hasActiveFilters}
          emptyMessage="No se encontraron asignaciones de personal registradas."
          noMatchesMessage="No se encontraron asignaciones que coincidan con la búsqueda."
          onClearFilters={clearFilters}
          framed
        />
      ) : (
        <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
          <table className="data-table" id="assignments-table">
            <thead>
              <tr>
                <th>Código / ID</th>
                <th>Fecha Asignación</th>
                <th>Labor de Campo</th>
                <th>Supervisor a Cargo</th>
                <th>Jornal (Horas)</th>
                <th>Costo Mano de Obra</th>
                <th>Tamaño Cuadrilla</th>
                <th>Estado</th>
                <th style={{ textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginatedItems.map((assignment) => {
                const workerCount = assignment.details.length;
                return (
                  <tr key={assignment.id}>
                    <td>
                      <span className="code-pill font-mono">
                        #ASIG-{String(assignment.id).padStart(3, '0')}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>
                      {formatDate(assignment.assignmentDate)}
                    </td>
                    <td>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {assignment.activityType || `Labor #${assignment.activityId ?? '-'}`}
                      </strong>
                    </td>
                    <td style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {assignment.supervisor || 'Supervisor General'}
                    </td>
                    <td>
                      <span className="badge badge-info">
                        <Clock size={13} style={{ marginRight: 4 }} />
                        {assignment.hoursWorked} hrs
                      </span>
                    </td>
                    <td className="font-mono" style={{ fontWeight: 600, color: '#0f172a' }}>
                      {formatCurrency(assignment.totalLaborCost)}
                    </td>
                    <td>
                      <span className="badge badge-info">
                        <Users size={13} style={{ marginRight: 4 }} />
                        {workerCount} operario{workerCount === 1 ? '' : 's'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${assignment.active ? 'badge-active' : 'badge-inactive'}`}
                      >
                        {assignment.active ? 'Activa' : 'Finalizada'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="btn-icon"
                        title="Ver detalles completos de la cuadrilla y operarios"
                        aria-label={`Ver detalles de asignación ${assignment.id}`}
                        onClick={() => setSelectedAssignment(assignment)}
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
        isOpen={Boolean(selectedAssignment)}
        onClose={() => setSelectedAssignment(null)}
        title="Detalle de Asignación de Cuadrilla"
        maxWidth={700}
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedAssignment(null)}
          >
            Cerrar
          </button>
        }
      >
        {selectedAssignment && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7' }}>
                  #ASIG-{String(selectedAssignment.id).padStart(3, '0')}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Labor de Campo</span>
                <span className="modal-meta-value" style={{ fontWeight: 700, color: '#16a34a' }}>
                  {selectedAssignment.activityType ||
                    `Actividad #${selectedAssignment.activityId ?? '-'}`}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Costo Total Mano de Obra</span>
                <span className="modal-meta-value font-mono" style={{ fontSize: '1.15rem', color: '#0f172a' }}>
                  {formatCurrency(selectedAssignment.totalLaborCost)}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Supervisor a Cargo</span>
                <span className="modal-meta-value">
                  {selectedAssignment.supervisor || 'Supervisor General'}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Jornal Laborado</span>
                <span className="modal-meta-value font-mono">
                  {selectedAssignment.hoursWorked} Horas
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Fecha de Asignación</span>
                <span className="modal-meta-value font-mono">
                  {formatDate(selectedAssignment.assignmentDate)}
                </span>
              </div>
            </div>

            <div>
              <span className="modal-meta-label">Observaciones y Directivas de Cuadrilla</span>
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
                {selectedAssignment.notes ||
                  'Personal instruido en protocolos de seguridad y rendimientos de trabajo en campo.'}
              </div>
            </div>

            <div>
              <span
                className="modal-meta-label"
                style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}
              >
                <Users size={16} color="#16a34a" />
                Operarios Asignados
              </span>
              {selectedAssignment.details.length > 0 ? (
                <div
                  className="table-responsive"
                  style={{ border: '1px solid #e2e8f0', borderRadius: 8 }}
                >
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Código Usuario</th>
                        <th>Operario</th>
                        <th>Rol en Cuadrilla</th>
                        <th style={{ textAlign: 'right' }}>Costo Mano de Obra</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedAssignment.details.map((detail) => (
                        <tr key={detail.id}>
                          <td className="font-mono" style={{ color: '#0284c7' }}>
                            {detail.userId}
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {detail.workerName || 'Operario Calificado'}
                          </td>
                          <td>
                            <span className="badge badge-info">
                              {detail.crewRole || 'Operario'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }} className="font-mono">
                            {formatCurrency(detail.laborCost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: '#64748b', fontStyle: 'italic', padding: 8 }}>
                  Sin personal individualizado en este registro.
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
