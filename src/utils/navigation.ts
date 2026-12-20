import { router, type Href } from "expo-router";

/**
 * Safely navigates back if the navigator has history; otherwise replaces the
 * current route with `fallbackHref` (defaulting to `/`) so deep links and web
 * refreshes never trigger an unhandled `GO_BACK` error.
 */
export function safeGoBack(fallbackHref: Href = "/(tabs)/index"): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref);
  }
}
