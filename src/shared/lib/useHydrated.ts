import { useCallback, useSyncExternalStore } from 'react';

interface PersistedStore {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (listener: () => void) => () => void;
  };
}

/** True once every given Zustand `persist` store has loaded its saved state. */
export function useHydrated(stores: readonly PersistedStore[]): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const unsubscribers = stores.map((s) => s.persist.onFinishHydration(onChange));
      return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
    },
    [stores],
  );
  const getSnapshot = useCallback(() => stores.every((s) => s.persist.hasHydrated()), [stores]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
