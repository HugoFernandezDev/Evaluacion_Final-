export interface ApiErrorBody {
  message?: string;
  error?: string;
  errors?: Record<string, string>;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export interface ImportSummaryDto {
  totalRows: number;
  importedCount: number;
  failedCount: number;
  errors: string[];
}

export interface ReactNativeFilePart {
  uri: string;
  name: string;
  type: string;
}

export interface SelectOption {
  value: string;
  label: string;
  detail?: string;
  stock?: number;
  unitOfMeasure?: string;
}

export type FormValues = Record<string, string>;
export type ResponseDecoder<T> = (raw: unknown) => T;

export interface RequestOptions extends Omit<RequestInit, 'signal'> {
  signal?: AbortSignal;
  timeoutMs?: number;
}
