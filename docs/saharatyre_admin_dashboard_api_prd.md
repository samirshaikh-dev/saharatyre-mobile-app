# Product Requirements Document (PRD): SaharaTyre Admin Dashboard & API

**Project:** SaharaTyre — Local Tyre Catalog & Inquiry Platform (Vapi)  
**Component:** Next.js Admin Dashboard & Backend API  
**Version:** 1.0 (MVP)  
**Date:** December 20, 2026  

---

## 1. Overview & Purpose

The **SaharaTyre Admin Dashboard & API** is a lightweight web application built with **Next.js (App Router)** that serves two purposes:
1. Provides a secure, easy-to-use `/admin` web interface for the shop owner to add, edit, price, toggle stock, upload images for, and delete tyre listings/offers.
2. Exposes fast, read-only JSON API endpoints consumed by the SaharaTyre React Native (Expo) mobile app.

No payment processing, customer user accounts, maps, delivery zones, or WhatsApp Business Cloud API integration are included in this MVP.

---

## 2. Goals & Non-Goals

### Goals
- Allow non-technical shop staff to update tyre prices, offers, and photos in under 30 seconds.
- Serve up-to-date catalog data to the Expo mobile app with minimal latency.
- Store tyre photos cleanly in object storage (not base64 in the database).
- Keep infrastructure simple, low-cost, and easy to maintain in a single repository.

### Non-Goals (Out of Scope for v1)
- Online checkout, payment gateways, or GST invoicing.
- Customer authentication or order management inside the admin panel (inquiries arrive directly on WhatsApp via `wa.me`).
- Multi-branch or multi-city zone management (Vapi shop only).
- Automated WhatsApp Business API messaging or webhooks.

---

## 3. Target User

- **Shop Owner / Staff (SaharaTyre, Vapi):** Uses the dashboard from a desktop browser or phone browser to keep tyre listings, pricing, and offers accurate.

---

## 4. Technical Architecture

| Layer | Choice | Notes |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router, TypeScript) | Single repo for UI + Route Handlers |
| **Database** | PostgreSQL (Supabase or Neon) | Paired with Drizzle ORM or Prisma |
| **Image Storage** | Supabase Storage / Cloudflare R2 / S3 | Public bucket URL saved in `imageUrl` |
| **Validation** | Zod | Strict validation on API inputs |
| **Auth** | Session cookie (or Auth.js / Supabase Auth) | Protects `/admin` and write endpoints |
| **Hosting** | Commercial-compliant Node/container host or Vercel Pro | Note: verify commercial terms before deploying |

---

## 5. Data Model (`tyres` Table)

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID / String (PK) | Yes | Unique identifier |
| `name` | String | Yes | Tyre brand & model (e.g., `"MRF Zapper"`) |
| `vehicleType` | Enum (`bike`, `car`, `suv`, `commercial`) | Yes | Category for filtering |
| `size` | String | Yes | Tyre size (e.g., `"175/65 R14"`) |
| `condition` | Enum (`new`, `used`) | Yes | Default: `"new"` |
| `price` | Integer | Yes | Price in INR (`₹`) |
| `offerText` | String (nullable) | No | Short badge (e.g., `"Free fitting in Vapi"`) |
| `imageUrl` | String (URL) | Yes | Public URL of uploaded tyre image |
| `inStock` | Boolean | Yes | Default: `true` |
| `createdAt` | Timestamp | Yes | Auto-set on creation |
| `updatedAt` | Timestamp | Yes | Auto-updated on edit |

---

## 6. Functional Requirements

### 6.1 Authentication
- `GET /login` page for admin sign-in (email + password or single-owner credentials from env/auth provider).
- All `/admin/*` pages and `POST`/`PATCH`/`DELETE` API routes must verify an authenticated session on the server.
- Unauthenticated requests to write routes return `401 Unauthorized`.

### 6.2 Admin Dashboard (`/admin`)
- **Tyre List Table:**
  - Displays thumbnail, name, size, vehicle type, condition, price (`₹`), offer badge, stock status toggle, and edit/delete actions.
  - Search input (by name or size) and filter chips (`All`, `Bike`, `Car`, `SUV`, `Commercial`, `In Stock`).
- **Quick Price & Stock Edit:**
  - Inline toggle for `inStock` status so sold-out tyres are hidden or marked immediately.
  - Quick edit form for updating price and `offerText`.
- **Add / Edit Tyre Form (`/admin/new`, `/admin/[id]`):**
  - Image upload picker with preview (JPEG/PNG/WebP, max 5 MB).
  - Form validation showing clear inline errors before submission.
- **Delete Action:**
  - Confirmation modal before deleting a tyre record.

### 6.3 Backend API Endpoints

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/tyres` | Public | Fetch tyre list for Expo app. Supports `?vehicleType=`, `?q=`, `?inStockOnly=true` |
| `GET` | `/api/tyres/[id]` | Public | Fetch single tyre detail |
| `POST` | `/api/tyres` | Admin | Create a new tyre listing (Zod validated) |
| `PATCH` | `/api/tyres/[id]` | Admin | Update price, stock, image URL, offer, or details |
| `DELETE` | `/api/tyres/[id]` | Admin | Delete a tyre listing |
| `POST` | `/api/upload` | Admin | Upload tyre image to object storage and return `{ imageUrl }` |

---

## 7. Non-Functional Requirements

- **Security:** Never expose database credentials, storage service keys, or admin tokens to the client bundle or Expo app.
- **Performance:** `GET /api/tyres` should respond in `< 300ms` under normal local traffic. Add brief HTTP caching headers (or short TTL) while keeping price updates visible quickly.
- **Reliability:** Validate uploaded file types and sizes server-side. Return consistent JSON error shapes (`{ error: string }`).
- **Responsive UI:** Admin dashboard should remain usable on both desktop and mobile browsers so the shop owner can update prices from the counter.

---

## 8. Acceptance Criteria (MVP Done)

1. Admin can log in to `/admin` and cannot access write endpoints while logged out.
2. Admin can upload a tyre photo, create a listing, edit its price/offer, toggle `inStock`, and delete it.
3. Calling `GET /api/tyres` returns clean JSON matching the data model, reflecting admin changes immediately.
4. No base64 image data is stored in PostgreSQL.