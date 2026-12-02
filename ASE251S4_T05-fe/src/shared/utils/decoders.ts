export type WireObject = Record<string, unknown>;

export function assertObject(raw: unknown, context: string): WireObject {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Invalid server response for ${context}: expected object.`);
  }
  return raw as WireObject;
}

export function assertArray(raw: unknown, context: string): unknown[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Invalid server response for ${context}: expected array.`);
  }
  return raw;
}

export function readOptionalObject(source: WireObject, key: string): WireObject | null {
  const value = source[key];
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as WireObject;
  }
  return null;
}

export function readOptionalString(source: WireObject, key: string): string | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  return String(value);
}

export function readString(source: WireObject, key: string, fallback = ''): string {
  return readOptionalString(source, key) ?? fallback;
}

export function readOptionalNumber(source: WireObject, key: string): number | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function readNumber(source: WireObject, key: string, fallback = 0): number {
  return readOptionalNumber(source, key) ?? fallback;
}

export function readBoolean(source: WireObject, key: string, fallback = false): boolean {
  const value = source[key];
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

export function readUnknownArray(source: WireObject, key: string): unknown[] {
  const value = source[key];
  return Array.isArray(value) ? value : [];
}

export function buildStableId(prefix: string, parts: (string | number | undefined)[]): string {
  const fingerprint = parts
    .filter((part) => part !== undefined && part !== '')
    .join('|');
  return `${prefix}:${fingerprint || 'record'}`;
}
