/**
 * Centralized date, currency, number, and unit formatting utilities.
 */

const ISO_DATE_PART_LENGTH = 2;

function padDatePart(value: number): string {
  return String(value).padStart(ISO_DATE_PART_LENGTH, '0');
}

/**
 * Builds `YYYY-MM-DD` from the local calendar date. `toISOString` uses UTC and
 * returns tomorrow's date for evening users in Peru (UTC-5).
 */
export function toLocalIsoDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
}

const ISO_DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses `YYYY-MM-DD` as a local calendar date; `new Date('YYYY-MM-DD')` would read it as UTC
 * midnight and shift the day for users west of Greenwich. Other formats use the Date parser.
 */
export function parseLocalDate(value: string): Date {
  const match = ISO_DATE_ONLY_PATTERN.exec(value.trim());
  if (!match) return new Date(value);
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

export function formatDate(dateValue?: string | Date | null): string {
  if (!dateValue) return '-';
  try {
    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())) {
      const [year, month, day] = dateValue.trim().split('-');
      return `${day}/${month}/${year}`;
    }
    const parsed = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;
    if (Number.isNaN(parsed.getTime())) return String(dateValue);
    return parsed.toLocaleDateString('es-PE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return String(dateValue);
  }
}

export function formatDateTime(dateValue?: string | Date | null): string {
  if (!dateValue) return '-';
  try {
    const parsed = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;
    if (Number.isNaN(parsed.getTime())) return String(dateValue);
    return `${parsed.toLocaleDateString('es-PE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })} ${parsed.toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  } catch {
    return String(dateValue);
  }
}

export function formatCurrency(amount?: number | string | null): string {
  const numeric = Number(amount ?? 0);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return `S/. ${safeValue.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value?: number | string | null, maxDecimals = 2): string {
  const numeric = Number(value ?? 0);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return safeValue.toLocaleString('es-PE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatKilos(value?: number | string | null): string {
  return `${formatNumber(value, 2)} kg`;
}

export function formatPercent(value?: number | string | null, decimals = 1): string {
  const numeric = Number(value ?? 0);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return `${safeValue.toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}
