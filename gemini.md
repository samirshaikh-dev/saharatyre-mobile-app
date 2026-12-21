# Gemini Context & System Directives — SaharaTyre Admin Dashboard

## Project Overview
**SaharaTyre Admin Dashboard & API** (`saharatyre-admin-dashboard`) — Next.js App Router web application for the SaharaTyre shop in Vapi. It provides:
1. A secure, counter-friendly `/admin` dashboard for shop staff to manage tyre listings, prices, offers, stock status, and photos.
2. Fast, read-only public JSON API endpoints (`/api/tyres`, `/api/tyres/[id]`) consumed by the SaharaTyre Expo mobile app, plus authenticated admin write endpoints (`POST`/`PATCH`/`DELETE` `/api/tyres`, `POST /api/upload`).

- **Stack:** Next.js 16.5.3 (App Router, `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`), React 19.3.1, Tailwind CSS v4 (`@tailwindcss/turbopack`), Biome 2.4.2
- **Package Manager & Scripts:** `npm` (`npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm run format`)
- **App Router Code:** `src/app/`

## Mandatory Pre-Implementation Protocol: ALWAYS Read Project Context First

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING PROJECT CONTEXT
> Before proposing any changes, writing a single line of code, creating new files, or editing existing files, the AI **MUST ALWAYS read all three project context documents below in full**. No exceptions, no partial reads, no relying on memory from an earlier session.

| Order | Document | Read it for |
| :--- | :--- | :--- |
| 1 | [`docs/saharatyre_admin_dashboard_api_prd.md`](./docs/saharatyre_admin_dashboard_api_prd.md) | Product scope, goals & non-goals, target user (Vapi shop owner/staff), technical architecture, `tyres` data model, `/login` & `/admin` requirements, API endpoints, security, performance, and MVP acceptance criteria. |
| 2 | [`docs/DESIGN.md`](./docs/DESIGN.md) | The Sahara Tyre v2.0 design contract ("Tactile Clarity"): Light & Dark mode semantic color tokens, typography & `tabular-nums` rules, 4pt spacing scale, `1:1`/`4:3` image aspect rules, WCAG AA+ contrast, and Next.js `/admin` counter-friendly UI rules. Read before any visual, color, spacing, or component change. |
| 3 | [`AVOID.md`](./AVOID.md) | UI/UX design anti-patterns: generic AI aesthetics, excessive cards, typography mistakes, decorative gradients, unnecessary glassmorphism, and visual clutter. Every visual decision must serve a clear functional purpose. |

If these documents disagree with each other or with the code (for example, `jsconfig.json` vs. TypeScript in the PRD), **surface the conflict** and resolve it deliberately — never silently pick one.

## Mandatory Pre-Implementation Protocol: ALWAYS Load & Use Agent Skills

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING SKILLS
> Before proposing any changes, writing a single line of code, creating new files, or editing existing files, the AI **MUST ALWAYS load and read the applicable skill file(s) from `.agents/skills/`**.

- **Skill paths:** `.agents/skills/<skill-id>/SKILL.md`
  - Core discipline skills: `accessibility-engineer`, `accessible-animation`, `ai-engineer`, `ai-output-judgement`, `animate`, `application-security`, `api-security`, `backend-engineer`, `backend-security`, `compact-card-design`, `conversion-psychology-win-feel`, `database-engineer`, `dependency-security`, `devops-engineer`, `frontend-engineer`, `frontend-security`, `infrastructure-security`, `performance-engineer`, `security-audit`, `security-engineer`, `seo-engineer`, `ui-ux-engineer`, `ux-pattern-researcher`, `code-review-graph`.
- **Shared role agents:** `.opencode/agents/<agent-id>.md`, `.github/agents/<agent-id>.agent.md`, and `.agents/agents/<agent-id>.md` — keep them in sync.
  - Agents (8): `website-coordinator`, `frontend-engineer`, `ui-ux-engineer`, `accessibility-engineer`, `seo-engineer`, `ai-engineer`, `performance-engineer`, `security-engineer`.

## Core Rules

1. **Context Docs First:** Always read `docs/saharatyre_admin_dashboard_api_prd.md`, `docs/DESIGN.md`, and `AVOID.md` in full before proposing changes or writing code.
2. **Skills First:** Always read the relevant skill files in `.agents/skills/` before proposing changes or writing code.
3. **Companion Guide:** Follow [`AI_RULE.md`](./AI_RULE.md) for detailed architectural, API, design-token, and repository maintenance rules.
4. **Use the Right Package Manager:** Use `npm` as defined in `package.json` (`npm run lint` runs Biome; `npm run format` formats with Biome).
5. **No Secret Exposure:** Never expose, log, or commit `.env` secrets, database credentials, storage service keys, or admin tokens to the client bundle or Expo API responses.
6. **Respect MVP Scope:** Do not add out-of-scope features (online checkout/payments, GST invoicing, customer accounts, multi-city zones, or WhatsApp Business Cloud API).
7. **Server-Side Auth & Validation:** Authenticate `/login` against server-only `.env` admin credentials and issue a signed `HttpOnly` session cookie. Protect all `/admin/*` pages (redirect to `/login`) and `POST`/`PATCH`/`DELETE` API routes (`401 Unauthorized` when unauthenticated) on the server. Validate all API inputs with Zod and return consistent `{ error: string }` JSON error shapes.
8. **Cloudinary & Neon + Drizzle Only:** Store tyre images in Cloudinary via server-side `POST /api/upload` and save only the public `imageUrl` (`secure_url`) in Neon PostgreSQL via Drizzle ORM — never store base64 image data in the database.
9. **Design System Fidelity:** Mirror all semantic color tokens from `docs/DESIGN.md` in `src/app/globals.css`. Keep `/admin` tables solid and high-contrast (no glassmorphism on tables), use `tabular-nums` on all INR prices and tyre sizes, and maintain WCAG AA+ contrast in Light and Dark modes.
10. **Explain Your Work:** Clearly state what changed and why, citing the context documents and skills applied.
