/**
 * Single source of truth for the user roles defined by the transactional backend.
 * Keys are English identifiers; the string values are the backend contract and must not change.
 */
export const USER_ROLES = {
  ADMIN: 'ADMIN',
  SUPERVISOR: 'SUPERVISOR',
  OPERATOR: 'OPERARIO',
  TECHNICIAN: 'TECNICO',
  AGRONOMIST: 'AGRONOMO',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const DEFAULT_USER_ROLE: UserRole = USER_ROLES.OPERATOR;

export const USER_ROLE_OPTIONS: readonly UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.SUPERVISOR,
  USER_ROLES.OPERATOR,
  USER_ROLES.TECHNICIAN,
  USER_ROLES.AGRONOMIST,
];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  [USER_ROLES.ADMIN]: 'ADMIN',
  [USER_ROLES.SUPERVISOR]: 'SUPERVISOR',
  [USER_ROLES.OPERATOR]: 'OPERARIO',
  [USER_ROLES.TECHNICIAN]: 'TÉCNICO',
  [USER_ROLES.AGRONOMIST]: 'AGRÓNOMO',
};

export const USER_ROLE_BADGES: Record<UserRole, string> = {
  [USER_ROLES.ADMIN]: 'badge-danger',
  [USER_ROLES.SUPERVISOR]: 'badge-warning',
  [USER_ROLES.OPERATOR]: 'badge-info',
  [USER_ROLES.TECHNICIAN]: 'badge-info',
  [USER_ROLES.AGRONOMIST]: 'badge-success',
};

export const USER_ROLE_PERMISSIONS: Record<UserRole, string> = {
  [USER_ROLES.ADMIN]:
    'Acceso total de administración, creación de usuarios, gestión de inventarios y visualización de indicadores financieros.',
  [USER_ROLES.SUPERVISOR]:
    'Supervisión de labores de campo, registro de partes diarios y control de asistencia de cuadrillas.',
  [USER_ROLES.OPERATOR]: 'Registro de labores culturales asignadas y reportes de campo.',
  [USER_ROLES.TECHNICIAN]: 'Registro de labores culturales asignadas y reportes de campo.',
  [USER_ROLES.AGRONOMIST]: 'Prescripción fitosanitaria, monitoreo de fenología de cultivos y control de plagas.',
};

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLE_OPTIONS as readonly string[]).includes(value);
}

/** Normalizes any backend role string, falling back to the default role when unknown. */
export function normalizeRole(role?: string | null): UserRole {
  const candidate = (role ?? '').trim().toUpperCase();
  return isUserRole(candidate) ? candidate : DEFAULT_USER_ROLE;
}

/** Returns true when no restriction applies or the role is in the allowed list. */
export function hasAllowedRole(role: string | null | undefined, allowedRoles?: readonly UserRole[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  const candidate = (role ?? '').trim().toUpperCase();
  return isUserRole(candidate) && allowedRoles.includes(candidate);
}
