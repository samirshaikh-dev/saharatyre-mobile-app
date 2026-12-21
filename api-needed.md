# SaharaTyre Mobile App — Backend API Specification (`api-needed.md`)

> **Scope:** Generated strictly from a full static analysis of the SaharaTyre Expo / React Native mobile codebase (`src/`, `app.json`, `package.json`, `docs/`). Every endpoint below maps directly to existing screens, components, forms, hardcoded constants, seed data, local storage keys, or partially wired API calls in the mobile app. Features not present in the mobile app (e.g., customer login/signup, online payment checkout, user profiles, order history) are **not** assumed.

---

## 1. Overview

### App Summary
- **App Name:** SaharaTyre (`saharatyre`, package `com.samirshaikhdevsteam.saharatyre`)
- **Description:** A local 2-wheeler (Bike & Scooty) tyre catalog and WhatsApp order-inquiry mobile app for **SaharaTyre** in **Vapi, Gujarat**. Customers browse new and tested-used tyres by vehicle type (`bike` / `scooty`), search by size/brand/model/fitment, inspect technical specs (DOT batch, CPKM, warranty, load/speed index), build a local bag with a free-fitting perk progress bar (free fitting on 2+ tyres), enter their Vapi area/address and Cash/UPI preference, and hand off the formatted order directly to the shop via WhatsApp (`wa.me`). The Shop tab displays live Open/Closed status, hours, address, directions, Google review link, and a "Send a photo on WhatsApp" tyre-size helper.

### Current Static / Hardcoded State Found in Codebase
| Area | Current Implementation | Files |
| :--- | :--- | :--- |
| Tyre Catalog | Calls `GET /api/tyres?vehicleType=bike,scooty` (6s timeout) when `EXPO_PUBLIC_API_URL` is set; otherwise falls back to AsyncStorage cache (`saharatyre:v1:tyres_cache`) and 9 hardcoded items in `SEED_TYRES`. | `src/services/tyreApi.ts`, `src/data/seedTyres.ts`, `src/hooks/useTyres.ts` |
| Shop Profile, Hours, Areas & Perks | Hardcoded in `SHOP_CONFIG`, `VAPI_AREAS`, `DEFAULT_FITTING_FEE_INR` (`100`), `FREE_FITTING_TYRE_THRESHOLD` (`2`), `BAG_PAYMENT_NOTE` (overridable only at build time via `EXPO_PUBLIC_SHOP_*`). | `src/constants/shop.ts`, `src/config/env.ts` |
| Live Open/Closed Status | Computed client-side using device clock and hardcoded IST hours. | `src/constants/shop.ts` (`getShopOpenStatus`), `src/screens/ShopScreen.tsx` |
| Bag & Customer Details | Persisted device-only in `AsyncStorage` (`saharatyre:v1:inquiry_state`, `saharatyre:v1:customer_details`, `saharatyre:v1:last_pick_filter`). No live price/stock validation before checkout. | `src/store/InquiryContext.tsx`, `src/services/tyreApi.ts` |
| Order & Quote Handoff | Opens `https://wa.me/...` directly from the device; zero server-side lead/inquiry logging or reference ID generation. | `src/utils/whatsapp.ts`, `src/utils/whatsappFormat.ts`, `src/screens/InquiryScreen.tsx` |
| Voice Search | Mic button exists in `CatalogHeader`, currently toggles a "Voice search (Gujarati / Hindi / English) is coming soon" notice banner. | `src/features/catalog/components/CatalogHeader.tsx`, `src/screens/CatalogScreen.tsx` |

### Total APIs Required: **8**

| Module | API Count |
| :--- | :---: |
| **Catalog** | 3 |
| **Shop Configuration** | 2 |
| **Inquiries & Leads** | 2 |
| **Search** | 1 |
| **Total** | **8** |

> **Note on Admin / CMS APIs:** The mobile app is strictly a customer-facing, guest-first app and does not contain admin or login screens. Backend write/management APIs (`POST/PATCH/DELETE /api/tyres`, `POST /api/upload`, admin login) belong to the companion Next.js Admin Dashboard documented in `docs/saharatyre_admin_dashboard_api_prd.md` and are intentionally excluded from the mobile app API count above.

### Technical Assumptions
- **Protocol & Format:** REST over HTTPS, JSON request/response bodies (`application/json`), except `POST /api/search/voice` which uses `multipart/form-data`.
- **Base URL Placeholder:** `https://api.saharatyre.in` (configured in the mobile app via `EXPO_PUBLIC_API_URL`, read in `src/config/env.ts`).
- **Authentication Method:** **None (Public / Guest-first)** for all mobile endpoints. No customer accounts or JWT sessions exist in the mobile app. Public write/compute endpoints (`POST /api/inquiries`, `POST /api/inquiries/quote`, `POST /api/search/voice`) should be protected via an optional `X-App-Client` header / rate limiting by IP + anonymous device ID (see Section 4).
- **Currency & Timezone:** All monetary values are integer **INR (`₹`)**; shop business hours use **`Asia/Kolkata` (IST, UTC+05:30)**.
- **Offline-First Design:** The mobile app already caches catalog data in `AsyncStorage` and uses `wa.me` links; all APIs should degrade gracefully when the user has weak or no mobile connectivity.

---

## 2. API Summary Table

| No. | Module | API Name | Method | Endpoint | Auth Required | Screen(s) Using It | Priority |
| :-: | :--- | :--- | :---: | :--- | :---: | :--- | :---: |
| 1 | Catalog | List Tyres (Catalog Feed) | `GET` | `/api/tyres` | No | `CatalogScreen` | High |
| 2 | Catalog | Get Single Tyre Details | `GET` | `/api/tyres/:id` | No | `TyreDetailSheet` (from `CatalogScreen`) | High |
| 3 | Catalog | Validate Bag Items (Live Price & Stock) | `POST` | `/api/tyres/validate` | No | `InquiryScreen`, `OrderDetailsSheet` | High |
| 4 | Shop Configuration | Get Shop Config, Hours, Areas & Perks | `GET` | `/api/shop/config` | No | `ShopScreen`, `CatalogScreen`, `InquiryScreen`, `OrderDetailsSheet`, `TyreDetailSheet`, `BrandHeader`, `AppErrorBoundary` | High |
| 5 | Shop Configuration | Get Live Shop Open/Closed Status | `GET` | `/api/shop/status` | No | `ShopScreen` | Low |
| 6 | Inquiries & Leads | Create Bag Order Inquiry | `POST` | `/api/inquiries` | No | `InquiryScreen`, `OrderDetailsSheet` | Med |
| 7 | Inquiries & Leads | Log Price Quote / Size Help Inquiry | `POST` | `/api/inquiries/quote` | No | `CatalogScreen` (`TyreCard`), `TyreDetailSheet`, `ShopScreen` | Low |
| 8 | Search | Voice Search Transcription & Query Parser | `POST` | `/api/search/voice` | No | `CatalogScreen` (`CatalogHeader`) | Low |

