import React from 'react';
import { Leaf, Sliders } from 'lucide-react';
import {
  MAX_STAGE_PROGRESS,
  MIN_STAGE_PROGRESS,
  PHENOLOGICAL_STAGES,
} from '../../constants/phenologicalStages';
import type { PhenologicalStageInfo } from '../../constants/phenologicalStages';

export interface GrowthStageGuideProps {
  stageProgress: number;
  currentStage: number;
  stageInfo: PhenologicalStageInfo;
  onProgressChange: (progress: number) => void;
  onStageSelect: (stage: number) => void;
}

export const GrowthStageGuide: React.FC<GrowthStageGuideProps> = ({
  stageProgress,
  currentStage,
  stageInfo,
  onProgressChange,
  onStageSelect,
}) => (
  <div className="growth-controls-footer">
    <div className="growth-slider-bar">
      <div className="slider-meta">
        <span className="slider-label">
          <Sliders size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Progreso del Ciclo Biológico:
        </span>
        <span className="slider-pct font-mono">{stageProgress}%</span>
      </div>

      <input
        type="range"
        min={MIN_STAGE_PROGRESS}
        max={MAX_STAGE_PROGRESS}
        value={stageProgress}
        onChange={(event) => onProgressChange(Number(event.target.value))}
        className="growth-range-slider"
        id="growth-slider-input"
        aria-label="Avance del ciclo fenológico"
      />
    </div>

    <div className="growth-stage-tabs">
      {PHENOLOGICAL_STAGES.map((stage) => (
        <button
          key={stage.num}
          type="button"
          className={`stage-tab-btn ${currentStage === stage.num ? 'active' : ''}`}
          aria-pressed={currentStage === stage.num}
          onClick={() => onStageSelect(stage.num)}
        >
          <div className="tab-stage-num">Etapa {stage.num}</div>
          <div className="tab-stage-name">{stage.shortName}</div>
          <div className="tab-stage-days">{stage.days}</div>
        </button>
      ))}
    </div>

    <div className="stage-technical-guide">
      <div className="guide-header">
        <div className="guide-title">
          <Leaf size={16} color="var(--emerald-vibrant, #10B981)" />
          <strong>
            {stageInfo.name} ({stageInfo.range})
          </strong>
        </div>
        <span className="guide-badge">Guía de Prácticas Agronómicas</span>
      </div>

      <div className="guide-grid">
        <div className="guide-col">
          <span className="guide-label">Desarrollo Biológico en Campo</span>
          <p className="guide-text">{stageInfo.description}</p>
          <span className="guide-label" style={{ marginTop: 8 }}>
            Punto Crítico de Manejo
          </span>
          <p className="guide-text alert">{stageInfo.managementAlert}</p>
        </div>

        <div className="guide-col">
          <span className="guide-label">Demanda Nutricional e Hídrica</span>
          <p className="guide-text nutrition">{stageInfo.nutrients}</p>
          <span className="guide-label" style={{ marginTop: 8 }}>
            Labores de Campo Recomendadas
          </span>
          <p className="guide-text labors">{stageInfo.recommendedTasks}</p>
        </div>
      </div>
    </div>
  </div>
);
