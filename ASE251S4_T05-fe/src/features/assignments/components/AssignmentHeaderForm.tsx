import React, { useId } from 'react';
import type { CropActivity } from '../../activities/types/activity.types';
import type { AssignmentHeaderErrors, AssignmentHeaderState } from '../types/assignment.types';

export interface AssignmentHeaderFormProps {
  header: AssignmentHeaderState;
  setHeaderField: <K extends keyof AssignmentHeaderState>(
    field: K,
    value: AssignmentHeaderState[K],
  ) => void;
  errors: AssignmentHeaderErrors;
  showErrors: boolean;
  activities: CropActivity[];
  disabled?: boolean;
}

export const AssignmentHeaderForm: React.FC<AssignmentHeaderFormProps> = ({
  header,
  setHeaderField,
  errors,
  showErrors,
  activities,
  disabled = false,
}) => {
  const activityId = useId();
  const activityErrorId = useId();
  const hoursId = useId();
  const hoursErrorId = useId();
  const notesId = useId();
  const notesErrorId = useId();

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
        Datos Generales de la Asignación de Cuadrilla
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
            htmlFor={activityId}
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#334155',
              marginBottom: '0.25rem',
            }}
          >
            Actividad de Cultivo <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            id={activityId}
            value={header.activityId}
            onChange={(event) =>
              setHeaderField('activityId', event.target.value ? Number(event.target.value) : '')
            }
            disabled={disabled}
            aria-invalid={Boolean(showErrors && errors.activityId)}
            aria-describedby={showErrors && errors.activityId ? activityErrorId : undefined}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${showErrors && errors.activityId ? '#ef4444' : '#cbd5e1'}`,
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          >
            <option value="">-- Seleccione una actividad activa --</option>
            {activities.map((activity) => (
              <option key={activity.id} value={activity.id}>
                #ACT-{String(activity.id).padStart(3, '0')} - {activity.activityType} (
                {activity.cropName || `Cultivo #${activity.cropId}`})
              </option>
            ))}
          </select>
          {showErrors && errors.activityId && (
            <p
              id={activityErrorId}
              role="alert"
              style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}
            >
              {errors.activityId}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={hoursId}
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#334155',
              marginBottom: '0.25rem',
            }}
          >
            Horas Trabajadas por Jornal <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <input
            id={hoursId}
            type="number"
            step="0.5"
            min="0.1"
            max="24"
            value={header.hoursWorked}
            onChange={(event) =>
              setHeaderField('hoursWorked', event.target.value === '' ? '' : Number(event.target.value))
            }
            disabled={disabled}
            placeholder="Ejm: 8"
            aria-invalid={Boolean(showErrors && errors.hoursWorked)}
            aria-describedby={showErrors && errors.hoursWorked ? hoursErrorId : undefined}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: `1px solid ${showErrors && errors.hoursWorked ? '#ef4444' : '#cbd5e1'}`,
              backgroundColor: disabled ? '#f1f5f9' : '#fff',
            }}
          />
          {showErrors && errors.hoursWorked && (
            <p
              id={hoursErrorId}
              role="alert"
              style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}
            >
              {errors.hoursWorked}
            </p>
          )}
        </div>
      </div>

      <div style={{ marginTop: '1rem' }}>
        <label
          htmlFor={notesId}
          style={{
            display: 'block',
            fontSize: '0.875rem',
            fontWeight: 500,
            color: '#334155',
            marginBottom: '0.25rem',
          }}
        >
          Observaciones de la Cuadrilla (Opcional, máx 250 caracteres)
        </label>
        <textarea
          id={notesId}
          rows={2}
          value={header.notes}
          onChange={(event) => setHeaderField('notes', event.target.value)}
          disabled={disabled}
          maxLength={250}
          placeholder="Condiciones del turno, cuadrilla a cargo, sector asignado..."
          aria-invalid={Boolean(showErrors && errors.notes)}
          aria-describedby={showErrors && errors.notes ? notesErrorId : undefined}
          style={{
            width: '100%',
            padding: '0.5rem 0.75rem',
            borderRadius: '6px',
            border: `1px solid ${showErrors && errors.notes ? '#ef4444' : '#cbd5e1'}`,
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
          <span id={notesErrorId} role={showErrors && errors.notes ? 'alert' : undefined}>
            {showErrors && errors.notes ? (
              <span style={{ color: '#ef4444' }}>{errors.notes}</span>
            ) : (
              ''
            )}
          </span>
          <span>{header.notes.length} / 250</span>
        </div>
      </div>
    </div>
  );
};
