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
  shopPhotoUrl: process.env.EXPO_PUBLIC_SHOP_PHOTO_URL ?? "https://www.google.com/imgres?q=sahara%20tyres&imgurl=https%3A%2F%2Fsahara-tyre.vercel.app%2Fog-image.png&imgrefurl=https%3A%2F%2Fsahara-tyre.vercel.app%2F&docid=YjKbkdCKCy0jBM&tbnid=tHBF6HbhUKLW2M&vet=12ahUKEwj1jIvDneaYAxUBj-EIHaGEAF4QnPAOegQIMhAA..i&w=1024&h=1024&hcb=2&ved=2ahUKEwj1jIvDneaYAxUBj-EIHaGEAF4QnPAOegQIMhAA",
} as const;
