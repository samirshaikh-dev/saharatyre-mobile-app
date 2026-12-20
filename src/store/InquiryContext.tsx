import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import {
  getLastVehicleFilter,
  getSavedHubId,
  saveHubId,
  saveLastVehicleFilter,
} from "@/services/tyreApi";
import type {
  HubId,
  InquiryItem,
  Tyre,
  VapiArea,
  VehicleFilter,
} from "@/types/tyre";
import { calculateInquiryTotals, type InquiryTotals } from "@/utils/whatsapp";

interface InquiryContextValue {
  items: InquiryItem[];
  totals: InquiryTotals;
  selectedHubId: HubId;
  selectedArea: VapiArea | null;
  lastPickFilter: VehicleFilter | null;
  getItem: (tyreId: string) => InquiryItem | undefined;
  addTyre: (tyre: Tyre, options?: { includeFitting?: boolean }) => void;
  setTyreQuantity: (
    tyre: Tyre,
    quantity: number,
    includeFitting?: boolean
  ) => void;
  decrementTyre: (tyreId: string) => void;
  toggleFitting: (tyreId: string) => void;
  setSelectedHubId: (hubId: HubId) => void;
  setSelectedArea: (area: VapiArea | null) => void;
  rememberVehicleFilter: (filter: VehicleFilter) => void;
  clearBag: () => void;
}

const InquiryContext = createContext<InquiryContextValue | null>(null);

export function InquiryProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<InquiryItem[]>([]);
  const [selectedHubId, setSelectedHubIdState] = useState<HubId>("hub1");
  const [selectedArea, setSelectedArea] = useState<VapiArea | null>("GIDC");
  const [lastPickFilter, setLastPickFilter] = useState<VehicleFilter | null>(
    null
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      const [savedFilter, savedHub] = await Promise.all([
        getLastVehicleFilter(),
        getSavedHubId(),
      ]);
      if (!active) return;
      if (savedFilter) setLastPickFilter(savedFilter);
      if (savedHub) setSelectedHubIdState(savedHub);
    })();
    return () => {
      active = false;
    };
  }, []);

  const getItem = useCallback(
    (tyreId: string) => items.find((entry) => entry.tyre.id === tyreId),
    [items]
  );

  const addTyre = useCallback(
    (tyre: Tyre, options?: { includeFitting?: boolean }) => {
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (entry) => entry.tyre.id === tyre.id
        );
        if (existingIndex === -1) {
          return [
            ...prev,
            {
              tyre,
              quantity: 1,
              includeFitting: options?.includeFitting ?? false,
            },
          ];
        }
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? {
                ...entry,
                quantity: Math.min(entry.quantity + 1, 10),
                includeFitting:
                  options?.includeFitting ?? entry.includeFitting,
              }
            : entry
        );
      });
    },
    []
  );

  const setTyreQuantity = useCallback(
    (tyre: Tyre, quantity: number, includeFitting?: boolean) => {
      const clamped = Math.max(0, Math.min(quantity, 10));
      setItems((prev) => {
        const existingIndex = prev.findIndex(
          (entry) => entry.tyre.id === tyre.id
        );
        if (clamped === 0) {
          if (existingIndex === -1) return prev;
          return prev.filter((entry) => entry.tyre.id !== tyre.id);
        }
        if (existingIndex === -1) {
          return [
            ...prev,
            {
              tyre,
              quantity: clamped,
              includeFitting: includeFitting ?? false,
            },
          ];
        }
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? {
                ...entry,
                quantity: clamped,
                includeFitting: includeFitting ?? entry.includeFitting,
              }
            : entry
        );
      });
    },
    []
  );

  const decrementTyre = useCallback((tyreId: string) => {
    setItems((prev) =>
      prev.flatMap((entry) => {
        if (entry.tyre.id !== tyreId) return [entry];
        if (entry.quantity <= 1) return [];
        return [{ ...entry, quantity: entry.quantity - 1 }];
      })
    );
  }, []);

  const toggleFitting = useCallback((tyreId: string) => {
    setItems((prev) =>
      prev.map((entry) =>
        entry.tyre.id === tyreId
          ? { ...entry, includeFitting: !entry.includeFitting }
          : entry
      )
    );
  }, []);

  const setSelectedHubId = useCallback((hubId: HubId) => {
    setSelectedHubIdState(hubId);
    void saveHubId(hubId);
  }, []);

  const rememberVehicleFilter = useCallback((filter: VehicleFilter) => {
    if (filter !== "all") {
      setLastPickFilter(filter);
      void saveLastVehicleFilter(filter);
    }
  }, []);

  const clearBag = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(() => calculateInquiryTotals(items), [items]);

  const value = useMemo<InquiryContextValue>(
    () => ({
      items,
      totals,
      selectedHubId,
      selectedArea,
      lastPickFilter,
      getItem,
      addTyre,
      setTyreQuantity,
      decrementTyre,
      toggleFitting,
      setSelectedHubId,
      setSelectedArea,
      rememberVehicleFilter,
      clearBag,
    }),
    [
      items,
      totals,
      selectedHubId,
      selectedArea,
      lastPickFilter,
      getItem,
      addTyre,
      setTyreQuantity,
      decrementTyre,
      toggleFitting,
      setSelectedHubId,
      rememberVehicleFilter,
      clearBag,
    ]
  );

  return (
    <InquiryContext.Provider value={value}>{children}</InquiryContext.Provider>
  );
}

export function useInquiry(): InquiryContextValue {
  const ctx = useContext(InquiryContext);
  if (!ctx) {
    throw new Error("useInquiry must be used within an InquiryProvider");
  }
  return ctx;
}
