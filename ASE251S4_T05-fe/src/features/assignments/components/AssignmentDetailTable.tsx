import React, { useId, useState } from 'react';
import { AlertCircle, Trash2, UserPlus } from 'lucide-react';
import { formatCurrency } from '../../../shared/utils/formatters';
import type { User } from '../../users/types/user.types';
import type { EnrichedAssignmentLine } from '../types/assignment.types';

export interface AssignmentDetailTableProps {
  lines: EnrichedAssignmentLine[];
  availableUsers: User[];
  addLine: (userId: string) => void;
  updateLaborCost: (userId: string, laborCost: number | '') => void;
  removeLine: (userId: string) => void;
  totalLaborCost: number;
  showErrors: boolean;
  disabled?: boolean;
}

export const AssignmentDetailTable: React.FC<AssignmentDetailTableProps> = ({
  lines,
  availableUsers,
  addLine,
  updateLaborCost,
  removeLine,
  totalLaborCost,
  showErrors,
  disabled = false,
}) => {
  const lineErrorIdPrefix = useId();
  const [selectedUserId, setSelectedUserId] = useState('');

  const selectableUsers = availableUsers.filter(
    (user) => !lines.some((line) => line.userId === user.id),
  );

  const handleAdd = () => {
    if (!selectedUserId) return;
    addLine(selectedUserId);
    setSelectedUserId('');
  };

  return (
    <div
      className="card"
      style={{
        padding: '1.25rem',
        background: '#fff',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#1e293b' }}>
            Operarios Asignados a la Cuadrilla
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Seleccione operarios activos para conformar la cuadrilla y defina su costo por jornal
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select
            aria-label="Seleccionar operario activo"
            value={selectedUserId}
            onChange={(event) => setSelectedUserId(event.target.value)}
            disabled={disabled || selectableUsers.length === 0}
            style={{
              padding: '0.45rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              minWidth: '260px',
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          >
            <option value="">-- Seleccionar Operario Activo --</option>
            {selectableUsers.map((user) => (
              <option key={user.id} value={user.id}>
                {user.firstName} {user.lastName} ({user.role})
                {user.phone ? ` - Tel: ${user.phone}` : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAdd}
            disabled={disabled || !selectedUserId}
          >
            <UserPlus size={16} />
            <span>Agregar Operario</span>
          </button>
        </div>
      </div>

      {showErrors && lines.length === 0 && (
        <div
          role="alert"
          style={{
            padding: '0.75rem',
            marginBottom: '1rem',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '6px',
            color: '#b91c1c',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <AlertCircle size={16} /> Debe agregar al menos un operario a la cuadrilla.
        </div>
      )}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>OPERARIO</th>
              <th>ROL</th>
              <th>TELÉFONO</th>
              <th style={{ textAlign: 'center', width: 200 }}>COSTO MANO DE OBRA (S/.)</th>
              <th style={{ textAlign: 'right' }}>SUBTOTAL</th>
              <th style={{ textAlign: 'center', width: 80 }}>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  No se han asignado operarios a la cuadrilla. Seleccione un usuario activo arriba.
                </td>
              </tr>
            ) : (
              lines.map((line) => (
                <tr key={line.userId}>
                  <td style={{ fontWeight: 500, color: '#1e293b' }}>
                    {line.fullName}
                    {line.error && (
                      <div
                        id={`${lineErrorIdPrefix}-${line.userId}`}
                        role="alert"
                        style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}
                      >
                        {line.error}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className="badge badge-info">{line.role}</span>
                  </td>
                  <td style={{ color: '#64748b' }}>{line.phone}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>S/.</span>
                      <input
                        type="number"
                        min="0.01"
                        max="5000"
                        step="0.5"
                        aria-label={`Costo de mano de obra para ${line.fullName}`}
                        aria-invalid={Boolean(line.error)}
                        aria-describedby={line.error ? `${lineErrorIdPrefix}-${line.userId}` : undefined}
                        value={line.laborCost}
                        onChange={(event) =>
                          updateLaborCost(
                            line.userId,
                            event.target.value === '' ? '' : Number(event.target.value),
                          )
                        }
                        disabled={disabled}
                        style={{
                          width: '110px',
                          padding: '0.35rem',
                          textAlign: 'right',
                          borderRadius: '4px',
                          border: `1px solid ${line.error ? '#ef4444' : '#cbd5e1'}`,
                          backgroundColor: disabled ? '#f1f5f9' : '#fff',
                        }}
                      />
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                    {formatCurrency(line.subtotal)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => removeLine(line.userId)}
                      disabled={disabled}
                      title="Quitar de cuadrilla"
                      aria-label={`Quitar a ${line.fullName}`}
                      style={{ color: disabled ? '#cbd5e1' : '#ef4444' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '2px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
              <td colSpan={4} style={{ textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>
                TOTAL COSTO MANO DE OBRA CUADRILLA:
              </td>
              <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '1rem', color: '#0284c7' }}>
                {formatCurrency(totalLaborCost)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
