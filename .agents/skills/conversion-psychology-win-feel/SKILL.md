---
name: conversion-psychology-win-feel
description: >-
  Use when designing, auditing, or rewriting website pages, landing flows,
  offer grids, or pricing pages to maximize visitor confidence, trust, clarity,
  and rewarding "win-feel" micro-interactions. Generic and customizable for any
  website (SaaS, marketplace, e-commerce, services, or consumer product).
---

# Conversion Psychology & "Win-Feel" Design Skill

Combine **evidence-led conversion psychology** (reducing uncertainty and building trust before asking for action) with **rewarding "win-feel" interactions** (making key choices feel clear, responsive, and satisfying without dark patterns).

---

## 1. Context Intake (Customize for Any Website)

Before designing or writing copy, fill in these 5 inputs from the project's docs, codebase, or user prompt (see [customization-template.md](./references/customization-template.md)):

1. **Product & Audience Segments:** Who visits (buyers, sellers/merchants, evaluators, teams) and what each segment cares about most.
2. **Evidence & Guardrails:** What is genuinely built and verifiable today vs. what is unconfirmed or out of scope. *Never invent metrics, logos, testimonials, or capabilities.*
3. **Conversion Motion:** Primary and secondary actions (e.g., `Start free trial`, `Contact sales`, `Download app`, `Claim deal`, `Book demo`).
4. **Visual & Token System:** Existing brand colors, typography, spacing, radii, and component primitives in the repo.
5. **Tech Stack:** Framework, styling, and motion libraries (e.g., Next.js, React, Tailwind CSS, Motion/Framer Motion).

---

## 2. Conversion Psychology & Trust Strategy

**Core Principle:** *Do not just list features. Make visitors feel confident taking the next step.*

### 2.1 Visitor-Centred Framing
- Organize pages around **visitor questions and tasks**, not internal org charts or feature checklists.
- Translate feature-centred headings into outcome-centred ones:
  - *"Our Pricing"* → *"Choose a plan that fits your team"*
  - *"Our AI Tool"* → *"Turn a photo into a live listing in minutes"*
- Keep copy concise, scannable, and plain-spoken. Avoid generic claims (*"world-class"*, *"#1 platform"*, *"unmatched"*).

### 2.2 Demonstrate Judgement & Honesty
- **Explain how it works:** Show the real logic (how items are sorted, how billing works, what happens after clicking CTA).
- **State trade-offs transparently:** Be upfront about what is *not* included, caps, offline steps, or prerequisites. Honesty builds more trust than hype.
- **Show predictable next steps:** Give visitors a clear 3–4 step "what happens after you click" flow so there is zero ambiguity.

### 2.3 Trust Hierarchy (Prioritize in Order)
1. **Direct evidence:** Real product behavior, genuine screenshots, accurate descriptions.
2. **Verifiable proof:** Transparent pricing, clear terms/guarantees, real policies, working links.
3. **Clear explanations:** How onboarding, billing, delivery, or approval works.
4. **Professional craft:** Consistent design tokens, accessible controls, fast load, zero layout shift.
5. **Short marketing claims:** Only when backed by the evidence above.

### 2.4 Cognitive Load & Progressive Disclosure
- One main message per section; descriptive headings (never vague labels like *"Features"* or *"Benefits"* alone).
- Show the essentials first (value prop + primary CTA + key trust signal); tuck deep details into tabs, accordions, or comparison tables.
- **7-Question Section Gate:** Before keeping any section, verify it passes: *Relevance, Clarity, Evidence, Trust, Differentiation, Usability, Conversion.*

---

## 3. "Win-Feel" Pricing, Visuals & Micro-Interactions

### 3.1 Pricing & Offer Structure
- **Sweet spot:** 3–4 tiers with descriptive names (e.g., Starter, Growth, Enterprise).
- **Single spotlight:** Highlight **one** recommended plan using a badge, border, or subtle elevation.
- **Billing toggle:** Place a Monthly / Annual toggle at the top updating all tiers at once; default to Annual and show explicit savings (e.g., `Save 20%`).
- **Honest anchoring:** Let the higher tier frame the mid-tier's value naturally—never use fake or deceptive decoy plans.
- **Matched CTAs:** Align button copy to the buying motion (`Start free trial` for self-serve, `Contact sales` for enterprise, `Claim deal` for offers).
- **Supporting proof below:** Follow the tier cards with a concise feature comparison table, verified trust signals, and an FAQ accordion.

### 3.2 Visual Hierarchy & Mobile-First Layout
- **Hierarchy inside cards:** Hook first (price, discount badge, or core outcome) → Plan/Item name → Key benefits → Primary CTA.
- **Mobile-first stacking:** Stack tiers cleanly on mobile with the **recommended plan first**; keep primary filters and CTAs thumb-reachable without covering content.
- **Authentic imagery:** Lead offer/product cards with real photography; where missing, use intentional category-based placeholders instead of blank boxes.
- **Graceful states:** Design loading skeletons, empty states with clear recovery actions, and inline error states.

### 3.3 Rewarding "Win-Feel" Interactions
- **Price & savings feedback:** Animate price numerals smoothly when toggling billing periods, and pop a live savings indicator (`You save ₹X / $X per year`).
- **Tactile controls:** Add subtle hover lift, border/shadow response, and tap press (`active:scale-[0.98]`) on cards and buttons.
- **Confirmation cues:** Animate check-marks when features expand or a plan/filter is selected.
- **Meaningful celebration only:** Reserve a brief celebratory moment (e.g., subtle confetti) strictly for high-intent milestones (selecting a plan, starting checkout, completing signup).
- **Timing budget:** Keep micro-interactions `≤ 400 ms` and celebratory moments `≤ 800 ms`.

---

## 4. Non-Negotiable Constraints

- **No dark patterns:** No fake countdowns, invented scarcity, pre-checked add-ons, or hidden fees.
- **Accessible & reduced-motion safe:**
  - Respect `prefers-reduced-motion: reduce` (disable/shorten non-essential motion).
  - Animate only `transform` and `opacity` to keep 60fps and avoid layout thrashing.
  - Ensure WCAG AA contrast, visible focus rings (`focus-visible:ring-2`), keyboard navigation, and proper ARIA labels.
- **Verify before shipping:** Test responsive breakpoints (mobile, tablet, desktop) and run the project's linter and production build.