---

## 3. Detailed Spec for Each API

---

### Module 1: Catalog

#### 1. List Tyres (Catalog Feed)
- **Endpoint:** `GET /api/tyres`
- **Priority:** High
- **Purpose & Trigger:** Fetches the 2-wheeler tyre catalog for browsing, filtering by vehicle type (`bike` / `scooty`), and searching by size, brand, model, fitment, or tube/tubeless type. Triggered on:
  1. Initial app launch (`useTyres` in `CatalogScreen`).
  2. Pull-to-refresh on `CatalogScreen`.
  3. App returning from background to foreground (`AppState` listener in `useTyres`).
  4. Optional server-side search/filter updates when catalog grows beyond local filtering.
- **Note on Existing Code:** `src/services/tyreApi.ts` already calls `GET /api/tyres?vehicleType=bike,scooty` with a 6-second `AbortController` timeout and expects either a raw array, `{ data: Tyre[] }`, or `{ tyres: Tyre[] }`.

**Request**
- **Headers:**
  - `Accept: application/json`
  - `If-None-Match: "<etag>"` (optional, for conditional caching)
- **Query Parameters:**

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `vehicleType` | `string` (CSV) | No | Filter by vehicle type(s): `bike`, `scooty`, or `bike,scooty`. Defaults to `bike,scooty`. |
| `q` | `string` | No | Case-insensitive search across `size`, `brand`, `model`, `popularFitment`, `condition`, and `tubeless` (`"tubeless"` / `"tube"`). Max 100 chars. |
| `condition` | `string` | No | Filter by `new` or `used`. |
| `inStockOnly` | `boolean` | No | If `true`, return only `inStock: true` items. Defaults to `false` (out-of-stock cards render dimmed in `TyreCard`). |
| `brand` | `string` | No | Exact or CSV brand filter (e.g., `MRF,CEAT`). |
| `sort` | `string` | No | `featured` (default), `price_asc`, `price_desc`, `updated_desc`. |
| `page` | `integer` | No | 1-based page number. Default `1`. |
| `limit` | `integer` | No | Items per page (`1`–`100`). Default `50` (allows fetching full local catalog in one call while supporting pagination as inventory scales). |

**Response**
- **Success (`200 OK`):**
```json
{
  "data": [
    {
      "id": "mrf-zapper-fg-90-90-12",
      "brand": "MRF",
      "model": "Nylogrip Zapper-FG",
      "size": "90/90-12",
      "vehicleType": "scooty",
      "position": "front_rear",
      "tubeless": true,
      "condition": "new",
      "price": 1380,
      "mrp": 1550,
      "offerText": null,
      "inStock": true,
      "imageUrl": "https://cdn.saharatyre.in/tyres/mrf-zapper-fg-90-90-12.webp",
      "popularFitment": "Activa · Jupiter · Access 125",
      "fittingFee": 100,
      "specs": {
        "dotCode": "DOT 4225",
        "cpkmEstimate": "₹0.05 / km (~28,000 km)",
        "loadSpeedIndex": "54J",
        "warranty": "6 Years Manufacturer",
        "rimDiameterInch": 12
      },
      "updatedAt": "2026-12-20T09:15:00.000Z"
    },
    {
      "id": "apollo-actigrip-r6-120-80-17",
      "brand": "Apollo",
      "model": "ActiGrip R6",
      "size": "120/80-17",
      "vehicleType": "bike",
      "position": "rear",
      "tubeless": true,
      "condition": "new",
      "price": null,
      "mrp": null,
      "offerText": null,
      "inStock": true,
      "imageUrl": null,
      "popularFitment": "Pulsar 180/220 · Royal Enfield · FZ",
      "fittingFee": 120,
      "specs": {
        "dotCode": "DOT 4925",
        "cpkmEstimate": "Dual-Terrain Grip · Latest Batch",
        "loadSpeedIndex": "61P",
        "warranty": "5 Years Manufacturer",
        "rimDiameterInch": 17
      },
      "updatedAt": "2026-12-20T09:15:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 2,
    "totalPages": 1,
    "hasNext": false,
    "counts": {
      "all": 2,
      "bike": 1,
      "scooty": 1
    },
    "lastCatalogUpdate": "2026-12-20T09:15:00.000Z"
  }
}
```
- **Not Modified (`304 Not Modified`):** Returned if `If-None-Match` matches current catalog ETag.
- **Error Cases:**
  - `400 Bad Request` — Invalid `vehicleType`, `condition`, `sort`, or non-numeric `page`/`limit`.
  - `429 Too Many Requests` — Rate limit exceeded.
  - `500 Internal Server Error` — Database query failure.

**Business Logic**
- **Validation:** `vehicleType` values must be in `{bike, scooty}`; `limit` clamped to `1..100`; `q` trimmed and sanitized against SQL/wildcard injection.
- **Filtering & Sorting:** Default sort puts `inStock: true` first, followed by featured/display order, then `updatedAt DESC`. `price: null` (or `0`) means quote-only ("Ask Price" on `TyreCard`).
- **Caching:** Set `Cache-Control: public, max-age=60, stale-while-revalidate=300` and strong `ETag` invalidated whenever the admin updates a tyre.
- **Rate Limit:** 120 requests/min per IP.

**App State Handling**
- **Loading:** Render `TyreCardSkeletonList` (5 skeletons) on cold start; native `RefreshControl` spinner on pull-to-refresh; silent background update on `AppState` resume.
- **Empty:** Show `"No tyres matching \"<query>\""` with a `"Clear search"` pill when `q` is non-empty, or `"No tyres in this filter yet"` otherwise.
- **Error / Offline:** Fall back silently to `AsyncStorage` (`saharatyre:v1:tyres_cache`), and if cache is empty, fall back to `SEED_TYRES`. Show subtle offline/cached freshness indicator if needed.
- **Dependencies:** None.

---

#### 2. Get Single Tyre Details
- **Endpoint:** `GET /api/tyres/:id`
- **Priority:** High
- **Purpose & Trigger:** Fetches the latest price, stock availability, fitting fee, and full technical specs for a single tyre when the user taps a `TyreCard` to open `TyreDetailSheet` (ensuring fresh data if the list was cached hours earlier).

**Request**
- **Headers:** `Accept: application/json`
- **Path Parameters:**

