import { env } from "@/config/env";
import type { VapiArea } from "@/types/tyre";

/**
 * Centralized SaharaTyre Vapi shop details.
 * Override via EXPO_PUBLIC_SHOP_* environment variables or update placeholders below.
 */
export const SHOP_CONFIG = {
  name: "SaharaTyre",
  city: "Vapi, Gujarat",
  /** Digits only with country code (placeholder — set EXPO_PUBLIC_SHOP_WHATSAPP_DIGITS). */
  whatsappDigits: env.shopWhatsAppDigits || "910000000000",
  /** Digits only for tel: links (placeholder — set EXPO_PUBLIC_SHOP_PHONE_DIGITS). */
  phoneDigits: env.shopPhoneDigits || "910000000000",
  /** Human-readable phone number (placeholder — set EXPO_PUBLIC_SHOP_DISPLAY_PHONE). */
  displayPhone: env.shopDisplayPhone || "+91 00000 00000",
  /** Shop street address (placeholder — set EXPO_PUBLIC_SHOP_ADDRESS). */
  address:
    env.shopAddress ||
    "Shop No. 00, Main Road, Vapi, Gujarat 396191 (Placeholder)",
  /** Opening hours (placeholder — set EXPO_PUBLIC_SHOP_HOURS). */
  hours: env.shopHours || "Mon – Sat: 9:30 AM – 8:30 PM · Sun: Closed (Placeholder)",
  /** Google Maps directions URL (placeholder — set EXPO_PUBLIC_SHOP_MAP_URL). */
  mapUrl: env.shopMapUrl || "https://maps.google.com/?q=Vapi+Gujarat",
} as const;

export const INQUIRY_WHATSAPP_DIGITS = SHOP_CONFIG.whatsappDigits;
export const INQUIRY_DISPLAY_PHONE = SHOP_CONFIG.displayPhone;

export const VAPI_AREAS: VapiArea[] = ["Chala", "GIDC", "Gunjan", "NH-48"];

/** Default per-tyre fitting charge in INR when fitting add-on is enabled. */
export const DEFAULT_FITTING_FEE_INR = 100;

/**
 * Real shop perk: buying 2 or more tyres unlocks complimentary fitting in Vapi.
 * Set to null or <= 0 to hide the perk progress bar completely.
 */
export const FREE_FITTING_TYRE_THRESHOLD = 2;
