import { useCallback, useEffect, useState } from "react";

import { fetchTyres } from "@/services/tyreApi";
import type { Tyre, TyreDataSource } from "@/types/tyre";

export function useTyres() {
  const [tyres, setTyres] = useState<Tyre[]>([]);
  const [dataSource, setDataSource] = useState<TyreDataSource>("seed");
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const result = await fetchTyres();
      setTyres(result.tyres);
      setDataSource(result.source);
      setCachedAt(result.cachedAt);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchTyres()
      .then((result) => {
        if (!active) return;
        setTyres(result.tyres);
        setDataSource(result.source);
        setCachedAt(result.cachedAt);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { tyres, dataSource, cachedAt, loading, refreshing, refresh };
}
