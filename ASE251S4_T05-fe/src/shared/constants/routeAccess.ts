import { normalizeRole, USER_ROLES } from './roles';
import type { UserRole } from './roles';

const MANAGEMENT_ROLES: readonly UserRole[] = [USER_ROLES.ADMIN, USER_ROLES.SUPERVISOR];
const FIELD_RECORD_ROLES: readonly UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.SUPERVISOR,
  USER_ROLES.AGRONOMIST,
  USER_ROLES.TECHNICIAN,
];
const OPERATOR_TASK_ROLES: readonly UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.SUPERVISOR,
  USER_ROLES.OPERATOR,
];
const ALL_AUTHENTICATED_ROLES: readonly UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.SUPERVISOR,
  USER_ROLES.AGRONOMIST,
  USER_ROLES.TECHNICIAN,
  USER_ROLES.OPERATOR,
];

/**
 * Matriz de permisos RBAC por ruta privada:
 * - ADMIN: acceso completo (incluye creación y gestión de usuarios).
 * - SUPERVISOR: acceso a toda la operación y analítica, excepto gestión/creación de usuarios.
 * - AGRONOMO / TECNICO: gestión de fichas técnicas de campo.
 * - OPERARIO: vista "Mis Labores" para ejecutar y finalizar actividades con foto de evidencia.
 */
export const ROUTE_ROLES: Readonly<Record<string, readonly UserRole[]>> = {
  '/home': ALL_AUTHENTICATED_ROLES,
  '/dashboard': MANAGEMENT_ROLES,
  '/plots': MANAGEMENT_ROLES,
  '/crops': MANAGEMENT_ROLES,
  '/harvests': MANAGEMENT_ROLES,
  '/harvests/new': MANAGEMENT_ROLES,
  '/supplies': MANAGEMENT_ROLES,
  '/activities': MANAGEMENT_ROLES,
  '/activities/new': MANAGEMENT_ROLES,
  '/assignments': MANAGEMENT_ROLES,
  '/assignments/new': MANAGEMENT_ROLES,
  '/users': [USER_ROLES.ADMIN],
  '/field-records': FIELD_RECORD_ROLES,
  '/my-tasks': OPERATOR_TASK_ROLES,
};

export function getRouteRoles(route: string): readonly UserRole[] | undefined {
  return ROUTE_ROLES[route];
}

export function getDefaultRouteForRole(role?: string | null): string {
  const normalized = normalizeRole(role);
  if (normalized === USER_ROLES.OPERATOR) return '/my-tasks';
  if (normalized === USER_ROLES.AGRONOMIST || normalized === USER_ROLES.TECHNICIAN) {
    return '/field-records';
  }
  return '/home';
}
