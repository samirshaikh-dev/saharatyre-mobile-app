import * as Linking from "expo-linking";

import type { Tyre } from "@/types/tyre";

import {
  buildAskPriceWhatsAppUrl,
  buildWhatsAppUrl,
  type BuildInquiryMessageParams,
} from "./whatsappFormat";

export * from "./whatsappFormat";

export async function openWhatsAppInquiry(
  params: BuildInquiryMessageParams
): Promise<boolean> {
  const url = buildWhatsAppUrl(params);
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function openAskPriceWhatsApp(
  tyre: Pick<Tyre, "brand" | "model" | "size">
): Promise<boolean> {
  const url = buildAskPriceWhatsAppUrl(tyre);
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
