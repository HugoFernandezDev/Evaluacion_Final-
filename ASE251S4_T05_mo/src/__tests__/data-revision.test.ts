import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getDataRevision,
  invalidateData,
  subscribeDataRevision,
} from '../store/data-revision.store';

describe('data revision store', () => {
  it('increments the revision and notifies subscribers when data is invalidated', () => {
    const before = getDataRevision();
    let notifications = 0;
    const unsubscribe = subscribeDataRevision(() => {
      notifications += 1;
    });

    invalidateData();
    invalidateData();

    assert.equal(getDataRevision(), before + 2);
    assert.equal(notifications, 2);
    unsubscribe();
  });

  it('stops notifying a subscriber after it unsubscribes', () => {
    let notifications = 0;
    const unsubscribe = subscribeDataRevision(() => {
      notifications += 1;
    });

    unsubscribe();
    invalidateData();

    assert.equal(notifications, 0);
  });
});
