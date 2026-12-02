import React from 'react';
import { ArrowLeft, Save, Truck } from 'lucide-react';
import { MAX_SPOILAGE_PERCENT } from '../utils/harvestCalculations';

export interface NewHarvestToolbarProps {
  submitting: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

export const NewHarvestToolbar: React.FC<NewHarvestToolbarProps> = ({
  submitting,
  onBack,
  onConfirm,
}) => (
  <div className="transaction-toolbar">
    <div>
      <button type="button" className="btn-link-back" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" /> Volver a Cosechas
      </button>
      <h1 className="transaction-title">
        <Truck className="transaction-title__icon" aria-hidden="true" /> Nuevo Registro de Cosecha
        (Transaccional)
      </h1>
      <p className="transaction-subtitle">
        Registre lotes cosechados con kilos óptimos, merma y verificación en tiempo real del límite
        del {MAX_SPOILAGE_PERCENT}%
      </p>
    </div>

    <div className="transaction-toolbar__actions">
      <button type="button" className="btn btn-secondary" onClick={onBack} disabled={submitting}>
        Cancelar
      </button>
      <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={submitting}>
        <Save size={18} aria-hidden="true" />
        <span>{submitting ? 'Registrando cosecha…' : 'Confirmar Cosecha'}</span>
      </button>
    </div>
  </div>
);
