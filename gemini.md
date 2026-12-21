# Gemini Context & System Directives — SaharaTyre Mobile App (Expo)

## Project Overview

**SaharaTyre mobile app** (`saharatyre`, Android package `com.samirshaikhdevsteam.saharatyre`) — an Expo / React Native customer app for the SaharaTyre shop in **Vapi, Gujarat**. Customers browse **bike & scooty** tyre listings (new / used, tubeless / tube, fixed price or "Ask Price"), filter by vehicle type, search, open a detail sheet with specs and a fitting toggle, build a local bag (qty 1–10 per tyre), see a free-fitting perk progress bar (free fitting on **2+ tyres**), enter their Vapi area / address / name / cash-or-UPI preference, and hand the formatted order to the shop via **WhatsApp (`wa.me`)**. The Shop tab shows live Open/Closed status (client-computed from IST hours), hours, address, directions, a Google review link, and a "send a sidewall photo on WhatsApp" helper.

- **This repo contains only the mobile app.** There is no Next.js admin dashboard, database, or backend in this working tree. A companion admin dashboard exists only as a deleted PRD file in git history (see "Current State" below).
- **Guest-first:** no customer accounts, login, JWT, payments, checkout, or order history. The app is a catalog + local bag + WhatsApp lead handoff.
- **Backend is optional:** if `EXPO_PUBLIC_API_URL` is set, the catalog calls the API; otherwise it falls back to AsyncStorage cache and finally to 9 hardcoded seed tyres.

### Stack

- **Expo ~58.1.4**, React Native 0.88.2, React 19.3.0, expo-router ~58.1.1
- react-native-reanimated 4.7.1 + react-native-worklets 0.13.3, expo-image ~58.0.19, expo-haptics ~58.0.8, @react-native-async-storage/async-storage 2.2.0, react-native-gesture-handler ~3.3.0, react-native-safe-area-context ~5.11.1, react-native-screens ~4.31.0
- TypeScript ~6.0.3, ESLint ^9 + eslint-config-expo ~58.0.4
- Installed but **not imported anywhere in `src/`/app.json** (do not assume they are used at runtime): lottie-react-native, expo-symbols, @expo/ui, expo-glass-effect, expo-font, expo-device, expo-constants, expo-web-browser, react-dom. (`react-native-web` is the web platform implementation, not an app import.)
  - Actually used: `expo-linking`, `expo-navigation-bar`, `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`, `expo-image`, `expo-haptics`, AsyncStorage, Reanimated + Worklets, Gesture Handler, Safe Area Context, Screens.
- **Package manager: npm** (`package-lock.json` committed; no `bun.lock` / `pnpm-lock.yaml` / `yarn.lock`). Use `npm` / `npx`, not `bunx`.

### Scripts (`package.json`)

`start` (expo start), `android` / `ios` / `web` (expo start --platform), `lint` (`expo lint`), `typecheck` (`tsc --noEmit`). **No test runner is configured** — verify changes with lint + typecheck.

## Mandatory Pre-Implementation Protocol: ALWAYS Read Project Context First

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING PROJECT CONTEXT
> Before proposing changes, writing code, creating files, or editing files, read all applicable context documents in full.

| Order | Document | Read it for |
| :--- | :--- | :--- |
| 1 | [`AGENTS.md`](./AGENTS.md) | Expo version-awareness rules, commands, routing, EAS, CNG, dependency rules. |
| 2 | [`docs/DESIGN.md`](./docs/DESIGN.md) | "Tactile Clarity" design contract: light/dark tokens, typography, 4pt spacing, radii, touch targets, WCAG AA, mobile patterns, progress-to-perk rules. |
| 3 | [`api-needed.md`](./api-needed.md) | Mobile backend API spec (8 endpoints), data models, conventions, open questions. Untracked in git. |

Notes:

- `docs/DESIGN.md` scope mentions a companion **Next.js Admin Dashboard**, but that app is **not in this repo**. Do not add admin, auth, database, Cloudinary, Neon, Drizzle, Tailwind, or Next.js code here.
- `docs/saharatyre_admin_dashboard_api_prd.md` is **tracked in git (commit 42014db) but deleted from the working tree** (`git status` shows ` D`). It describes the separate admin dashboard; do not depend on it. If you truly need it, `git show HEAD:docs/saharatyre_admin_dashboard_api_prd.md`.
- `AVOID.md` and `AI_RULE.md` do **not** exist in this repo (older versions of this file referenced them).

If documents disagree with the code, **surface the conflict** and resolve it deliberately — never silently pick one.

## Mandatory Pre-Implementation Protocol: ALWAYS Load & Use Agent Skills

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING SKILLS
> Before proposing changes or writing code, load and read the applicable skill file(s) from `.agents/skills/`.

