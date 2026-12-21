# SaharaTyre Mobile App — API Integration Guide

This guide documents all **8 public REST APIs** implemented in the SaharaTyre backend for integration with the **SaharaTyre Expo / React Native mobile app**.

---

## 1. Base URL & General Conventions

- **Base URL:** Set `EXPO_PUBLIC_API_URL` in your Expo app (e.g. `https://api.saharatyre.in` or `http://<local-ip>:3000` in development).
- **Authentication:** **None (Public / Guest-first)** for all mobile endpoints below. Never include admin credentials or session cookies in the mobile app.
- **Content Type:** `application/json` for all requests/responses, except `POST /api/search/voice` (`multipart/form-data`).
- **Currency & Timezone:** All prices (`price`, `mrp`, `fittingFee`, totals) are integer **INR (`₹`)**. Shop hours use **`Asia/Kolkata` (IST, UTC+05:30)**.
- **Timestamps:** ISO 8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`).

### Standard Response Envelopes

**Success (`200 OK` / `201 Created`):**
```json
{
  "data": {},
  "meta": {}
}
```
*(Note: `meta` is only included on paginated list responses like `GET /api/tyres`.)*

**Error (`4xx` / `5xx`):**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Address must be at least 10 characters.",
    "details": [
      { "field": "customer.address", "message": "Address must be at least 10 characters." }
    ]
  }
}
```

### Quick Endpoint Overview

| # | Method | Endpoint | Purpose | Rate Limit |
| :-: | :---: | :--- | :--- | :--- |
| 1 | `GET` | `/api/tyres` | Fetch / filter / search tyre catalog | 120 req/min |
| 2 | `GET` | `/api/tyres/:id` | Fetch single tyre latest price, stock & specs | 120 req/min |
| 3 | `POST` | `/api/tyres/validate` | Live price, stock & totals check for Bag | 60 req/min |
| 4 | `GET` | `/api/shop/config` | Shop contact, hours, Vapi areas, perks & copy | 60 req/min |
| 5 | `GET` | `/api/shop/status` | Live server-computed IST Open/Closed status | 60 req/min |
| 6 | `POST` | `/api/inquiries` | Log bag order & get `inquiryCode` + WhatsApp text | 10/min, 30/hr |
| 7 | `POST` | `/api/inquiries/quote` | Log "Ask Price" or "Size Help" WhatsApp taps | 20 req/min |
| 8 | `POST` | `/api/search/voice` | Transcribe & normalize spoken tyre search audio | 15 req/min |

---

## 2. Endpoint Details

---

### 1. List Tyres (Catalog Feed)
- **Endpoint:** `GET {BASE_URL}/api/tyres`
- **Example URL:** `GET https://api.saharatyre.in/api/tyres?vehicleType=bike,scooty&limit=50`
- **Use Cases:**
  - Initial catalog load on app launch (`CatalogScreen`).
  - Pull-to-refresh and `AppState` foreground refresh.
  - Filtering by vehicle type, brand, condition, stock status, or search query.
