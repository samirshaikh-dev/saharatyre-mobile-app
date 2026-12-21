const DEFAULT_API_URL = "https://saharatyre-admin-dashboard.vercel.app";

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL)
  .trim()
  .replace(/\/+$/, "");

/**
 * Centralized SaharaTyre public REST API full URLs (`${baseUrl}/api/...`).
 * Base URL defaults to `DEFAULT_API_URL` and can be overridden via `EXPO_PUBLIC_API_URL`.
 */
export const API_ROUTES = {
  baseUrl: BASE_URL,
  tyres: {
    /** GET {baseUrl}/api/tyres — Fetch / filter / search tyre catalog */
    list: `${BASE_URL}/api/tyres`,
    /** GET {baseUrl}/api/tyres/:id — Fetch single tyre latest price, stock & specs */
    byId: (id: string) =>
      `${BASE_URL}/api/tyres/${encodeURIComponent(id.trim())}`,
    /** POST {baseUrl}/api/tyres/validate — Live price, stock & totals check for Bag */
    validate: `${BASE_URL}/api/tyres/validate`,
  },
  shop: {
    /** GET {baseUrl}/api/shop/config — Shop contact, hours, Vapi areas, perks & copy */
    config: `${BASE_URL}/api/shop/config`,
    /** GET {baseUrl}/api/shop/status — Live server-computed IST Open/Closed status */
    status: `${BASE_URL}/api/shop/status`,
  },
  inquiries: {
    /** POST {baseUrl}/api/inquiries — Log bag order & get inquiryCode + WhatsApp text */
    create: `${BASE_URL}/api/inquiries`,
    /** POST {baseUrl}/api/inquiries/quote — Log "Ask Price" or "Size Help" WhatsApp taps */
    quote: `${BASE_URL}/api/inquiries/quote`,
  },
  search: {
    /** POST {baseUrl}/api/search/voice — Transcribe & normalize spoken tyre search audio */
    voice: `${BASE_URL}/api/search/voice`,
  },
} as const;
