import { useCallback, useEffect, useRef, useState } from 'react';
import { TransactionService } from '../services';
import type { FormValues, TransactionEntityDto, TransactionModuleConfig } from '../types';
import { createEmptyValues, validateFields } from '../utils';

export interface TransactionDetailRowState {
  rowId: string;
  values: FormValues;
  errors: Record<string, string>;
}

export interface UseTransactionFormOptions {
  moduleConfig: TransactionModuleConfig | null;
  recordId: string | null;
  onSaved: (saved: TransactionEntityDto, isEditing: boolean) => void;
}

/**
 * Encapsulates header-detail transactional form state, edit loading with AbortController,
 * stable row identities for dynamic lines, validation, and submission.
 */
export function useTransactionForm({
  moduleConfig,
  recordId,
  onSaved,
}: UseTransactionFormOptions) {
  const isEditing = Boolean(recordId);
  const nextRowCounterRef = useRef(1);
  const isSubmittingRef = useRef(false);

  const createRow = useCallback((initialRowValues: FormValues): TransactionDetailRowState => {
    const rowId = `tx-detail-${nextRowCounterRef.current}`;
    nextRowCounterRef.current += 1;
    return {
      rowId,
      values: initialRowValues,
      errors: {},
    };
  }, []);

  const [headerValues, setHeaderValues] = useState<FormValues>(() =>
    createEmptyValues(moduleConfig?.headerFields ?? []),
  );
  const [headerErrors, setHeaderErrors] = useState<Record<string, string>>({});
  const [detailRows, setDetailRows] = useState<TransactionDetailRowState[]>(() => [
    {
      rowId: 'tx-detail-0',
      values: createEmptyValues(moduleConfig?.detailConfig.fields ?? []),
      errors: {},
    },
  ]);
  const [loading, setLoading] = useState<boolean>(Boolean(isEditing && moduleConfig));
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  });

  useEffect(() => {
    if (!recordId || !moduleConfig) return;
    const controller = new AbortController();

    TransactionService.getById(moduleConfig, recordId, controller.signal)
      .then((record) => {
        if (controller.signal.aborted) return;
        const formState = moduleConfig.toFormState(record);
        setHeaderValues(formState.header);
        const rows = formState.details.length
          ? formState.details.map((rowValues) => createRow(rowValues))
          : [createRow(createEmptyValues(moduleConfig.detailConfig.fields))];
        setDetailRows(rows);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setApiError(err instanceof Error ? err.message : 'Error al cargar transacción');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [moduleConfig, recordId, createRow]);

  const setHeaderFieldValue = useCallback((key: string, nextValue: string) => {
    setHeaderValues((prev) => ({ ...prev, [key]: nextValue }));
    setHeaderErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const setDetailFieldValue = useCallback((rowId: string, key: string, nextValue: string) => {
    setDetailRows((prev) =>
      prev.map((row) =>
        row.rowId === rowId
          ? {
              ...row,
              values: { ...row.values, [key]: nextValue },
              errors: { ...row.errors, [key]: '' },
            }
          : row,
      ),
    );
  }, []);

  const addDetailRow = useCallback(() => {
    if (!moduleConfig) return;
    setDetailRows((prev) => [...prev, createRow(createEmptyValues(moduleConfig.detailConfig.fields))]);
  }, [moduleConfig, createRow]);

  const removeDetailRow = useCallback((rowId: string) => {
    setDetailRows((prev) => prev.filter((row) => row.rowId !== rowId));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!moduleConfig || isSubmittingRef.current) return;

    const nextHeaderErrors = validateFields(moduleConfig.headerFields, headerValues, isEditing);
    const validatedRows = detailRows.map((row) => ({
      ...row,
      errors: validateFields(moduleConfig.detailConfig.fields, row.values, isEditing),
    }));

    setHeaderErrors(nextHeaderErrors);
    setDetailRows(validatedRows);

    const hasErrors =
      Object.keys(nextHeaderErrors).length > 0 ||
      validatedRows.some((row) => Object.keys(row.errors).length > 0);
    if (hasErrors) return;

    isSubmittingRef.current = true;
    setSaving(true);
    setApiError(null);
    try {
      const payload = moduleConfig.toWritePayload(
        headerValues,
        validatedRows.map((row) => row.values),
      );
      const saved =
        isEditing && recordId
          ? await TransactionService.update(moduleConfig, recordId, payload)
          : await TransactionService.create(moduleConfig, payload);
      onSavedRef.current(saved, isEditing);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'No se pudo guardar la transacción');
    } finally {
      isSubmittingRef.current = false;
      setSaving(false);
    }
  }, [moduleConfig, headerValues, detailRows, isEditing, recordId]);

  return {
    isEditing,
    headerValues,
    headerErrors,
    detailRows,
    loading,
    saving,
    apiError,
    setHeaderFieldValue,
    setDetailFieldValue,
    addDetailRow,
    removeDetailRow,
    handleSubmit,
  };
}
