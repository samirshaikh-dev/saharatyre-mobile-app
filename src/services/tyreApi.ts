import AsyncStorage from "@react-native-async-storage/async-storage";

import { env } from "@/config/env";
import { VAPI_AREAS } from "@/constants/shop";
import { SEED_TYRES } from "@/data/seedTyres";
import { apiRequest } from "@/services/api/client";
import type {
  CustomerOrderDetails,
  FetchTyresResult,
  InquiryItem,
  PaymentMethod,
  Tyre,
  TyreCondition,
  TyrePosition,
  VapiArea,
  VehicleFilter,
} from "@/types/tyre";

const TYRES_CACHE_KEY = "saharatyre:v1:tyres_cache";
const LAST_PICK_FILTER_KEY = "saharatyre:v1:last_pick_filter";
const INQUIRY_STATE_KEY = "saharatyre:v1:inquiry_state";
const CUSTOMER_DETAILS_KEY = "saharatyre:v1:customer_details";

interface CachedTyresPayload {
  tyres: Tyre[];
  cachedAt: string;
}

export interface PersistedInquiryState {
  items: InquiryItem[];
  area: VapiArea | null;
}

interface ApiTyresEnvelope {
  data?: unknown[];
  tyres?: unknown[];
}

function sanitizeTyre(raw: unknown): Tyre | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;

  const id = typeof record.id === "string" ? record.id.trim() : "";
  const brand = typeof record.brand === "string" ? record.brand.trim() : "";
  const model = typeof record.model === "string" ? record.model.trim() : "";
  const size = typeof record.size === "string" ? record.size.trim() : "";
  const vehicleType = record.vehicleType;

  if (
    !id ||
    !brand ||
    !model ||
    !size ||
    (vehicleType !== "bike" && vehicleType !== "scooty")
  ) {
    return null;
  }

  const rawPrice = record.price;
  const price =
    typeof rawPrice === "number" && Number.isFinite(rawPrice) && rawPrice > 0
      ? Math.round(rawPrice)
      : null;

  const rawMrp = record.mrp;
  const mrp =
    typeof rawMrp === "number" && Number.isFinite(rawMrp) && rawMrp > 0
      ? Math.round(rawMrp)
      : null;

  const condition: TyreCondition = record.condition === "used" ? "used" : "new";
  const position: TyrePosition =
    record.position === "front" ||
    record.position === "rear" ||
    record.position === "front_rear"
      ? record.position
      : "front_rear";

  const rawFittingFee = record.fittingFee;
  const fittingFee =
    typeof rawFittingFee === "number" &&
    Number.isFinite(rawFittingFee) &&
    rawFittingFee >= 0
      ? Math.round(rawFittingFee)
      : undefined;

  const rawOfferText = record.offerText;
  const offerText =
    typeof rawOfferText === "string" && rawOfferText.trim().length > 0
      ? rawOfferText.trim()
      : null;

  return {
    id,
    brand,
    model,
    size,
    vehicleType,
    position,
    tubeless: Boolean(record.tubeless),
    condition,
    price,
    mrp,
    offerText,
    inStock: record.inStock !== false,
    imageUrl: typeof record.imageUrl === "string" ? record.imageUrl : null,
    popularFitment:
      typeof record.popularFitment === "string"
        ? record.popularFitment
        : undefined,
    fittingFee,
    specs:
      record.specs && typeof record.specs === "object"
        ? (record.specs as Tyre["specs"])
        : undefined,
  };
}

function normalizeApiTyres(payload: unknown[] | ApiTyresEnvelope): Tyre[] {
  const list = Array.isArray(payload)
    ? payload
    : (payload.tyres ?? payload.data ?? []);

  return list
    .map(sanitizeTyre)
    .filter((item): item is Tyre => item !== null);
}

