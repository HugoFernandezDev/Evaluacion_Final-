import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FieldRecord } from '../features/field-records/types/fieldRecord.types';
import {
  assessCropVigor,
  buildInspectionSummary,
  computeAgeInDays,
  computeDaysUntilHarvest,
  detectCropSpecies,
  estimateCycleDays,
  findLinkedRecord,
  presetProgressForStage,
  progressFromRecord,
  stageFromProgress,
} from '../features/crops/utils/cropGrowth';
import { matchesStatusFilter, STATUS_FILTERS } from '../shared/constants/statusFilters';
import { toLocalIsoDate } from '../shared/utils/formatters';

const BASE_RECORD: FieldRecord = {
  id: 'r1',
  recordCode: 'FC-1',
  technicalSupervisor: 'Ing. Ramos',
  recordDate: '2026-05-01',
  phenologicalStage: 'Floración',
  needsIrrigation: false,
  needsFumigation: true,
  active: true,
};

describe('crop growth calculations', () => {
  it('maps progress to the four phenological stages', () => {
    assert.equal(stageFromProgress(15), 1);
    assert.equal(stageFromProgress(16), 2);
    assert.equal(stageFromProgress(75), 3);
    assert.equal(stageFromProgress(76), 4);
    assert.equal(presetProgressForStage(2), 30);
  });

  it('detects the species and its estimated cycle', () => {
    assert.equal(detectCropSpecies('Palta Hass'), 'AVOCADO');
    assert.equal(estimateCycleDays('Arándano Biloxi'), 150);
    assert.equal(estimateCycleDays('Maíz'), 140);
  });

  it('prefers the field record of the same crop', () => {
    const avocado = { ...BASE_RECORD, id: 'r2', cropName: 'Palta Hass' };
    assert.equal(findLinkedRecord([BASE_RECORD, avocado], 'palta')?.id, 'r2');
    assert.equal(findLinkedRecord([], 'palta'), null);
    assert.equal(progressFromRecord(BASE_RECORD), 65);
  });

  it('computes age and harvest horizon without negative values', () => {
    const reference = new Date(2026, 0, 11).getTime();
    assert.equal(computeAgeInDays('2026-01-01', reference), 10);
    assert.equal(computeAgeInDays('fecha-invalida', reference), 0);
    assert.equal(computeDaysUntilHarvest(200, 140), 0);
    assert.equal(computeDaysUntilHarvest(0, 140), 140);
  });

  it('summarizes vigor and inspection from the record', () => {
    assert.equal(assessCropVigor({ ...BASE_RECORD, cropStatus: 'Crítico' }).percent, 40);
    assert.equal(assessCropVigor(null).label, 'En Evaluación');
    const summary = buildInspectionSummary({ ...BASE_RECORD, ambientTemperature: 24.25 });
    assert.equal(summary.temperature, '24.3°C');
    assert.equal(summary.needsFumigation, true);
    assert.equal(buildInspectionSummary(null).temperature, null);
  });
});

describe('shared helpers', () => {
  it('builds the ISO date from the local calendar day', () => {
    assert.equal(toLocalIsoDate(new Date(2026, 10, 25, 23, 30)), '2026-11-25');
  });

  it('filters by status', () => {
    assert.equal(matchesStatusFilter(STATUS_FILTERS.ALL, false), true);
    assert.equal(matchesStatusFilter(STATUS_FILTERS.ACTIVE, false), false);
    assert.equal(matchesStatusFilter(STATUS_FILTERS.INACTIVE, false), true);
  });
});
