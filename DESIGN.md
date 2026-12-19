# Sahara Tyre — Design System (`DESIGN.md`)

## 1. Design Direction

**Aesthetic:** **Premium Minimal Warm Glassmorphism**

Sahara Tyre blends tactile warmth with modern architectural restraint. Inspired by sunlit desert tones and frosted glass, the interface feels calm, trustworthy, and unmistakably high-end—never cluttered, cold, or generic.

### Core Principles
- **Warmth over clinical white:** Use warm alabaster, sand, and stone canvases in light mode, and rich obsidian/espresso tones in dark mode instead of pure `#FFFFFF` or `#000000`.
- **Restrained glassmorphism:** Frosted, translucent glass surfaces elevate floating UI (navigation bars, sheets, hero cards, quick-action pills) while letting warm ambient background gradients breathe through.
- **Radical clarity & whitespace:** Every screen prioritizes one primary action, generous padding, and crisp hierarchy. Remove decorative noise, heavy drop shadows, and redundant borders.
- **Tactile precision:** Smooth spring motion, subtle specular hairline borders, and tabular numbers for tire dimensions, prices, and inventory counts.

---

## 2. Color System

All colors are defined as semantic tokens in `src/theme/colors.ts` and accessed via `useTheme()`. Never hardcode hex values in feature screens.

### Light Mode (Warm Alabaster & Sand)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `background` | `#FAF7F2` | Primary app canvas (warm alabaster) |
| `backgroundSubtle` | `#F3EDE4` | Secondary sections, subtle recessed areas |
| `surface` | `#FFFDF9` | Solid elevated cards & inputs |
| `glassSurface` | `rgba(255, 252, 247, 0.72)` | Translucent warm glass fill (fallback / tint) |
| `glassBorder` | `rgba(255, 255, 255, 0.65)` | Specular hairline highlight on glass edges |
| `border` | `rgba(42, 33, 27, 0.08)` | Subtle hairlines & dividers |
| `text` | `#1C1714` | Primary ink (deep warm charcoal) |
| `textMuted` | `#6E6259` | Secondary labels, captions, metadata |
| `primary` | `#C86D3B` | Brand accent (Sahara terracotta / warm bronze) |
| `primaryPressed` | `#AE5A2D` | Active/pressed accent state |
| `onPrimary` | `#FFFDF9` | Text/icons on primary buttons |
| `accentSoft` | `rgba(200, 109, 59, 0.12)` | Soft tinted badges, selected pills |
| `success` | `#2F7D57` | In-stock, confirmed, positive states |
| `warning` | `#C4842D` | Low-stock, attention states |
| `danger` | `#C94A4A` | Destructive actions, errors |

### Dark Mode (Warm Obsidian & Smoked Glass)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `background` | `#12100E` | Primary dark canvas (warm obsidian) |
| `backgroundSubtle` | `#1A1714` | Secondary dark sections |
| `surface` | `#211D19` | Solid elevated dark cards & inputs |
| `glassSurface` | `rgba(36, 31, 27, 0.68)` | Translucent smoked glass fill |
| `glassBorder` | `rgba(255, 245, 235, 0.12)` | Subtle warm specular edge |
| `border` | `rgba(255, 245, 235, 0.09)` | Hairlines & dividers |
| `text` | `#F5EFE8` | Primary ink (warm ivory) |
| `textMuted` | `#A69B91` | Secondary labels & metadata |
| `primary` | `#E08652` | Warm Sahara amber-terracotta |
| `primaryPressed` | `#CC7442` | Active/pressed accent state |
| `onPrimary` | `#1A1410` | High-contrast ink on primary CTA |
| `accentSoft` | `rgba(224, 134, 82, 0.16)` | Soft tinted pills & highlights |
| `success` | `#4CA97A` | In-stock, confirmed states |
| `warning` | `#E0A44B` | Low-stock, attention states |
| `danger` | `#E56B6B` | Destructive actions, errors |

---

## 3. Glassmorphism & Material Guidelines

This project includes `expo-glass-effect` for native glass rendering.

### Rules of Use
1. **Use glass selectively for hierarchy:**
   - **Good candidates:** Floating tab bar, sticky headers, bottom sheets, quick-filter pills, featured hero/summary cards, floating action bars.
   - **Keep solid:** Dense lists, form inputs, long-form text containers, and secondary settings rows (use `surface` with a subtle `border`).
