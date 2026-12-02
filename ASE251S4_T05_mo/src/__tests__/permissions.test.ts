import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { UserSession } from '../types';
import {
  canManageFieldRecords,
  canManageMastersOrTransactions,
  isAdmin,
  isAgronomist,
  isOperator,
} from '../utils/permissions';

function buildSession(role: string): UserSession {
  return {
    id: 'user-1',
    firstName: 'Test',
    lastName: 'User',
    email: 'test@agro.com',
    role,
    token: 'jwt-sample-token',
  };
}

describe('Role-based access control permissions', () => {
  it('grants full management rights to ADMIN and SUPERVISOR roles', () => {
    const admin = buildSession('ADMIN');
    const supervisor = buildSession('supervisor');

    assert.equal(isAdmin(admin), true);
    assert.equal(canManageMastersOrTransactions(admin), true);
    assert.equal(canManageFieldRecords(admin), true);

    assert.equal(isAdmin(supervisor), false);
    assert.equal(canManageMastersOrTransactions(supervisor), true);
    assert.equal(canManageFieldRecords(supervisor), true);
  });

  it('restricts AGRONOMO to field records and OPERARIO to read-only catalog access', () => {
    const agronomist = buildSession('AGRONOMO');
    const operator = buildSession('OPERARIO');

    assert.equal(isAgronomist(agronomist), true);
    assert.equal(canManageFieldRecords(agronomist), true);
    assert.equal(canManageMastersOrTransactions(agronomist), false);

    assert.equal(isOperator(operator), true);
    assert.equal(canManageFieldRecords(operator), false);
    assert.equal(canManageMastersOrTransactions(operator), false);
  });

  it('denies management access when session is missing or role is unknown', () => {
    assert.equal(canManageMastersOrTransactions(null), false);
    assert.equal(canManageFieldRecords(null), false);
    assert.equal(canManageFieldRecords(buildSession('GUEST')), false);
  });
});
