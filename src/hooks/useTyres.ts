import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { fetchTyres } from "@/services/tyreApi";
import type { Tyre, TyreDataSource } from "@/types/tyre";

export function useTyres() {
  const [tyres, setTyres] = useState<Tyre[]>([]);
  const [dataSource, setDataSource] = useState<TyreDataSource>("empty");
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const appStateRef = useRef<string>(AppState.currentState ?? "active");

  const loadTyres = useCallback(async () => {
    const result = await fetchTyres();
    setTyres(result.tyres);
    setDataSource(result.source);
    setCachedAt(result.cachedAt);
    setError(result.error ?? null);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadTyres();
    } finally {
      setRefreshing(false);
    }
  }, [loadTyres]);

  // Initial fetch on app open
  useEffect(() => {
    let active = true;
    void fetchTyres()
      .then((result) => {
        if (!active) return;
        setTyres(result.tyres);
        setDataSource(result.source);
        setCachedAt(result.cachedAt);
        setError(result.error ?? null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Silent automatic refresh whenever the app resumes to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      const wasBackground =
        appStateRef.current === "background" ||
        appStateRef.current === "inactive";
      appStateRef.current = nextState;

      if (wasBackground && nextState === "active") {
        void loadTyres();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [loadTyres]);

  return { tyres, dataSource, cachedAt, error, loading, refreshing, refresh };
}
