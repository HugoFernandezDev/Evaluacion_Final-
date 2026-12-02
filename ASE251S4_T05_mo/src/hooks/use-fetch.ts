import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useDataRevision } from '../store/data-revision.store';

export interface UseFetchOptions {
  enabled?: boolean;
}

/**
 * Runs an async loader whenever the screen gains focus, aborting stale requests
 * when dependencies change, when focus is lost, or when the screen unmounts.
 * It also reloads when `invalidateData()` is called after a successful write.
 */
export function useFetch<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
  options: UseFetchOptions = {},
) {
  const { enabled = true } = options;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const loaderRef = useRef(loader);
  const depsSignature = JSON.stringify(deps);

  useEffect(() => {
    loaderRef.current = loader;
  });

  const cancelInFlight = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort();
      controllerRef.current = null;
    }
    requestIdRef.current += 1;
  }, []);

  const reload = useCallback(async () => {
    cancelInFlight();

    if (!enabled) {
      setLoading(false);
      return;
    }

    const requestId = requestIdRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const result = await loaderRef.current(controller.signal);
      if (controller.signal.aborted || requestIdRef.current !== requestId) {
        return;
      }
      setData(result);
    } catch (err) {
      if (controller.signal.aborted || requestIdRef.current !== requestId) {
        return;
      }
      setError(err instanceof Error ? err.message : 'Error al cargar los datos');
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
        controllerRef.current = null;
      }
    }
  }, [cancelInFlight, enabled]);

  const dataRevision = useDataRevision();
  const seenRevisionRef = useRef(dataRevision);

  useEffect(() => {
    if (seenRevisionRef.current === dataRevision) return;
    seenRevisionRef.current = dataRevision;
    void reload();
  }, [dataRevision, reload]);

  useFocusEffect(
    useCallback(() => {
      if (depsSignature.length >= 0) {
        void reload();
      }
      return () => {
        cancelInFlight();
      };
    }, [reload, cancelInFlight, depsSignature]),
  );

  useEffect(() => () => cancelInFlight(), [cancelInFlight]);

  return { data, setData, loading, error, reload };
}
