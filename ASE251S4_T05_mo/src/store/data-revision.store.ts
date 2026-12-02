import { useSyncExternalStore } from 'react';

type Listener = () => void;

let revision = 0;
const listeners = new Set<Listener>();

/** Current data revision. It increases every time `invalidateData` is called. */
export function getDataRevision(): number {
  return revision;
}

export function subscribeDataRevision(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Marks the cached screen data as stale. Call it after a successful create, update, delete or
 * restore so every mounted `useFetch` consumer reloads instead of waiting for a focus change.
 */
export function invalidateData(): void {
  revision += 1;
  listeners.forEach((listener) => listener());
}

export function useDataRevision(): number {
  return useSyncExternalStore(subscribeDataRevision, getDataRevision, getDataRevision);
}
