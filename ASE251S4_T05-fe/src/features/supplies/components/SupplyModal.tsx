import React, { useId, useRef, useState } from 'react';
import { Modal } from '../../../shared/components/Modal';
import type { SubmitState } from '../../../shared/types/common.types';
import type { Supply, SupplyFormData } from '../types/supply.types';
import {
  EMPTY_SUPPLY_DRAFT,
  type SupplyDraft,
  validateSupplyDraft,
} from '../utils/supplyValidation';
import { fieldErrorProps } from '../../../shared/utils/fieldErrors';

export interface SupplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: SupplyFormData) => Promise<void>;
  initialData?: Supply | null;
}

function buildInitialDraft(initialData?: Supply | null): SupplyDraft {
  if (!initialData) return EMPTY_SUPPLY_DRAFT;
  return {
    name: initialData.name,
    description: initialData.description ?? '',
    unitPrice: String(initialData.unitPrice),
    stock: String(initialData.stock),
    unitOfMeasure: initialData.unitOfMeasure || 'kg',
    supplyType: initialData.supplyType || 'FERTILIZANTE',
    supplier: initialData.supplier ?? '',
    presentation: initialData.presentation ?? '',
  };
}

const SupplyModalContent: React.FC<Omit<SupplyModalProps, 'isOpen'>> = ({
  onClose,
  onSave,
  initialData,
}) => {
  const formId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState<SupplyDraft>(() => buildInitialDraft(initialData));
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });
  const [invalidField, setInvalidField] = useState<keyof SupplyDraft | null>(null);
  const [sourceData, setSourceData] = useState(initialData);
  if (sourceData !== initialData) {
    setSourceData(initialData);
    setDraft(buildInitialDraft(initialData));
    setInvalidField(null);
    setSubmitState({ status: 'idle' });
  }
  const submittingRef = useRef(false);

  const isSubmitting = submitState.status === 'submitting';
  const errorMessage = submitState.status === 'error' ? submitState.message : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validation = validateSupplyDraft(draft);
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
        message: error instanceof Error ? error.message : 'Error al guardar el insumo.',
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
      title={initialData ? 'Editar Insumo Agrícola' : 'Nuevo Insumo Agrícola'}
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
            id="btn-save-supply"
          >
            {isSubmitting ? 'Guardando...' : initialData ? 'Actualizar' : 'Crear Insumo'}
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
          <label className="form-label" htmlFor="input-supply-name">
            Nombre del Insumo *
          </label>
          <input
            type="text"
            className="form-control"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            placeholder="Ej: Urea Granulada 46% N"
            required
            {...fieldErrorProps(invalidField, 'name', errorId)}
            id="input-supply-name"
          />
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="select-supply-type">
              Tipo de Insumo *
            </label>
            <select
              className="form-control"
              value={draft.supplyType}
              onChange={(event) => setDraft({ ...draft, supplyType: event.target.value })}
              id="select-supply-type"
              {...fieldErrorProps(invalidField, 'supplyType', errorId)}
            >
              <option value="FERTILIZANTE">FERTILIZANTE</option>
              <option value="PESTICIDA">PESTICIDA</option>
              <option value="HERBICIDA">HERBICIDA</option>
              <option value="FUNGICIDA">FUNGICIDA</option>
              <option value="SEMILLA">SEMILLA</option>
              <option value="OTRO">OTRO</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="select-supply-unit">
              Unidad de Medida *
            </label>
            <select
              className="form-control"
              value={draft.unitOfMeasure}
              onChange={(event) => setDraft({ ...draft, unitOfMeasure: event.target.value })}
              id="select-supply-unit"
              {...fieldErrorProps(invalidField, 'unitOfMeasure', errorId)}
            >
              <option value="kg">kg (Kilogramo)</option>
              <option value="g">g (Gramo)</option>
              <option value="L">L (Litro)</option>
              <option value="ml">ml (Mililitro)</option>
              <option value="unidad">unidad</option>
              <option value="bolsa">bolsa</option>
              <option value="saco">saco</option>
              <option value="bidon">bidon</option>
              <option value="tonelada">tonelada</option>
            </select>
          </div>
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-supply-price">
              Precio Unitario (S/.) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="form-control"
              value={draft.unitPrice}
              onChange={(event) => setDraft({ ...draft, unitPrice: event.target.value })}
              required
              {...fieldErrorProps(invalidField, 'unitPrice', errorId)}
              id="input-supply-price"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="input-supply-stock">
              Stock Disponible *
            </label>
            <input
              type="number"
              step="1"
              min="0"
              className="form-control"
              value={draft.stock}
              onChange={(event) => setDraft({ ...draft, stock: event.target.value })}
              required
              {...fieldErrorProps(invalidField, 'stock', errorId)}
              id="input-supply-stock"
            />
          </div>
        </div>

        <div className="form-row" style={{ marginBottom: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="input-supply-supplier">
              Proveedor
            </label>
            <input
              type="text"
              className="form-control"
              value={draft.supplier}
              onChange={(event) => setDraft({ ...draft, supplier: event.target.value })}
              placeholder="Ej: Fertisur S.A.C."
              id="input-supply-supplier"
              {...fieldErrorProps(invalidField, 'supplier', errorId)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="input-supply-presentation">
              Presentación
            </label>
            <input
              type="text"
              className="form-control"
              value={draft.presentation}
              onChange={(event) => setDraft({ ...draft, presentation: event.target.value })}
              placeholder="Ej: Saco 50kg"
              id="input-supply-presentation"
              {...fieldErrorProps(invalidField, 'presentation', errorId)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="input-supply-description">
            Descripción Técnica
          </label>
          <textarea
            className="form-control"
            rows={2}
            value={draft.description}
            onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            placeholder="Detalles sobre uso, concentración, lote..."
            id="input-supply-description"
            {...fieldErrorProps(invalidField, 'description', errorId)}
          />
        </div>
      </form>
    </Modal>
  );
};

export const SupplyModal: React.FC<SupplyModalProps> = ({ isOpen, ...props }) => {
  if (!isOpen) return null;
  return <SupplyModalContent key={props.initialData?.id ?? 'new'} {...props} />;
};
