import type { Plot, PlotFormData } from '../types/plot.types';
import type { DraftValidation } from '../../../shared/types/common.types';

export interface PlotDraft {
  name: string;
  location: string;
  areaHectares: string;
  soilType: string;
  supervisor: string;
  irrigationStatus: string;
  currentCrop: string;
  estimatedProduction: string;
  notes: string;
}

export const PLOT_SOIL_TYPES = ['Franco', 'Franco Arenoso', 'Arenoso', 'Franco Limoso', 'Arcilloso'];
export const PLOT_IRRIGATION_STATUSES = ['Completo', 'En Proceso', 'Pendiente'];
const MAX_TEXT_LENGTH = 120;
const MAX_NOTES_LENGTH = 500;

export const EMPTY_PLOT_DRAFT: PlotDraft = {
  name: '',
  location: '',
  areaHectares: '1.0',
  soilType: 'Franco',
  supervisor: 'Ing. Supervisor Agrícola',
  irrigationStatus: 'Completo',
  currentCrop: '',
  estimatedProduction: '',
  notes: '',
};

export function mapPlotToDraft(plot: Plot): PlotDraft {
  return {
    name: plot.name,
    location: plot.location ?? '',
    areaHectares: String(plot.areaHectares ?? 0),
    soilType: plot.soilType || 'Franco',
    supervisor: plot.supervisor ?? '',
    irrigationStatus: plot.irrigationStatus || 'Completo',
    currentCrop: plot.currentCrop ?? '',
    estimatedProduction: plot.estimatedProduction ?? '',
    notes: plot.notes ?? '',
  };
}

export function validatePlotDraft(draft: PlotDraft): DraftValidation<PlotFormData, keyof PlotDraft> {
  const name = draft.name.trim();
  if (!name) {
    return { field: 'name', error: 'El nombre de la parcela es obligatorio.' };
  }

  if (name.length < 3 || name.length > MAX_TEXT_LENGTH) {
    return { field: 'name', error: `El nombre debe tener entre 3 y ${MAX_TEXT_LENGTH} caracteres.` };
  }

  const area = Number(draft.areaHectares);
  if (draft.areaHectares.trim() === '' || !Number.isFinite(area) || area <= 0) {
    return { field: 'areaHectares', error: 'El área en hectáreas debe ser un número válido mayor a 0.' };
  }

  if (area > 10000) {
    return { field: 'areaHectares', error: 'El área no puede superar las 10 000 hectáreas.' };
  }
  if (!PLOT_SOIL_TYPES.includes(draft.soilType)) {
    return { field: 'soilType', error: 'Seleccione un tipo de suelo válido.' };
  }
  if (!PLOT_IRRIGATION_STATUSES.includes(draft.irrigationStatus)) {
    return { field: 'irrigationStatus', error: 'Seleccione un estado de riego válido.' };
  }
  const textFields = ['location', 'supervisor', 'currentCrop', 'estimatedProduction'] as const;
  for (const field of textFields) {
    if (draft[field].trim().length > MAX_TEXT_LENGTH) {
      return { field, error: `El campo no puede superar ${MAX_TEXT_LENGTH} caracteres.` };
    }
  }
  if (draft.notes.trim().length > MAX_NOTES_LENGTH) {
    return { field: 'notes', error: `Las observaciones no pueden superar ${MAX_NOTES_LENGTH} caracteres.` };
  }

  return {
    data: {
      name,
      location: draft.location.trim(),
      areaHectares: area,
      soilType: draft.soilType,
      supervisor: draft.supervisor.trim(),
      irrigationStatus: draft.irrigationStatus,
      currentCrop: draft.currentCrop.trim(),
      estimatedProduction: draft.estimatedProduction.trim(),
      notes: draft.notes.trim(),
    },
  };
}
