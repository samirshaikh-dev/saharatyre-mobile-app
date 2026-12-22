import AsyncStorage from "@react-native-async-storage/async-storage";

import { API_ROUTES } from "@/config/apiRoutes";
import { DEFAULT_SHOP_CONFIG } from "@/constants/shop";
import { apiFetch, hasApiBaseUrl } from "@/services/api/client";
import type {
  ShopConfig,
  ShopHolidayOverride,
  ShopHoursBlock,
  ShopOpenStatus,
} from "@/types/tyre";

const SHOP_CONFIG_CACHE_KEY = "saharatyre:v1:shop_config_cache";

interface CachedShopConfigPayload {
  config: ShopConfig;
  cachedAt: string;
  etag: string | null;
}

export interface FetchShopConfigResult {
  config: ShopConfig;
  source: "api" | "cache" | "default";
  cachedAt: string | null;
  error?: string | null;
}

function sanitizeHoursBlock(
  raw: unknown,
  fallback: ShopHoursBlock
): ShopHoursBlock {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;

  const openMinutes =
    typeof r.openMinutes === "number" && Number.isFinite(r.openMinutes)
      ? Math.max(0, Math.min(1440, Math.round(r.openMinutes)))
      : fallback.openMinutes;
  const closeMinutes =
    typeof r.closeMinutes === "number" && Number.isFinite(r.closeMinutes)
      ? Math.max(0, Math.min(1440, Math.round(r.closeMinutes)))
      : fallback.closeMinutes;

  return {
    daysLabel:
      typeof r.daysLabel === "string" && r.daysLabel.trim()
        ? r.daysLabel.trim()
        : fallback.daysLabel,
    isClosed: typeof r.isClosed === "boolean" ? r.isClosed : fallback.isClosed,
    openMinutes,
    closeMinutes,
    openLabel:
      typeof r.openLabel === "string" && r.openLabel.trim()
        ? r.openLabel.trim()
        : fallback.openLabel,
    closeLabel:
      typeof r.closeLabel === "string" && r.closeLabel.trim()
        ? r.closeLabel.trim()
        : fallback.closeLabel,
    rangeLabel:
      typeof r.rangeLabel === "string" && r.rangeLabel.trim()
        ? r.rangeLabel.trim()
        : fallback.rangeLabel,
  };
}

function sanitizeHolidayOverrides(raw: unknown): ShopHolidayOverride[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry): ShopHolidayOverride[] => {
    if (!entry || typeof entry !== "object") return [];
    const r = entry as Record<string, unknown>;
    const date = typeof r.date === "string" ? r.date.trim() : "";
    if (!date) return [];
    return [
      {
        date,
        isClosed: typeof r.isClosed === "boolean" ? r.isClosed : undefined,
        label: typeof r.label === "string" ? r.label.trim() : undefined,
        openMinutes:
          typeof r.openMinutes === "number" && Number.isFinite(r.openMinutes)
            ? Math.round(r.openMinutes)
            : undefined,
        closeMinutes:
          typeof r.closeMinutes === "number" && Number.isFinite(r.closeMinutes)
            ? Math.round(r.closeMinutes)
            : undefined,
        openLabel:
          typeof r.openLabel === "string" ? r.openLabel.trim() : undefined,
        closeLabel:
          typeof r.closeLabel === "string" ? r.closeLabel.trim() : undefined,
      },
    ];
  });
}

function sanitizeShopConfig(raw: unknown): ShopConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const def = DEFAULT_SHOP_CONFIG;

  const rawHours =
    r.openingHours && typeof r.openingHours === "object"
      ? (r.openingHours as Record<string, unknown>)
      : null;

  const rawPerks =
    r.perks && typeof r.perks === "object"
      ? (r.perks as Record<string, unknown>)
      : null;

  const rawCopy =
    r.copy && typeof r.copy === "object"
      ? (r.copy as Record<string, unknown>)
      : null;

  const serviceAreas = Array.isArray(r.serviceAreas)
    ? r.serviceAreas
        .filter((a): a is string => typeof a === "string" && a.trim().length > 0)
        .map((a) => a.trim())
    : [];

  const whatsappDigits =
    typeof r.whatsappDigits === "string"
      ? r.whatsappDigits.replace(/\D/g, "")
      : "";

  const defaultFittingFeeInr =
    rawPerks &&
    typeof rawPerks.defaultFittingFeeInr === "number" &&
    Number.isFinite(rawPerks.defaultFittingFeeInr) &&
    rawPerks.defaultFittingFeeInr >= 0
      ? Math.round(rawPerks.defaultFittingFeeInr)
      : def.perks.defaultFittingFeeInr;

  let freeFittingTyreThreshold: number | null =
    def.perks.freeFittingTyreThreshold;
  if (rawPerks && "freeFittingTyreThreshold" in rawPerks) {
    const val = rawPerks.freeFittingTyreThreshold;
    if (val === null || val === 0) {
      freeFittingTyreThreshold = null;
    } else if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      freeFittingTyreThreshold = Math.round(val);
    }
  }

  return {
    name:
      typeof r.name === "string" && r.name.trim() ? r.name.trim() : def.name,
    city:
      typeof r.city === "string" && r.city.trim() ? r.city.trim() : def.city,
    whatsappDigits: whatsappDigits || def.whatsappDigits,
    phoneDigits:
      typeof r.phoneDigits === "string" && r.phoneDigits.trim()
        ? r.phoneDigits.trim()
        : def.phoneDigits,
    displayPhone:
      typeof r.displayPhone === "string" && r.displayPhone.trim()
        ? r.displayPhone.trim()
        : def.displayPhone,
    address:
      typeof r.address === "string" && r.address.trim()
        ? r.address.trim()
        : def.address,
    mapUrl:
      typeof r.mapUrl === "string" && r.mapUrl.trim()
        ? r.mapUrl.trim()
        : def.mapUrl,
    googleReviewUrl:
      typeof r.googleReviewUrl === "string" && r.googleReviewUrl.trim()
        ? r.googleReviewUrl.trim()
        : def.googleReviewUrl,
    photoUrl:
      typeof r.photoUrl === "string" && r.photoUrl.trim()
        ? r.photoUrl.trim()
        : def.photoUrl,
    openingHours: {
      timeZone:
        rawHours &&
        typeof rawHours.timeZone === "string" &&
        rawHours.timeZone.trim()
          ? rawHours.timeZone.trim()
          : def.openingHours.timeZone,
      summary:
        rawHours &&
        typeof rawHours.summary === "string" &&
        rawHours.summary.trim()
          ? rawHours.summary.trim()
          : def.openingHours.summary,
      isPlaceholder:
        rawHours && typeof rawHours.isPlaceholder === "boolean"
          ? rawHours.isPlaceholder
          : false,
      monSat: sanitizeHoursBlock(rawHours?.monSat, def.openingHours.monSat),
      sunday: sanitizeHoursBlock(rawHours?.sunday, def.openingHours.sunday),
      holidayOverrides: sanitizeHolidayOverrides(rawHours?.holidayOverrides),
    },
    serviceAreas: serviceAreas.length > 0 ? serviceAreas : def.serviceAreas,
    perks: {
      defaultFittingFeeInr,
      freeFittingTyreThreshold,
    },
    copy: {
      bagPaymentNote:
        rawCopy &&
        typeof rawCopy.bagPaymentNote === "string" &&
        rawCopy.bagPaymentNote.trim()
          ? rawCopy.bagPaymentNote.trim()
          : def.copy.bagPaymentNote,
    },
    updatedAt:
      typeof r.updatedAt === "string" ? r.updatedAt : undefined,
  };
}

