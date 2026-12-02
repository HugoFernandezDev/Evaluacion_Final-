import React, { useId, useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { formatKilos, formatPercent } from '../../../shared/utils/formatters';
import type { Crop } from '../../crops/types/crop.types';
import type { EnrichedHarvestLine } from '../types/harvest.types';
import { MAX_SPOILAGE_PERCENT } from '../utils/harvestCalculations';

export interface HarvestDetailTableProps {
  lines: EnrichedHarvestLine[];
  availableCrops: Crop[];
  addLine: (cropId: number) => void;
  updateLine: (
    cropId: number,
    field: 'optimalKilos' | 'spoilageKilos',
    value: number | '',
  ) => void;
  removeLine: (cropId: number) => void;
  totalGlobalKilos: number;
  totalOptimalKilos: number;
  totalSpoilageKilos: number;
  globalSpoilagePercentage: number;
  showErrors: boolean;
  disabled?: boolean;
}

export const HarvestDetailTable: React.FC<HarvestDetailTableProps> = ({
  lines,
  availableCrops,
  addLine,
  updateLine,
  removeLine,
  totalGlobalKilos,
  totalOptimalKilos,
  totalSpoilageKilos,
  globalSpoilagePercentage,
  showErrors,
  disabled = false,
}) => {
  const lineErrorIdPrefix = useId();
  const [selectedCropId, setSelectedCropId] = useState<number | ''>('');

  const selectableCrops = availableCrops.filter(
    (crop) => !lines.some((line) => line.cropId === crop.id),
  );

  const handleAdd = () => {
    if (!selectedCropId) return;
    addLine(Number(selectedCropId));
    setSelectedCropId('');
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
            Cultivos Cosechados y Pesaje
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Registre kilos óptimos y merma. Regla agronómica:{' '}
            <strong>la merma no puede superar el {MAX_SPOILAGE_PERCENT}%</strong> del total.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select
            aria-label="Seleccionar cultivo para cosecha"
            value={selectedCropId}
            onChange={(event) =>
              setSelectedCropId(event.target.value ? Number(event.target.value) : '')
            }
            disabled={disabled || selectableCrops.length === 0}
            style={{
              padding: '0.45rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              minWidth: '240px',
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          >
            <option value="">-- Seleccionar Cultivo --</option>
            {selectableCrops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name} ({crop.variety || 'Sin variedad'}) - Parcela{' '}
                {crop.plotName || crop.plotId}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAdd}
            disabled={disabled || !selectedCropId}
          >
            <Plus size={16} />
            <span>Agregar Cultivo</span>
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
          <AlertCircle size={16} /> Debe agregar al menos un cultivo cosechado a la lista.
        </div>
      )}

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>CULTIVO</th>
              <th>VARIEDAD / PARCELA</th>
              <th style={{ textAlign: 'center', width: 150 }}>KILOS ÓPTIMOS (KG)</th>
              <th style={{ textAlign: 'center', width: 150 }}>KILOS MERMA (KG)</th>
              <th style={{ textAlign: 'right' }}>TOTAL KG</th>
              <th style={{ textAlign: 'center', width: 130 }}>% MERMA</th>
              <th style={{ textAlign: 'center', width: 80 }}>ACCIONES</th>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#94a3b8' }}>
                  No se han registrado cultivos para esta cosecha. Seleccione uno arriba.
                </td>
              </tr>
            ) : (
              lines.map((line) => {
                const exceedsLimit = line.spoilagePercentage > MAX_SPOILAGE_PERCENT;
                return (
                  <tr key={line.cropId}>
                    <td style={{ fontWeight: 500, color: '#1e293b' }}>
                      {line.cropName}
                      {line.error && (
                        <div
                        id={`${lineErrorIdPrefix}-${line.cropId}`}
                        role="alert"
                        style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}
                      >
                          {line.error}
                        </div>
                      )}
                    </td>
                    <td style={{ color: '#64748b' }}>
                      {line.variety} (Parcela {line.plotLabel})
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        aria-label={`Kilos óptimos para ${line.cropName}`}
                        aria-invalid={Boolean(line.error)}
                        aria-describedby={line.error ? `${lineErrorIdPrefix}-${line.cropId}` : undefined}
                        value={line.optimalKilos}
                        onChange={(event) =>
                          updateLine(
                            line.cropId,
                            'optimalKilos',
                            event.target.value === '' ? '' : Number(event.target.value),
                          )
                        }
                        disabled={disabled}
                        style={{
                          width: '100px',
                          padding: '0.35rem',
                          textAlign: 'center',
                          borderRadius: '4px',
                          border: `1px solid ${line.error && line.numericOptimalKilos < 0 ? '#ef4444' : '#cbd5e1'}`,
                          backgroundColor: disabled ? '#f1f5f9' : '#fff',
                        }}
                      />
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        aria-label={`Kilos merma para ${line.cropName}`}
                        aria-invalid={Boolean(line.error)}
                        aria-describedby={line.error ? `${lineErrorIdPrefix}-${line.cropId}` : undefined}
                        value={line.spoilageKilos}
                        onChange={(event) =>
                          updateLine(
                            line.cropId,
                            'spoilageKilos',
                            event.target.value === '' ? '' : Number(event.target.value),
                          )
                        }
                        disabled={disabled}
                        style={{
                          width: '100px',
                          padding: '0.35rem',
                          textAlign: 'center',
                          borderRadius: '4px',
                          border: `1px solid ${exceedsLimit ? '#ef4444' : '#cbd5e1'}`,
                          backgroundColor: disabled ? '#f1f5f9' : '#fff',
                        }}
                      />
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                      {formatKilos(line.totalKilos)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className={exceedsLimit ? 'badge badge-danger' : 'badge badge-success'}
                      >
                        {formatPercent(line.spoilagePercentage, 1)}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => removeLine(line.cropId)}
                        disabled={disabled}
                        title="Quitar cultivo"
                        aria-label={`Quitar ${line.cropName}`}
                        style={{ color: disabled ? '#cbd5e1' : '#ef4444' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: '2px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
              <td colSpan={2} style={{ textAlign: 'right', fontWeight: 700, color: '#1e293b' }}>
                TOTALES DE COSECHA:
              </td>
              <td style={{ textAlign: 'center', fontWeight: 700, color: '#16a34a' }}>
                {formatKilos(totalOptimalKilos)}
              </td>
              <td style={{ textAlign: 'center', fontWeight: 700, color: '#d97706' }}>
                {formatKilos(totalSpoilageKilos)}
              </td>
              <td style={{ textAlign: 'right', fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                {formatKilos(totalGlobalKilos)}
              </td>
              <td
                style={{
                  textAlign: 'center',
                  fontWeight: 700,
                  color: globalSpoilagePercentage > MAX_SPOILAGE_PERCENT ? '#dc2626' : '#15803d',
                }}
              >
                {formatPercent(globalSpoilagePercentage, 1)} global
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
