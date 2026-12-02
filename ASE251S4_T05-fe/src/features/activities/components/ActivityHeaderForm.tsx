import React, { useId } from 'react';
import type { Crop } from '../../crops/types/crop.types';
import { ACTIVITY_TYPES } from '../constants/activityTypes';
import type { ActivityHeaderErrors, ActivityHeaderState } from '../types/activity.types';

export interface ActivityHeaderFormProps {
  header: ActivityHeaderState;
  setHeaderField: <K extends keyof ActivityHeaderState>(
    field: K,
    value: ActivityHeaderState[K],
  ) => void;
  errors: ActivityHeaderErrors;
  showErrors: boolean;
  crops: Crop[];
  disabled?: boolean;
}

export const ActivityHeaderForm: React.FC<ActivityHeaderFormProps> = ({
  header,
  setHeaderField,
  errors,
  showErrors,
  crops,
  disabled = false,
}) => {
  const cropId = useId();
  const cropErrorId = useId();
  const typeId = useId();
  const typeErrorId = useId();
  const descriptionId = useId();
  const descriptionErrorId = useId();

  return (
    <div
      className="card"
      style={{
        padding: '1.25rem',
        marginBottom: '1.5rem',
        background: '#fff',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
      }}
    >
      <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#1e293b', marginBottom: '1rem' }}>
        Datos Generales de la Labor
      </h3>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1rem',
        }}
      >
        <div>
          <label
            htmlFor={cropId}
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#334155',
              marginBottom: '0.25rem',
            }}
          >
            Cultivo Agrícola <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            id={cropId}
            value={header.cropId}
            onChange={(event) =>
              setHeaderField('cropId', event.target.value ? Number(event.target.value) : '')
            }
            disabled={disabled}
            aria-invalid={Boolean(showErrors && errors.cropId)}
            aria-describedby={showErrors && errors.cropId ? cropErrorId : undefined}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${showErrors && errors.cropId ? '#ef4444' : '#cbd5e1'}`,
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          >
            <option value="">-- Seleccione un cultivo activo --</option>
            {crops.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name} ({crop.variety || 'Sin variedad'}) - Parcela{' '}
                {crop.plotName || crop.plotId}
              </option>
            ))}
          </select>
          {showErrors && errors.cropId && (
            <p
              id={cropErrorId}
              role="alert"
              style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}
            >
              {errors.cropId}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={typeId}
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#334155',
              marginBottom: '0.25rem',
            }}
          >
            Tipo de Actividad / Labor <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            id={typeId}
            value={header.activityType}
            onChange={(event) => setHeaderField('activityType', event.target.value)}
            disabled={disabled}
            aria-invalid={Boolean(showErrors && errors.activityType)}
            aria-describedby={showErrors && errors.activityType ? typeErrorId : undefined}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${showErrors && errors.activityType ? '#ef4444' : '#cbd5e1'}`,
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          >
            <option value="">-- Seleccione el tipo de labor --</option>
            {ACTIVITY_TYPES.map((typeOption) => (
              <option key={typeOption} value={typeOption}>
                {typeOption}
              </option>
            ))}
          </select>
          {showErrors && errors.activityType && (
            <p
              id={typeErrorId}
              role="alert"
              style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}
            >
              {errors.activityType}
            </p>
          )}
        </div>
      </div>

      <div style={{ marginTop: '1rem' }}>
        <label
          htmlFor={descriptionId}
          style={{
            display: 'block',
            fontSize: '0.875rem',
            fontWeight: 500,
            color: '#334155',
            marginBottom: '0.25rem',
          }}
        >
          Observaciones Técnicas (Opcional, máx 250 caracteres)
        </label>
        <textarea
          id={descriptionId}
          rows={2}
          value={header.description}
          onChange={(event) => setHeaderField('description', event.target.value)}
          disabled={disabled}
          maxLength={250}
          placeholder="Anotaciones de dosificación, lote o condiciones climáticas..."
          aria-invalid={Boolean(showErrors && errors.description)}
          aria-describedby={showErrors && errors.description ? descriptionErrorId : undefined}
          style={{
            width: '100%',
            padding: '0.5rem 0.75rem',
            borderRadius: '6px',
            border: `1px solid ${showErrors && errors.description ? '#ef4444' : '#cbd5e1'}`,
            backgroundColor: disabled ? '#f1f5f9' : '#fff',
            resize: 'vertical',
          }}
        />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: '#64748b',
          }}
        >
          <span id={descriptionErrorId} role={showErrors && errors.description ? 'alert' : undefined}>
            {showErrors && errors.description ? (
              <span style={{ color: '#ef4444' }}>{errors.description}</span>
            ) : (
              ''
            )}
          </span>
          <span>{header.description.length} / 250</span>
        </div>
      </div>
    </div>
  );
};