| Param | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string` | Yes | Unique tyre slug or UUID (e.g., `mrf-zapper-fg-90-90-12`). |

**Response**
- **Success (`200 OK`):**
```json
{
  "data": {
    "id": "mrf-zapper-fg-90-90-12",
    "brand": "MRF",
    "model": "Nylogrip Zapper-FG",
    "size": "90/90-12",
    "vehicleType": "scooty",
    "position": "front_rear",
    "tubeless": true,
    "condition": "new",
    "price": 1380,
    "mrp": 1550,
    "offerText": null,
    "inStock": true,
    "imageUrl": "https://cdn.saharatyre.in/tyres/mrf-zapper-fg-90-90-12.webp",
    "popularFitment": "Activa · Jupiter · Access 125",
    "fittingFee": 100,
    "specs": {
      "dotCode": "DOT 4225",
      "cpkmEstimate": "₹0.05 / km (~28,000 km)",
      "loadSpeedIndex": "54J",
      "warranty": "6 Years Manufacturer",
      "rimDiameterInch": 12
    },
    "updatedAt": "2026-12-20T09:15:00.000Z"
  }
}
```
- **Error Cases:**
  - `404 Not Found` — Tyre ID does not exist or was deleted by admin (`{ "error": { "code": "TYRE_NOT_FOUND", "message": "Tyre listing no longer exists." } }`).
  - `500 Internal Server Error` — Server/database error.

**Business Logic**
- **Validation:** `id` must be non-empty string, max 128 chars, alphanumeric/hyphen/underscore.
- **Caching:** `Cache-Control: public, max-age=30, stale-while-revalidate=120`.
- **Rate Limit:** 120 requests/min per IP.

**App State Handling**
- **Loading:** Render `TyreDetailSheet` immediately with the already-loaded `Tyre` object from `CatalogScreen` (optimistic/instant open), and silently reconcile price/stock/specs once `GET /api/tyres/:id` resolves.
- **Empty / 404:** Mark the tyre as unavailable ("Out of Stock / Removed") and disable "+ Add to Inquiry".
- **Error / Offline:** Keep displaying the cached `Tyre` data from the catalog list without blocking the user.
- **Dependencies:** `GET /api/tyres` (supplies `:id`).

---

#### 3. Validate Bag Items (Live Price & Stock Check)
- **Endpoint:** `POST /api/tyres/validate`
- **Priority:** High
- **Purpose & Trigger:** Validates all tyres currently in the user's persisted local bag (`saharatyre:v1:inquiry_state`) against live backend prices, MRP, fitting fees, and stock status. Triggered when:
  1. User opens the **Bag** tab (`InquiryScreen` focus), if cached catalog is older than 5 minutes.
  2. User taps **"Send on WhatsApp"** on `InquiryScreen` before opening `OrderDetailsSheet`.

**Request**
- **Headers:** `Content-Type: application/json`, `Accept: application/json`
- **Body:**
```json
{
  "items": [
    {
      "tyreId": "mrf-zapper-fg-90-90-12",
      "quantity": 2,
      "includeFitting": true,
      "clientPrice": 1380
    },
    {
      "tyreId": "ceat-milaze-80-100-18",
      "quantity": 1,
      "includeFitting": false,
      "clientPrice": 1620
    }
  ]
}
```

| Field | Type | Required | Validation |
| :--- | :--- | :---: | :--- |
| `items` | `Array<object>` | Yes | 1 to 20 items. |
| `items[].tyreId` | `string` | Yes | Non-empty string. |
| `items[].quantity` | `integer` | Yes | `1` to `10` (matches client clamp in `InquiryContext`). |
| `items[].includeFitting` | `boolean` | No | Default `false`. |
| `items[].clientPrice` | `integer \| null` | No | Price currently shown in the app, used to flag `priceChanged`. |

**Response**
- **Success (`200 OK`):**
```json
{
  "data": {
    "valid": false,
    "items": [
      {
        "tyreId": "mrf-zapper-fg-90-90-12",
        "exists": true,
        "inStock": true,
        "priceChanged": true,
        "previousPrice": 1380,
        "currentPrice": 1420,
        "currentMrp": 1550,
        "currentFittingFee": 100,
        "tyre": {
          "id": "mrf-zapper-fg-90-90-12",
          "brand": "MRF",
          "model": "Nylogrip Zapper-FG",
          "size": "90/90-12",
          "vehicleType": "scooty",
          "position": "front_rear",
          "tubeless": true,
          "condition": "new",
          "price": 1420,
          "mrp": 1550,
          "offerText": null,
          "inStock": true,
          "imageUrl": "https://cdn.saharatyre.in/tyres/mrf-zapper-fg-90-90-12.webp",
          "popularFitment": "Activa · Jupiter · Access 125",
          "fittingFee": 100
        }
      },
      {
        "tyreId": "ceat-milaze-80-100-18",
        "exists": true,
        "inStock": false,
        "priceChanged": false,
        "previousPrice": 1620,
        "currentPrice": 1620,
        "currentMrp": 1790,
        "currentFittingFee": 100,
        "tyre": null
      }
    ],
    "totals": {
      "totalTyres": 3,
      "pricedSubtotal": 4460,
      "mrpTotal": 4890,
      "fittingTotal": 0,
      "estimatedTotal": 4460,
      "totalSavings": 430,
      "hasQuoteOnlyItems": false,
      "qualifiesForFreeFitting": true
    },
    "warnings": [
      "Price updated for MRF Nylogrip Zapper-FG (90/90-12): ₹1,380 → ₹1,420.",
      "CEAT Milaze (80/100-18) is currently out of stock."
    ]
  }
}
```
- **Error Cases:**
  - `400 Bad Request` — Empty `items` array, more than 20 items, or invalid `quantity`.
  - `429 Too Many Requests` — Rate limit exceeded.
  - `500 Internal Server Error` — Database error.

**Business Logic**
- Server looks up all requested `tyreId`s in a single batch query.
- Computes authoritative `totals` using the shop's live `DEFAULT_FITTING_FEE_INR` and `FREE_FITTING_TYRE_THRESHOLD`.
- `valid` is `true` only if every item has `exists: true`, `inStock: true`, and `priceChanged: false`.
- **Caching:** `Cache-Control: no-store`.
- **Rate Limit:** 60 requests/min per IP.

**App State Handling**
- **Loading:** Brief inline spinner on the Bag total card or CTA button (timeout 4s).
- **Empty:** Not called when `items.length === 0`.
- **Error / Offline:** Do **not** block the WhatsApp handoff; allow the user to proceed using cached bag prices and show a subtle note that prices will be confirmed on WhatsApp.
- **Dependencies:** `GET /api/tyres` (items added to local bag).

---

### Module 2: Shop Configuration

#### 4. Get Shop Config, Hours, Areas & Perks
- **Endpoint:** `GET /api/shop/config`
- **Priority:** High
- **Purpose & Trigger:** Replaces all hardcoded shop constants in `src/constants/shop.ts` (`SHOP_CONFIG`, `VAPI_AREAS`, `DEFAULT_FITTING_FEE_INR`, `FREE_FITTING_TYRE_THRESHOLD`, `BAG_PAYMENT_NOTE`) so the shop owner can change phone numbers, WhatsApp number, opening hours, holiday notices, Vapi service areas, fitting fees, or free-fitting perk thresholds without publishing an app update.
- **Screens Using It:** `ShopScreen`, `BrandHeader`, `InquiryScreen`, `PerkProgressBar`, `OrderDetailsSheet`, `TyreDetailSheet`, `AppErrorBoundary`.
- **Trigger:** Once on app launch (in parallel with `GET /api/tyres`) and on foreground resume if cached config is older than 1 hour.

**Request**
- **Headers:** `Accept: application/json`, `If-None-Match: "<etag>"` (optional)
- **Query / Path Params:** None.

**Response**
- **Success (`200 OK`):**
```json
{
  "data": {
    "name": "SaharaTyre",
    "city": "Vapi, Gujarat",
    "whatsappDigits": "918320927182",
    "phoneDigits": "+918320927182",
    "displayPhone": "+91 83209 27182",
    "address": "Shop No 07, Amidhara Complex, Sahara Tyre, Char Rasta, near CNG Pump, Phase 1, GIDC, Vapi, Gujarat 396195",
    "mapUrl": "https://share.google/5EZf1xR2nxaHTDKNr",
    "googleReviewUrl": "https://g.page/r/CesxP4aUFF1iEBM/review",
    "openingHours": {
      "timeZone": "Asia/Kolkata",
      "summary": "Mon – Sat: 7:30 AM – 9:00 PM · Sun: 7:30 AM – 6:00 PM",
      "monSat": {
        "daysLabel": "Mon – Sat",
        "isClosed": false,
        "openMinutes": 450,
        "closeMinutes": 1260,
        "openLabel": "7:30 AM",
        "closeLabel": "9:00 PM",
        "rangeLabel": "7:30 AM – 9:00 PM"
      },
      "sunday": {
        "daysLabel": "Sun",
        "isClosed": false,
        "openMinutes": 450,
        "closeMinutes": 1080,
        "openLabel": "7:30 AM",
        "closeLabel": "6:00 PM",
        "rangeLabel": "7:30 AM – 6:00 PM"
      }
    },
    "serviceAreas": ["Chala", "GIDC", "Gunjan", "NH-48", "Other"],
    "perks": {
      "defaultFittingFeeInr": 100,
      "freeFittingTyreThreshold": 2
    },
    "copy": {
      "bagPaymentNote": "No online payment. Pay at our Vapi shop or on delivery."
    },
    "updatedAt": "2026-12-20T08:00:00.000Z"
  }
}
```
- **Error Cases:**
  - `304 Not Modified` — Config unchanged.
  - `500 Internal Server Error` — Server error.

**Business Logic**
- `freeFittingTyreThreshold` can be `null` or `0` to dynamically hide `PerkProgressBar` and disable the free-fitting promo (matching existing logic in `PerkProgressBar.tsx`).
- `whatsappDigits` must be digits-only with country code (e.g., `918320927182`).
- **Caching:** `Cache-Control: public, max-age=300, stale-while-revalidate=3600` + `ETag`. App persists response in `AsyncStorage` (`saharatyre:v1:shop_config`).
- **Rate Limit:** 60 requests/min per IP.

**App State Handling**
- **Loading:** Immediately render using bundled `SHOP_CONFIG` defaults or cached `AsyncStorage` config — never block splash screen or UI.
- **Empty:** N/A (always returns a single shop config object).
- **Error / Offline:** Silently use cached `AsyncStorage` config or fall back to hardcoded `SHOP_CONFIG` defaults in `src/constants/shop.ts`.
- **Dependencies:** None.

---

#### 5. Get Live Shop Open/Closed Status
- **Endpoint:** `GET /api/shop/status`
- **Priority:** Low
- **Purpose & Trigger:** Returns authoritative server-computed Open/Closed status (accounting for `Asia/Kolkata` server time and any temporary holiday/emergency closures configured by the shop owner). Triggered when `ShopScreen` gains focus (`useFocusEffect`) and optionally refreshed every 60 seconds while `ShopScreen` is focused.

**Request**
- **Headers:** `Accept: application/json`
- **Query / Path Params:** None.

**Response**
- **Success (`200 OK`):**
```json
{
  "data": {
    "isOpen": true,
    "label": "Open now · Closes 9:00 PM",
    "reason": null,
    "serverTime": "2026-12-21T12:30:00.000Z",
    "nextChangeAt": "2026-12-21T15:30:00.000Z"
  }
}
```
*(Example holiday closure response: `isOpen: false`, `label: "Closed today · Uttarayan Holiday"`, `reason: "holiday"`)*
- **Error Cases:**
  - `500 Internal Server Error` — Server error.

**Business Logic**
- Evaluates current `Asia/Kolkata` server time against `openingHours` and any active `holidayOverrides` date range.
- **Caching:** `Cache-Control: public, max-age=30`.
- **Rate Limit:** 60 requests/min per IP.

**App State Handling**
- **Loading:** Show client-computed `getShopOpenStatus()` immediately; update badge if server response differs.
- **Empty:** N/A.
- **Error / Offline:** Fall back seamlessly to local `getShopOpenStatus()` using cached `openingHours`.
- **Dependencies:** None (complements `GET /api/shop/config`).

---

### Module 3: Inquiries & Leads

#### 6. Create Bag Order Inquiry
- **Endpoint:** `POST /api/inquiries`
- **Priority:** Med
- **Purpose & Trigger:** Records the customer's tyre order inquiry on the backend when they submit `OrderDetailsSheet` (tapping **"Send on WhatsApp"** on `InquiryScreen`). Returns a short human-readable `inquiryCode` (e.g., `ST-2026-0042`) so the shop can track leads, see popular sizes, and match incoming WhatsApp messages to database records.

**Request**
- **Headers:** `Content-Type: application/json`, `Accept: application/json`, `Idempotency-Key: <uuid>` (recommended to prevent duplicate logs on double-tap/retry)
- **Body:**
```json
{
  "items": [
    {
      "tyreId": "mrf-zapper-fg-90-90-12",
      "quantity": 2,
      "includeFitting": true
    }
  ],
  "freeFittingAtShop": true,
  "customer": {
    "name": "Rahul Patel",
    "area": "Chala",
    "address": "12, Shreeji Society, near Chala Circle",
    "paymentMethod": "upi"
  },
  "clientMeta": {
    "platform": "android",
    "appVersion": "1.0.0"
  }
}
```

| Field | Type | Required | Validation |
| :--- | :--- | :---: | :--- |
| `items` | `Array<object>` | Yes | 1 to 20 items. |
| `items[].tyreId` | `string` | Yes | Valid tyre ID. |
| `items[].quantity` | `integer` | Yes | `1` to `10`. |
| `items[].includeFitting` | `boolean` | No | Default `false`. |
| `freeFittingAtShop` | `boolean` | Yes | Whether customer opted into free fitting at shop. |
| `customer.name` | `string` | No | Optional; trimmed, max 100 chars. |
| `customer.area` | `string \| null` | No | Must be one of `serviceAreas` (e.g., `Chala`, `GIDC`, `Gunjan`, `NH-48`, `Other`) or `null`. |
| `customer.address` | `string` | Yes | Trimmed, min `10` chars (matches `MIN_ADDRESS_LENGTH` in `OrderDetailsSheet.tsx`), max `500` chars. |
| `customer.paymentMethod` | `string` | Yes | Enum: `cash` \| `upi`. |
| `clientMeta.platform` | `string` | No | `ios` \| `android` \| `web`. |
| `clientMeta.appVersion` | `string` | No | Semver string. |

**Response**
- **Success (`201 Created`):**
```json
{
  "data": {
    "id": "inq_01jfp9x8q3a2b7c9d0e1f2g3h4",
    "inquiryCode": "ST-2026-0042",
    "status": "sent_to_whatsapp",
    "totals": {
      "totalTyres": 2,
      "pricedSubtotal": 2760,
      "mrpTotal": 3100,
      "fittingTotal": 0,
      "estimatedTotal": 2760,
      "totalSavings": 340,
      "hasQuoteOnlyItems": false,
      "qualifiesForFreeFitting": true
    },
    "whatsappMessage": "Ref: ST-2026-0042\nHi SaharaTyre, I'd like to order:\n1. MRF Nylogrip Zapper-FG (90/90-12) x2 - ₹2,760\nTotal: ₹2,760 (Save ₹340)\nFree fitting at shop: Yes\nPayment: UPI\nName: Rahul Patel\nAddress: 12, Shreeji Society, near Chala Circle, Chala",
    "createdAt": "2026-12-21T12:35:10.000Z"
  }
}
```
- **Error Cases:**
  - `400 Bad Request` — Validation error (e.g., address < 10 chars, invalid `paymentMethod`, empty `items`).
  - `404 Not Found` — One or more `tyreId`s not found.
  - `429 Too Many Requests` — Spam/rate limit exceeded.
  - `500 Internal Server Error` — Failed to persist inquiry.

**Business Logic**
- Server snapshots tyre details (`brand`, `model`, `size`, `price`, `mrp`, `condition`) at inquiry creation time so later price edits do not alter historical inquiry records.
- Server recomputes `totals` and `qualifiesForFreeFitting` authoritatively; never trusts client-calculated totals.
- Deduplicates requests with the same `Idempotency-Key` within 10 minutes.
- **Caching:** `Cache-Control: no-store`.
- **Rate Limit:** 10 requests/min and 30 requests/hour per IP.

**App State Handling**
- **Loading:** Show the existing `"Opening WhatsApp…"` confirmation state (`handoffSuccess`) while awaiting response with a **strict 2.5s timeout**.
- **Empty:** N/A (cannot submit with empty bag).
- **Error / Offline:** **Never block WhatsApp handoff.** If the API fails or times out after 2.5s, fall back to client-formatted `openWhatsAppInquiry()` without an `inquiryCode` so the customer's order still reaches the shop on WhatsApp.
- **Dependencies:** `GET /api/tyres` (tyre IDs), optionally `POST /api/tyres/validate`.

---

#### 7. Log Price Quote / Size Help Inquiry
- **Endpoint:** `POST /api/inquiries/quote`
- **Priority:** Low
- **Purpose & Trigger:** Logs lightweight customer intent before opening WhatsApp when a customer taps:
  1. **"Ask on WhatsApp"** on a quote-only tyre (`price: null`) in `TyreCard` or `TyreDetailSheet` (`type: "ask_price"`).
  2. **"Send a photo on WhatsApp"** in the *"Can't find your size?"* card on `ShopScreen` (`type: "size_help"`).

**Request**
- **Headers:** `Content-Type: application/json`, `Accept: application/json`
- **Body:**
```json
{
  "type": "ask_price",
  "tyreId": "apollo-actigrip-r6-120-80-17",
  "sourceScreen": "tyre_detail_sheet",
  "clientMeta": {
    "platform": "android",
    "appVersion": "1.0.0"
  }
}
```

| Field | Type | Required | Validation |
| :--- | :--- | :---: | :--- |
| `type` | `string` | Yes | Enum: `ask_price` \| `size_help`. |
| `tyreId` | `string \| null` | Conditional | Required when `type === "ask_price"`; `null` when `type === "size_help"`. |
| `sourceScreen` | `string` | No | Enum: `catalog_card` \| `tyre_detail_sheet` \| `shop_screen`. |
| `clientMeta` | `object` | No | `{ platform, appVersion }`. |

**Response**
- **Success (`201 Created`):**
```json
{
  "data": {
    "id": "qt_01jfp9z1k2m3n4p5q6r7s8t9u0",
    "type": "ask_price",
    "createdAt": "2026-12-21T12:40:00.000Z"
  }
}
```
- **Error Cases:**
  - `400 Bad Request` — Invalid `type` or missing `tyreId` for `ask_price`.
  - `429 Too Many Requests` — Rate limit exceeded.

**Business Logic**
- Lightweight insert for shop demand analytics (helps shop owner see which `price: null` tyres should get fixed prices or which sizes customers struggle to find).
- **Caching:** `Cache-Control: no-store`.
- **Rate Limit:** 20 requests/min per IP.

**App State Handling**
- **Loading / Error / Offline:** Fire-and-forget (`void` with 1.5s timeout). Opening WhatsApp happens immediately without waiting for or blocking on this endpoint.
- **Dependencies:** None (optional `tyreId` from `GET /api/tyres`).

---

### Module 4: Search

#### 8. Voice Search Transcription & Query Parser
- **Endpoint:** `POST /api/search/voice`
- **Priority:** Low
- **Purpose & Trigger:** Powers the microphone button in `CatalogHeader` (`src/features/catalog/components/CatalogHeader.tsx`), which currently shows *"Voice search (Gujarati / Hindi / English) is coming soon — type a size or brand above."* Accepts a short spoken audio clip in Gujarati, Hindi, or English, transcribes it, and normalizes spoken tyre sizes/brands/vehicles into a clean catalog search query.

**Request**
- **Headers:** `Content-Type: multipart/form-data`, `Accept: application/json`
- **Body (Form Data):**

| Field | Type | Required | Validation |
| :--- | :--- | :---: | :--- |
| `audio` | `File` (binary) | Yes | `.m4a`, `.wav`, `.mp3`, `.webm`, or `.ogg`. Max size `2 MB`, max duration `10s`. |
| `localeHint` | `string` | No | Optional language hint: `gu-IN`, `hi-IN`, `en-IN`, or `auto` (default). |

**Response**
- **Success (`200 OK`):**
```json
{
  "data": {
    "transcript": "Activa nabbe nabbe baara MRF",
    "detectedLanguage": "gu-IN",
    "normalizedQuery": "90/90-12 MRF",
    "suggestedVehicleType": "scooty",
    "confidence": 0.91
  }
}
```
- **Error Cases:**
  - `400 Bad Request` — Missing `audio` file, unsupported MIME type, or audio clip empty/unintelligible (`{ "error": { "code": "SPEECH_NOT_DETECTED", "message": "Could not hear a tyre size or brand. Please try again." } }`).
  - `413 Payload Too Large` — File exceeds `2 MB`.
  - `429 Too Many Requests` — Rate limit exceeded.
  - `502 Bad Gateway` — Upstream Speech-to-Text provider error.

**Business Logic**
- Validates MIME type and file size server-side before forwarding to STT provider (e.g., Google Cloud Speech-to-Text / Whisper / Sarvam AI for Gujarati/Hindi).
- Post-processes transcript with domain rules to normalize spoken tyre sizes (e.g., `"nabbe nabbe baara"` → `"90/90-12"`, `"sau nabbe satra"` → `"100/90-17"`) and infer `suggestedVehicleType` (`"Activa"`/`"Jupiter"` → `"scooty"`, `"Pulsar"`/`"Splendor"` → `"bike"`).
- Audio file is processed in memory and **never persisted** to disk/storage (privacy).
- **Caching:** `Cache-Control: no-store`.
- **Rate Limit:** 15 requests/min per IP (protects against STT API cost abuse).

**App State Handling**
- **Loading:** Show pulsing listening/transcribing indicator in `CatalogHeader` mic button.
- **Empty / Low Confidence:** Show inline toast/notice asking user to speak again or type in the search box.
- **Error / Offline:** Show inline notice `"Voice search needs an internet connection — type a size or brand above."`
- **Dependencies:** Feeds `normalizedQuery` and optional `suggestedVehicleType` into `CatalogScreen` search state (and `GET /api/tyres` if server-side search is enabled).

---

## 4. Common Conventions

### Authentication & Public API Security
- **Mobile App (Current Codebase):** Guest-first, **no customer authentication** or JWT token refresh flow is required for the current app screens.
- **Abuse Protection for Public Endpoints:**
  - Apply IP-based sliding-window rate limits (stricter on `POST` endpoints).
  - Send `X-Client-Platform: ios|android|web` and `X-App-Version: 1.0.0` headers from `src/services/api/client.ts`.
  - Optionally support `Idempotency-Key` (UUID v4) on `POST /api/inquiries`.
- **If Customer Accounts Are Added Later (v2):** Standard short-lived JWT access token (`15m`, `Authorization: Bearer <token>`) + HttpOnly/SecureStore refresh token (`30d`, `POST /api/auth/refresh` with rotation).
- **Companion Admin Dashboard:** Protected separately via server-side session cookie (per `docs/saharatyre_admin_dashboard_api_prd.md`). Never bundle admin credentials or secrets in the Expo app.

### Standard Response & Error Format
All endpoints return consistent JSON envelopes:

**Success Envelope:**
```json
{
  "data": { },
  "meta": { }
}
```
*(Note: For backward compatibility with existing `src/services/tyreApi.ts`, `GET /api/tyres` returns `{ "data": [...], "meta": {...} }`, which `normalizeApiTyres` already reads via `payload.data`.)*

**Error Envelope:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Address must be at least 10 characters.",
    "details": [
      { "field": "customer.address", "message": "Minimum 10 characters required." }
    ]
  }
}
```

