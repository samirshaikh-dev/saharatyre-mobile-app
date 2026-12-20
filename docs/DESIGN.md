# Sahara Tyre — Design System (`DESIGN.md` v2.0)

**Scope:** Expo Mobile App (Customer Catalog & WhatsApp Inquiry) + Next.js Admin Dashboard  
**Target Context:** Local Vapi Market (Chala, GIDC, Gunjan, NH-48) — Designed for **instant visual comprehension**, **bright sunlight legibility**, and **low-to-no formal literacy usability**.

---

## 1. Design Direction

**Aesthetic:** **Warm High-Contrast Utility ("Tactile Clarity")**

Sahara Tyre keeps the sunlit warmth and terracotta brand identity of v1, but replaces decorative glassmorphism on dense lists with **crisp, solid, high-contrast surfaces**. Every screen is built so a customer can understand what they are looking at—and take action—in under 2 seconds using **pictures, bold numbers, and one-tap controls**.

### Core Principles
- **Pictures & numbers before words:** Big vehicle icons (Bike, Auto/3W, Car, SUV/Pickup, Truck), clear real tyre photos, and oversized INR prices lead every interaction.
- **Warmth with daylight contrast:** Use warm alabaster (`#FAF7F2`) and crisp ivory cards (`#FFFFFF` / `#FFFDF9`) in light mode, and rich warm obsidian (`#12100E`) in dark mode—always meeting **WCAG AA+ contrast** (`>= 4.5:1` for text, `>= 3:1` for icons/badges).
- **Solid lists, selective glass:** Dense tyre grids, price tags, and admin tables use solid elevated surfaces. Reserve subtle translucent/frosted effects strictly for floating inquiry bars or modal overlays with a high-opacity scrim (`>= 0.90`).
- **One primary action per card:** Each catalog card shows **Photo → Size & Price → `+ Add`**. Secondary details live behind a single tap.
- **Ethical momentum (Rewarding UX):** Subtle haptics, instant savings counters, and progress-to-perk bars make building a tyre inquiry feel satisfying—never fake scarcity or dark patterns.

---

## 2. Color System

All colors live as semantic tokens in `src/theme/colors.ts` (and mirrored as CSS custom properties in Next.js `globals.css`). Never hardcode hex values inside screens.

### Light Mode (Warm Alabaster & Daylight Ink)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `background` | `#FAF7F2` | Primary app canvas (warm alabaster) |
| `backgroundSubtle` | `#F1EAE0` | Filter strips, recessed sections, admin sidebar |
| `surface` | `#FFFDF9` | Solid elevated tyre cards, inputs, admin tables |
| `surfaceScrim` | `rgba(255, 253, 249, 0.92)` | Floating bottom inquiry bar / sticky header |
| `border` | `rgba(42, 33, 27, 0.12)` | Crisp card outlines & table dividers |
| `text` | `#1C1714` | Primary ink (deep warm charcoal) |
| `textMuted` | `#5E534B` | Secondary specs, helper labels (darkened for sunlight) |
| `primary` | `#C86D3B` | Brand accent (Sahara terracotta) |
| `primaryPressed` | `#A95426` | Active/pressed accent state |
| `onPrimary` | `#FFFDF9` | Text/icons on primary buttons |
| `accentSoft` | `rgba(200, 109, 59, 0.14)` | Selected vehicle chip, offer highlight background |
| `whatsapp` | `#1F8A4C` | Dedicated **Send on WhatsApp** CTA button |
| `whatsappPressed` | `#176E3B` | Pressed state for WhatsApp CTA |
| `onWhatsapp` | `#FFFFFF` | Text/icon on WhatsApp CTA |
| `success` | `#227049` | `In Stock` / ready at Vapi shop badge |
| `warning` | `#B8731E` | `Offer` / `Save ₹` / `Low Stock` badge |
| `danger` | `#B83B3B` | Errors, destructive delete actions (Admin) |
| `outOfStock` | `#8C8279` | Muted overlay/label for unavailable tyres |

### Dark Mode (Warm Obsidian)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `background` | `#12100E` | Primary dark canvas |
| `backgroundSubtle` | `#1A1714` | Recessed areas & filter strips |
| `surface` | `#211D19` | Solid tyre cards & inputs |
| `surfaceScrim` | `rgba(26, 23, 20, 0.92)` | Floating bottom inquiry bar / sticky header |
| `border` | `rgba(255, 245, 235, 0.12)` | Subtle warm dividers |
| `text` | `#F5EFE8` | Primary ink (warm ivory) |
| `textMuted` | `#B0A49A` | Secondary metadata |
| `primary` | `#E08652` | Sahara amber-terracotta |
| `primaryPressed` | `#CC7442` | Pressed state |
| `onPrimary` | `#1A1410` | High-contrast ink on primary CTA |
| `accentSoft` | `rgba(224, 134, 82, 0.18)` | Selected pills & soft offer tint |
| `whatsapp` | `#25A35A` | Dedicated **Send on WhatsApp** CTA |
| `whatsappPressed` | `#1D8549` | Pressed state |
| `onWhatsapp` | `#FFFFFF` | Text/icon on WhatsApp CTA |
| `success` | `#4CA97A` | `In Stock` state |
| `warning` | `#E0A44B` | `Offer` / `Low Stock` state |
| `danger` | `#E56B6B` | Errors, destructive actions |
| `outOfStock` | `#7A7068` | Unavailable state |

---

## 3. Typography & Numeric Hierarchy

Use native sans-serif (`SF Pro` on iOS, `Roboto` on Android) for fast rendering and familiarity, paired with **tabular numerals** (`fontVariant: ["tabular-nums"]`) on every price, tyre size, and quantity.

