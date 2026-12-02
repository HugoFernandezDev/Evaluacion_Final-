import React from 'react';
import { FileText, Sliders } from 'lucide-react';
import type { GrowthViewMode } from '../../hooks/useCropGrowth';

export interface GrowthModeSwitchProps {
  mode: GrowthViewMode;
  onChange: (mode: GrowthViewMode) => void;
}

export const GrowthModeSwitch: React.FC<GrowthModeSwitchProps> = ({ mode, onChange }) => (
  <div className="growth-mode-switch" role="group" aria-label="Modo de visualización">
    <button
      type="button"
      className={`mode-btn ${mode === 'REAL' ? 'active' : ''}`}
      aria-pressed={mode === 'REAL'}
      onClick={() => onChange('REAL')}
      title="Muestra el estado según la última Ficha de Evaluación registrada"
    >
      <FileText size={14} />
      <span>Evaluación de Campo</span>
    </button>
    <button
      type="button"
      className={`mode-btn ${mode === 'MANUAL' ? 'active' : ''}`}
      aria-pressed={mode === 'MANUAL'}
      onClick={() => onChange('MANUAL')}
      title="Guía didáctica interactiva para explorar las 4 etapas del ciclo de vida"
    >
      <Sliders size={14} />
      <span>Guía de Etapas</span>
    </button>
  </div>
);
