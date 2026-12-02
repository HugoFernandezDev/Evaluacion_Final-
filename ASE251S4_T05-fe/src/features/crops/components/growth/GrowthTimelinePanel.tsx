import React from 'react';
import { Calendar, Clock, Sparkles, Sprout, TrendingUp } from 'lucide-react';
import { TOTAL_PHENOLOGICAL_STAGES } from '../../constants/phenologicalStages';
import type { CropVigor } from '../../utils/cropGrowth';

export interface GrowthTimelinePanelProps {
  ageInDays: number;
  formattedPlantingDate: string;
  stageShortName: string;
  currentStage: number;
  stageProgress: number;
  daysUntilHarvest: number;
  cycleDays: number;
  vigor: CropVigor;
}

export const GrowthTimelinePanel: React.FC<GrowthTimelinePanelProps> = ({
  ageInDays,
  formattedPlantingDate,
  stageShortName,
  currentStage,
  stageProgress,
  daysUntilHarvest,
  cycleDays,
  vigor,
}) => (
  <div className="growth-biocycle-panel left-panel">
    <div className="panel-title-chip">
      <Clock size={13} />
      <span>CRONOLOGÍA BIOLÓGICA</span>
    </div>

    <div className="agri-card">
      <div className="agri-card-icon time">
        <Calendar size={18} />
      </div>
      <div className="agri-card-details">
        <span className="agri-card-label">Días en Campo</span>
        <span className="agri-card-val font-mono">{ageInDays > 0 ? `${ageInDays} días` : 'Ciclo Inicial'}</span>
        <span className="agri-card-sub">Siembra: {formattedPlantingDate}</span>
      </div>
    </div>

    <div className="agri-card">
      <div className="agri-card-icon stage">
        <Sprout size={18} />
      </div>
      <div className="agri-card-details">
        <span className="agri-card-label">Etapa Fenológica</span>
        <span className="agri-card-val">{stageShortName}</span>
        <span className="agri-card-sub">
          Fase {currentStage} de {TOTAL_PHENOLOGICAL_STAGES} · {stageProgress}% del ciclo
        </span>
      </div>
    </div>

    <div className="agri-card">
      <div className="agri-card-icon harvest">
        <Sparkles size={18} />
      </div>
      <div className="agri-card-details">
        <span className="agri-card-label">Horizonte de Cosecha</span>
        <span className="agri-card-val font-mono">
          {daysUntilHarvest > 0 ? `~${daysUntilHarvest} días` : 'En Cosecha'}
        </span>
        <span className="agri-card-sub">Ciclo estimado: ~{cycleDays} días</span>
      </div>
    </div>

    <div className="agri-card highlight">
      <div className="agri-card-icon health">
        <TrendingUp size={18} />
      </div>
      <div className="agri-card-details">
        <span className="agri-card-label">Vigor del Cultivo</span>
        <span className="agri-card-val font-mono" style={{ color: vigor.color }}>
          {vigor.percent}% · {vigor.label}
        </span>
        <div className="agri-progress-mini">
          <div
            className="agri-progress-bar"
            style={{ width: `${vigor.percent}%`, backgroundColor: vigor.color }}
          />
        </div>
      </div>
    </div>
  </div>
);
