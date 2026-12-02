export interface FieldErrorAttributes {
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

/**
 * ARIA attributes linking a form control to the shared error message only when
 * that specific control is the one that failed validation.
 */
export function fieldErrorProps<TField extends string>(
  invalidField: TField | null,
  field: TField,
  errorId: string,
): FieldErrorAttributes {
  const isInvalid = invalidField === field;
  return {
    'aria-invalid': isInvalid,
    'aria-describedby': isInvalid ? errorId : undefined,
  };
}
