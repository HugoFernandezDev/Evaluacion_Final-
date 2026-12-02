import type { DraftValidation } from '../../../shared/types/common.types';
import type { UserFormData } from '../types/user.types';
import { DEFAULT_USER_ROLE, USER_ROLE_OPTIONS } from '../../../shared/constants/roles';

export interface UserDraft {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: string;
  phone: string;
  birthDate: string;
  hireDate: string;
}

export const EMPTY_USER_DRAFT: UserDraft = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: DEFAULT_USER_ROLE,
  phone: '',
  birthDate: '1995-01-01',
  hireDate: '2023-01-01',
};

const MAX_NAME_LENGTH = 80;
const PHONE_PATTERN = /^\+?[0-9\s-]{6,20}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateUserDraft(
  draft: UserDraft,
  isEditing: boolean,
): DraftValidation<UserFormData, keyof UserDraft> {
  const firstName = draft.firstName.trim();
  const lastName = draft.lastName.trim();
  const email = draft.email.trim();
  const password = draft.password;

  if (!firstName || !lastName) {
    return { field: firstName ? 'lastName' : 'firstName', error: 'Nombres y apellidos son obligatorios.' };
  }
  if (firstName.length > MAX_NAME_LENGTH || lastName.length > MAX_NAME_LENGTH) {
    return {
      field: firstName.length > MAX_NAME_LENGTH ? 'firstName' : 'lastName',
      error: `Nombres y apellidos no pueden superar ${MAX_NAME_LENGTH} caracteres.`,
    };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { field: 'email', error: 'Ingrese un correo electrónico válido.' };
  }
  if (!isEditing && password.trim().length < 6) {
    return {
      field: 'password',
      error: 'La contraseña de acceso es obligatoria y debe tener al menos 6 caracteres.',
    };
  }
  if (isEditing && password.trim().length > 0 && password.trim().length < 6) {
    return { field: 'password', error: 'Si actualiza la contraseña, debe tener al menos 6 caracteres.' };
  }

  if (!(USER_ROLE_OPTIONS as readonly string[]).includes(draft.role)) {
    return { field: 'role', error: 'Seleccione un rol válido.' };
  }
  if (draft.phone.trim() && !PHONE_PATTERN.test(draft.phone.trim())) {
    return { field: 'phone', error: 'Ingrese un teléfono válido (6 a 20 dígitos).' };
  }
  const today = todayIso();
  const { birthDate, hireDate } = draft;
  if (birthDate && (!ISO_DATE_PATTERN.test(birthDate) || birthDate >= today)) {
    return { field: 'birthDate', error: 'Ingrese una fecha de nacimiento válida y anterior a hoy.' };
  }
  if (hireDate && (!ISO_DATE_PATTERN.test(hireDate) || hireDate > today)) {
    return { field: 'hireDate', error: 'La fecha de ingreso no puede ser futura.' };
  }
  if (birthDate && hireDate && hireDate <= birthDate) {
    return { field: 'hireDate', error: 'La fecha de ingreso debe ser posterior a la de nacimiento.' };
  }

  return {
    data: {
      firstName,
      lastName,
      email,
      password: password.trim().length > 0 ? password : undefined,
      role: draft.role,
      phone: draft.phone.trim() || undefined,
      birthDate: draft.birthDate || undefined,
      hireDate: draft.hireDate || undefined,
    },
  };
}
