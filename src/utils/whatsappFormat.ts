import {
  DEFAULT_FITTING_FEE_INR,
  FREE_FITTING_TYRE_THRESHOLD,
  INQUIRY_WHATSAPP_DIGITS,
} from "../constants/shop";
import type { InquiryItem, Tyre, VapiArea } from "../types/tyre";

export function hasFixedPrice(tyre: Pick<Tyre, "price">): boolean {
  return typeof tyre.price === "number" && tyre.price > 0;
}

/**
 * Formats an INR integer cleanly with Indian digit grouping (e.g., 1380 -> "₹1,380").
 */
export function formatINR(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const raw = String(rounded);
  if (raw.length <= 3) {
    return `${amount < 0 ? "-" : ""}₹${raw}`;
  }
  const lastThree = raw.slice(-3);
  const rest = raw.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${amount < 0 ? "-" : ""}₹${rest},${lastThree}`;
}

export function getTyreSavingsPerUnit(tyre: Pick<Tyre, "price" | "mrp">): number {
  if (!hasFixedPrice(tyre) || typeof tyre.mrp !== "number") return 0;
  return tyre.mrp > (tyre.price ?? 0) ? tyre.mrp - (tyre.price ?? 0) : 0;
}

export function hasTyreOffer(
  tyre: Pick<Tyre, "price" | "mrp" | "offerText">
): boolean {
  const hasText =
    typeof tyre.offerText === "string" && tyre.offerText.trim().length > 0;
  return hasText || getTyreSavingsPerUnit(tyre) > 0;
}

export interface InquiryTotals {
  totalTyres: number;
  pricedSubtotal: number;
  fittingTotal: number;
  estimatedTotal: number;
  totalSavings: number;
  hasQuoteOnlyItems: boolean;
  qualifiesForFreeFitting: boolean;
}

export function calculateInquiryTotals(items: InquiryItem[]): InquiryTotals {
  let totalTyres = 0;
  let pricedSubtotal = 0;
  let rawFittingTotal = 0;
  let totalSavings = 0;
  let hasQuoteOnlyItems = false;

  for (const item of items) {
    totalTyres += item.quantity;
    if (hasFixedPrice(item.tyre)) {
      pricedSubtotal += (item.tyre.price as number) * item.quantity;
      totalSavings += getTyreSavingsPerUnit(item.tyre) * item.quantity;
    } else {
      hasQuoteOnlyItems = true;
    }

    if (item.includeFitting) {
      const fee = item.tyre.fittingFee ?? DEFAULT_FITTING_FEE_INR;
      rawFittingTotal += fee * item.quantity;
    }
  }

  const qualifiesForFreeFitting =
    FREE_FITTING_TYRE_THRESHOLD > 0 &&
    totalTyres >= FREE_FITTING_TYRE_THRESHOLD;
  const fittingTotal = qualifiesForFreeFitting ? 0 : rawFittingTotal;

  return {
    totalTyres,
    pricedSubtotal,
    fittingTotal,
    estimatedTotal: pricedSubtotal + fittingTotal,
    totalSavings,
    hasQuoteOnlyItems,
    qualifiesForFreeFitting,
  };
}

export interface BuildInquiryMessageParams {
  items: InquiryItem[];
  area: VapiArea | null;
}

/**
 * Pure, unit-testable formatter for the pre-filled WhatsApp inquiry message.
 */
export function formatWhatsAppInquiryMessage({
  items,
  area,
}: BuildInquiryMessageParams): string {
  const totals = calculateInquiryTotals(items);

  const lines: string[] = ["Hi SaharaTyre Vapi,"];

  if (area) {
    lines.push(`My Vapi Area: ${area}`);
  }

  lines.push("", "2-Wheeler Tyre Inquiry:");

  items.forEach((item, index) => {
    const { tyre, quantity, includeFitting } = item;
    const conditionTag = tyre.condition === "used" ? "Tested Used" : "New";
    const tubeTag = tyre.tubeless ? "Tubeless" : "Tube-Type";
    const priceLabel = hasFixedPrice(tyre)
      ? `${formatINR(tyre.price as number)} each`
      : "Ask Price";
    const fittingLabel = includeFitting
      ? totals.qualifiesForFreeFitting
        ? " + Free Fitting"
        : " + Fitting"
      : "";

    lines.push(
      `${index + 1}. ${tyre.brand} ${tyre.model} (${tyre.size}) [${conditionTag}, ${tubeTag}] x${quantity} — ${priceLabel}${fittingLabel}`
    );
  });

  lines.push("");

  if (totals.estimatedTotal > 0) {
    const suffix = totals.hasQuoteOnlyItems ? " (+ quote items)" : "";
    lines.push(`Estimated Total: ${formatINR(totals.estimatedTotal)}${suffix}`);
  } else {
    lines.push("Estimated Total: Please share best Vapi price");
  }

  if (totals.qualifiesForFreeFitting) {
    lines.push("Perk Applied: Free Fitting in Vapi (2+ tyres)");
  }

  lines.push("Please confirm stock & fitting timing.");

  return lines.join("\n");
}

export function buildWhatsAppUrl(params: BuildInquiryMessageParams): string {
  const message = formatWhatsAppInquiryMessage(params);
  return `https://wa.me/${INQUIRY_WHATSAPP_DIGITS}?text=${encodeURIComponent(message)}`;
}
