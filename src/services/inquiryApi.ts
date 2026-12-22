import { API_ROUTES } from "@/config/apiRoutes";
import {
  apiFetch,
  createIdempotencyKey,
  getClientMeta,
  hasApiBaseUrl,
} from "@/services/api/client";
import { sanitizeTyre } from "@/services/tyreApi";
import type {
  BagValidationItem,
  BagValidationResult,
  CreateInquiryResponse,
  CustomerOrderDetails,
  InquiryItem,
  QuoteInquiryType,
  QuoteSourceScreen,
} from "@/types/tyre";

/**
 * Validates bag items against live backend price, MRP, stock, and fitting fees
 * (`POST /api/tyres/validate`). Uses a 4s non-blocking timeout.
 */
export async function validateBagItems(
  items: InquiryItem[]
): Promise<BagValidationResult | null> {
  if (!hasApiBaseUrl() || items.length === 0) return null;

  try {
    const payload = {
      items: items.slice(0, 20).map((entry) => ({
        tyreId: entry.tyre.id,
        quantity: Math.max(1, Math.min(10, Math.round(entry.quantity))),
        includeFitting: Boolean(entry.includeFitting),
        clientPrice: entry.tyre.price,
      })),
    };

    const response = await apiFetch<{ data?: unknown }>(
      API_ROUTES.tyres.validate,
      {
        method: "POST",
        timeoutMs: 4000,
        body: JSON.stringify(payload),
      }
    );

    const raw =
      response.data &&
      typeof response.data === "object" &&
      "data" in response.data
        ? response.data.data
        : response.data;

    if (!raw || typeof raw !== "object") return null;
    const record = raw as Record<string, unknown>;
    if (!Array.isArray(record.items)) return null;

    const validatedItems: BagValidationItem[] = record.items.flatMap(
      (entry): BagValidationItem[] => {
        if (!entry || typeof entry !== "object") return [];
        const r = entry as Record<string, unknown>;
        const tyreId = typeof r.tyreId === "string" ? r.tyreId.trim() : "";
        if (!tyreId) return [];

        return [
          {
            tyreId,
            exists: Boolean(r.exists),
            inStock: Boolean(r.inStock),
            priceChanged: Boolean(r.priceChanged),
            previousPrice:
              typeof r.previousPrice === "number" ? r.previousPrice : null,
            currentPrice:
              typeof r.currentPrice === "number" ? r.currentPrice : null,
            currentMrp: typeof r.currentMrp === "number" ? r.currentMrp : null,
            currentFittingFee:
              typeof r.currentFittingFee === "number"
                ? r.currentFittingFee
                : null,
            tyre: sanitizeTyre(r.tyre),
          },
        ];
      }
    );

    const warnings = Array.isArray(record.warnings)
      ? record.warnings.filter(
          (w): w is string => typeof w === "string" && w.trim().length > 0
        )
      : [];

    return {
      valid: Boolean(record.valid),
      items: validatedItems,
      warnings,
    };
  } catch {
    return null;
  }
}

export interface CreateBagInquiryParams {
  items: InquiryItem[];
  freeFittingAtShop: boolean;
  customer: CustomerOrderDetails;
  allowedServiceAreas: string[];
  idempotencyKey?: string;
}

/**
 * Logs a bag order inquiry (`POST /api/inquiries`) and returns the server-generated
 * `inquiryCode` and pre-filled `whatsappMessage`. Uses a strict 2.5s timeout so
 * WhatsApp handoff is never blocked if the network is slow or offline.
 */
export async function createBagInquiry({
  items,
  freeFittingAtShop,
  customer,
  allowedServiceAreas,
  idempotencyKey,
}: CreateBagInquiryParams): Promise<CreateInquiryResponse | null> {
  if (!hasApiBaseUrl() || items.length === 0 || !customer.paymentMethod) {
    return null;
  }

  const isShopVisit = customer.fulfillment === "shop";
  const trimmedAddress = customer.address.trim();
  if (!isShopVisit && trimmedAddress.length < 10) return null;

  const trimmedName = customer.name.trim().slice(0, 100);
  const validArea =
    !isShopVisit && customer.area && allowedServiceAreas.includes(customer.area)
      ? customer.area
      : null;
  const resolvedAddress = isShopVisit
    ? "Fit at Vapi shop"
    : trimmedAddress.slice(0, 500);

  try {
    const payload = {
      items: items.slice(0, 20).map((entry) => ({
        tyreId: entry.tyre.id,
        quantity: Math.max(1, Math.min(10, Math.round(entry.quantity))),
        includeFitting: Boolean(entry.includeFitting),
      })),
      freeFittingAtShop,
      customer: {
        name: trimmedName || null,
        area: validArea,
        address: resolvedAddress,
        paymentMethod: customer.paymentMethod,
      },
      clientMeta: getClientMeta(),
    };

    const response = await apiFetch<{ data?: unknown }>(
      API_ROUTES.inquiries.create,
      {
        method: "POST",
        timeoutMs: 2500,
        headers: {
          "Idempotency-Key": idempotencyKey ?? createIdempotencyKey(),
        },
        body: JSON.stringify(payload),
      }
    );

    const raw =
      response.data &&
      typeof response.data === "object" &&
      "data" in response.data
        ? response.data.data
        : response.data;

    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    if (
      typeof r.id !== "string" ||
      typeof r.inquiryCode !== "string" ||
      typeof r.whatsappMessage !== "string"
    ) {
      return null;
    }

    return {
      id: r.id,
      inquiryCode: r.inquiryCode,
      status: typeof r.status === "string" ? r.status : "sent_to_whatsapp",
      whatsappMessage: r.whatsappMessage,
      createdAt:
        typeof r.createdAt === "string"
          ? r.createdAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export interface LogQuoteInquiryParams {
  type: QuoteInquiryType;
  tyreId?: string | null;
  sourceScreen: QuoteSourceScreen;
}

/**
 * Fire-and-forget demand logging (`POST /api/inquiries/quote`) for "Ask Price"
 * and "Size Help" WhatsApp taps. Uses a 1.5s timeout and never throws.
 */
export function logQuoteInquiry(params: LogQuoteInquiryParams): void {
  if (!hasApiBaseUrl()) return;
  if (params.type === "ask_price" && !params.tyreId) return;

  void apiFetch(API_ROUTES.inquiries.quote, {
    method: "POST",
    timeoutMs: 1500,
    body: JSON.stringify({
      type: params.type,
      tyreId: params.type === "ask_price" ? params.tyreId : null,
      sourceScreen: params.sourceScreen,
      clientMeta: getClientMeta(),
    }),
  }).catch(() => {
    // Demand logging must never block or fail WhatsApp handoff.
  });
}
