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
  getSavedCustomerDetails,
  getSavedInquiryState,
  saveCustomerDetails,
  saveInquiryState,
  saveLastVehicleFilter,
} from "@/services/tyreApi";
import { useShopConfig } from "@/store/ShopConfigContext";
import type {
  BagValidationResult,
  CustomerOrderDetails,
  InquiryItem,
  Tyre,
  VapiArea,
  VehicleFilter,
} from "@/types/tyre";
import {
  calculateInquiryTotals,
  hasFixedPrice,
  type InquiryTotals,
} from "@/utils/whatsapp";

const DEFAULT_CUSTOMER_DETAILS: CustomerOrderDetails = {
  fulfillment: "shop",
  area: null,
  address: "",
  name: "",
  paymentMethod: null,
};

interface InquiryContextValue {
  items: InquiryItem[];
  totals: InquiryTotals;
  selectedArea: VapiArea | null;
  customerDetails: CustomerOrderDetails;
  freeFittingEnabled: boolean;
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
  removeTyre: (tyreId: string) => void;
  toggleFitting: (tyreId: string) => void;
  setFreeFittingEnabled: (enabled: boolean) => void;
  setSelectedArea: (area: VapiArea | null) => void;
  updateCustomerDetails: (next: CustomerOrderDetails) => void;
  rememberVehicleFilter: (filter: VehicleFilter) => void;
  reconcileBagWithValidation: (result: BagValidationResult) => void;
  restoreItems: (snapshot: InquiryItem[]) => void;
  clearBag: () => void;
}

const InquiryContext = createContext<InquiryContextValue | null>(null);

export function InquiryProvider({ children }: PropsWithChildren) {
  const { shopConfig } = useShopConfig();
  const [items, setItems] = useState<InquiryItem[]>([]);
  const [selectedArea, setSelectedAreaState] = useState<VapiArea | null>(null);
  const [customerDetails, setCustomerDetails] = useState<CustomerOrderDetails>(
    DEFAULT_CUSTOMER_DETAILS
  );
  const [freeFittingEnabled, setFreeFittingEnabled] = useState(true);
  const [lastPickFilter, setLastPickFilter] = useState<VehicleFilter | null>(
    null
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [savedFilter, savedInquiry, savedDetails] = await Promise.all([
        getLastVehicleFilter(),
        getSavedInquiryState(),
        getSavedCustomerDetails(),
      ]);
      if (!active) return;
      if (savedFilter) setLastPickFilter(savedFilter);
      if (savedInquiry) {
        setItems(savedInquiry.items);
        setSelectedAreaState(savedInquiry.area);
      }
      if (savedDetails) {
        setCustomerDetails(savedDetails);
        if (savedDetails.area) {
          setSelectedAreaState(savedDetails.area);
        }
      } else if (savedInquiry?.area) {
        setCustomerDetails((prev) => ({ ...prev, area: savedInquiry.area }));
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

  const setSelectedArea = useCallback((area: VapiArea | null) => {
    setSelectedAreaState(area);
    setCustomerDetails((prev) => {
      const next = { ...prev, area };
      void saveCustomerDetails(next);
      return next;
    });
  }, []);

  const updateCustomerDetails = useCallback((next: CustomerOrderDetails) => {
    setCustomerDetails(next);
    setSelectedAreaState(next.area);
    void saveCustomerDetails(next);
  }, []);

  const getItem = useCallback(
    (tyreId: string) => items.find((entry) => entry.tyre.id === tyreId),
    [items]
  );

  const addTyre = useCallback(
    (tyre: Tyre, options?: { includeFitting?: boolean }) => {
      if (!hasFixedPrice(tyre)) return;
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
                tyre,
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
      if (!hasFixedPrice(tyre) && quantity > 0) return;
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
                tyre,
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

  const removeTyre = useCallback((tyreId: string) => {
    setItems((prev) => prev.filter((entry) => entry.tyre.id !== tyreId));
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

  const reconcileBagWithValidation = useCallback(
    (result: BagValidationResult) => {
      const byId = new Map(result.items.map((entry) => [entry.tyreId, entry]));
      setItems((prev) =>
        prev.flatMap((entry) => {
          const check = byId.get(entry.tyre.id);
          if (!check) return [entry];
          if (!check.exists) return [];
          const updatedTyre: Tyre = check.tyre ?? {
            ...entry.tyre,
            inStock: check.inStock,
            price: check.currentPrice,
            mrp: check.currentMrp,
            fittingFee: check.currentFittingFee ?? entry.tyre.fittingFee,
          };
          return [{ ...entry, tyre: updatedTyre }];
        })
      );
    },
    []
  );

  const restoreItems = useCallback((snapshot: InquiryItem[]) => {
    setItems(snapshot);
  }, []);

  const clearBag = useCallback(() => {
    setItems([]);
  }, []);

  const totals = useMemo(
    () => calculateInquiryTotals(items, shopConfig.perks),
    [items, shopConfig.perks]
  );

  const value = useMemo<InquiryContextValue>(
    () => ({
      items,
      totals,
      selectedArea,
      customerDetails,
      freeFittingEnabled,
      lastPickFilter,
      hydrated,
      getItem,
      addTyre,
      setTyreQuantity,
      decrementTyre,
      removeTyre,
      toggleFitting,
      setFreeFittingEnabled,
      setSelectedArea,
      updateCustomerDetails,
      rememberVehicleFilter,
      reconcileBagWithValidation,
      restoreItems,
      clearBag,
    }),
    [
      items,
      totals,
      selectedArea,
      customerDetails,
      freeFittingEnabled,
      lastPickFilter,
      hydrated,
      getItem,
      addTyre,
      setTyreQuantity,
      decrementTyre,
      removeTyre,
      toggleFitting,
      setSelectedArea,
      updateCustomerDetails,
      rememberVehicleFilter,
      reconcileBagWithValidation,
      restoreItems,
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
