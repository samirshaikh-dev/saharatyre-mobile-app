import AsyncStorage from "@react-native-async-storage/async-storage";

import { API_ROUTES } from "@/config/apiRoutes";
import { ApiError, apiFetch, hasApiBaseUrl } from "@/services/api/client";
import type {
  CatalogMeta,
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

const TYRES_CACHE_KEY = "saharatyre:v2:tyres_cache";
const LAST_PICK_FILTER_KEY = "saharatyre:v1:last_pick_filter";
const INQUIRY_STATE_KEY = "saharatyre:v1:inquiry_state";
const CUSTOMER_DETAILS_KEY = "saharatyre:v1:customer_details";

const MAX_CATALOG_PAGES = 10;
const CATALOG_PAGE_LIMIT = 50;

interface CachedTyresPayload {
  tyres: Tyre[];
  cachedAt: string;
  etag?: string | null;
}

export interface PersistedInquiryState {
  items: InquiryItem[];
  area: VapiArea | null;
}

interface ApiTyresEnvelope {
  data?: unknown[];
  tyres?: unknown[];
  meta?: Partial<CatalogMeta>;
}

export type FetchTyreByIdResult =
  | { status: "ok"; tyre: Tyre }
  | { status: "not_found" }
  | { status: "error" };

export function sanitizeTyre(raw: unknown): Tyre | null {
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

  const condition: TyreCondition =
    record.condition === "used" || record.condition === "remold"
      ? record.condition
      : "new";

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
    updatedAt:
      typeof record.updatedAt === "string" ? record.updatedAt : undefined,
  };
}

function extractApiTyreList(payload: unknown[] | ApiTyresEnvelope | null): {
  tyres: Tyre[];
  hasNext: boolean;
} {
  if (!payload) return { tyres: [], hasNext: false };
  const list = Array.isArray(payload)
    ? payload
    : (payload.tyres ?? payload.data ?? []);
  const hasNext =
    !Array.isArray(payload) && Boolean(payload.meta?.hasNext);

  return {
    tyres: list.map(sanitizeTyre).filter((item): item is Tyre => item !== null),
    hasNext,
  };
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
    return {
      tyres: sanitized,
      cachedAt: parsed.cachedAt,
      etag: typeof parsed.etag === "string" ? parsed.etag : null,
    };
  } catch {
    return null;
  }
}

async function writeCachedTyres(
  tyres: Tyre[],
  etag: string | null = null
): Promise<string> {
  const cachedAt = new Date().toISOString();
  const payload: CachedTyresPayload = { tyres, cachedAt, etag };
  try {
    await AsyncStorage.setItem(TYRES_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Storage write failures should never block catalog rendering.
  }
  return cachedAt;
}

/**
 * Fetches Bike & Scooty tyres (`GET /api/tyres?vehicleType=bike,scooty&limit=50`)
 * with ETag/304 caching and pagination, caches successful responses in AsyncStorage,
 * and falls back to cached tyres when offline.
 */
export async function fetchTyres(): Promise<FetchTyresResult> {
  const cached = await readCachedTyres();

  if (hasApiBaseUrl()) {
    try {
      const firstPage = await apiFetch<unknown[] | ApiTyresEnvelope>(
        `${API_ROUTES.tyres.list}?vehicleType=bike,scooty&limit=${CATALOG_PAGE_LIMIT}&page=1`,
        {
          timeoutMs: 6000,
          headers: cached?.etag ? { "If-None-Match": cached.etag } : undefined,
        }
      );

      if (firstPage.status === 304 && cached) {
        const cachedAt = await writeCachedTyres(
          cached.tyres,
          firstPage.etag ?? cached.etag ?? null
        );
        return { tyres: cached.tyres, source: "api", cachedAt, error: null };
      }

      const firstExtracted = extractApiTyreList(firstPage.data);
      const allTyres: Tyre[] = [...firstExtracted.tyres];
      let hasNext = firstExtracted.hasNext;
      let page = 2;

      while (hasNext && page <= MAX_CATALOG_PAGES) {
        const nextPage = await apiFetch<unknown[] | ApiTyresEnvelope>(
          `${API_ROUTES.tyres.list}?vehicleType=bike,scooty&limit=${CATALOG_PAGE_LIMIT}&page=${page}`,
          { timeoutMs: 6000 }
        );
        const extracted = extractApiTyreList(nextPage.data);
        if (extracted.tyres.length === 0) break;
        allTyres.push(...extracted.tyres);
        hasNext = extracted.hasNext;
        page += 1;
      }

      const deduped = Array.from(
        new Map(allTyres.map((tyre) => [tyre.id, tyre])).values()
      );
      const cachedAt = await writeCachedTyres(
        deduped,
        page === 2 ? firstPage.etag : null
      );
      return { tyres: deduped, source: "api", cachedAt, error: null };
    } catch {
      // Network offline or API unreachable -> fall through to AsyncStorage cache.
    }
  }

  if (cached) {
    return {
      tyres: cached.tyres,
      source: "cache",
      cachedAt: cached.cachedAt,
      error: null,
    };
  }

  return {
    tyres: [],
    source: "empty",
    cachedAt: null,
    error: "We couldn't load tyres right now. Please check your internet connection and try again.",
  };
}

/**
 * Fetches latest price, stock, fitting fee, and specs for a single tyre (`GET /api/tyres/:id`).
 */
export async function fetchTyreById(
  id: string,
  signal?: AbortSignal
): Promise<FetchTyreByIdResult> {
  if (!hasApiBaseUrl() || !id.trim()) {
    return { status: "error" };
  }

  try {
    const response = await apiFetch<{ data?: unknown }>(
      API_ROUTES.tyres.byId(id),
      { timeoutMs: 4000, signal }
    );
    const raw =
      response.data &&
      typeof response.data === "object" &&
      "data" in response.data
        ? response.data.data
        : response.data;

    const tyre = sanitizeTyre(raw);
    if (!tyre) return { status: "error" };
    return { status: "ok", tyre };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      return { status: "not_found" };
    }
    return { status: "error" };
  }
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
      typeof parsed.area === "string" && parsed.area.trim().length > 0
        ? parsed.area.trim()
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
      typeof parsed.area === "string" && parsed.area.trim().length > 0
        ? parsed.area.trim()
        : null;

    const paymentMethod: PaymentMethod | null =
      parsed.paymentMethod === "cash" || parsed.paymentMethod === "upi"
        ? parsed.paymentMethod
        : null;

    const fulfillment: CustomerOrderDetails["fulfillment"] =
      parsed.fulfillment === "deliver" ? "deliver" : "shop";

    return {
      fulfillment,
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
