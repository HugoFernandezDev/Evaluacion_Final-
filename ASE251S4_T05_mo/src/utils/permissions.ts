import type { UserSession } from '../types';

export function normalizeRole(user: UserSession | null): string {
  if (!user || !user.role) return '';
  return user.role.trim().toUpperCase();
}

export function isAdmin(user: UserSession | null): boolean {
  return normalizeRole(user) === 'ADMIN';
}

export function isSupervisorOrAdmin(user: UserSession | null): boolean {
  const role = normalizeRole(user);
  return ['ADMIN', 'SUPERVISOR', 'SUPERVISOR_ALMACEN'].includes(role);
}

export function isAgronomist(user: UserSession | null): boolean {
  const role = normalizeRole(user);
  return ['AGRONOMO', 'TECNICO'].includes(role);
}

export function isOperator(user: UserSession | null): boolean {
  const role = normalizeRole(user);
  return ['OPERARIO', 'OPERADOR', 'TRABAJADOR'].includes(role);
}

export function canManageMastersOrTransactions(user: UserSession | null): boolean {
  return isSupervisorOrAdmin(user);
}

export function canManageFieldRecords(user: UserSession | null): boolean {
  const role = normalizeRole(user);
  return ['ADMIN', 'SUPERVISOR', 'AGRONOMO', 'TECNICO'].includes(role);
}
