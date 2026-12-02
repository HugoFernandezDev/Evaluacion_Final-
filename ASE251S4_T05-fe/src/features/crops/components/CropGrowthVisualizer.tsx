import React, { useState } from 'react';
import { BookOpen, Calendar, MapPin, Sprout, X } from 'lucide-react';
import { Modal } from '../../../shared/components/Modal';
import { formatDate } from '../../../shared/utils/formatters';
import type { FieldRecord } from '../../field-records/types/fieldRecord.types';
import { useCropGrowth } from '../hooks/useCropGrowth';
import { detectCropSpecies } from '../utils/cropGrowth';
import { GrowthInspectionPanel } from './growth/GrowthInspectionPanel';
import { GrowthModeSwitch } from './growth/GrowthModeSwitch';
import { GrowthPlantIllustration } from './growth/GrowthPlantIllustration';
import { GrowthStageGuide } from './growth/GrowthStageGuide';
import { GrowthTimelinePanel } from './growth/GrowthTimelinePanel';

export interface CropGrowthVisualizerProps {
  cropName?: string;
  variety?: string;
  plantingDate?: string;
  plotId?: string;
  initialStage?: number;
  fieldRecords?: FieldRecord[];
  onClose?: () => void;
  isModal?: boolean;
  hideTopHeader?: boolean;
}

const DEFAULT_INITIAL_STAGE = 3;
const NO_FIELD_RECORDS: FieldRecord[] = [];
const MISSING_PLANTING_DATE = 'Fecha no registrada';
const noop = () => undefined;

export const CropGrowthVisualizer: React.FC<CropGrowthVisualizerProps> = ({
  cropName = 'Cultivo de Campo',
  variety = '',
  plantingDate = '',
  plotId = '',
  initialStage = DEFAULT_INITIAL_STAGE,
  fieldRecords = NO_FIELD_RECORDS,
  onClose,
  isModal = false,
  hideTopHeader = false,
}) => {
  const growth = useCropGrowth({ cropName, plantingDate, initialStage, fieldRecords });
  const [showHelpBanner, setShowHelpBanner] = useState(true);
  const formattedPlantingDate = plantingDate ? formatDate(plantingDate) : MISSING_PLANTING_DATE;
  const plotLabel = plotId || 'en Fundo';
  const showFullHeader = !hideTopHeader || isModal;

  const content = (
    <div className="crop-growth-container">
      {showFullHeader ? (
        <div className="growth-header">
          <div className="growth-header-title">
            <div className="growth-badge">
              <Sprout size={16} color="var(--emerald-vibrant, #10B981)" />
              <span>SEGUIMIENTO FENOLÓGICO Y BITÁCORA DE CAMPO</span>
            </div>
            <h3>
              {cropName} <span className="growth-variety">{variety ? `· ${variety}` : ''}</span>
            </h3>
            <p className="growth-subtitle">
              <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Parcela {plotLabel} · AgroPacayales ·{' '}
              {growth.ageInDays > 0 ? `Edad: ${growth.ageInDays} días en campo` : 'Ciclo agronómico activo'}
            </p>
          </div>
          <div className="growth-header-actions">
            <GrowthModeSwitch mode={growth.mode} onChange={growth.setMode} />
          </div>
        </div>
      ) : (
        <div className="growth-subbar">
          <div className="subbar-info">
            <span className="subbar-crop-tag">
              <Sprout size={15} color="var(--emerald-vibrant, #10B981)" />
              <strong>{cropName}</strong> {variety ? `(${variety})` : ''} · Parcela {plotLabel}
            </span>
            <span className="subbar-days-tag font-mono">
              <Calendar size={13} style={{ marginRight: 4 }} />
              {growth.ageInDays > 0 ? `${growth.ageInDays} días en campo` : 'Recién sembrado'}
            </span>
          </div>
          <GrowthModeSwitch mode={growth.mode} onChange={growth.setMode} />
        </div>
      )}

      {showHelpBanner && (
        <div className="growth-info-banner">
          <div className="banner-icon">
            <BookOpen size={18} />
          </div>
          <div className="banner-text">
            <strong>¿Cómo funciona este monitor?</strong> Esta herramienta traduce visualmente la{' '}
            <strong>fecha de siembra ({formattedPlantingDate})</strong> y las{' '}
            <strong>evaluaciones registradas por el personal técnico</strong> en una línea de tiempo
            biológica para anticipar labores de riego, nutrición y cosecha.
          </div>
          <button
            type="button"
            className="banner-close-btn"
            onClick={() => setShowHelpBanner(false)}
            aria-label="Ocultar nota informativa"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="growth-canvas-wrapper">
        <GrowthTimelinePanel
          ageInDays={growth.ageInDays}
          formattedPlantingDate={formattedPlantingDate}
          stageShortName={growth.currentStageInfo.shortName}
          currentStage={growth.currentStage}
          stageProgress={growth.stageProgress}
          daysUntilHarvest={growth.daysUntilHarvest}
          cycleDays={growth.cycleDays}
          vigor={growth.vigor}
        />
        <GrowthPlantIllustration
          currentStage={growth.currentStage}
          stageName={growth.currentStageInfo.name}
          species={detectCropSpecies(cropName)}
        />
        <GrowthInspectionPanel inspection={growth.inspection} />
      </div>

      <GrowthStageGuide
        stageProgress={growth.stageProgress}
        currentStage={growth.currentStage}
        stageInfo={growth.currentStageInfo}
        onProgressChange={growth.setProgress}
        onStageSelect={growth.selectStage}
      />
    </div>
  );

  if (!isModal) return content;

  // The shared Modal provides Escape, focus trapping and focus restoration.
  return (
    <Modal
      isOpen
      onClose={onClose ?? noop}
      title={`Seguimiento fenológico · ${cropName}`}
      className="growth-modal-window"
    >
      {content}
    </Modal>
  );
};

export default CropGrowthVisualizer;
