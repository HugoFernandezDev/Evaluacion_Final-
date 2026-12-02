import type { FieldDefinition, FormValues } from '../types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Validates form values against the module field definitions. */
export function validateFields(
  fields: FieldDefinition[],
  values: FormValues,
  isEditing: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const rawValue = (values[field.key] ?? '').trim();
    const isRequired = Boolean(field.required || (field.requiredOnCreate && !isEditing));

    if (!rawValue) {
      if (isRequired && field.type !== 'boolean') {
        errors[field.key] = `${field.label} es obligatorio`;
      }
      continue;
    }

    if (field.type === 'options' && field.options && !field.options.includes(rawValue)) {
      errors[field.key] = `Seleccione una opción válida de ${field.label}`;
      continue;
    }
    if (field.maxLength && rawValue.length > field.maxLength) {
      errors[field.key] = `Máximo ${field.maxLength} caracteres`;
    }
    if (field.type === 'email' && !EMAIL_PATTERN.test(rawValue)) {
      errors[field.key] = 'Correo no válido';
    }
    if (field.type === 'date' && (!DATE_PATTERN.test(rawValue) || Number.isNaN(Date.parse(rawValue)))) {
      errors[field.key] = 'Use el formato AAAA-MM-DD';
    }
    if (field.type === 'integer' || field.type === 'decimal') {
      const parsed = Number(rawValue.replace(',', '.'));
      if (!Number.isFinite(parsed)) {
        errors[field.key] = 'Ingrese un número válido';
      } else if (field.type === 'integer' && !Number.isInteger(parsed)) {
        errors[field.key] = 'Ingrese un número entero';
      } else if (field.min !== undefined && parsed < field.min) {
        errors[field.key] = `Debe ser mayor o igual a ${field.min}`;
      } else if (field.max !== undefined && parsed > field.max) {
        errors[field.key] = `Debe ser menor o igual a ${field.max}`;
      }
    }
  }

  return errors;
}

export function createEmptyValues(fields: FieldDefinition[]): FormValues {
  return Object.fromEntries(
    fields.map((field) => [field.key, field.type === 'boolean' ? 'false' : '']),
  );
}

export function readTrimmed(values: FormValues, key: string): string {
  return (values[key] ?? '').trim();
}

export function readOptionalTrimmed(values: FormValues, key: string): string | undefined {
  const value = readTrimmed(values, key);
  return value.length > 0 ? value : undefined;
}

export function parseDecimal(values: FormValues, key: string): number {
  return Number(readTrimmed(values, key).replace(',', '.'));
}

export function parseOptionalDecimal(values: FormValues, key: string): number | undefined {
  const value = readTrimmed(values, key);
  if (!value) return undefined;
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function parseInteger(values: FormValues, key: string): number {
  return parseInt(readTrimmed(values, key), 10);
}

export function parseBoolean(values: FormValues, key: string): boolean {
  return readTrimmed(values, key) === 'true';
}
