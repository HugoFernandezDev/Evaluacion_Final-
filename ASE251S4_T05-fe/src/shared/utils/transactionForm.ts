/** Rounding used for every money and weight amount shown in transactional forms. */
const AMOUNT_DECIMALS = 2;

export function roundAmount(value: number): number {
  return Number(value.toFixed(AMOUNT_DECIMALS));
}

export function sumSubtotals(lines: ReadonlyArray<{ subtotal: number }>): number {
  return roundAmount(lines.reduce((acc, line) => acc + line.subtotal, 0));
}

/** A header-detail transaction can be sent only with a valid header and at least one valid line. */
export function hasTransactionErrors(
  headerErrors: object,
  lines: ReadonlyArray<{ error?: string }>,
): boolean {
  return (
    Object.keys(headerErrors).length > 0 || lines.length === 0 || lines.some((line) => Boolean(line.error))
  );
}
