export interface ApiResponse<T> {
  data: T;
  message?: string;
  success?: boolean;
}

export type { StatusFilter } from '../constants/statusFilters';

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type ResponseDecoder<T> = (raw: unknown) => T;

export type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'error'; message: string }
  | { status: 'success'; message: string };

export interface FeedbackNotice {
  tone: 'success' | 'error';
  message: string;
}

export interface ExportColumn<T> {
  header: string;
  getValue: (item: T) => string | number | boolean | null | undefined;
}

/** Result of validating a form draft; ``field`` names the control that must be corrected. */
export interface DraftValidation<TData, TField extends string> {
  data?: TData;
  error?: string;
  field?: TField;
}
