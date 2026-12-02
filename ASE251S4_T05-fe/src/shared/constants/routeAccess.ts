import { USER_ROLES } from './roles';
import type { UserRole } from './roles';

/**
 * Roles allowed per private route. Routes not listed are open to every authenticated user.
 * User management is admin-only and financial indicators are limited to management roles.
 */
export const ROUTE_ROLES: Readonly<Record<string, readonly UserRole[]>> = {
  '/users': [USER_ROLES.ADMIN],
  '/dashboard': [USER_ROLES.ADMIN, USER_ROLES.SUPERVISOR, USER_ROLES.AGRONOMIST],
};

export function getRouteRoles(route: string): readonly UserRole[] | undefined {
  return ROUTE_ROLES[route];
}
