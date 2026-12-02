import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRouteParam } from '../utils/route-params';

describe('normalizeRouteParam', () => {
  it('returns null when the param is missing', () => {
    assert.equal(normalizeRouteParam(undefined), null);
  });

  it('returns null for empty and blank strings', () => {
    assert.equal(normalizeRouteParam(''), null);
    assert.equal(normalizeRouteParam('   '), null);
  });

  it('trims a valid string param', () => {
    assert.equal(normalizeRouteParam('  42 '), '42');
  });

  it('uses the first item when the param is an array', () => {
    assert.equal(normalizeRouteParam(['abc', 'def']), 'abc');
  });

  it('returns null for an empty array or an array starting with a blank value', () => {
    assert.equal(normalizeRouteParam([]), null);
    assert.equal(normalizeRouteParam(['', 'abc']), null);
  });
});
