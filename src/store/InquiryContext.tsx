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
  getSavedInquiryState,
  saveInquiryState,
  saveLastVehicleFilter,
} from "@/services/tyreApi";
import type {
  InquiryItem,
  Tyre,
  VapiArea,
  VehicleFilter,
} from "@/types/tyre";
import { calculateInquiryTotals, type InquiryTotals } from "@/utils/whatsapp";

interface InquiryContextValue {
  items: InquiryItem[];
  totals: InquiryTotals;
  selectedArea: VapiArea | null;
  lastPickFilter: VehicleFilter | null;
  hydrated: boolean;
  getItem: (tyreId: string) => InquiryItem | undefined;
  addTyre: (tyre: Tyre, options?: { includeFitting?: boolean }) => void;
  setTyreQuantity: (
    tyre: Tyre,
    quantity: number,
    includeFitting?: boolean
  ) => void;
  decrementTyre: (tyreId: string) => void;
  toggleFitting: (tyreId: string) => void;
  setSelectedArea: (area: VapiArea | null) => void;
  rememberVehicleFilter: (filter: VehicleFilter) => void;
  clearBag: () => void;
}

const InquiryContext = createContext<InquiryContextValue | null>(null);

export function InquiryProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<InquiryItem[]>([]);
  const [selectedArea, setSelectedArea] = useState<VapiArea | null>("GIDC");
  const [lastPickFilter, setLastPickFilter] = useState<VehicleFilter | null>(
    null
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [savedFilter, savedInquiry] = await Promise.all([
        getLastVehicleFilter(),
        getSavedInquiryState(),
      ]);
      if (!active) return;
      if (savedFilter) setLastPickFilter(savedFilter);
      if (savedInquiry) {
        setItems(savedInquiry.items);
        setSelectedArea(savedInquiry.area);
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveInquiryState({ items, area: selectedArea });
  }, [hydrated, items, selectedArea]);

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

  const rememberVehicleFilter = useCallback((filter: VehicleFilter) => {
    setLastPickFilter(filter);
    void saveLastVehicleFilter(filter);
  }, []);

  const clearBag = useCallback(() => {
    setItems([]);
    void saveInquiryState({ items: [], area: selectedArea });
  }, [selectedArea]);

  const totals = useMemo(() => calculateInquiryTotals(items), [items]);

  const value = useMemo<InquiryContextValue>(
    () => ({
      items,
      totals,
      selectedArea,
      lastPickFilter,
      hydrated,
      getItem,
      addTyre,
      setTyreQuantity,
      decrementTyre,
      toggleFitting,
      setSelectedArea,
      rememberVehicleFilter,
      clearBag,
    }),
    [
      items,
      totals,
      selectedArea,
      lastPickFilter,
      hydrated,
      getItem,
      addTyre,
      setTyreQuantity,
      decrementTyre,
      toggleFitting,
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
