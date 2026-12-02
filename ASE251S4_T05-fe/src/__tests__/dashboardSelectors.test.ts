import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACTIVITY_COST_BAR_SCALE,
  buildGeneralDashboardView,
  computeCostShares,
  computeCropYieldBars,
  EMPTY_GENERAL_CARDS,
  toBarPercent,
} from '../features/dashboard/utils/dashboardSelectors';

describe('dashboard selectors', () => {
  it('caps bar lengths at a full bar and ignores an empty reference', () => {
    assert.equal(toBarPercent(15000, ACTIVITY_COST_BAR_SCALE), 50);
    assert.equal(toBarPercent(90000, ACTIVITY_COST_BAR_SCALE), 100);
    assert.equal(toBarPercent(10, 0), 0);
  });

  it('splits operating costs into shares that add up to the total', () => {
    const { total, shares } = computeCostShares([
      { category: 'Insumos', amount: 750 },
      { category: 'Mano de obra', amount: 250 },
    ]);
    assert.equal(total, 1000);
    assert.deepEqual(
      shares.map((share) => [share.percent, share.tone]),
      [
        [75, 'emerald'],
        [25, 'indigo'],
      ],
    );
  });

  it('scales crop yield bars against the largest harvest', () => {
    const [largest, smaller] = computeCropYieldBars([
      { crop: 'Palta', optimalKilos: 900, spoilageKilos: 100, spoilageRatePercent: 10 },
      { crop: 'Uva', optimalKilos: 500, spoilageKilos: 0, spoilageRatePercent: 0 },
    ]);
    assert.equal(largest?.relativeWidthPercent, 100);
    assert.equal(largest?.optimalPercent, 90);
    assert.equal(smaller?.relativeWidthPercent, 50);
  });

  it('falls back to empty values when the general section did not load', () => {
    const view = buildGeneralDashboardView(null);
    assert.deepEqual(view.cards, EMPTY_GENERAL_CARDS);
    assert.equal(view.totalOperatingCost, 0);
    assert.equal(view.costShares.length, 0);
  });
});
