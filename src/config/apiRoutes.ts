/**
 * Default SaharaTyre backend base URL (overridable via `EXPO_PUBLIC_API_URL`).
 */
export const DEFAULT_API_URL = "https://saharatyre-admin-dashboard.vercel.app";

/**
 * Centralized SaharaTyre public REST API routes.
 */
export const API_ROUTES = {
  tyres: {
    /** GET /api/tyres — Fetch / filter / search tyre catalog */
    list: "/api/tyres",
    /** GET /api/tyres/:id — Fetch single tyre latest price, stock & specs */
    byId: (id: string) => `/api/tyres/${encodeURIComponent(id.trim())}`,
    /** POST /api/tyres/validate — Live price, stock & totals check for Bag */
    validate: "/api/tyres/validate",
  },
  shop: {
    /** GET /api/shop/config — Shop contact, hours, Vapi areas, perks & copy */
    config: "/api/shop/config",
    /** GET /api/shop/status — Live server-computed IST Open/Closed status */
    status: "/api/shop/status",
  },
  inquiries: {
    /** POST /api/inquiries — Log bag order & get inquiryCode + WhatsApp text */
    create: "/api/inquiries",
    /** POST /api/inquiries/quote — Log "Ask Price" or "Size Help" WhatsApp taps */
    quote: "/api/inquiries/quote",
  },
  search: {
    /** POST /api/search/voice — Transcribe & normalize spoken tyre search audio */
    voice: "/api/search/voice",
  },
} as const;