- **Skill paths:** `.agents/skills/<skill-id>/SKILL.md`
- **Shared role agents:** `.opencode/agents/<agent-id>.md` and `.agents/agents/<agent-id>.md` — keep them in sync.
  - Agents (8): `website-coordinator`, `frontend-engineer`, `ui-ux-engineer`, `accessibility-engineer`, `seo-engineer`, `ai-engineer`, `performance-engineer`, `security-engineer`.
- Relevant skills here: `frontend-engineer`, `ui-ux-engineer`, `accessibility-engineer`, `accessible-animation`, `animate`, `performance-engineer`, `ux-pattern-researcher`, `conversion-psychology-win-feel`, `compact-card-design`, `ai-output-judgement`, `code-review-graph`, `dependency-security`, `security-engineer`. List `.agents/skills/` for the full set.

## Core Rules

1. **Context docs first:** read `AGENTS.md`, `docs/DESIGN.md`, and `api-needed.md` before proposing changes or writing code.
2. **Skills first:** load the relevant `.agents/skills/<id>/SKILL.md` files before proposing changes or writing code.
3. **Right package manager:** use **npm** (`npm run lint` runs Expo's ESLint flat config; `npm run format` is **not** defined — use `npx expo lint --fix` or `npx biome` only if the project actually adopts it).
4. **No secret exposure:** never expose, log, or commit secrets or credentials. **`EXPO_PUBLIC_*` values are inlined into the client bundle and are public by definition** — never put API keys, admin tokens, or DB credentials there. Server secrets belong only in a backend's environment.
5. **Respect MVP scope:** do not add out-of-scope features (online checkout/payments, customer accounts, order history, multi-city zones, WhatsApp Business Cloud API, admin dashboard).
6. **No server-side auth / validation work in this repo:** there is no backend. If the app needs validation, do it client-side and keep it defensive (the app already sanitizes API payloads in `src/services/tyreApi.ts`).
7. **Cloudinary / Neon / Drizzle / Next.js do not apply:** images are optional remote URLs (`imageUrl`) or a tread-emblem fallback; there is no upload or DB layer in this repo.
8. **Design System Fidelity:** mirror the semantic tokens in `src/theme/colors.ts` and `src/theme/{spacing,typography,motion}.ts`. The app is **light-only** (`useTheme` always returns `colors.light`); do not introduce dark mode unless explicitly asked. Use `tabular-nums` on every price / tyre size / quantity. Keep WCAG AA+ contrast.
9. **Explain your work:** state what changed and why, citing the context documents and skills applied.

## Expo Has Changed — Do Not Trust Your Training Data

Expo ships breaking changes every SDK release. Before writing code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json` (currently **58**).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v58.0.0/`
3. For anything else, fetch `https://docs.expo.dev/llms.txt` and follow the specific page. Never answer from memory.

## Commands

`package-lock.json` exists and there is no lockfile for bun/pnpm/yarn, so use npm/npx:

```bash
npm install                 # install deps (do not use bun add / yarn add)
npx expo start              # start the dev server
npx expo start --android    # or --ios / --web
npm run lint                # expo lint
npm run typecheck           # tsc --noEmit
npx expo lint --fix         # auto-fix lint issues
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done. There is no test command; if you add logic that warrants tests, say so and ask how the project wants tests added (none exist today).

## Navigation & Routing

Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a route; `_layout.tsx` files define navigators. Keep non-route code (screens, components, hooks, utils) outside `src/app/`.

Current routes:

| Route | File | Screen |
| :--- | :--- | :--- |
| `/(tabs)` | `src/app/(tabs)/_layout.tsx` | Custom `Tabs` + `SaharaTabBar`, wrapped in `ScrollTabBarProvider` |
| `/(tabs)/` | `src/app/(tabs)/index.tsx` | `CatalogScreen` |
| `/(tabs)/bag` | `src/app/(tabs)/bag.tsx` | `InquiryScreen` (tab mode) |
| `/(tabs)/shop` | `src/app/(tabs)/shop.tsx` | `ShopScreen` |
| `/+not-found` | `src/app/+not-found.tsx` | Fallback link home |
| root | `src/app/_layout.tsx` | `Stack`, splash hide after `InquiryProvider` hydration (1.2s fallback), `SafeAreaProvider`, `GestureHandlerRootView`, light status/nav bar |

Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`. Docs: https://docs.expo.dev/router/introduction.md

`src/features/home/screens/HomeScreen.tsx` is an unrouted stub — do not build features assuming it is mounted.

## Building with EAS

Use EAS to build, sign, and submit in the cloud (`eas build`, `eas submit`) and OTA updates (`eas update`) — no local Xcode/Android Studio required. Run as `npx eas-cli@latest <command>` (or `bunx eas-cli` only in a Bun project; this repo is npm).

`eas.json`: `development` (development client, internal), `preview` (internal, Android APK), `production` (`autoIncrement: true`), `appVersionSource: remote`. `app.json` has EAS projectId and owner `samir-shaikh-devs-team`.

Docs: https://docs.expo.dev/eas/index.md

## Rules

- **Continuous Native Generation (CNG):** there is no `ios/` or `android/` directory, and `.gitignore` ignores them. Never create or edit them by hand — configure native behavior in `app.json` and config plugins. Run `npx expo run:ios|android` or `eas build` to generate when needed.
- **Expo Go vs dev build:** Expo Go only includes bundled native modules. Reanimated 4 requires a development build (new architecture); other added native libs may need `npx expo run:ios|android` or `eas build --profile development` depending on whether they ship in Expo Go.
- **Prefer recommended Expo modules** over third-party libraries; check available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- **Experiments are on:** `typedRoutes` and `reactCompiler` in `app.json`. Keep route types and compiler-friendly patterns in mind (no ad-hoc mutable shared state outside Reanimated).
- **Reduced motion:** always respect OS Reduce Motion via `useMotionEnabled()`; skip springs/staggers/slides and use short opacity fades or no animation.
- **No fake scarcity:** progress bars/perks must reflect real shop rules (`FREE_FITTING_TYRE_THRESHOLD`), never invented countdowns or limited stock claims.

## Architecture

```
src/
  app/                 # Expo Router routes (screens are thin wrappers)
  screens/             # CatalogScreen, InquiryScreen, ShopScreen (feature UI shells)
  features/
    catalog/           # CatalogHeader, FloatingBagBar, TyreCard, TyreCardSkeleton, VehicleFilterBar
    inquiry/           # InquiryItemRow, OrderDetailsSheet, PerkProgressBar, VapiAreaChips
    home/              # unrouted stub (HomeScreen)
  components/
    ui/                # AppIcon, BrandHeader, PressableScale, PrimaryButton, Screen,
                       # SegmentedToggle, StatusPill, AppErrorBoundary
    TyreDetailSheet.tsx
    navigation/SaharaTabBar.tsx
  store/               # InquiryContext (bag + customer details + persistence), ScrollTabBarContext
  services/            # api/client (fetch wrapper), tyreApi (fetch/cache/persist helpers)
  theme/               # colors, motion, spacing, typography
  types/tyre.ts        # Tyre, InquiryItem, CustomerOrderDetails, enums
  constants/shop.ts    # SHOP_CONFIG, VAPI_AREAS, fitting fee, free-fitting threshold, payment note
  data/seedTyres.ts    # 9 fallback tyres
  config/env.ts        # EXPO_PUBLIC_* reads (all public)
  hooks/               # useTheme (light-only), useTyres (fetch + AppState refresh), useMotionEnabled
  utils/               # whatsapp / whatsappFormat (totals + message builders), navigation (safeGoBack), haptics
```

### Data flow

- `useTyres()` → `fetchTyres()` in `src/services/tyreApi.ts`.
  - If `EXPO_PUBLIC_API_URL` is set: `GET /api/tyres?vehicleType=bike,scooty` with a 6s `AbortController`; accepts a raw array or `{ data }` / `{ tyres }`; sanitizes each item; writes `saharatyre:v1:tyres_cache`.
  - Else / on failure: read cache; if empty, use `SEED_TYRES` and write the cache.
  - `useTyres` also refreshes silently on AppState background→active and exposes `refresh()` for pull-to-refresh.
- Catalog search/filter is **client-side** over the loaded list (`CatalogScreen`): query matches size, brand, model, popularFitment, condition, tubeless/tube; vehicle filter bike/scooty; last filter persisted in `saharatyre:v1:last_pick_filter` and re-applied on open ("Last Vehicle Memory").
- Bag state lives in `InquiryContext` and persists to `saharatyre:v1:inquiry_state` (items + area) and `saharatyre:v1:customer_details` (area, address, name, paymentMethod). Quantities clamp 1–10; adding a tyre without a fixed price is ignored; `setTyreQuantity(0)` removes the line.
- Totals come from `calculateInquiryTotals()` (`src/utils/whatsappFormat.ts`): `totalTyres`, `pricedSubtotal`, `mrpTotal`, `fittingTotal`, `estimatedTotal`, `totalSavings`, `hasQuoteOnlyItems`, `qualifiesForFreeFitting`. Fitting is waived when `totalTyres >= FREE_FITTING_TYRE_THRESHOLD` (2); per-tyre `includeFitting` uses `tyre.fittingFee ?? DEFAULT_FITTING_FEE_INR` (100) otherwise.
- Ordering: user taps the docked WhatsApp CTA → `OrderDetailsSheet` (area chips, address ≥ 10 chars, name, payment) → on confirm, a brief "Opening WhatsApp…" state → `openWhatsAppInquiry()` builds the message with `buildWhatsAppUrl()` and opens `https://wa.me/<digits>?text=...`. There is **no backend lead logging**; if WhatsApp fails to open, show an error with the shop phone.
- Quote-only tyres (price null/0) use `openAskPriceWhatsApp()` with a "what is the price of …?" message.

### Domain model (`src/types/tyre.ts`)

- `VehicleType = "bike" | "scooty"`; `VehicleFilter = "all" | VehicleType`
- `TyreCondition = "new" | "used"`; `TyrePosition = "front" | "rear" | "front_rear"`
- `VapiArea = "Chala" | "GIDC" | "Gunjan" | "NH-48" | "Other"`; `PaymentMethod = "cash" | "upi"`
- `Tyre`: id, brand, model, size, vehicleType, position, tubeless, condition, `price: number | null` (null/0 = "Ask Price"), optional `mrp`, `offerText`, `inStock`, optional `imageUrl`, `popularFitment`, optional `fittingFee`, optional `specs` (`dotCode`, `cpkmEstimate`, `loadSpeedIndex`, `warranty`, `rimDiameterInch`)
- `InquiryItem`: tyre + quantity + `includeFitting`
- `CustomerOrderDetails`: area, address, name, paymentMethod

### Shop constants (`src/constants/shop.ts`)

`SHOP_CONFIG` (name, city, WhatsApp digits default `918320927182`, phone `+918320927182`, display `+91 83209 27182`, address in GIDC Vapi, hours Mon–Sat 7:30–21:00 / Sun 7:30–18:00, map/review URLs) — overridable at build time via `EXPO_PUBLIC_SHOP_*`. `getShopOpenStatus()` computes Open/Closed client-side using `Asia/Kolkata` (with a UTC+05:30 fallback). `VAPI_AREAS`, `DEFAULT_FITTING_FEE_INR = 100`, `FREE_FITTING_TYRE_THRESHOLD = 2` (null/≤0 hides the perk bar), `BAG_PAYMENT_NOTE = "No online payment. Pay at our Vapi shop or on delivery."`

### Design system (`docs/DESIGN.md`, `src/theme`)

"Tactile Clarity": warm alabaster canvas (`#FAF7F2`), ivory surfaces, terracotta primary (`#C86D3B`), WhatsApp green, success/warning/danger tokens. 4pt spacing (`4/8/16/24/32/48`), radii (`10/16/24/full`), screen padding 16/20, touch targets 48 min / 56 primary CTA, tabular numerals, native sans (SF Pro/Roboto). Motion tokens live in `src/theme/motion.ts` (durations 120–950ms, press spring, scale 0.98) with light/success haptics; skip all of it when Reduce Motion is on. Icons come from `AppIcon` (`@expo/vector-icons` MaterialCommunityIcons). No glass stacking; solid surfaces for lists/cards.

### Current State / Gotchas

- **No test runner**; verify with `npm run lint` + `npm run typecheck`.
- **No backend wired by default** — without `EXPO_PUBLIC_API_URL` the app runs on 9 seed tyres. `api-needed.md` lists 8 endpoints the app would need (list tyres, single tyre, validate bag, shop config, shop status, create inquiry, quote log, voice search) plus open questions; it is untracked.
- **`HomeScreen` is an unrouted stub.** Voice search is a "coming soon" notice, not implemented.
- **Unused installed libraries:** lottie-react-native, expo-symbols, @expo/ui, expo-glass-effect — don't rely on them without checking imports.
- **Theme is light-only:** `src/theme/colors.ts` defines dark tokens but `useTheme()` always returns `colors.light`; `app.json` sets `userInterfaceStyle: "light"`.
- **`docs/saharatyre_admin_dashboard_api_prd.md` is deleted in the working tree** (still in git history) and is not part of this app. `api-needed.md` is the relevant backend spec.
- **No CI workflows** are configured in `.github/workflows`.
- `README.md` is still the default create-expo-app template; treat `AGENTS.md` and this file as the authoritative project guidance.

## Explain Your Work

Clearly state what changed and why, citing `AGENTS.md`, `docs/DESIGN.md`, `api-needed.md`, and the skills you applied. Call out any conflict between docs and code, and any scope you intentionally did not add.