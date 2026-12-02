import React, { useId, useRef, useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import type { SubmitState } from '../../../shared/types/common.types';
import type { Plot, PlotFormData } from '../types/plot.types';
import {
  EMPTY_PLOT_DRAFT,
  mapPlotToDraft,
  type PlotDraft,
  validatePlotDraft,
} from '../utils/plotValidation';
import { usePlotSupervisors } from '../hooks/usePlotSupervisors';
import { fieldErrorProps } from '../../../shared/utils/fieldErrors';

export interface PlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: PlotFormData) => Promise<void>;
  initialData?: Plot | null;
}

const PlotModalContent: React.FC<Omit<PlotModalProps, 'isOpen'>> = ({
  onClose,
  onSave,
  initialData,
}) => {
  const formId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState<PlotDraft>(() =>
    initialData ? mapPlotToDraft(initialData) : EMPTY_PLOT_DRAFT,
  );
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const [invalidField, setInvalidField] = useState<keyof PlotDraft | null>(null);
  const [sourceData, setSourceData] = useState(initialData);
  if (sourceData !== initialData) {
    setSourceData(initialData);
    setDraft(initialData ? mapPlotToDraft(initialData) : EMPTY_PLOT_DRAFT);
    setInvalidField(null);
    setSubmitState({ status: 'idle' });
  }
  const submittingRef = useRef(false);
  const { names, loadFailed } = usePlotSupervisors();
  // Keep a saved manager selectable even if that user is now inactive.
  const supervisorOptions =
    draft.supervisor && !names.includes(draft.supervisor) ? [draft.supervisor, ...names] : names;

  const isSubmitting = submitState.status === 'submitting';
  const errorMessage = submitState.status === 'error' ? submitState.message : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validation = validatePlotDraft(draft);
    if (validation.error || !validation.data) {
      setInvalidField(validation.field ?? null);
      setSubmitState({ status: 'error', message: validation.error ?? 'Datos inválidos.' });
      return;
    }

    submittingRef.current = true;
    setInvalidField(null);
    setSubmitState({ status: 'submitting' });
    try {
      await onSave(validation.data);
      setSubmitState({ status: 'idle' });
      onClose();
    } catch (error: unknown) {
      setSubmitState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Error al guardar la parcela.',
      });
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={initialData ? 'Editar Parcela de Cultivo' : 'Nueva Parcela de Cultivo'}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            className="btn btn-primary"
            disabled={isSubmitting}
            id="btn-save-plot"
          >
            {isSubmitting ? 'Guardando...' : initialData ? 'Actualizar' : 'Crear Parcela'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
        <p className="sr-only" role="status" aria-live="polite">
          {isSubmitting ? 'Guardando cambios, espere...' : ''}
        </p>
        {errorMessage && (
          <div
            id={errorId}
            role="alert"
            aria-live="assertive"
            style={{
              padding: '8px 12px',
              borderRadius: 6,
              background: '#fee2e2',
              border: '1px solid #f87171',
              color: '#991b1b',
              fontSize: '0.85rem',
              marginBottom: 14,
            }}
          >
            {errorMessage}
          </div>
        )}

        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="input-plot-name">
            Nombre de la Parcela *
          </label>
          <input
            type="text"
            className="form-control"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            placeholder="Ej: Parcela Norte A - Sector 1"
            required
            {...fieldErrorProps(invalidField, 'name', errorId)}
            id="input-plot-name"
          />
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-plot-area">
              Superficie (Hectáreas) *
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              className="form-control"
              value={draft.areaHectares}
              onChange={(event) => setDraft({ ...draft, areaHectares: event.target.value })}
              required
              {...fieldErrorProps(invalidField, 'areaHectares', errorId)}
              id="input-plot-area"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="select-plot-soil">
              Tipo de Suelo *
            </label>
            <select
              className="form-control"
              value={draft.soilType}
              onChange={(event) => setDraft({ ...draft, soilType: event.target.value })}
              id="select-plot-soil"
              {...fieldErrorProps(invalidField, 'soilType', errorId)}
            >
              <option value="Franco">Franco</option>
              <option value="Franco Arenoso">Franco Arenoso</option>
              <option value="Arenoso">Arenoso</option>
              <option value="Franco Limoso">Franco Limoso</option>
              <option value="Arcilloso">Arcilloso</option>
            </select>
          </div>
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="select-plot-irrigation">
              Estado de Riego *
            </label>
            <select
              className="form-control"
              value={draft.irrigationStatus}
              onChange={(event) => setDraft({ ...draft, irrigationStatus: event.target.value })}
              id="select-plot-irrigation"
              {...fieldErrorProps(invalidField, 'irrigationStatus', errorId)}
            >
              <option value="Completo">Completo (Goteo/Aspersión)</option>
              <option value="En Proceso">En Proceso</option>
              <option value="Pendiente">Pendiente</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="select-plot-supervisor">
              Responsable Técnico
            </label>
            <select
              className="form-control"
              value={draft.supervisor}
              onChange={(event) => setDraft({ ...draft, supervisor: event.target.value })}
              id="select-plot-supervisor"
              {...fieldErrorProps(invalidField, 'supervisor', errorId)}
            >
              <option value="">Seleccione un usuario</option>
              {supervisorOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            {loadFailed && (
              <small role="alert" style={{ color: '#991b1b' }}>
                No se pudo cargar la lista de usuarios.
              </small>
            )}
          </div>
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-plot-production">
              Producción Estimada
            </label>
            <input
              type="text"
              className="form-control"
              value={draft.estimatedProduction}
              onChange={(event) => setDraft({ ...draft, estimatedProduction: event.target.value })}
              placeholder="Ej: 25 Toneladas"
              id="input-plot-production"
              {...fieldErrorProps(invalidField, 'estimatedProduction', errorId)}
            />
          </div>
        </div>

        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="input-plot-location">
            Ubicación Geográfica / Sector
          </label>
          <input
            type="text"
            className="form-control"
            value={draft.location}
            onChange={(event) => setDraft({ ...draft, location: event.target.value })}
            placeholder="Ej: Sector Norte Km 14, Valle Cañete"
            id="input-plot-location"
            {...fieldErrorProps(invalidField, 'location', errorId)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="input-plot-notes">
            Observaciones Agronómicas
          </label>
          <textarea
            className="form-control"
            rows={2}
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            placeholder="Detalles sobre historial de plagas, drenaje o análisis de suelo..."
            id="input-plot-notes"
            {...fieldErrorProps(invalidField, 'notes', errorId)}
          />
        </div>
      </form>
    </Modal>
  );
};

export const PlotModal: React.FC<PlotModalProps> = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <PlotModalContent key={props.initialData?.id ?? 'new'} {...props} />;
};
