import type { HubId, HubInfo, VapiArea } from "@/types/tyre";

export const INQUIRY_WHATSAPP_DIGITS = "918320927182";
export const INQUIRY_DISPLAY_PHONE = "+91 83209 27182";

export const VAPI_HUBS: Record<HubId, HubInfo> = {
  hub1: {
    id: "hub1",
    shortName: "Char Rasta · GIDC",
    label: "Hub 1 — Char Rasta",
    address: "Char Rasta, Phase 1 GIDC, Vapi",
    whatsappDigits: INQUIRY_WHATSAPP_DIGITS,
    displayPhone: INQUIRY_DISPLAY_PHONE,
  },
  hub2: {
    id: "hub2",
    shortName: "J-Type Road",
    label: "Hub 2 — J-Type Road",
    address: "J-Type Road, Vapi",
    whatsappDigits: INQUIRY_WHATSAPP_DIGITS,
    displayPhone: INQUIRY_DISPLAY_PHONE,
  },
};

export const VAPI_HUB_LIST: HubInfo[] = [VAPI_HUBS.hub1, VAPI_HUBS.hub2];

export const VAPI_AREAS: VapiArea[] = ["Chala", "GIDC", "Gunjan", "NH-48"];

/** Default per-tyre fitting charge in INR when fitting add-on is enabled. */
export const DEFAULT_FITTING_FEE_INR = 100;

/**
 * Real shop perk: buying 2 or more tyres unlocks complimentary fitting in Vapi.
 * Set to null or <= 0 to hide the perk progress bar completely.
 */
export const FREE_FITTING_TYRE_THRESHOLD = 2;
