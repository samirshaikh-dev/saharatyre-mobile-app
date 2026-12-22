import { env } from "@/config/env";
import type {
  ShopConfig,
  ShopOpeningHours,
  ShopOpenStatus,
  VapiArea,
} from "@/types/tyre";

export type { ShopOpenStatus };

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
 */
export const BAG_PAYMENT_NOTE =
  "No online payment. Pay at our Vapi shop or on delivery.";

/**
 * Concise one-line tagline shown in the Shop screen header.
 */
export const SHOP_TAGLINE = "18+ years in Vapi";

/**
 * Direct image URL for the Shop screen banner (client-side only, not from BE).
 */
export const SHOP_FRONT_PHOTO_URL =
  "https://sahara-tyre.vercel.app/og-image.png";

/**
 * External photo gallery page opened when tapping the shop banner.
 */
export const SHOP_PHOTOS_PAGE_URL =
  "https://www.justdial.com/Vapi/Sahara-Tyre-Near-Cng-Pump-Vapi-Industrial-Estate/9999PX260-X260-150910125654-Z9W2_BZDET/photos";

/**
 * Brand description kept for reference/share copy.
 */
export const SHOP_DESCRIPTION =
  "Built on Trust, Grown by Experience. 18+ years of honest service and thousands of happy customers in Vapi GIDC and beyond.";

/**
 * Bundled fallback SaharaTyre Vapi shop details.
 * Overridable at build time via EXPO_PUBLIC_SHOP_* and dynamically at runtime
 * via `GET /api/shop/config`.
 */
export const DEFAULT_SHOP_CONFIG: ShopConfig = {
  name: "SaharaTyre",
  city: "Vapi, Gujarat",
  whatsappDigits: env.shopWhatsAppDigits.replace(/\D/g, "") || "918320927182",
  phoneDigits: env.shopPhoneDigits || "+918320927182",
  displayPhone: env.shopDisplayPhone || "+91 83209 27182",
  address:
    env.shopAddress ||
    "Shop No 07, Amidhara Complex, Sahara Tyre, Char Rasta, near CNG Pump, Phase 1, GIDC, Vapi, Gujarat 396195",
  mapUrl: env.shopMapUrl || "https://share.google/5EZf1xR2nxaHTDKNr",
  googleReviewUrl:
    env.shopReviewUrl || "https://g.page/r/CesxP4aUFF1iEBM/review",
  openingHours: {
    timeZone: "Asia/Kolkata",
    summary:
      env.shopHours ||
      "Mon – Sat: 7:30 AM – 9:00 PM · Sun: 7:30 AM – 6:00 PM",
    isPlaceholder: false,
    monSat: {
      daysLabel: "Mon – Sat",
      isClosed: false,
      openMinutes: 7 * 60 + 30,
      closeMinutes: 21 * 60,
      openLabel: "7:30 AM",
      closeLabel: "9:00 PM",
      rangeLabel: "7:30 AM – 9:00 PM",
    },
    sunday: {
      daysLabel: "Sun",
      isClosed: false,
      openMinutes: 7 * 60 + 30,
      closeMinutes: 18 * 60,
      openLabel: "7:30 AM",
      closeLabel: "6:00 PM",
      rangeLabel: "7:30 AM – 6:00 PM",
    },
    holidayOverrides: [],
  },
  serviceAreas: [...VAPI_AREAS],
  perks: {
    defaultFittingFeeInr: DEFAULT_FITTING_FEE_INR,
    freeFittingTyreThreshold: FREE_FITTING_TYRE_THRESHOLD,
  },
  copy: {
    bagPaymentNote: BAG_PAYMENT_NOTE,
  },
};

/** Backwards-compatible alias for bundled defaults. */
export const SHOP_CONFIG = DEFAULT_SHOP_CONFIG;

export const INQUIRY_WHATSAPP_DIGITS = DEFAULT_SHOP_CONFIG.whatsappDigits;
export const INQUIRY_DISPLAY_PHONE = DEFAULT_SHOP_CONFIG.displayPhone;

const IST_OFFSET_MINUTES = 5 * 60 + 30;

