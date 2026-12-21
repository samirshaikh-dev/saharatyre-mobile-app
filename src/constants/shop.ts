import { env } from "@/config/env";
import type { VapiArea } from "@/types/tyre";

export interface ShopOpenStatus {
  isOpen: boolean;
  label: string;
}

/**
 * Centralized SaharaTyre Vapi shop details.
 * Override via EXPO_PUBLIC_SHOP_* environment variables or update placeholders below.
 */
export const SHOP_CONFIG = {
  name: "SaharaTyre",
  city: "Vapi, Gujarat",
  /** Digits only with country code (can be overridden via EXPO_PUBLIC_SHOP_WHATSAPP_DIGITS). */
  whatsappDigits:
    env.shopWhatsAppDigits.replace(/\D/g, "") || "918320927182",
  /** E.164 phone number for tel: links (can be overridden via EXPO_PUBLIC_SHOP_PHONE_DIGITS). */
  phoneDigits: env.shopPhoneDigits || "+918320927182",
  /** Human-readable phone number (can be overridden via EXPO_PUBLIC_SHOP_DISPLAY_PHONE). */
  displayPhone: env.shopDisplayPhone || "+91 83209 27182",
  /** Shop street address (can be overridden via EXPO_PUBLIC_SHOP_ADDRESS). */
  address:
    env.shopAddress ||
    "Shop No 07, Amidhara Complex, Sahara Tyre, Char Rasta, near CNG Pump, Phase 1, GIDC, Vapi, Gujarat 396195",
  /** Opening hours summary (can be overridden via EXPO_PUBLIC_SHOP_HOURS). */
  hours:
    env.shopHours ||
    "Mon – Sat: 7:30 AM – 9:00 PM · Sun: 7:30 AM – 6:00 PM",
  /**
   * Structured opening hours in Asia/Kolkata (IST) for live Open/Closed status.
   */
  openingHours: {
    timeZone: "Asia/Kolkata",
    isPlaceholder: false,
    monSat: {
      daysLabel: "Mon – Sat",
      openMinutes: 7 * 60 + 30, // 7:30 AM
      closeMinutes: 21 * 60, // 9:00 PM
      openLabel: "7:30 AM",
      closeLabel: "9:00 PM",
      rangeLabel: "7:30 AM – 9:00 PM",
    },
    sunday: {
      daysLabel: "Sun",
      isClosed: false,
      openMinutes: 7 * 60 + 30, // 7:30 AM
      closeMinutes: 18 * 60, // 6:00 PM
      openLabel: "7:30 AM",
      closeLabel: "6:00 PM",
      rangeLabel: "7:30 AM – 6:00 PM",
    },
  },
  /** Google Maps / Shop URL (can be overridden via EXPO_PUBLIC_SHOP_MAP_URL). */
  mapUrl: env.shopMapUrl || "https://share.google/5EZf1xR2nxaHTDKNr",
  /** Google Business review URL (can be overridden via EXPO_PUBLIC_SHOP_REVIEW_URL). */
  googleReviewUrl:
    env.shopReviewUrl || "https://g.page/r/CesxP4aUFF1iEBM/review",
} as const;

const IST_OFFSET_MINUTES = 5 * 60 + 30;

function getKolkataDayAndMinutes(now: Date): {
  dayOfWeek: number;
  minutesSinceMidnight: number;
} {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: SHOP_CONFIG.openingHours.timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const weekdayStr = parts.find((p) => p.type === "weekday")?.value;
    const hourStr = parts.find((p) => p.type === "hour")?.value;
    const minuteStr = parts.find((p) => p.type === "minute")?.value;

    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };

    if (
      weekdayStr &&
      weekdayStr in weekdayMap &&
      hourStr !== undefined &&
      minuteStr !== undefined
    ) {
      const hour = Number(hourStr) % 24;
      const minute = Number(minuteStr);
      if (Number.isFinite(hour) && Number.isFinite(minute)) {
        return {
          dayOfWeek: weekdayMap[weekdayStr],
          minutesSinceMidnight: hour * 60 + minute,
        };
      }
    }
  } catch {
    // Fall back to fixed UTC+05:30 offset (India has no DST).
  }

  const istDate = new Date(now.getTime() + IST_OFFSET_MINUTES * 60_000);
  return {
    dayOfWeek: istDate.getUTCDay(),
    minutesSinceMidnight: istDate.getUTCHours() * 60 + istDate.getUTCMinutes(),
  };
}

export function getShopOpenStatus(now: Date = new Date()): ShopOpenStatus {
  const { monSat, sunday } = SHOP_CONFIG.openingHours;
  const { dayOfWeek, minutesSinceMidnight } = getKolkataDayAndMinutes(now);

  const isSunday = dayOfWeek === 0;
  const todaySchedule = isSunday ? sunday : monSat;
  const isOpen =
    !(isSunday && sunday.isClosed) &&
    minutesSinceMidnight >= todaySchedule.openMinutes &&
    minutesSinceMidnight < todaySchedule.closeMinutes;

  if (isOpen) {
    return {
      isOpen: true,
      label: `Open now · Closes ${todaySchedule.closeLabel}`,
    };
  }

  const nextOpenLabel =
    isSunday && minutesSinceMidnight >= sunday.closeMinutes
      ? monSat.openLabel
      : todaySchedule.openLabel;

  return {
    isOpen: false,
    label: `Closed · Opens ${nextOpenLabel}`,
  };
}

export const INQUIRY_WHATSAPP_DIGITS = SHOP_CONFIG.whatsappDigits;
export const INQUIRY_DISPLAY_PHONE = SHOP_CONFIG.displayPhone;

export const VAPI_AREAS: VapiArea[] = [
  "Chala",
  "GIDC",
  "Gunjan",
  "NH-48",
  "Other",
];

/** Default per-tyre fitting charge in INR when fitting add-on is enabled. */
export const DEFAULT_FITTING_FEE_INR = 100;

/**
 * Real shop perk: buying 2 or more tyres unlocks complimentary fitting in Vapi.
 * Set to null or <= 0 to hide the perk progress bar completely.
 */
export const FREE_FITTING_TYRE_THRESHOLD = 2;

/**
 * Quiet helper line shown above the Bag screen WhatsApp CTA.
 * Confirm with shop owner whether to keep "or on delivery".
 */
export const BAG_PAYMENT_NOTE =
  "No online payment. Pay at our Vapi shop or on delivery.";
