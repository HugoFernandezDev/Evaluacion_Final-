import React, { useId, useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../../shared/utils/formatters';
import type { Supply } from '../../supplies/types/supply.types';
import type { EnrichedActivityLine } from '../types/activity.types';

export interface ActivityDetailTableProps {
  lines: EnrichedActivityLine[];
  availableSupplies: Supply[];
  addLine: (supplyId: string) => void;
  updateQuantity: (supplyId: string, quantity: number | '') => void;
  removeLine: (supplyId: string) => void;
  totalCost: number;
  showErrors: boolean;
  disabled?: boolean;
}

export const ActivityDetailTable: React.FC<ActivityDetailTableProps> = ({
  lines,
  availableSupplies,
  addLine,
  updateQuantity,
  removeLine,
  totalCost,
  showErrors,
  disabled = false,
}) => {
  const lineErrorIdPrefix = useId();
  const [selectedSupplyId, setSelectedSupplyId] = useState('');

  const selectableSupplies = availableSupplies.filter(
    (supply) => supply.stock > 0 && !lines.some((line) => line.supplyId === supply.id),
  );

  const handleAdd = () => {
    if (!selectedSupplyId) return;
    addLine(selectedSupplyId);
    setSelectedSupplyId('');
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
            Insumos Consumidos en Campo
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Agregue los insumos químicos o biológicos con stock disponible y asigne la cantidad
            consumida
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select
            aria-label="Seleccionar insumo"
            value={selectedSupplyId}
            onChange={(event) => setSelectedSupplyId(event.target.value)}
            disabled={disabled || selectableSupplies.length === 0}
            style={{
              padding: '0.45rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              minWidth: '240px',
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          >
            <option value="">-- Seleccionar Insumo --</option>
            {selectableSupplies.map((supply) => (
              <option key={supply.id} value={supply.id}>
                {supply.name} ({supply.supplyType}) - Stock: {supply.stock} {supply.unitOfMeasure}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAdd}
            disabled={disabled || !selectedSupplyId}
          >
            <Plus size={16} />
            <span>Agregar Insumo</span>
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
          <AlertCircle size={16} /> Debe agregar al menos un insumo al detalle de la labor.
        </div>
      )}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>INSUMO</th>
              <th>CATEGORÍA</th>
              <th style={{ textAlign: 'right' }}>STOCK DISP.</th>
              <th style={{ textAlign: 'right' }}>PRECIO REF.</th>
              <th style={{ textAlign: 'center', width: 160 }}>CANTIDAD</th>
              <th style={{ textAlign: 'right' }}>SUBTOTAL</th>
              <th style={{ textAlign: 'center', width: 80 }}>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  No se han agregado insumos a la labor. Utilice el selector superior para añadir
                  ítems.
                </td>
              </tr>
            ) : (
              lines.map((line) => (
                <tr key={line.supplyId}>
                  <td style={{ fontWeight: 500, color: '#1e293b' }}>
                    {line.supplyName}
                    {line.error && (
                      <div
                        id={`${lineErrorIdPrefix}-${line.supplyId}`}
                        role="alert"
                        style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}
                      >
                        {line.error}
                      </div>
                    )}
                  </td>
                  <td style={{ color: '#64748b' }}>{line.supplyType}</td>
                  <td style={{ textAlign: 'right', color: '#64748b' }}>
                    {line.availableStock} {line.unitOfMeasure}
                  </td>
                  <td style={{ textAlign: 'right', color: '#64748b' }}>
                    {formatCurrency(line.unitPrice)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <input
                        type="number"
                        min={1}
                        max={line.availableStock}
                        step={1}
                        aria-label={`Cantidad para ${line.supplyName}`}
                        aria-invalid={Boolean(line.error)}
                        aria-describedby={line.error ? `${lineErrorIdPrefix}-${line.supplyId}` : undefined}
                        value={line.quantity}
                        onChange={(event) =>
                          updateQuantity(
                            line.supplyId,
                            event.target.value === '' ? '' : Number(event.target.value),
                          )
                        }
                        disabled={disabled}
                        style={{
                          width: '80px',
                          padding: '0.35rem',
                          textAlign: 'center',
                          borderRadius: '4px',
                          border: `1px solid ${line.error ? '#ef4444' : '#cbd5e1'}`,
                          backgroundColor: disabled ? '#f1f5f9' : '#fff',
                        }}
                      />
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {line.unitOfMeasure}
                      </span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                    {formatCurrency(line.subtotal)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => removeLine(line.supplyId)}
                      disabled={disabled}
                      title="Quitar insumo"
                      aria-label={`Quitar ${line.supplyName}`}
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
              <td colSpan={5} style={{ textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>
                TOTAL COSTO ESTIMADO INSUMOS:
              </td>
              <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '1rem', color: '#16a34a' }}>
                {formatCurrency(totalCost)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
