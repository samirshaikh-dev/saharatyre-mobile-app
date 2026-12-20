import * as Linking from "expo-linking";

import {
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
