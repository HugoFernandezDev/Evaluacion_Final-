import React from 'react';
import {
  TransactionSuccessCard,
  type SuccessPalette,
} from '../../../shared/components/TransactionSuccessCard';
import { formatDate } from '../../../shared/utils/formatters';
import type { Harvest } from '../types/harvest.types';

const SUCCESS_PALETTE: SuccessPalette = {
  accent: 'var(--status-success)',
  border: 'var(--status-success-border)',
  title: 'var(--status-success-strong)',
  code: 'var(--status-success-code)',
};

export interface NewHarvestSuccessProps {
  harvest: Harvest;
  fallbackLineCount: number;
  onReset: () => void;
  onGoToList: () => void;
}

export const NewHarvestSuccess: React.FC<NewHarvestSuccessProps> = ({
  harvest,
  fallbackLineCount,
  onReset,
  onGoToList,
}) => (
  <TransactionSuccessCard
    title="¡Registro de Cosecha Exitoso!"
    codeIntro="Se registró la cosecha con código:"
    code={`#HARV-${String(harvest.id).padStart(3, '0')}`}
    palette={SUCCESS_PALETTE}
    resetLabel="Registrar otra cosecha"
    onReset={onReset}
    listLabel="Ver listado de cosechas"
    onGoToList={onGoToList}
  >
    <p className="transaction-summary-line">
      <strong>Fecha Cosecha:</strong> {formatDate(harvest.harvestDate)}
    </p>
    <p className="transaction-summary-line">
      <strong>Responsable:</strong> {harvest.supervisor}
    </p>
    <p className="transaction-summary-line">
      <strong>Cultivos Cosechados:</strong> {harvest.details.length || fallbackLineCount} ítems
    </p>
  </TransactionSuccessCard>
);
