import type { VapiArea } from "@/types/tyre";

export const INQUIRY_WHATSAPP_DIGITS = "918320927182";
export const INQUIRY_DISPLAY_PHONE = "+91 83209 27182";

export const VAPI_AREAS: VapiArea[] = ["Chala", "GIDC", "Gunjan", "NH-48"];

/** Default per-tyre fitting charge in INR when fitting add-on is enabled. */
export const DEFAULT_FITTING_FEE_INR = 100;

/**
 * Real shop perk: buying 2 or more tyres unlocks complimentary fitting in Vapi.
 * Set to null or <= 0 to hide the perk progress bar completely.
 */
export const FREE_FITTING_TYRE_THRESHOLD = 2;
