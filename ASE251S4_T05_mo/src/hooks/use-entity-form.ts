import { useCallback, useEffect, useRef, useState } from 'react';
import type { FieldDefinition, FormValues } from '../types';
import { validateFields } from '../utils';

export interface UseEntityFormOptions<TEntity> {
  fields: FieldDefinition[];
  initialValues: FormValues;
  recordId: string | null;
  enabled?: boolean;
  loadRecord: (id: string, signal: AbortSignal) => Promise<TEntity>;
  mapRecordToValues: (record: TEntity) => FormValues;
  submitValues: (values: FormValues, isEditing: boolean) => Promise<void>;
}

/**
 * Encapsulates form state, edit-mode loading with AbortController, field validation,
 * and submission locking so screen components stay focused on presentation.
 */
export function useEntityForm<TEntity>({
  fields,
  initialValues,
  recordId,
  enabled = true,
  loadRecord,
  mapRecordToValues,
  submitValues,
}: UseEntityFormOptions<TEntity>) {
  const isEditing = Boolean(recordId);
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(Boolean(isEditing && enabled));
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadRef = useRef(loadRecord);
  const mapRef = useRef(mapRecordToValues);
  const submitRef = useRef(submitValues);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    loadRef.current = loadRecord;
    mapRef.current = mapRecordToValues;
    submitRef.current = submitValues;
  });

  useEffect(() => {
    if (!recordId || !enabled) return;
    const controller = new AbortController();

    loadRef
      .current(recordId, controller.signal)
      .then((record) => {
        if (!controller.signal.aborted) {
          setValues(mapRef.current(record));
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setApiError(err instanceof Error ? err.message : 'Error al cargar registro');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [recordId, enabled]);

  const setFieldValue = useCallback((key: string, nextValue: string) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (isSubmittingRef.current) return;

    const validationErrors = validateFields(fields, values, isEditing);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    isSubmittingRef.current = true;
    setSaving(true);
    setApiError(null);
    try {
      await submitRef.current(values, isEditing);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'No se pudo guardar el registro');
    } finally {
      isSubmittingRef.current = false;
      setSaving(false);
    }
  }, [fields, values, isEditing]);

  return {
    isEditing,
    values,
    errors,
    loading,
    saving,
    apiError,
    setFieldValue,
    handleSubmit,
  };
}
