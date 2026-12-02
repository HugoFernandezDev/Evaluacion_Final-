import React, { useId, useState } from 'react';
import type { HarvestHeaderErrors, HarvestHeaderState } from '../types/harvest.types';
import { getTodayIsoDate } from '../utils/harvestCalculations';

export interface HarvestHeaderFormProps {
  header: HarvestHeaderState;
  setHeaderField: <K extends keyof HarvestHeaderState>(
    field: K,
    value: HarvestHeaderState[K],
  ) => void;
  errors: HarvestHeaderErrors;
  showErrors: boolean;
  disabled?: boolean;
}

export const HarvestHeaderForm: React.FC<HarvestHeaderFormProps> = ({
  header,
  setHeaderField,
  errors,
  showErrors,
  disabled = false,
}) => {
  const dateId = useId();
  const dateErrorId = useId();
  const supervisorId = useId();
  const supervisorErrorId = useId();
  const [maxDate] = useState(getTodayIsoDate);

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
        Datos Principales de la Cosecha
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
            htmlFor={dateId}
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#334155',
              marginBottom: '0.25rem',
            }}
          >
            Fecha de Cosecha <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id={dateId}
            type="date"
            value={header.harvestDate}
            onChange={(event) => setHeaderField('harvestDate', event.target.value)}
            disabled={disabled}
            max={maxDate}
            aria-invalid={Boolean(showErrors && errors.harvestDate)}
            aria-describedby={showErrors && errors.harvestDate ? dateErrorId : undefined}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${showErrors && errors.harvestDate ? '#ef4444' : '#cbd5e1'}`,
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          />
          {showErrors && errors.harvestDate && (
            <p
              id={dateErrorId}
              role="alert"
              style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}
            >
              {errors.harvestDate}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={supervisorId}
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#334155',
              marginBottom: '0.25rem',
            }}
          >
            Responsable / Supervisor de Cosecha <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id={supervisorId}
            type="text"
            placeholder="Ejm: Ing. Carlos Ramos"
            value={header.supervisor}
            onChange={(event) => setHeaderField('supervisor', event.target.value)}
            disabled={disabled}
            aria-invalid={Boolean(showErrors && errors.supervisor)}
            aria-describedby={showErrors && errors.supervisor ? supervisorErrorId : undefined}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${showErrors && errors.supervisor ? '#ef4444' : '#cbd5e1'}`,
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          />
          {showErrors && errors.supervisor && (
            <p
              id={supervisorErrorId}
              role="alert"
              style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}
            >
              {errors.supervisor}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