function getKolkataDateParts(
  now: Date,
  timeZone: string
): {
  dayOfWeek: number;
  minutesSinceMidnight: number;
  isoDate: string;
} {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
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
      year &&
      month &&
      day &&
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
          isoDate: `${year}-${month}-${day}`,
        };
      }
    }
  } catch {
    // Fall back to fixed UTC+05:30 offset (India has no DST).
  }

  const istDate = new Date(now.getTime() + IST_OFFSET_MINUTES * 60_000);
  const y = istDate.getUTCFullYear();
  const m = String(istDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(istDate.getUTCDate()).padStart(2, "0");
  return {
    dayOfWeek: istDate.getUTCDay(),
    minutesSinceMidnight: istDate.getUTCHours() * 60 + istDate.getUTCMinutes(),
    isoDate: `${y}-${m}-${d}`,
  };
}

export function getShopOpenStatus(
  now: Date = new Date(),
  openingHours: ShopOpeningHours = DEFAULT_SHOP_CONFIG.openingHours
): ShopOpenStatus {
  const { monSat, sunday, holidayOverrides } = openingHours;
  const { dayOfWeek, minutesSinceMidnight, isoDate } = getKolkataDateParts(
    now,
    openingHours.timeZone || "Asia/Kolkata"
  );

  const holiday = holidayOverrides?.find((item) => item.date === isoDate);
  if (holiday?.isClosed) {
    return {
      isOpen: false,
      label: holiday.label ? `Closed · ${holiday.label}` : "Closed today",
      reason: "holiday",
    };
  }

  const isSunday = dayOfWeek === 0;
  const todaySchedule = isSunday ? sunday : monSat;
  const openMinutes = holiday?.openMinutes ?? todaySchedule.openMinutes;
  const closeMinutes = holiday?.closeMinutes ?? todaySchedule.closeMinutes;
  const closeLabel = holiday?.closeLabel ?? todaySchedule.closeLabel;

  if (todaySchedule.isClosed) {
    return {
      isOpen: false,
      label: `Closed · Opens ${monSat.openLabel}`,
      reason: "scheduled_closed",
    };
  }

  const isOpen =
    minutesSinceMidnight >= openMinutes && minutesSinceMidnight < closeMinutes;

  if (isOpen) {
    return {
      isOpen: true,
      label: `Open now · Closes ${closeLabel}`,
      reason: null,
    };
  }

  const nextOpenLabel =
    isSunday && minutesSinceMidnight >= closeMinutes
      ? monSat.openLabel
      : (holiday?.openLabel ?? todaySchedule.openLabel);

  return {
    isOpen: false,
    label: `Closed · Opens ${nextOpenLabel}`,
    reason: "outside_hours",
  };
}

export interface TodayHoursSummary {
  rangeLabel: string;
  isClosed: boolean;
  holidayLabel?: string;
}

export function getTodayHoursSummary(
  now: Date = new Date(),
  openingHours: ShopOpeningHours = DEFAULT_SHOP_CONFIG.openingHours
): TodayHoursSummary {
  const { monSat, sunday, holidayOverrides } = openingHours;
  const { dayOfWeek, isoDate } = getKolkataDateParts(
    now,
    openingHours.timeZone || "Asia/Kolkata"
  );

  const holiday = holidayOverrides?.find((item) => item.date === isoDate);
  if (holiday?.isClosed) {
    return {
      rangeLabel: holiday.label ? `Closed · ${holiday.label}` : "Closed",
      isClosed: true,
      holidayLabel: holiday.label,
    };
  }

  const todaySchedule = dayOfWeek === 0 ? sunday : monSat;
  if (holiday?.openLabel && holiday?.closeLabel) {
    return {
      rangeLabel: `${holiday.openLabel} – ${holiday.closeLabel}`,
      isClosed: false,
      holidayLabel: holiday.label,
    };
  }

  if (todaySchedule.isClosed) {
    return {
      rangeLabel: "Closed",
      isClosed: true,
    };
  }

  return {
    rangeLabel: todaySchedule.rangeLabel,
    isClosed: false,
  };
}