2. **Never stack glass on glass:** Place glass surfaces over warm ambient backgrounds, subtle radial gradients, or photography—not directly inside another blurred glass card.
3. **Always pair with a specular hairline:** Every glass container uses a `1px` border (`glassBorder`) and a soft, wide, low-opacity shadow (`shadowOpacity: 0.06–0.08` in light mode) to define edges cleanly.
4. **Cross-platform fallback:** Use `GlassView` from `expo-glass-effect` where supported on iOS, with a clean translucent `glassSurface` background + `glassBorder` fallback on Android and Web so every platform looks intentional and refined.
5. **Contrast first:** Text over glass must always meet WCAG AA contrast (at least `4.5:1` for body text, `3:1` for large headings/icons).

---

## 4. Typography

Use the platform native sans-serif (`SF Pro` on iOS, `Roboto` on Android) for crisp legibility and native feel, with tight display tracking and generous line heights.

| Role | Size | Line Height | Weight | Tracking | Usage |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `display` | `32` | `38` | `700` | `-0.6` | Hero headlines, key KPIs |
| `title` | `24` | `30` | `700` | `-0.4` | Screen titles |
| `subtitle` | `18` | `24` | `600` | `-0.2` | Section headers, card titles |
| `body` | `16` | `23` | `400` | `0` | Primary copy, descriptions |
| `bodyMedium` | `16` | `22` | `500` | `0` | Interactive labels, list titles |
| `caption` | `13` | `18` | `400` | `0.1` | Metadata, helper text |
| `overline` | `11` | `14` | `600` | `0.8` | Uppercase section tags, spec labels |

- **Tabular numerals:** Apply `fontVariant: ["tabular-nums"]` to all prices, tire specs (e.g., `205/55 R16`), quantities, and dates so numbers align cleanly.

---

## 5. Spacing, Layout & Radii

Built on a **4pt base grid** (tokens in `src/theme/spacing.ts`):

- **Spacing scale:** `xs: 4`, `sm: 8`, `md: 16`, `lg: 24`, `xl: 32`, `xxl: 48`
- **Screen horizontal padding:** `20px` (or `spacing.lg` = `24px` on larger screens)
- **Section rhythm:** `24px–32px` vertical separation between distinct sections; `12px–16px` between related cards.
- **Border radii:**
  - `sm: 10` — Small badges, compact inputs
  - `md: 16` — Standard cards, buttons, text fields
  - `lg: 24` — Hero glass cards, modals, bottom sheets
  - `full: 9999` — Pills, floating tab bar, chips, icon buttons

---

## 6. Motion & Interaction

Use `react-native-reanimated` for fluid, understated 60/120fps motion:
- **Press feedback:** Scale down subtly to `0.98` with a crisp spring (`damping: 18`, `stiffness: 260`) on cards and primary buttons.
- **Transitions:** Prefer smooth opacity + subtle vertical slide (`8–12px`) over abrupt pops.
- **Restraint:** Motion should clarify spatial relationships and confirm touch—never slow the user down. Respect system reduced-motion preferences.

---

## 7. Core Component Patterns

- **Primary Button:** Pill (`radius.full`) or `radius.md`, solid `primary` fill, `onPrimary` semibold label, minimum `52px` touch height.
- **Glass Button / Pill:** Translucent `glassSurface` with `1px` `glassBorder`, ideal for floating actions, filters, and header icon buttons.
- **Cards:** Generous internal padding (`16px–20px`), `radius.lg` (`24px`) for hero glass cards and `radius.md` (`16px`) for standard solid cards.
- **Inputs:** Solid `surface` fill, `1px` `border`, `radius.md`, `52px` height; focus state transitions border to `primary`.
- **Icons:** Thin-to-medium stroke weight (`1.5–1.75`), using `expo-symbols` (SF Symbols on iOS) with consistent sizing (`20px–24px`).

---

## 8. Implementation Checklist

- Keep all tokens centralized in `src/theme/` (`colors.ts`, `spacing.ts`, `typography.ts`).
- Build reusable glass and UI primitives (`GlassCard`, `Button`, `Screen`, `ThemedText`) in `src/components/ui/`.
- Always test both **Light** and **Dark** appearance modes.
- Verify touch targets are at least `44×44pt` and safe areas are respected via `Screen` / `react-native-safe-area-context`.