- **How It Works:**
  - Defaults to `vehicleType=bike,scooty`, `sort=featured`, `page=1`, `limit=50`.
  - Default `featured` sort orders `inStock: true` first, then most recently updated (`updatedAt DESC`).
  - Returns `ETag` and `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Send `If-None-Match: "<etag>"` to receive `304 Not Modified` when unchanged.
  - `price: null` means **Quote Only** — render `"Ask Price"` with a WhatsApp quote button.
  - Offline recommendation: cache `data` in `AsyncStorage` and use a `6s` timeout.

#### Request Headers
| Header | Required | Description |
| :--- | :---: | :--- |
| `Accept` | Optional | `application/json` |
| `If-None-Match` | Optional | Previous `ETag` value for `304 Not Modified` caching |

#### Query Parameters
| Field | Type | Required | Default | Description & Validation |
| :--- | :--- | :---: | :--- | :--- |
| `vehicleType` | `string` (CSV) | Optional | `"bike,scooty"` | Comma-separated values from `bike`, `scooty`, `car`, `suv`, `truck`, `commercial`, or `"all"` |
| `q` | `string` | Optional | — | Case-insensitive search across `size`, `brand`, `model`, `popularFitment`, `condition`, and `"tubeless"` / `"tube"`. Max 100 chars |
| `condition` | `string` | Optional | — | Filter by `new`, `used`, or `remold` |
| `inStockOnly` | `"true" \| "false"` | Optional | `"false"` | If `"true"`, returns only `inStock: true` tyres |
| `brand` | `string` (CSV) | Optional | — | Brand filter, e.g. `MRF,CEAT`. Max 200 chars |
| `sort` | `string` | Optional | `"featured"` | `featured`, `price_asc`, `price_desc`, or `updated_desc` |
| `page` | `integer` | Optional | `1` | 1-based page number (`>= 1`) |
| `limit` | `integer` | Optional | `50` | Items per page (`1`–`100`) |

#### Success Response (`200 OK`)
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
      "imageUrl": "https://res.cloudinary.com/.../f_auto,q_auto,w_800,c_limit/...",
      "popularFitment": "Activa · Jupiter · Access 125",
      "fittingFee": 100,
      "specs": {
        "warranty": "6 Years Manufacturer"
      },
      "updatedAt": "2026-12-20T09:15:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 1,
    "totalPages": 1,
    "hasNext": false,
    "counts": {
      "all": 1,
      "bike": 0,
      "scooty": 1
    },
    "lastCatalogUpdate": "2026-12-20T09:15:00.000Z"
  }
}
```
- **Other Statuses:** `304 Not Modified`, `400 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_SERVER_ERROR`.

---

### 2. Get Single Tyre Details
- **Endpoint:** `GET {BASE_URL}/api/tyres/:id`
- **Example URL:** `GET https://api.saharatyre.in/api/tyres/mrf-zapper-fg-90-90-12`
- **Use Cases:**
  - Called when opening `TyreDetailSheet` so the customer sees the freshest price, stock status, fitting fee, and warranty/specs even if the list cache is stale.
- **How It Works:**
  - Open `TyreDetailSheet` immediately with the cached `Tyre` object, then silently reconcile with this endpoint.
  - Returns `Cache-Control: public, max-age=30, stale-while-revalidate=120`.
  - If `404 TYRE_NOT_FOUND`, mark the tyre as removed/unavailable and disable `+ Add`.

#### Path Parameters
| Field | Type | Required | Description & Validation |
| :--- | :--- | :---: | :--- |
| `id` | `string` | **Required** | Tyre slug ID (`2`–`128` chars, `a-zA-Z0-9_-`) |

