import { useEffect, useState } from 'react';
import { CatalogService } from '../services';
import type { CatalogSource, SelectOption } from '../types';

export function useCatalogOptions(source?: CatalogSource) {
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(Boolean(source));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();

    CatalogService.loadCatalog(source, controller.signal)
      .then((catalogOptions) => {
        if (!controller.signal.aborted) {
          setError(null);
          setOptions(catalogOptions);
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Error al cargar catálogo');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [source]);

  return { options, loading, error };
}
