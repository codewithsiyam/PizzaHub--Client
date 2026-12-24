# PizzaHub Client — Next.js App Router + Better Auth

**Project:** PizzaHub — Pizza Ordering & Delivery Platform (Assignment 9 — Category 009)  
**Repository:** `PizzaHub-Client`  
**Server Repository:** `PizzaHub-Server` (see sibling directory `../PizzaHub-Server`)

## Features
- **Public Storefront:** Editorial Home Page (Hero, Featured Menu Items, 6 Pizza Categories, *Why Choose PizzaHub?*, *How PizzaHub Works*), Public Browse Menu with server-side search, category/location/price filters, and ascending/descending price sorting.
- **Better Auth Authentication:** Email/password registration (Customer or Vendor only — Admin excluded from public signup), Google OAuth 2.0, MongoDB adapter, and Better Auth JWT/JWKS plugin (`/api/auth/jwks`).
- **Role-Based Dashboards:** Dedicated Customer, Vendor, and Admin dashboards with server-verified JWT authorization, charts, confirmation dialogs, and responsive mobile layouts.
- **Optional Features Implemented:** Dark / Light Mode toggle & Order Status Timeline modal.

## Tech Stack (Installed npm Packages)
- `next` (`^15.2.3`) — App Router
- `react`, `react-dom` (`^19.0.0`)
- `better-auth` (`^1.2.5`) — MongoDB adapter, JWT plugin, Google OAuth
- `mongodb` (`^6.15.0`)
- `tailwindcss` (`^4.0.14`), `@tailwindcss/postcss`
- `motion` (`^12.4.7`), `lucide-react`, `recharts`, `clsx`, `tailwind-merge`

## Environment Variables (`.env.local`)
See `.env.example`:
- `NEXT_PUBLIC_API_URL` — Express API base URL (e.g. `http://localhost:5000`)
- `NEXT_PUBLIC_APP_URL` — Next.js client URL (e.g. `http://localhost:3000`)
- `BETTER_AUTH_SECRET` — 32+ character random secret
- `BETTER_AUTH_URL` — Public Next.js URL
- `MONGODB_URI`, `MONGODB_DB_NAME` — MongoDB connection for Better Auth
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — Google OAuth credentials

## Local Development
```bash
npm install
cp .env.example .env.local
npm run dev      # http://localhost:3000
npm run lint     # tsc --noEmit
npm run build    # Production Next.js build
```

## Challenge Implementation Summary
1. **Advanced Search & Sorting:** `src/app/browse-menu/page.tsx` sends validated query parameters (`search`, `category`, `location`, `minPrice`, `maxPrice`, `sort=price_asc|price_desc|featured|newest`, `page`, `limit`) to `GET /api/menu` on Express.
2. **JWT Verification:** `src/lib/auth/auth.ts` enables Better Auth's `jwt()` plugin publishing `/api/auth/jwks`; `src/lib/api/client.ts` retrieves a short-lived JWT via `authClient.token()` and sends `Authorization: Bearer <jwt>` to Express.
3. **Professional UI/UX:** Warm cream/espresso/tomato-red design tokens (`src/app/globals.css`), ShadCN-compatible primitives (`src/components/ui/primitives.tsx`), optimized WebP photography (`public/images/`), dark/light theme, and responsive layouts.

## Phase 2 Extensions (All Additive)
- **Discovery & ordering:** dish options picker, compare tray (up to 4 dishes with a side-by-side table), voice search (`webkitSpeechRecognition` feature-detected), craving quiz, recently viewed strip, coupon offers, Slice Points redemption, delivery time slots, gift orders, group-cart share links (`?group=`).
- **Customer dashboard:** Slice Points wallet, live order polling + focus refresh, order chat, animated prep-stage tracker, kitchen ticket print, reorder with options.
- **Vendor studio:** Storefront tab (story, cover, hours, closed days, delivery zones, offers, auto-accept), Reviews tab with public replies, bulk menu actions, options/nutrition editor, sold-out-today toggle, 7/30/90-day analytics with AOV, repeat rate, cancellation rate and peak hours, CSV exports, new-order sound + toast alerts.
- **Admin console:** 7/30/90-day overview range, review moderation queue, vendor compliance, global search, moderation history, CSV exports.
- **UI/UX polish:** shared-element dish photo transition (`layoutId`), hero scroll parallax and magnetic CTA, confetti on order success, animated empty/404/error states, circular theme reveal (View Transitions API, respects reduced motion), richer Command Palette (⌘K / Ctrl+K), mobile bottom nav, install prompt + offline service worker (`public/sw.js`, production only), optional WebAudio sound design (muted by default; toggle in Command Palette).
- **CI:** `.github/workflows/ci.yml` runs `npm run lint` (`tsc --noEmit`) and `npm run build`.

