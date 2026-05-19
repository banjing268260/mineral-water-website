# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

预约送水 (Appointment Water Delivery) — a mineral water delivery booking web app with a client-facing ordering system and a merchant dashboard. Built with Next.js, TypeScript, Tailwind CSS, and Supabase.

## Commands

```bash
npm run dev      # Start dev server (Turbopack)
npm run build    # Production build
npm run lint     # Run ESLint
npx tsc --noEmit # TypeScript check without emitting
```

## Architecture

- **Client routes** (`/`, `/new-order`, `/orders`, `/addresses`): No login required. Users select water products, fill addresses, pick delivery time slots, and submit orders. Use anon Supabase key directly.
- **Merchant routes** (`/merchant/login`, `/merchant`): Password-protected via env var `MERCHANT_PASSWORD`. Dashboard shows all orders with real-time updates via Supabase Realtime. Status changes go through API Route with Service Key.
- **API Routes**: `POST /api/auth/verify` (password check → signed JWT-like token), `PATCH /api/orders/[id]` (status update; cancellation allowed without auth, other changes require merchant token).

## Data Layer

Supabase PostgreSQL with two tables:

- `orders` — all order data including customer info, product, quantity, price, delivery schedule, status
- `addresses` — saved addresses keyed by phone number

RLS allows INSERT/SELECT for all (anon key). Status updates go through `getServiceClient()` using the Service Role Key (server-side only).

Supabase Realtime is enabled on `orders` for live merchant dashboard updates.

## File Structure

```
src/
├── lib/          types.ts, constants.ts, utils.ts, supabase.ts
├── components/   10 UI components (StatusBadge → ConfirmDialog → Navbar → cards → forms → pickers)
├── app/
│   ├── page.tsx                    Home (hero, water products, CTA)
│   ├── new-order/page.tsx          Multi-step booking form (4 steps)
│   ├── orders/page.tsx             Order lookup by phone
│   ├── addresses/page.tsx          Saved address CRUD
│   ├── merchant/login/page.tsx     Merchant password login
│   ├── merchant/page.tsx           Merchant dashboard with Realtime
│   └── api/
│       ├── auth/verify/route.ts
│       └── orders/[id]/route.ts
```

## Key Design Decisions

- All Supabase calls happen client-side (anon key) except status updates which use `PATCH /api/orders/[id]` for security
- Order cancellation does NOT require merchant auth — client users can cancel their own pending orders
- Water products and delivery time slots are defined in `src/lib/constants.ts` as editable arrays
- No authentication system — users identify by phone number only
- CSS uses Tailwind v4 (`@import "tailwindcss"` syntax, no `tailwind.config.ts`)
