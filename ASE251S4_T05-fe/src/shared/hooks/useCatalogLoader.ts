import { useCallback, useEffect, useState } from 'react';

export type CatalogLoader<T> = (signal: AbortSignal) => Promise<T>;

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** Loads the reference catalogs a form needs, cancelling stale requests and exposing a retry. */
export function useCatalogLoader<T>(loadCatalog: CatalogLoader<T>, emptyCatalog: T, fallbackError: string) {
  const [catalog, setCatalog] = useState<T>(emptyCatalog);
  const [loadingCatalogs, setLoadingCatalogs] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const loadCatalogs = useCallback(() => {
    setLoadingCatalogs(true);
    setCatalogError(null);
    setReloadToken((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCatalog(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setCatalogError(error instanceof Error ? error.message : fallbackError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCatalogs(false);
      });
    return () => controller.abort();
  }, [reloadToken, loadCatalog, fallbackError]);

  return { catalog, loadingCatalogs, catalogError, loadCatalogs };
}
