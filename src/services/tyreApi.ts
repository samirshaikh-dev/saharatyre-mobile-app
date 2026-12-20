import AsyncStorage from "@react-native-async-storage/async-storage";

import { env } from "@/config/env";
import { SEED_TYRES } from "@/data/seedTyres";
import { apiRequest } from "@/services/api/client";
import type { FetchTyresResult, HubId, Tyre, VehicleFilter } from "@/types/tyre";

const TYRES_CACHE_KEY = "saharatyre:v1:tyres_cache";
const LAST_PICK_FILTER_KEY = "saharatyre:v1:last_pick_filter";
const SELECTED_HUB_KEY = "saharatyre:v1:selected_hub";

interface CachedTyresPayload {
  tyres: Tyre[];
  cachedAt: string;
}

interface ApiTyresEnvelope {
  data?: Tyre[];
  tyres?: Tyre[];
}

function normalizeApiTyres(payload: Tyre[] | ApiTyresEnvelope): Tyre[] {
  const list = Array.isArray(payload)
    ? payload
    : (payload.tyres ?? payload.data ?? []);

  return list.filter(
    (item): item is Tyre =>
      Boolean(item && item.id) &&
      (item.vehicleType === "bike" || item.vehicleType === "scooty")
  );
}

async function readCachedTyres(): Promise<CachedTyresPayload | null> {
  try {
    const raw = await AsyncStorage.getItem(TYRES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedTyresPayload;
    if (!Array.isArray(parsed.tyres) || parsed.tyres.length === 0) {
      return null;
    }
    return parsed;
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
        const response = await apiRequest<Tyre[] | ApiTyresEnvelope>(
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

  // First launch offline or without backend URL: seed local cache so subsequent
  // offline launches show persisted Vapi prices immediately.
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

export async function getSavedHubId(): Promise<HubId | null> {
  try {
    const value = await AsyncStorage.getItem(SELECTED_HUB_KEY);
    if (value === "hub1" || value === "hub2") {
      return value;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveHubId(hubId: HubId): Promise<void> {
  try {
    await AsyncStorage.setItem(SELECTED_HUB_KEY, hubId);
  } catch {
    // Non-critical preference.
  }
}
