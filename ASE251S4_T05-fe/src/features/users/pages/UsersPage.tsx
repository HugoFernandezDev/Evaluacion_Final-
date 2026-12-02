import React, { useCallback, useState } from 'react';
import { FileSpreadsheet, FileText, Plus, Search, Users } from 'lucide-react';
import { StatusFilterTabs } from '../../../shared/components/StatusFilterTabs';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { FeedbackBanner } from '../../../shared/components/FeedbackBanner';
import { Modal } from '../../../shared/components/Modal';
import { Pagination } from '../../../shared/components/Pagination';
import { useFilteredPagination } from '../../../shared/hooks/useFilteredPagination';
import { formatDate } from '../../../shared/utils/formatters';
import { UserModal } from '../components/UserModal';
import { UserTable } from '../components/UserTable';
import { useUsers } from '../hooks/useUsers';
import type { User, UserFormData } from '../types/user.types';
import { normalizeRole, USER_ROLE_PERMISSIONS } from '../../../shared/constants/roles';

function getRolePermissionsSummary(role: string): string {
  return USER_ROLE_PERMISSIONS[normalizeRole(role)];
}

export const UsersPage: React.FC = () => {
  const {
    users,
    loading,
    loadError,
    notice,
    loadUsers,
    saveUser,
    toggleUserStatus,
    exportExcel,
    exportPdf,
    dismissNotice,
  } = useUsers();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    user: User | null;
    action: 'delete' | 'restore';
  }>({ isOpen: false, user: null, action: 'delete' });

  const getIsActive = useCallback((item: User) => item.active, []);
  const matchesQuery = useCallback((item: User, query: string) => {
    const fullName = `${item.firstName} ${item.lastName}`.toLowerCase();
    return (
      item.id.toLowerCase().includes(query) ||
      fullName.includes(query) ||
      item.email.toLowerCase().includes(query) ||
      item.role.toLowerCase().includes(query)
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
    items: users,
    getIsActive,
    matchesQuery,
  });

  const handleSave = async (data: UserFormData) => {
    await saveUser(data, editingUser?.id);
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog.user) return;
    await toggleUserStatus(confirmDialog.user, confirmDialog.action);
  };

  return (
    <div className="content-page">
      <div className="page-header">
        <div className="page-title-group">
          <h1>
            <Users size={28} color="var(--emerald-400)" />
            Gestión de Personal y Roles
            <span className="author-chip">Recursos Humanos</span>
          </h1>
          <p className="page-subtitle">
            Administración de cuentas institucionales, credenciales y asignación de roles de campo
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="export-btn-group">
            <button
              type="button"
              className="btn-export btn-export-excel"
              onClick={() => void exportExcel(filteredItems)}
              title="Descargar nómina en formato Excel"
            >
              <FileSpreadsheet size={16} />
              <span>Exportar Excel</span>
            </button>
            <button
              type="button"
              className="btn-export btn-export-pdf"
              onClick={() => void exportPdf(filteredItems)}
              title="Descargar nómina en formato PDF"
            >
              <FileText size={16} />
              <span>Exportar PDF</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingUser(null);
              setIsModalOpen(true);
            }}
            id="btn-new-user"
          >
            <Plus size={18} />
            <span>Nuevo Usuario</span>
          </button>
        </div>
      </div>

      {loadError && (
        <FeedbackBanner tone="error" message={loadError} onRetry={() => void loadUsers()} />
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
            placeholder="Buscar por código, nombre, apellido, correo o rol..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar usuarios"
            id="search-users"
          />
        </div>

        <div className="filter-actions">
          <StatusFilterTabs
            value={statusFilter}
            onChange={setStatusFilter}
            counts={{ ALL: users.length, ACTIVE: activeCount, INACTIVE: inactiveCount }}
            labels={{ ALL: 'Todos', ACTIVE: 'Activos', INACTIVE: 'Inactivos' }}
          />
        </div>
      </div>

      <UserTable
        items={paginatedItems}
        totalCatalogCount={users.length}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        loading={loading}
        loadError={loadError}
        onEdit={(user) => {
          setEditingUser(user);
          setIsModalOpen(true);
        }}
        onDelete={(user) => setConfirmDialog({ isOpen: true, user, action: 'delete' })}
        onRestore={(user) => setConfirmDialog({ isOpen: true, user, action: 'restore' })}
        onViewDetails={setSelectedUser}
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
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="Ficha Técnica de Personal / Operario"
        maxWidth={640}
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setSelectedUser(null)}
          >
            Cerrar
          </button>
        }
      >
        {selectedUser && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Código</span>
                <span className="modal-meta-value font-mono" style={{ color: '#0284c7' }}>
                  {selectedUser.id}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Rol Asignado</span>
                <span className="modal-meta-value" style={{ fontWeight: 700, color: '#16a34a' }}>
                  {selectedUser.role}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Estado de Cuenta</span>
                <span className="modal-meta-value">
                  {selectedUser.active ? 'Activo (Acceso Habilitado)' : 'Inactivo (Suspendido)'}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Fecha de Contratación</span>
                <span className="modal-meta-value font-mono">
                  {selectedUser.hireDate ? formatDate(selectedUser.hireDate) : 'Indefinida'}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Fecha de Nacimiento</span>
                <span className="modal-meta-value font-mono">
                  {selectedUser.birthDate ? formatDate(selectedUser.birthDate) : 'No registrada'}
                </span>
              </div>
              <div className="modal-meta-item">
                <span className="modal-meta-label">Teléfono de Contacto</span>
                <span className="modal-meta-value font-mono">
                  {selectedUser.phone || 'No registrado'}
                </span>
              </div>
            </div>

            <div>
              <span className="modal-meta-label">Nombres y Apellidos Completos</span>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>
                {selectedUser.firstName} {selectedUser.lastName}
              </div>

              <span className="modal-meta-label">Correo Corporativo</span>
              <div
                style={{
                  color: '#0284c7',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 600,
                  marginBottom: 12,
                }}
              >
                {selectedUser.email}
              </div>

              <span className="modal-meta-label">Permisos y Alcance de Sistema</span>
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
                {getRolePermissionsSummary(selectedUser.role)}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <UserModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingUser(null);
        }}
        onSave={handleSave}
        initialData={editingUser}
      />

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmAction}
        title={confirmDialog.action === 'delete' ? 'Desactivar Cuenta' : 'Restaurar Cuenta'}
        message={
          confirmDialog.action === 'delete'
            ? `¿Deseas revocar el acceso y desactivar al usuario "${confirmDialog.user?.firstName ?? ''} ${confirmDialog.user?.lastName ?? ''}"?`
            : `¿Deseas restaurar el acceso al usuario "${confirmDialog.user?.firstName ?? ''} ${confirmDialog.user?.lastName ?? ''}"?`
        }
        confirmText={confirmDialog.action === 'delete' ? 'Sí, Desactivar' : 'Sí, Restaurar'}
        isDanger={confirmDialog.action === 'delete'}
      />
    </div>
  );
};