**Standard HTTP Status Codes:**
- `200 OK` — Successful read or validation
- `201 Created` — Successful resource creation (`POST /api/inquiries`, `POST /api/inquiries/quote`)
- `304 Not Modified` — Unchanged resource matching `If-None-Match`
- `400 Bad Request` — Validation or malformed query/body error
- `404 Not Found` — Resource not found
- `413 Payload Too Large` — Audio upload exceeds limit
- `429 Too Many Requests` — Rate limit exceeded (include `Retry-After` header)
- `500 Internal Server Error` / `502 Bad Gateway` — Unexpected server or upstream error

### Pagination Format
Offset-based pagination for `GET /api/tyres`:
- Query params: `?page=1&limit=50`
- Response `meta`:
```json
{
  "page": 1,
  "limit": 50,
  "total": 42,
  "totalPages": 1,
  "hasNext": false
}
```

### Date & Time Format
- All API timestamps use **ISO 8601 UTC** strings: `YYYY-MM-DDTHH:mm:ss.sssZ` (e.g., `2026-12-21T12:35:10.000Z`).
- Shop opening hours use integer `openMinutes` / `closeMinutes` from midnight in `Asia/Kolkata` (`timeZone: "Asia/Kolkata"`), matching `src/constants/shop.ts`.

### File & Image Upload Approach
- **Tyre Product Photos (Read-Only in Mobile App):** Uploaded via the Admin Dashboard (`POST /api/upload`) to object storage (Supabase Storage / Cloudflare R2 / S3) and served to the mobile app as public HTTPS CDN URLs (`imageUrl`, preferably WebP, optimized for `108x108` thumbnails and `4:3` detail hero). `expo-image` handles disk/memory caching on the client.
- **Voice Audio (Mobile Upload, if API #8 is implemented):** Sent as `multipart/form-data` directly to `POST /api/search/voice` (max 2 MB, max 10s, ephemeral in-memory processing).
- **Sidewall Size Photo (`ShopScreen`):** Handled directly via WhatsApp (`wa.me`) — no backend image upload needed from the mobile app.

### Push Notifications, Real-Time & Third-Party Services
- **Push Notifications (FCM/APNs):** Not used in the current codebase (no notification permissions, tokens, or handlers in `app.json` or `src/`).
- **Real-Time (WebSocket / SSE):** Not needed. Pull-to-refresh + `AppState` foreground refresh (`useTyres.ts`) + bag validation (`POST /api/tyres/validate`) are sufficient for a local tyre shop catalog.
- **Third-Party Services Used:**
  - **WhatsApp (`wa.me` deep links):** Client-side `expo-linking` to `https://wa.me/<digits>?text=...` (configured in `app.json` `LSApplicationQueriesSchemes: ["whatsapp"]`). No WhatsApp Business Cloud API required unless automated messaging is added later.
  - **Google Maps & Google Business Reviews:** External URL links (`mapUrl`, `googleReviewUrl`) opened via `Linking.openURL`.
  - **Phone Dialer & Native Share:** `tel:` links and React Native `Share.share`.
  - **Payments / SMS / OTP:** Explicitly **not used** — the app states *"No online payment. Pay at our Vapi shop or on delivery."* Cash/UPI in `OrderDetailsSheet` is a preference flag only.
  - **Speech-to-Text (Optional, API #8 only):** Google Cloud STT, OpenAI Whisper, or Sarvam AI (for Gujarati/Hindi/English) if server-side voice search is chosen.

---

## 5. Data Models

### Entity-Relationship Overview
- `ShopConfig` (1 singleton row/document) — stores shop profile, hours, areas, fitting fee defaults, and perks.
- `Tyre` (1) ── has embedded/1:1 ── `TyreSpecs`.
- `Inquiry` (1) ── has many (1:N) ── `InquiryItem` (each referencing a `Tyre` + snapshotted price/details).
- `PriceQuoteInquiry` (N) ── optionally references (N:1) ── `Tyre`.

---

### 1. `Tyre`
Represents a 2-wheeler tyre listing displayed in `CatalogScreen`, `TyreCard`, `TyreDetailSheet`, and `InquiryItemRow`.

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :---: | :--- |
| `id` | `string` (PK) | Yes | Slug or UUID (e.g., `mrf-zapper-fg-90-90-12`). |
| `brand` | `string` | Yes | e.g., `MRF`, `CEAT`, `TVS Eurogrip`, `Apollo`. |
| `model` | `string` | Yes | e.g., `Nylogrip Zapper-FG`. |
| `size` | `string` | Yes | e.g., `90/90-12`, `100/90-17`, `2.75-18`. |
| `vehicleType` | `enum` | Yes | `bike` \| `scooty`. |
| `position` | `enum` | Yes | `front` \| `rear` \| `front_rear`. |
| `tubeless` | `boolean` | Yes | `true` = Tubeless, `false` = Tube-Type. |
| `condition` | `enum` | Yes | `new` \| `used`. Default `new`. |
| `price` | `integer \| null` | No | Selling price in INR. `null` or `0` renders `"Ask Price"` + WhatsApp button. |
| `mrp` | `integer \| null` | No | Original MRP in INR; used to compute `"Save ₹X"` pill when `mrp > price`. |
| `offerText` | `string \| null` | No | Optional badge text when `mrp` savings aren't shown (e.g., `"Free fitting in Vapi"`). |
| `inStock` | `boolean` | Yes | Default `true`. |
| `imageUrl` | `string \| null` | No | Public HTTPS image URL; falls back to tread icon if `null`. |
| `popularFitment` | `string \| null` | No | e.g., `"Activa · Jupiter · Access 125"`. |
| `fittingFee` | `integer \| null` | No | Per-tyre fitting fee in INR; falls back to `ShopConfig.perks.defaultFittingFeeInr`. |
| `specs` | `TyreSpecs \| null` | No | JSONB / embedded object (see below). |
| `createdAt` | `timestamp` | Yes | UTC ISO 8601. |
| `updatedAt` | `timestamp` | Yes | UTC ISO 8601. |

### 2. `TyreSpecs` (Embedded in `Tyre.specs`)
| Field | Type | Required | Example |
| :--- | :--- | :---: | :--- |
| `dotCode` | `string` | No | `"DOT 4225"` |
| `cpkmEstimate` | `string` | No | `"₹0.05 / km (~28,000 km)"` |
| `loadSpeedIndex` | `string` | No | `"54J"` |
| `warranty` | `string` | No | `"6 Years Manufacturer"` |
| `rimDiameterInch` | `integer` | No | `12` |

### 3. `ShopConfig`
Singleton configuration entity powering `ShopScreen`, `BrandHeader`, `OrderDetailsSheet`, and fitting perks.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `id` | `string` (PK) | Yes | Singleton key (e.g., `"vapi-main"`). |
| `name` | `string` | Yes | `"SaharaTyre"` |
| `city` | `string` | Yes | `"Vapi, Gujarat"` |
| `whatsappDigits` | `string` | Yes | Digits only with country code (`"918320927182"`). |
| `phoneDigits` | `string` | Yes | E.164 format (`"+918320927182"`). |
| `displayPhone` | `string` | Yes | Formatted display (`"+91 83209 27182"`). |
| `address` | `string` | Yes | Comma-separated shop address (split into 3 lines on `ShopScreen`). |
| `mapUrl` | `string` | Yes | Google Maps URL. |
| `googleReviewUrl` | `string` | Yes | Google Business review URL. |
| `openingHours` | `OpeningHours` (JSON) | Yes | `timeZone`, `summary`, `monSat`, `sunday`, optional `holidayOverrides[]`. |
| `serviceAreas` | `string[]` | Yes | e.g., `["Chala", "GIDC", "Gunjan", "NH-48", "Other"]`. |
| `defaultFittingFeeInr` | `integer` | Yes | Default `100`. |
| `freeFittingTyreThreshold` | `integer \| null` | No | Default `2`. `null` or `<= 0` hides perk bar. |
| `bagPaymentNote` | `string` | Yes | Helper text above Bag CTA. |
| `updatedAt` | `timestamp` | Yes | UTC ISO 8601. |

### 4. `Inquiry`
Represents a submitted bag order inquiry logged before WhatsApp handoff.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `id` | `string` (PK) | Yes | UUID / ULID. |
| `inquiryCode` | `string` (Unique) | Yes | Human-readable code (e.g., `ST-2026-0042`). |
| `status` | `enum` | Yes | `sent_to_whatsapp` \| `confirmed` \| `completed` \| `cancelled`. |
| `customerName` | `string \| null` | No | Optional customer name. |
| `customerArea` | `string \| null` | No | Selected Vapi area chip. |
| `customerAddress` | `string` | Yes | Full delivery/location address (min 10 chars). |
| `paymentMethod` | `enum` | Yes | `cash` \| `upi` (preference only). |
| `freeFittingAtShop` | `boolean` | Yes | Whether free fitting at shop was requested. |
| `totalTyres` | `integer` | Yes | Sum of item quantities. |
| `pricedSubtotal` | `integer` | Yes | INR subtotal of priced items. |
| `fittingTotal` | `integer` | Yes | INR fitting fee (`0` when free fitting applies). |
| `estimatedTotal` | `integer` | Yes | `pricedSubtotal + fittingTotal`. |
| `totalSavings` | `integer` | Yes | Sum of `(mrp - price) * qty`. |
| `idempotencyKey` | `string \| null` | No | Optional unique key to prevent duplicate submissions. |
| `platform` | `string \| null` | No | `ios` \| `android` \| `web`. |
| `createdAt` | `timestamp` | Yes | UTC ISO 8601. |

### 5. `InquiryItem`
Line items belonging to an `Inquiry` (FK `inquiryId` → `Inquiry.id`, FK `tyreId` → `Tyre.id`).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `id` | `string` (PK) | Yes | UUID. |
| `inquiryId` | `string` (FK) | Yes | References `Inquiry.id` (cascade delete). |
| `tyreId` | `string` (FK) | Yes | References `Tyre.id` (set null on delete to preserve history). |
| `brandSnapshot` | `string` | Yes | Snapshotted brand at inquiry time. |
| `modelSnapshot` | `string` | Yes | Snapshotted model at inquiry time. |
| `sizeSnapshot` | `string` | Yes | Snapshotted size at inquiry time. |
| `conditionSnapshot` | `enum` | Yes | `new` \| `used`. |
| `unitPriceSnapshot` | `integer \| null` | No | Snapshotted price in INR (`null` if quote-only). |
| `unitMrpSnapshot` | `integer \| null` | No | Snapshotted MRP in INR. |
| `quantity` | `integer` | Yes | `1`–`10`. |
| `includeFitting` | `boolean` | Yes | Per-item fitting flag. |

### 6. `PriceQuoteInquiry`
Lightweight demand-tracking log for "Ask on WhatsApp" and sidewall photo helper taps.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `id` | `string` (PK) | Yes | UUID. |
| `type` | `enum` | Yes | `ask_price` \| `size_help`. |
| `tyreId` | `string \| null` (FK) | No | References `Tyre.id` when `type === "ask_price"`. |
| `sourceScreen` | `string \| null` | No | `catalog_card` \| `tyre_detail_sheet` \| `shop_screen`. |
| `platform` | `string \| null` | No | `ios` \| `android` \| `web`. |
| `createdAt` | `timestamp` | Yes | UTC ISO 8601. |

---

## 6. Questions and Doubts

1. **Schema Mismatch Between Mobile App and Admin PRD (`docs/saharatyre_admin_dashboard_api_prd.md`):**
   The mobile app (`src/types/tyre.ts`) expects `brand`, `model`, `vehicleType: "bike" | "scooty"`, `position`, `tubeless`, nullable `price` (for "Ask Price"), `mrp`, `popularFitment`, `fittingFee`, and `specs` (`dotCode`, `cpkmEstimate`, `loadSpeedIndex`, `warranty`, `rimDiameterInch`). However, the existing Admin PRD only defines `name`, `vehicleType: "bike" | "car" | "suv" | "commercial"` (missing `scooty`), non-nullable `price`, and required `imageUrl`, and omits `mrp`, `position`, `tubeless`, `popularFitment`, `fittingFee`, and `specs`. Should the backend database schema be updated to match the mobile app's richer `Tyre` model?
   - **Suggested Default:** Yes — adopt the mobile app's `Tyre` schema as the source of truth for the PostgreSQL `tyres` table (adding `scooty` to the `vehicleType` enum, splitting `brand`/`model`, making `price` and `imageUrl` nullable, and adding `mrp`, `position`, `tubeless`, `popularFitment`, `fittingFee`, and `specs` JSONB).

2. **Per-Tyre Fitting Toggle vs. Order-Level Free Fitting Switch:**
   In `TyreDetailSheet.tsx`, users can toggle a per-tyre **"Shop Fitting Add-On"** (`includeFitting`, `+₹100`/tyre), which is added to `estimatedTotal` in `calculateInquiryTotals()` when `totalTyres < 2`. However, on `InquiryScreen.tsx`, there is only an order-level **"Free fitting at Vapi shop"** switch (enabled at 2+ tyres), and `formatWhatsAppInquiryMessage()` only outputs `Free fitting at shop: Yes/No` without mentioning paid fitting on 1-tyre orders. How should backend total calculation (`POST /api/tyres/validate` and `POST /api/inquiries`) handle paid fitting for single-tyre orders?
   - **Suggested Default:** Respect per-tyre `includeFitting` when `totalTyres < freeFittingTyreThreshold` (charging `fittingFee ?? defaultFittingFeeInr` per tyre), and waive all fitting charges (`fittingTotal = 0`) when `totalTyres >= freeFittingTyreThreshold`.

3. **Should `POST /api/inquiries` Block or Remain Non-Blocking Before WhatsApp Handoff?**
   In Vapi, customers may have spotty mobile data. If `POST /api/inquiries` is slow or fails, should the app still open WhatsApp immediately?
   - **Suggested Default:** Use a short **2.5-second timeout** on `POST /api/inquiries`. If it succeeds in time, include `Ref: <inquiryCode>` at the top of the WhatsApp message; if it times out or fails, open WhatsApp anyway using the client-formatted message so sales are never lost.

4. **Voice Search Implementation — Backend API vs. On-Device STT:**
   `CatalogHeader` has a mic button with a notice for Gujarati / Hindi / English voice search. Should we build `POST /api/search/voice` (better Gujarati/Hindi accuracy and tyre-size normalization like *"nabbe nabbe baara"* → `"90/90-12"`, but incurs per-minute STT API costs) or use free on-device OS speech recognition (`expo-speech-recognition`)?
   - **Suggested Default:** Start with on-device OS speech recognition (`expo-speech-recognition`) + client-side size normalization for v1 (zero backend cost), and only implement `POST /api/search/voice` if Gujarati/Hindi recognition accuracy proves insufficient on budget Android devices.

5. **Separate `GET /api/shop/status` Endpoint vs. Bundling Into `GET /api/shop/config`:**
   `ShopScreen` polls open/closed status every 60 seconds. Do you want a dedicated lightweight `GET /api/shop/status` endpoint for instant holiday closure overrides, or should `ShopScreen` compute open/closed status locally from `GET /api/shop/config` (including a `holidayDates` array)?
   - **Suggested Default:** Bundle `holidayDates` / `temporaryClosure` into `GET /api/shop/config` and skip a separate `/api/shop/status` poll unless the shop owner frequently toggles emergency mid-day closures.

6. **Confirmation of `BAG_PAYMENT_NOTE` Copy (`"or on delivery"`):**
   `src/constants/shop.ts` contains a developer comment: *"Confirm with shop owner whether to keep 'or on delivery'."* Does SaharaTyre Vapi actually offer home delivery, or is it shop-pickup/fitting only?
   - **Suggested Default:** Serve `bagPaymentNote` dynamically from `GET /api/shop/config` with the current default `"No online payment. Pay at our Vapi shop or on delivery."` so the shop owner can edit the wording anytime from the admin panel without an app update.

7. **Client-Side vs. Server-Side Filtering & Pagination on `GET /api/tyres`:**
   Currently `CatalogScreen` downloads all Bike & Scooty tyres at once and filters/searches instantaneously on the client. How many total 2-wheeler SKUs does SaharaTyre Vapi expect to list?
   - **Suggested Default:** Keep `limit=50` (or `limit=100`) default so catalogs under ~150 tyres load in a single cached request for instant offline search, while supporting `?page=`, `?limit=`, and `?q=` on the backend for future growth.

8. **Spam Protection on Public `POST` Endpoints (No Customer Auth):**
   Since there is no user login, `POST /api/inquiries`, `POST /api/inquiries/quote`, and `POST /api/search/voice` are publicly reachable. What level of anti-abuse protection should the backend enforce?
   - **Suggested Default:** Enforce IP-based rate limiting (e.g., Upstash Redis / Next.js middleware: 10 req/min on `/api/inquiries`), strict Zod schema validation, max body size limits, and `Idempotency-Key` deduplication. Add Expo App Attest / Play Integrity only if spam is observed in production.

9. **Future Scope — Customer Accounts, Order History & Location Sharing:**
   `OrderDetailsSheet.tsx` has a `TODO` for *"Share my location" Google Maps link once `expo-location` is installed* (client-side only; no API needed). Are customer login, saved addresses in the cloud, or in-app order history planned for v1?
   - **Suggested Default:** Keep all of these out of scope for v1 — continue storing `customerDetails` and `inquiry_state` locally in `AsyncStorage` and keep the app 100% guest-first.
