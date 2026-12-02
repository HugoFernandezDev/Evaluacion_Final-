import React from 'react';
import { Edit2, Eye, RotateCcw, Trash2 } from 'lucide-react';
import { EmptyListState } from '../../../shared/components/EmptyListState';
import { formatDate } from '../../../shared/utils/formatters';
import type { User } from '../types/user.types';
import { normalizeRole, USER_ROLE_BADGES, USER_ROLE_LABELS } from '../../../shared/constants/roles';

export interface UserTableProps {
  items: User[];
  totalCatalogCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onRestore: (user: User) => void;
  onViewDetails?: (user: User) => void;
  loading: boolean;
  loadError?: string | null;
}

function renderRoleBadge(role: string): React.ReactNode {
  const normalizedRole = normalizeRole(role);
  return (
    <span className={`badge ${USER_ROLE_BADGES[normalizedRole]}`}>{USER_ROLE_LABELS[normalizedRole]}</span>
  );
}

export const UserTable: React.FC<UserTableProps> = ({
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
        Cargando personal y usuarios...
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
        emptyMessage="Aún no existen usuarios registrados."
        noMatchesMessage="No se encontraron usuarios con los criterios de búsqueda."
        onClearFilters={onClearFilters}
      />
    );
  }

  return (
    <div className="table-container table-responsive" tabIndex={0} role="region" aria-label="Tabla con desplazamiento horizontal">
      <table className="data-table" id="users-table">
        <thead>
          <tr>
            <th>Código / ID</th>
            <th>Nombres y Apellidos</th>
            <th>Correo Electrónico</th>
            <th>Rol</th>
            <th>Contratación</th>
            <th>Estado</th>
            <th style={{ textAlign: 'right' }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const fullName = `${item.firstName} ${item.lastName}`.trim();
            return (
              <tr key={item.id}>
                <td>
                  <span className="code-pill">{item.id}</span>
                </td>
                <td>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{fullName}</div>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{item.email}</td>
                <td>{renderRoleBadge(item.role)}</td>
                <td style={{ color: 'var(--text-dim)' }}>
                  {item.hireDate ? formatDate(item.hireDate) : 'Indefinida'}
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
                        title="Ver ficha técnica del usuario"
                        aria-label={`Ver detalles de ${fullName}`}
                        style={{ color: '#0284c7' }}
                      >
                        <Eye size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => onEdit(item)}
                      title="Editar usuario"
                      aria-label={`Editar ${fullName}`}
                    >
                      <Edit2 size={16} color="var(--emerald-400)" />
                    </button>
                    {item.active ? (
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => onDelete(item)}
                        title="Desactivar usuario"
                        aria-label={`Desactivar ${fullName}`}
                      >
                        <Trash2 size={16} color="var(--accent-rose)" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => onRestore(item)}
                        title="Restaurar usuario"
                        aria-label={`Restaurar ${fullName}`}
                      >
                        <RotateCcw size={16} color="var(--accent-cyan)" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
