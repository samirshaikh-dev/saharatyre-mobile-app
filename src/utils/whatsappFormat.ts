import {
  DEFAULT_FITTING_FEE_INR,
  DEFAULT_SHOP_CONFIG,
  FREE_FITTING_TYRE_THRESHOLD,
} from "../constants/shop";
import type {
  FulfillmentMode,
  InquiryItem,
  PaymentMethod,
  ShopPerksConfig,
  Tyre,
  VapiArea,
} from "../types/tyre";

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

export interface InquiryTotals {
  totalTyres: number;
  pricedSubtotal: number;
  mrpTotal: number;
  fittingTotal: number;
  estimatedTotal: number;
  totalSavings: number;
  hasQuoteOnlyItems: boolean;
  qualifiesForFreeFitting: boolean;
}

export function calculateInquiryTotals(
  items: InquiryItem[],
  perks?: Partial<ShopPerksConfig>
): InquiryTotals {
  const defaultFittingFee =
    perks?.defaultFittingFeeInr ?? DEFAULT_FITTING_FEE_INR;
  const freeFittingThreshold =
    perks && "freeFittingTyreThreshold" in perks
      ? perks.freeFittingTyreThreshold
      : FREE_FITTING_TYRE_THRESHOLD;

  let totalTyres = 0;
  let pricedSubtotal = 0;
  let mrpTotal = 0;
  let rawFittingTotal = 0;
  let totalSavings = 0;
  let hasQuoteOnlyItems = false;

  for (const item of items) {
    totalTyres += item.quantity;
    if (hasFixedPrice(item.tyre)) {
      const unitPrice = item.tyre.price as number;
      const unitSavings = getTyreSavingsPerUnit(item.tyre);
      pricedSubtotal += unitPrice * item.quantity;
      mrpTotal += (unitPrice + unitSavings) * item.quantity;
      totalSavings += unitSavings * item.quantity;
    } else {
      hasQuoteOnlyItems = true;
    }

    if (item.includeFitting) {
      const fee = item.tyre.fittingFee ?? defaultFittingFee;
      rawFittingTotal += fee * item.quantity;
    }
  }

  const qualifiesForFreeFitting =
    typeof freeFittingThreshold === "number" &&
    freeFittingThreshold > 0 &&
    totalTyres >= freeFittingThreshold;
  const fittingTotal = qualifiesForFreeFitting ? 0 : rawFittingTotal;

  return {
    totalTyres,
    pricedSubtotal,
    mrpTotal,
    fittingTotal,
    estimatedTotal: pricedSubtotal + fittingTotal,
    totalSavings,
    hasQuoteOnlyItems,
    qualifiesForFreeFitting,
  };
}

export interface BuildInquiryMessageParams {
  items: InquiryItem[];
  fulfillment?: FulfillmentMode;
  area: VapiArea | null;
  address?: string;
  name?: string;
  paymentMethod?: PaymentMethod | null;
  freeFittingAtShop?: boolean;
  perks?: Partial<ShopPerksConfig>;
  shopName?: string;
  whatsappDigits?: string;
  /** Optional server-formatted WhatsApp message (includes `Ref: ST-...`). */
  overrideMessage?: string;
}

/**
 * Pure, unit-testable formatter for the pre-filled WhatsApp inquiry message.
 */
export function formatWhatsAppInquiryMessage({
  items,
  fulfillment = "shop",
  area,
  address,
  name,
  paymentMethod,
  freeFittingAtShop,
  perks,
  shopName = DEFAULT_SHOP_CONFIG.name,
}: BuildInquiryMessageParams): string {
  const totals = calculateInquiryTotals(items, perks);

  const lines: string[] = [`Hi ${shopName}, I'd like to order:`];

  items.forEach((item, index) => {
    const { tyre, quantity } = item;
    const linePrice = hasFixedPrice(tyre)
      ? formatINR((tyre.price as number) * quantity)
      : "Ask Price";
    const conditionTag =
      tyre.condition === "used"
        ? " [Used]"
        : tyre.condition === "remold"
          ? " [Remold]"
          : "";

    lines.push(
      `${index + 1}. ${tyre.brand} ${tyre.model}${conditionTag} (${tyre.size}) x${quantity} - ${linePrice}`
    );
  });

  if (totals.estimatedTotal > 0) {
    const quoteSuffix = totals.hasQuoteOnlyItems ? " + quote" : "";
    const savingSuffix =
      totals.totalSavings > 0
        ? ` (Save ${formatINR(totals.totalSavings)})`
        : "";
    lines.push(
      `Total: ${formatINR(totals.estimatedTotal)}${quoteSuffix}${savingSuffix}`
    );
  } else {
    lines.push("Total: Please share best Vapi price");
  }

  const fittingApplied = Boolean(
    fulfillment === "shop" && freeFittingAtShop && totals.qualifiesForFreeFitting
  );
  if (fulfillment === "shop") {
    lines.push(
      fittingApplied
        ? "Service: Fit at shop (Free fitting)"
        : "Service: Fit at shop"
    );
  } else {
    lines.push("Service: Deliver in Vapi");
  }

  if (paymentMethod) {
    lines.push(`Payment: ${paymentMethod === "upi" ? "UPI" : "Cash"}`);
  }

  const trimmedName = name?.trim();
  if (trimmedName) {
    lines.push(`Name: ${trimmedName}`);
  }

  if (fulfillment === "deliver") {
    const trimmedAddress = address?.trim() ?? "";
    const areaSuffix = area && area !== "Other" ? area : "";
    const fullAddress =
      trimmedAddress && areaSuffix
        ? trimmedAddress.toLowerCase().includes(areaSuffix.toLowerCase())
          ? trimmedAddress
          : `${trimmedAddress}, ${areaSuffix}`
        : trimmedAddress || areaSuffix;

    if (fullAddress) {
      lines.push(`Address: ${fullAddress}`);
    }
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(params: BuildInquiryMessageParams): string {
  const digits = params.whatsappDigits || DEFAULT_SHOP_CONFIG.whatsappDigits;
  const message =
    params.overrideMessage?.trim() || formatWhatsAppInquiryMessage(params);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export interface AskPriceWhatsAppOptions {
  shopName?: string;
  whatsappDigits?: string;
}

export function buildAskPriceWhatsAppUrl(
  tyre: Pick<Tyre, "brand" | "model" | "size">,
  options?: AskPriceWhatsAppOptions
): string {
  const shopName = options?.shopName || DEFAULT_SHOP_CONFIG.name;
  const digits = options?.whatsappDigits || DEFAULT_SHOP_CONFIG.whatsappDigits;
  const message = `Hi ${shopName}, what is the price of ${tyre.brand} ${tyre.model} (${tyre.size})?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
