import { useSyncExternalStore } from 'react';

export type DataKey = 'harvests' | 'activities' | 'assignments';

const versions = new Map<DataKey, number>();
const listeners = new Set<() => void>();

/** Marks a cached collection as stale so every mounted list reloads it. */
export function invalidateData(key: DataKey): void {
  versions.set(key, (versions.get(key) ?? 0) + 1);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDataVersion(key: DataKey): number {
  return versions.get(key) ?? 0;
}

/** Version number that changes each time `key` is invalidated. */
export function useDataVersion(key: DataKey): number {
  return useSyncExternalStore(
    subscribe,
    () => getDataVersion(key),
    () => getDataVersion(key),
  );
}
