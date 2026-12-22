import { API_ROUTES } from "./apiRoutes";

export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? API_ROUTES.baseUrl,
  shopPhoneDigits: process.env.EXPO_PUBLIC_SHOP_PHONE_DIGITS ?? "",
  shopDisplayPhone: process.env.EXPO_PUBLIC_SHOP_DISPLAY_PHONE ?? "",
  shopWhatsAppDigits: process.env.EXPO_PUBLIC_SHOP_WHATSAPP_DIGITS ?? "",
  shopAddress: process.env.EXPO_PUBLIC_SHOP_ADDRESS ?? "",
  shopHours: process.env.EXPO_PUBLIC_SHOP_HOURS ?? "",
  shopMapUrl: process.env.EXPO_PUBLIC_SHOP_MAP_URL ?? "",
  shopReviewUrl: process.env.EXPO_PUBLIC_SHOP_REVIEW_URL ?? "",
} as const;