export async function readCachedShopConfig(): Promise<CachedShopConfigPayload | null> {
  try {
    const raw = await AsyncStorage.getItem(SHOP_CONFIG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedShopConfigPayload>;
    const sanitized = sanitizeShopConfig(parsed.config);
    if (!sanitized) return null;
    return {
      config: sanitized,
      cachedAt:
        typeof parsed.cachedAt === "string"
          ? parsed.cachedAt
          : new Date(0).toISOString(),
      etag: typeof parsed.etag === "string" ? parsed.etag : null,
    };
  } catch {
    return null;
  }
}

async function writeCachedShopConfig(
  config: ShopConfig,
  etag: string | null
): Promise<string> {
  const cachedAt = new Date().toISOString();
  const payload: CachedShopConfigPayload = { config, cachedAt, etag };
  try {
    await AsyncStorage.setItem(SHOP_CONFIG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Cache write failures should never block UI.
  }
  return cachedAt;
}

/**
 * Fetches dynamic shop config (`GET /api/shop/config`) with ETag/304 caching
 * and falls back to AsyncStorage cache or bundled defaults.
 */
export async function fetchShopConfig(): Promise<FetchShopConfigResult> {
  const cached = await readCachedShopConfig();

  if (hasApiBaseUrl()) {
    try {
      const response = await apiFetch<{ data?: unknown }>(
        API_ROUTES.shop.config,
        {
          timeoutMs: 6000,
          headers: cached?.etag ? { "If-None-Match": cached.etag } : undefined,
        }
      );

      if (response.status === 304 && cached) {
        const cachedAt = await writeCachedShopConfig(
          cached.config,
          response.etag ?? cached.etag
        );
        return { config: cached.config, source: "api", cachedAt, error: null };
      }

      const rawData =
        response.data && typeof response.data === "object" && "data" in response.data
          ? response.data.data
          : response.data;
      const sanitized = sanitizeShopConfig(rawData);
      if (sanitized) {
        const cachedAt = await writeCachedShopConfig(sanitized, response.etag);
        return { config: sanitized, source: "api", cachedAt, error: null };
      }
    } catch {
      // Offline or API unreachable -> fall back to cache / defaults.
    }
  }

  if (cached) {
    return {
      config: cached.config,
      source: "cache",
      cachedAt: cached.cachedAt,
      error: null,
    };
  }

  return {
    config: DEFAULT_SHOP_CONFIG,
    source: "default",
    cachedAt: null,
    error: hasApiBaseUrl()
      ? "Couldn't refresh live shop details. Showing saved shop info."
      : null,
  };
}

/**
 * Fetches live server-computed IST Open/Closed status (`GET /api/shop/status`).
 * Returns null if API is unavailable so callers keep local fallback status.
 */
export async function fetchShopStatus(): Promise<ShopOpenStatus | null> {
  if (!hasApiBaseUrl()) return null;

  try {
    const response = await apiFetch<{ data?: unknown }>(
      API_ROUTES.shop.status,
      {
        timeoutMs: 4000,
      }
    );
    const rawData =
      response.data && typeof response.data === "object" && "data" in response.data
        ? response.data.data
        : response.data;

    if (!rawData || typeof rawData !== "object") return null;
    const r = rawData as Record<string, unknown>;
    if (typeof r.isOpen !== "boolean" || typeof r.label !== "string") {
      return null;
    }

    const reason =
      r.reason === "outside_hours" ||
      r.reason === "scheduled_closed" ||
      r.reason === "holiday"
        ? r.reason
        : null;

    return {
      isOpen: r.isOpen,
      label: r.label,
      reason,
      serverTime: typeof r.serverTime === "string" ? r.serverTime : undefined,
      nextChangeAt:
        typeof r.nextChangeAt === "string" ? r.nextChangeAt : null,
    };
  } catch {
    return null;
  }
}
