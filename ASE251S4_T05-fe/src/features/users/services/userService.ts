import type { ExportColumn } from '../../../shared/types/common.types';
import {
  assertArray,
  assertObject,
  buildStableId,
  readBoolean,
  readOptionalString,
  readString,
} from '../../../shared/utils/decoders';
import { exportToExcel, exportToPdf } from '../../../shared/utils/exportUtils';
import { formatDate } from '../../../shared/utils/formatters';
import { encodePathParam, http, voidDecoder } from '../../../shared/utils/http';
import type { User, UserFormData } from '../types/user.types';
import { DEFAULT_USER_ROLE } from '../../../shared/constants/roles';

const ENDPOINT = '/usuarios';

const EXPORT_COLUMNS: ExportColumn<User>[] = [
  { header: 'CÓDIGO', getValue: (item) => item.id },
  { header: 'NOMBRES', getValue: (item) => item.firstName },
  { header: 'APELLIDOS', getValue: (item) => item.lastName },
  { header: 'CORREO CORPORATIVO', getValue: (item) => item.email },
  { header: 'ROL', getValue: (item) => item.role },
  { header: 'TELÉFONO', getValue: (item) => item.phone ?? '' },
  {
    header: 'FECHA CONTRATACIÓN',
    getValue: (item) => (item.hireDate ? formatDate(item.hireDate) : ''),
  },
];

export function decodeUser(raw: unknown): User {
  const source = assertObject(raw, 'user');
  const id =
    readOptionalString(source, 'id') ??
    readOptionalString(source, 'idUsuario') ??
    readOptionalString(source, '_id') ??
    buildStableId('user', [readOptionalString(source, 'correo'), readOptionalString(source, 'nombre')]);

  return {
    id,
    firstName: readString(source, 'nombre'),
    lastName: readString(source, 'apellido'),
    email: readString(source, 'correo'),
    role: readString(source, 'rol', DEFAULT_USER_ROLE),
    phone: readOptionalString(source, 'telefono'),
    birthDate: readOptionalString(source, 'fechaNacimiento'),
    hireDate: readOptionalString(source, 'fechaContratacion'),
    active: readBoolean(source, 'estado', true),
  };
}

function decodeUserList(raw: unknown): User[] {
  return assertArray(raw, 'user list').map(decodeUser);
}

export function toUserWirePayload(form: UserFormData): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    'nombre': form.firstName.trim(),
    'apellido': form.lastName.trim(),
    'correo': form.email.trim(),
    'rol': form.role,
    'fechaNacimiento': form.birthDate || undefined,
    'fechaContratacion': form.hireDate || undefined,
    'telefono': form.phone?.trim() || undefined,
  };

  if (form.password && form.password.trim().length > 0) {
    payload['password'] = form.password;
  }

  return payload;
}

export const userService = {
  list(signal?: AbortSignal): Promise<User[]> {
    return http.get<User[]>(ENDPOINT, decodeUserList, { signal });
  },

  listByStatus(active: boolean, signal?: AbortSignal): Promise<User[]> {
    return http.get<User[]>(`${ENDPOINT}/estado/${encodePathParam(String(active))}`, decodeUserList, {
      signal,
    });
  },

  create(form: UserFormData): Promise<User> {
    return http.post<User>(ENDPOINT, toUserWirePayload(form), decodeUser);
  },

  update(id: string, form: UserFormData): Promise<User> {
    return http.put<User>(`${ENDPOINT}/${encodePathParam(id)}`, toUserWirePayload(form), decodeUser);
  },

  deactivate(id: string): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/eliminar`, voidDecoder);
  },

  restore(id: string): Promise<void> {
    return http.patch<void>(`${ENDPOINT}/${encodePathParam(id)}/restaurar`, voidDecoder);
  },

  exportExcel(items: User[]): Promise<void> {
    return exportToExcel(ENDPOINT, 'Personal_AgroPacayales', items, EXPORT_COLUMNS);
  },

  exportPdf(items: User[]): Promise<void> {
    return exportToPdf(
      ENDPOINT,
      'Personal_AgroPacayales',
      'Nómina y Padrón Oficial de Personal',
      items,
      EXPORT_COLUMNS,
    );
  },
};
