import React from 'react';
import { ClipboardList, Droplets, FileText, ShieldCheck, Sun, UserCheck } from 'lucide-react';
import type { InspectionSummary } from '../../utils/cropGrowth';

export interface GrowthInspectionPanelProps {
  inspection: InspectionSummary;
}

interface StatusCardProps {
  icon: React.ReactNode;
  iconClassName: string;
  label: string;
  needsAction: boolean;
  actionText: string;
  okText: string;
  actionBadge: string;
  okBadge: string;
}

const StatusCard: React.FC<StatusCardProps> = ({
  icon,
  iconClassName,
  label,
  needsAction,
  actionText,
  okText,
  actionBadge,
  okBadge,
}) => (
  <div className="agri-card">
    <div className={`agri-card-icon ${iconClassName}`}>{icon}</div>
    <div className="agri-card-details">
      <span className="agri-card-label">{label}</span>
      <span className="agri-card-val" style={{ fontSize: '0.88rem' }}>
        {needsAction ? actionText : okText}
      </span>
      <span className={`agri-status-badge ${needsAction ? 'warn' : 'ok'}`}>
        {needsAction ? actionBadge : okBadge}
      </span>
    </div>
  </div>
);

export const GrowthInspectionPanel: React.FC<GrowthInspectionPanelProps> = ({ inspection }) => (
  <div className="growth-inspection-panel right-panel">
    <div className="panel-title-chip">
      <ClipboardList size={13} />
      <span>ÚLTIMA INSPECCIÓN EN CAMPO</span>
    </div>

    <div className="agri-card">
      <div className="agri-card-icon tech">
        <UserCheck size={18} />
      </div>
      <div className="agri-card-details">
        <span className="agri-card-label">Responsable Técnico</span>
        <span className="agri-card-val" style={{ fontSize: '0.9rem' }}>
          {inspection.supervisor}
        </span>
        <span className="agri-card-sub">
          Ficha: <strong>{inspection.recordCode}</strong> · {inspection.evaluationDate}
        </span>
      </div>
    </div>

    <div className="agri-card">
      <div className="agri-card-icon weather">
        <Sun size={18} />
      </div>
      <div className="agri-card-details">
        <span className="agri-card-label">Entorno y Clima de Visita</span>
        <span className="agri-card-val">{inspection.weather}</span>
        <span className="agri-card-sub">
          {inspection.temperature ? `${inspection.temperature} ambiental` : 'Observación directa'}
        </span>
      </div>
    </div>

    <StatusCard
      icon={<Droplets size={18} />}
      iconClassName="water"
      label="Prescripción de Riego"
      needsAction={inspection.needsIrrigation}
      actionText="Turno de Riego Recomendado"
      okText="Humedad de Suelo Adecuada"
      actionBadge="Humedad baja en lote"
      okBadge="Capacidad de campo óptima"
    />

    <StatusCard
      icon={<ShieldCheck size={18} />}
      iconClassName="phyto"
      label="Sanidad Fitosanitaria"
      needsAction={inspection.needsFumigation}
      actionText="Tratamiento Recomendado"
      okText="Cultivo Sano / Sin Plagas"
      actionBadge="Fumigación requerida"
      okBadge="Baja incidencia fitosanitaria"
    />

    <div className="agri-quote-card">
      <div className="quote-header">
        <FileText size={13} />
        <span>Dictamen del Agrónomo:</span>
      </div>
      <p className="quote-body">"{inspection.diagnosis}"</p>
    </div>
  </div>
);
