import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { AppState } from "react-native";

import { DEFAULT_SHOP_CONFIG } from "@/constants/shop";
import {
  fetchShopConfig,
  readCachedShopConfig,
} from "@/services/shopApi";
import type { ShopConfig } from "@/types/tyre";

const STALE_CONFIG_MS = 60 * 60 * 1000; // 1 hour

interface ShopConfigContextValue {
  shopConfig: ShopConfig;
  cachedAt: string | null;
  loading: boolean;
  refreshShopConfig: () => Promise<void>;
}

const ShopConfigContext = createContext<ShopConfigContextValue | null>(null);

export function ShopConfigProvider({ children }: PropsWithChildren) {
  const [shopConfig, setShopConfig] =
    useState<ShopConfig>(DEFAULT_SHOP_CONFIG);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const cachedAtRef = useRef<string | null>(null);
  const appStateRef = useRef<string>(AppState.currentState ?? "active");

  const refreshShopConfig = useCallback(async () => {
    const result = await fetchShopConfig();
    setShopConfig(result.config);
    setCachedAt(result.cachedAt);
    cachedAtRef.current = result.cachedAt;
  }, []);

  // Hydrate cached shop config immediately, then reconcile in background
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const cached = await readCachedShopConfig();
        if (active && cached) {
          setShopConfig(cached.config);
          setCachedAt(cached.cachedAt);
          cachedAtRef.current = cached.cachedAt;
          setLoading(false);
        }

        const fresh = await fetchShopConfig();
        if (!active) return;
        setShopConfig(fresh.config);
        setCachedAt(fresh.cachedAt);
        cachedAtRef.current = fresh.cachedAt;
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Re-fetch on foreground resume if cached config is > 1 hour old
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      const wasBackground =
        appStateRef.current === "background" ||
        appStateRef.current === "inactive";
      appStateRef.current = nextState;

      if (wasBackground && nextState === "active") {
        const lastMs = cachedAtRef.current
          ? Date.parse(cachedAtRef.current)
          : 0;
        const isStale =
          !Number.isFinite(lastMs) || Date.now() - lastMs > STALE_CONFIG_MS;
        if (isStale) {
          void refreshShopConfig();
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [refreshShopConfig]);

  const value = useMemo<ShopConfigContextValue>(
    () => ({
      shopConfig,
      cachedAt,
      loading,
      refreshShopConfig,
    }),
    [shopConfig, cachedAt, loading, refreshShopConfig]
  );

  return (
    <ShopConfigContext.Provider value={value}>
      {children}
    </ShopConfigContext.Provider>
  );
}

export function useShopConfig(): ShopConfigContextValue {
  const ctx = useContext(ShopConfigContext);
  if (!ctx) {
    return {
      shopConfig: DEFAULT_SHOP_CONFIG,
      cachedAt: null,
      loading: false,
      refreshShopConfig: async () => {},
    };
  }
  return ctx;
}