| Role | Size | Line Height | Weight | Tracking | Usage |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `priceHero` | `26` | `30` | `800` | `-0.5` | Card & bag INR prices (`₹3,450`) |
| `display` | `30` | `36` | `700` | `-0.6` | Screen titles, WhatsApp total |
| `title` | `22` | `28` | `700` | `-0.3` | Section headers, modal titles |
| `specPill` | `15` | `20` | `700` | `0.2` | Tyre sizes (`175/65 R14`) |
| `bodyMedium` | `16` | `22` | `600` | `0` | Tyre names, button labels |
| `body` | `15` | `21` | `400` | `0` | Short descriptions, Vapi notes |
| `caption` | `13` | `18` | `500` | `0.1` | Badges, stock pills, helper text |

---

## 4. Layout, Spacing & Media Rules

Built on a **4pt base grid** (`src/theme/spacing.ts`):
- **Spacing scale:** `xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, `xxl: 48`
- **Screen horizontal padding:** `16px` (compact phones) / `20px` (standard phones)
- **Border radii:**
  - `sm: 10` — Stock badges, size pills, offer tags
  - `md: 16` — Tyre cards, inputs, standard buttons
  - `lg: 24` — Bottom sheets, hero offer cards, modals
  - `full: 9999` — Vehicle icon tiles, `+ Add` pills, floating bar CTAs
- **Minimum touch target:** **`48×48pt`** for icon buttons; **`56px`** height for primary CTAs (`+ Add`, **Send on WhatsApp**).
- **Consistent Tyre Image Ratio:** Every tyre photo container uses **`1:1` (square)** or **`4:3`** with `resizeMode: "cover"` (mobile) / `object-cover` (admin) on a neutral warm backdrop so tread patterns are easy to compare and grids never jump.

---

## 5. Low-Literacy Usability Patterns (Mobile App)

1. **Icon-First Vehicle Picker:** Large horizontal tiles with recognizable silhouettes (`Bike`, `Auto/3W`, `Car`, `SUV`, `Truck`) above minimal 1-word labels.
2. **Color-Coded Status Pills:**
   - **Green (`success`):** Ready at Vapi Shop
   - **Amber/Terracotta (`warning`):** Offer / Discount (e.g., `Save ₹400`)
   - **Muted Gray (`outOfStock`):** Out of Stock (tap disabled, clear visual dimming)
3. **One-Tap Vapi Area Chips:** On the inquiry bag screen, offer big tappable chips (`Chala`, `GIDC`, `Gunjan`, `NH-48`, `Other`) so customers don't have to type an address.
4. **Voice Search Slot (Optional Enhancement):** Include a clear microphone icon in the search bar for quick spoken tyre size or brand lookup (Gujarati / Hindi / English).

---

## 6. Ethical "Dopamine Hit" Micro-Interactions

Use `react-native-reanimated` and `expo-haptics` for tactile, rewarding feedback without dark patterns:
- **Instant `+ Add` Pop & Haptic:** Pressing `+ Add` triggers a subtle light haptic tick, scales the button (`0.96 → 1.0`), and immediately increments the floating inquiry bag badge.
- **Live Savings Banner:** When items have offers, show a clear running total in the bottom bar (e.g., `2 tyres · Save ₹600`).
- **Progress-to-Perk Bar:** Show a simple visual progress bar **only for real shop offers** (e.g., *"2/4 tyres for Free Fitting in Vapi"*). Never use fake countdowns or fake scarcity.
- **WhatsApp Handoff Confirmation:** Show a brief green checkmark pulse right before opening `wa.me` so the customer feels confident their inquiry is ready to send.
- **Last Vehicle Memory:** Save the user's last selected vehicle icon in `AsyncStorage` so reopening the app lands straight on relevant tyres.
- **Reduced Motion:** Always respect the OS reduced-motion setting.

---

## 7. Cross-Platform Icon & Material Rules

- **No blur stacking:** Never stack `expo-glass-effect` blurred views on top of other blurred views. On Android and older devices, default to solid `surface` or `surfaceScrim` so scrolling stays at a smooth 60fps.
- **Icons:** Use `expo-symbols` (SF Symbols) on iOS and `@expo/vector-icons` (`MaterialCommunityIcons` / `Ionicons`) as the consistent fallback on Android & Web—never rely on iOS-only symbols alone.

---

## 8. Next.js Admin Dashboard Rules (Counter-Friendly UI)

The Next.js `/admin` dashboard shares the exact color tokens above via CSS variables, optimized for fast price updates on desktop or mobile browsers:
- **High-density solid layout:** No glassmorphism on admin tables; use `surface` rows with `border` hairlines and clear keyboard focus rings (`primary`).
- **Inline Stock Toggle:** Prominent green/gray switch per row so sold-out tyres are updated in one tap.
- **Thumbnail Crop Preview:** Admin image uploader previews the `1:1` / `4:3` crop before saving so photos look clean in the Expo app.
- **Tabular Prices:** All INR price inputs and table columns use `tabular-nums` for fast scanning.

---

## 9. Implementation Checklist

- [ ] Mirror tokens in `src/theme/colors.ts` (Expo) and `app/globals.css` (Next.js).
- [ ] Build core primitives: `Button` (`56px` CTA), `TyreCard` (solid, `priceHero`), `VehicleChip`, `FloatingBagBar`, `StatusPill`.
- [ ] Test both **Light** and **Dark** modes, plus readability under bright outdoor screen brightness.
- [ ] Verify WhatsApp CTA (`whatsapp` token) is visually distinct from `In Stock` (`success`) and brand accents (`primary`).
- [ ] Keep all primary actions reachable with one thumb inside safe areas.