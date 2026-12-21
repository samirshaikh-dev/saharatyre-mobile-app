import Constants from "expo-constants";
import { Platform } from "react-native";

import { env } from "@/config/env";

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientResponse<T> {
  status: number;
  data: T | null;
  etag: string | null;
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
}

export function getApiBaseUrl(): string {
  return env.apiUrl.trim().replace(/\/+$/, "");
}

export function hasApiBaseUrl(): boolean {
  return getApiBaseUrl().length > 0;
}

export function getClientMeta(): {
  platform: "ios" | "android" | "web";
  appVersion?: string;
} {
  const platform: "ios" | "android" | "web" =
    Platform.OS === "ios"
      ? "ios"
      : Platform.OS === "android"
        ? "android"
        : "web";
  const appVersion = Constants.expoConfig?.version;
  return appVersion ? { platform, appVersion } : { platform };
}

/**
 * Lightweight RFC 4122 v4 UUID generator safe across Hermes, JSC, and Web.
 */
export function createIdempotencyKey(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const rand = Math.floor(Math.random() * 16);
    const value = char === "x" ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
}

export async function apiFetch<T>(
  pathOrUrl: string,
  options: ApiRequestOptions = {}
): Promise<ApiClientResponse<T>> {
  const isAbsoluteUrl = /^https?:\/\//i.test(pathOrUrl);
  const baseUrl = getApiBaseUrl();
  if (!isAbsoluteUrl && !baseUrl) {
    throw new ApiError(0, "API base URL is not configured", "NO_API_BASE");
  }
  const url = isAbsoluteUrl ? pathOrUrl : `${baseUrl}${pathOrUrl}`;

  const { timeoutMs = 6000, signal: externalSignal, headers, body, ...init } =
    options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  try {
    const response = await fetch(url, {
      ...init,
      body,
      headers: {
        Accept: "application/json",
        ...(body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      signal: controller.signal,
    });

    const etag = response.headers.get("etag");

    if (response.status === 304) {
      return { status: 304, data: null, etag };
    }

    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      const errorObj =
        parsed &&
        typeof parsed === "object" &&
        "error" in parsed &&
        parsed.error &&
        typeof parsed.error === "object"
          ? (parsed.error as {
              code?: string;
              message?: string;
              details?: ApiErrorDetail[];
            })
          : null;

      throw new ApiError(
        response.status,
        errorObj?.message ?? `Request failed with status ${response.status}`,
        errorObj?.code,
        errorObj?.details
      );
    }

    return {
      status: response.status,
      data: parsed as T,
      etag,
    };
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export async function apiRequest<T>(
  path: string,
  options?: ApiRequestOptions
): Promise<T> {
  const result = await apiFetch<T>(path, options);
  return result.data as T;
}
