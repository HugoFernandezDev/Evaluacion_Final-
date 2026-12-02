export const formatCurrency = (amount: unknown): string =>
  `S/ ${Number(amount ?? 0).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatNumber = (value: unknown, maxDecimals = 2): string =>
  Number(value ?? 0).toLocaleString('es-PE', { maximumFractionDigits: maxDecimals });

export const formatKilos = (value: unknown): string => `${formatNumber(value)} kg`;

export const formatPercent = (value: unknown): string => `${formatNumber(value, 1)} %`;

export const formatText = (value: unknown): string =>
  value === undefined || value === null || value === '' ? '—' : String(value);

export const formatYesNo = (value: unknown): string => (value ? 'Sí' : 'No');

export const toDisplayString = (value: unknown): string =>
  value === undefined || value === null ? '' : String(value);