async function readCachedTyres(): Promise<CachedTyresPayload | null> {
  try {
    const raw = await AsyncStorage.getItem(TYRES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedTyresPayload;
    if (!Array.isArray(parsed.tyres)) return null;
    const sanitized = parsed.tyres
      .map(sanitizeTyre)
      .filter((item): item is Tyre => item !== null);
    if (sanitized.length === 0) return null;
    return { tyres: sanitized, cachedAt: parsed.cachedAt };
  } catch {
    return null;
  }
}

async function writeCachedTyres(tyres: Tyre[]): Promise<string> {
  const cachedAt = new Date().toISOString();
  const payload: CachedTyresPayload = { tyres, cachedAt };
  try {
    await AsyncStorage.setItem(TYRES_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Storage write failures should never block catalog rendering.
  }
  return cachedAt;
}

/**
 * Fetches Bike & Scooty tyres from the Next.js API (`GET /api/tyres?vehicleType=bike,scooty`),
 * caches successful responses in AsyncStorage, and falls back to cached or seeded Vapi prices
 * when offline or when `EXPO_PUBLIC_API_URL` is not configured yet.
 */
export async function fetchTyres(): Promise<FetchTyresResult> {
  const hasApiBase = env.apiUrl.trim().length > 0;

  if (hasApiBase) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      try {
        const response = await apiRequest<unknown[] | ApiTyresEnvelope>(
          "/api/tyres?vehicleType=bike,scooty",
          { signal: controller.signal }
        );
        const normalized = normalizeApiTyres(response);
        if (normalized.length > 0) {
          const cachedAt = await writeCachedTyres(normalized);
          return { tyres: normalized, source: "api", cachedAt };
        }
      } finally {
        clearTimeout(timeoutId);
      }
    } catch {
      // Network offline or API unreachable -> fall through to AsyncStorage cache.
    }
  }

  const cached = await readCachedTyres();
  if (cached) {
    return {
      tyres: cached.tyres,
      source: "cache",
      cachedAt: cached.cachedAt,
    };
  }

  const seededAt = await writeCachedTyres(SEED_TYRES);
  return {
    tyres: SEED_TYRES,
    source: "seed",
    cachedAt: seededAt,
  };
}

export async function getLastVehicleFilter(): Promise<VehicleFilter | null> {
  try {
    const value = await AsyncStorage.getItem(LAST_PICK_FILTER_KEY);
    if (value === "all" || value === "bike" || value === "scooty") {
      return value;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveLastVehicleFilter(
  filter: VehicleFilter
): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_PICK_FILTER_KEY, filter);
  } catch {
    // Non-critical preference.
  }
}

export async function getSavedInquiryState(): Promise<PersistedInquiryState | null> {
  try {
    const raw = await AsyncStorage.getItem(INQUIRY_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedInquiryState>;

    const items: InquiryItem[] = Array.isArray(parsed.items)
      ? parsed.items.flatMap((entry) => {
          if (!entry || typeof entry !== "object") return [];
          const tyre = sanitizeTyre(entry.tyre);
          const qty =
            typeof entry.quantity === "number" && Number.isFinite(entry.quantity)
              ? Math.max(1, Math.min(10, Math.round(entry.quantity)))
              : 0;
          if (!tyre || qty === 0) return [];
          return [
            {
              tyre,
              quantity: qty,
              includeFitting: Boolean(entry.includeFitting),
            },
          ];
        })
      : [];

    const area: VapiArea | null =
      typeof parsed.area === "string" &&
      (VAPI_AREAS as string[]).includes(parsed.area)
        ? (parsed.area as VapiArea)
        : null;

    return { items, area };
  } catch {
    return null;
  }
}

export async function saveInquiryState(
  state: PersistedInquiryState
): Promise<void> {
  try {
    await AsyncStorage.setItem(INQUIRY_STATE_KEY, JSON.stringify(state));
  } catch {
    // Non-critical persistence.
  }
}

export async function getSavedCustomerDetails(): Promise<CustomerOrderDetails | null> {
  try {
    const raw = await AsyncStorage.getItem(CUSTOMER_DETAILS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomerOrderDetails>;

    const area: VapiArea | null =
      typeof parsed.area === "string" &&
      (VAPI_AREAS as string[]).includes(parsed.area)
        ? (parsed.area as VapiArea)
        : null;

    const paymentMethod: PaymentMethod | null =
      parsed.paymentMethod === "cash" || parsed.paymentMethod === "upi"
        ? parsed.paymentMethod
        : null;

    return {
      area,
      address: typeof parsed.address === "string" ? parsed.address : "",
      name: typeof parsed.name === "string" ? parsed.name : "",
      paymentMethod,
    };
  } catch {
    return null;
  }
}

export async function saveCustomerDetails(
  details: CustomerOrderDetails
): Promise<void> {
  try {
    await AsyncStorage.setItem(CUSTOMER_DETAILS_KEY, JSON.stringify(details));
  } catch {
    // Non-critical device-only persistence.
  }
}