#### Success Response (`200 OK`)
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
    "imageUrl": "https://res.cloudinary.com/.../f_auto,q_auto,w_800,c_limit/...",
    "popularFitment": "Activa · Jupiter · Access 125",
    "fittingFee": 100,
    "specs": {
      "warranty": "6 Years Manufacturer"
    },
    "updatedAt": "2026-12-20T09:15:00.000Z"
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `404 TYRE_NOT_FOUND`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_SERVER_ERROR`.

---

### 3. Validate Bag Items (Live Price & Stock Check)
- **Endpoint:** `POST {BASE_URL}/api/tyres/validate`
- **Use Cases:**
  - When the user opens the **Bag** tab (`InquiryScreen`) and local cache is older than 5 minutes.
  - Right before opening `OrderDetailsSheet` when tapping **Send on WhatsApp**.
- **How It Works:**
  - Batch-fetches all requested `tyreId`s from the database and compares against live `price`, `mrp`, `inStock`, and `fittingFee`.
  - Computes authoritative `totals` using the shop's live `defaultFittingFeeInr` and `freeFittingTyreThreshold` (if `totalTyres >= freeFittingTyreThreshold`, `fittingTotal` is waived to `0`).
  - `valid` is `true` only when every item exists, is `inStock: true`, and `priceChanged: false`.
  - Returns `Cache-Control: no-store`.
  - Offline recommendation: use a `4s` timeout; if offline/failed, do **not** block WhatsApp handoff.

#### Request Body (`application/json`)
| Field | Type | Required | Default | Validation |
| :--- | :--- | :---: | :--- | :--- |
| `items` | `Array<object>` | **Required** | — | `1` to `20` items |
| `items[].tyreId` | `string` | **Required** | — | Valid tyre ID (`2`–`128` chars) |
| `items[].quantity` | `integer` | **Required** | — | `1` to `10` |
| `items[].includeFitting` | `boolean` | Optional | `false` | Per-tyre paid fitting toggle |
| `items[].clientPrice` | `integer \| null` | Optional | — | Price currently shown in app; used to detect `priceChanged` |

#### Example Request
```json
{
  "items": [
    {
      "tyreId": "mrf-zapper-fg-90-90-12",
      "quantity": 2,
      "includeFitting": true,
      "clientPrice": 1380
    }
  ]
}
```

#### Success Response (`200 OK`)
```json
{
  "data": {
    "valid": true,
    "items": [
      {
        "tyreId": "mrf-zapper-fg-90-90-12",
        "exists": true,
        "inStock": true,
        "priceChanged": false,
        "previousPrice": 1380,
        "currentPrice": 1380,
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
          "price": 1380,
          "mrp": 1550,
          "offerText": null,
          "inStock": true,
          "imageUrl": "https://res.cloudinary.com/...",
          "popularFitment": "Activa · Jupiter · Access 125",
          "fittingFee": 100
        }
      }
    ],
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
    "warnings": []
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_SERVER_ERROR`.

---

### 4. Get Shop Config, Hours, Areas & Perks
- **Endpoint:** `GET {BASE_URL}/api/shop/config`
- **Use Cases:**
  - Called once on app launch (in parallel with `GET /api/tyres`) and on foreground resume if cached config is > 1 hour old.
  - Powers `ShopScreen`, `BrandHeader`, `InquiryScreen`, `PerkProgressBar`, `OrderDetailsSheet`, and `TyreDetailSheet`.
- **How It Works:**
  - Returns dynamic shop profile, WhatsApp/phone digits, Vapi service area chips, opening hours, fitting fee defaults, free-fitting threshold, and payment note edited in the Admin Dashboard.
  - If `perks.freeFittingTyreThreshold` is `null` or `0`, hide the free-fitting perk progress bar.
  - Returns `ETag` + `Cache-Control: public, max-age=300, stale-while-revalidate=3600`.
  - Offline recommendation: render bundled defaults / cached `AsyncStorage` immediately and update in background.

#### Request Headers & Params
- **Query / Path Params:** None.
- **Optional Header:** `If-None-Match: "<etag>"` (returns `304 Not Modified` when unchanged).

#### Success Response (`200 OK`)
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
      },
      "holidayOverrides": []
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
- **Other Statuses:** `304 Not Modified`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_SERVER_ERROR`.

---

### 5. Get Live Shop Open/Closed Status
- **Endpoint:** `GET {BASE_URL}/api/shop/status`
- **Use Cases:**
  - Called when `ShopScreen` gains focus (and optionally every 60s while focused) to display accurate IST open/closed status and holiday closures.
- **How It Works:**
  - Server computes current time in `Asia/Kolkata` against `openingHours` and any `holidayOverrides`.
  - Returns `Cache-Control: public, max-age=30`.
  - Offline recommendation: display local client-computed status immediately and reconcile silently.

#### Request Headers & Params
- **Query / Path Params:** None.

#### Success Response (`200 OK`)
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
*(Possible `reason` values when `isOpen` is `false`: `"outside_hours"`, `"scheduled_closed"`, `"holiday"`.)*

---

### 6. Create Bag Order Inquiry
- **Endpoint:** `POST {BASE_URL}/api/inquiries`
- **Use Cases:**
  - Called when the customer submits `OrderDetailsSheet` (tapping **Send on WhatsApp** on `InquiryScreen`).
- **How It Works:**
  - Validates items & customer details, looks up live tyres, snapshots tyre details (`brand`, `model`, `size`, `price`, `mrp`, `condition`) into `inquiry_items`, and computes authoritative INR totals.
  - Generates a human-readable `inquiryCode` (e.g. `ST-2026-4821`) and returns a ready-to-send `whatsappMessage` pre-filled with `Ref: ST-2026-4821`.
  - **Idempotency:** Send a UUID v4 in the `Idempotency-Key` header to prevent duplicate leads on double-tap/retries (deduplicated for 10 minutes).
  - **Non-blocking UX:** Use a strict **`2.5s` timeout**. If the API fails or times out, fall back to your client-formatted WhatsApp message so the customer can still send the order immediately.

#### Request Headers
| Header | Required | Description |
| :--- | :---: | :--- |
| `Content-Type` | **Required** | `application/json` |
| `Idempotency-Key` | Optional (Recommended) | Unique UUID v4 per checkout attempt (max 128 chars) |

#### Request Body (`application/json`)
| Field | Type | Required | Default | Validation |
| :--- | :--- | :---: | :--- | :--- |
| `items` | `Array<object>` | **Required** | — | `1` to `20` items |
| `items[].tyreId` | `string` | **Required** | — | Existing tyre ID |
| `items[].quantity` | `integer` | **Required** | — | `1` to `10` |
| `items[].includeFitting` | `boolean` | Optional | `false` | Per-tyre fitting toggle |
| `freeFittingAtShop` | `boolean` | Optional | `false` | Whether customer opted into free shop fitting |
| `customer` | `object` | **Required** | — | Customer delivery/contact object |
| `customer.name` | `string \| null` | Optional | `null` | Trimmed, max 100 chars |
| `customer.area` | `string \| null` | Optional | `null` | Must match one of `shopConfig.serviceAreas` (e.g. `Chala`, `GIDC`, `Gunjan`, `NH-48`, `Other`) or `null` |
| `customer.address` | `string` | **Required** | — | Trimmed, `10`–`500` chars |
| `customer.paymentMethod` | `string` | **Required** | — | `"cash"` or `"upi"` |
| `clientMeta` | `object` | Optional | — | `{ platform?: "ios" \| "android" \| "web", appVersion?: string }` |

#### Example Request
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

#### Success Response (`201 Created`)
```json
{
  "data": {
    "id": "inq_01jfp9x8q3a2b7c9d0e1f2g3h4",
    "inquiryCode": "ST-2026-4821",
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
    "whatsappMessage": "Ref: ST-2026-4821\nHi SaharaTyre, I'd like to order:\n1. MRF Nylogrip Zapper-FG (90/90-12) x2 - ₹2,760\nTotal: ₹2,760 (Save ₹340)\nFree fitting at shop: Yes\nPayment: UPI\nName: Rahul Patel\nAddress: 12, Shreeji Society, near Chala Circle, Chala",
    "createdAt": "2026-12-21T12:35:10.000Z"
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `404 TYRE_NOT_FOUND`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_SERVER_ERROR`.

---

### 7. Log Price Quote / Size Help Inquiry
- **Endpoint:** `POST {BASE_URL}/api/inquiries/quote`
- **Use Cases:**
  - Tapping **"Ask on WhatsApp"** on a quote-only (`price: null`) tyre in `TyreCard` or `TyreDetailSheet` (`type: "ask_price"`).
  - Tapping **"Send a photo on WhatsApp"** in the *"Can't find your size?"* card on `ShopScreen` (`type: "size_help"`).
- **How It Works:**
  - Fire-and-forget demand logging (use `1.5s` timeout and open `wa.me` immediately without waiting or blocking on errors).
  - Logged entries appear in the Admin Dashboard under **Inquiries → Quote & Size Help**.

#### Request Body (`application/json`)
| Field | Type | Required | Validation |
| :--- | :--- | :---: | :--- |
| `type` | `string` | **Required** | `"ask_price"` or `"size_help"` |
| `tyreId` | `string \| null` | **Conditional** | **Required** when `type === "ask_price"`; omit or `null` for `"size_help"` |
| `sourceScreen` | `string` | Optional | `"catalog_card"`, `"tyre_detail_sheet"`, or `"shop_screen"` |
| `clientMeta` | `object` | Optional | `{ platform?: "ios" \| "android" \| "web", appVersion?: string }` |

#### Example Request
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

#### Success Response (`201 Created`)
```json
{
  "data": {
    "id": "qt_01jfp9z1k2m3n4p5q6r7s8t9u0",
    "type": "ask_price",
    "createdAt": "2026-12-21T12:40:00.000Z"
  }
}
```
- **Errors:** `400 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`, `500 INTERNAL_SERVER_ERROR`.

---

### 8. Voice Search Transcription & Query Parser
- **Endpoint:** `POST {BASE_URL}/api/search/voice`
- **Use Cases:**
  - Powers the microphone button in `CatalogHeader` for Gujarati, Hindi, or English spoken tyre searches (e.g. *"Activa nabbe nabbe baara MRF"* → `"90/90-12 MRF"`).
- **How It Works:**
  - Accepts `multipart/form-data` with an audio clip (max `2 MB`, ephemeral in-memory processing — never saved to disk).
  - Transcribes audio via upstream STT (requires `OPENAI_API_KEY` on the server; returns `502 STT_UNAVAILABLE` if not configured) and normalizes spoken numbers, brands, and vehicle names into `normalizedQuery` and `suggestedVehicleType`.
  - Feed `normalizedQuery` directly into your catalog search bar and optionally switch the vehicle filter to `suggestedVehicleType`.

#### Request Body (`multipart/form-data`)
| Field | Type | Required | Default | Validation |
| :--- | :--- | :---: | :--- | :--- |
| `audio` | `File` (binary) | **Required** | — | `.m4a`, `.wav`, `.mp3`, `.webm`, or `.ogg`; non-empty, max `2 MB` |
| `localeHint` | `string` | Optional | `"auto"` | `"gu-IN"`, `"hi-IN"`, `"en-IN"`, or `"auto"` |

#### Success Response (`200 OK`)
```json
{
  "data": {
    "transcript": "Activa nabbe nabbe baara MRF",
    "detectedLanguage": "gu-IN",
    "normalizedQuery": "90/90-12 MRF",
    "suggestedVehicleType": "scooty",
    "confidence": 0.9
  }
}
```
- **Errors:**
  - `400 SPEECH_NOT_DETECTED` / `VALIDATION_ERROR` / `UNSUPPORTED_MEDIA_TYPE`
  - `413 PAYLOAD_TOO_LARGE` (> 2 MB)
  - `429 RATE_LIMIT_EXCEEDED`
  - `502 STT_UNAVAILABLE` / `STT_UPSTREAM_ERROR`

---

## 3. Expo / React Native Integration Example

```ts
const API_BASE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

async function fetchJson<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = 6000, ...init } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body && !(init.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...init.headers,
      },
      signal: controller.signal,
    });

    if (res.status === 304) {
      return null as T;
    }

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message ?? `HTTP ${res.status}`);
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

// 1. Load catalog
const catalog = await fetchJson<{ data: Tyre[]; meta: CatalogMeta }>(
  "/api/tyres?vehicleType=bike,scooty&limit=50",
);

// 2. Load shop config
const shopConfig = await fetchJson<{ data: ShopConfig }>("/api/shop/config");

// 3. Log order before opening WhatsApp (2.5s non-blocking timeout)
const inquiry = await fetchJson<{ data: InquiryResponse }>("/api/inquiries", {
  method: "POST",
  timeoutMs: 2500,
  headers: { "Idempotency-Key": crypto.randomUUID() },
  body: JSON.stringify(orderPayload),
});
```
