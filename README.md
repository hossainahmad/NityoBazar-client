# NityoBazar Client

Web client for **NityoBazar**, a multi-store grocery marketplace for Bangladesh. Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4, featuring a customer storefront, authentication and account dashboard, cart/checkout/orders, a store-manager workspace and an administrator workspace.

- **Repository:** https://github.com/hossainahmad/NityoBazar-client
- **Companion API:** https://github.com/hossainahmad/NityoBazar-server
- **Live URL:** _Not deployed yet — add the production URL here after deployment._
- **Local URL:** http://localhost:3000

## Purpose

NityoBazar connects neighbourhood grocery stores with customers in one marketplace. This repository contains the browser-facing application: shoppers browse the catalogue, manage a cart, place orders and track deliveries, store managers maintain their store, products, inventory and orders, and administrators review store-manager applications and control account access. The browser always calls this app's `/api/*` routes, which Next.js rewrites to the Express API origin so authentication cookies stay first-party.

## Key features

- **Storefront and catalogue browsing:** branded landing page, shop browser with search/filtering, category, product and store detail pages, responsive header, mobile navigation and footer.
- **Customer accounts:** registration and login, password reset flow, session handling through the same-origin `/api` proxy, and honest states when optional providers (e.g. Google OAuth) are not configured.
- **Shopping and checkout:** persistent cart, checkout flow, payment initiation/outcome pages with explicit not-configured handling when the payment gateway is unavailable, and order history/details in the customer dashboard.
- **Customer dashboard:** profile management, order tracking and account views.
- **Store manager workspace:** assigned-store profile, product creation/editing, inventory updates and order management for store managers.
- **Administrator workspace (`/admin`):** shared login with role-based redirect, admin-only access gate, searchable/filterable store-manager list, manager approval and activation/deactivation (with inline confirmation). Store assignment, categories, transactions and analytics are not implemented in this workspace yet.
- **Design system and accessibility:** reusable UI primitives and design tokens, internal `/design-system` style guide, contrast checks, keyboard-friendly navigation and responsive layouts.
- **Honest states:** loading, empty, error and not-configured states instead of fake data or silent fallbacks.
- **Brand asset pipeline:** deterministic script that generates logo variants, icons and Open Graph artwork from a single approved source image.
- **Quality gates:** TypeScript typecheck, ESLint, Vitest unit/component tests and Playwright end-to-end tests with axe-core accessibility checks.

## Tech stack

- Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9
- Tailwind CSS 4, Radix UI primitives, Motion, Lucide icons, Recharts, Sonner
- TanStack Query, React Hook Form + Zod
- Vitest + Testing Library (unit/component), Playwright + axe-core (E2E and accessibility)

## npm packages used

### Runtime dependencies

| Package | Version | Purpose |
| --- | --- | --- |
| `next` | `16.5.3` | App Router framework, server rendering, rewrites and metadata |
| `react` / `react-dom` | `19.3.1` | UI runtime |
| `@tanstack/react-query` | `^5.108.11` | Server-state fetching and caching |
| `react-hook-form` | `^7.94.0` | Form state management |
| `@hookform/resolvers` | `^7.0.34` | Zod resolver integration for forms |
| `zod` | `^4.6.7` | Runtime schema validation |
| `@radix-ui/react-avatar` | `^1.3.7` | Accessible avatar primitive |
| `@radix-ui/react-dialog` | `^1.3.8` | Accessible modal/dialog primitive |
| `@radix-ui/react-dropdown-menu` | `^2.3.3` | Accessible dropdown menus |
| `@radix-ui/react-label` | `^2.1.23` | Accessible form labels |
| `@radix-ui/react-separator` | `^1.2.6` | Layout separators |
| `@radix-ui/react-slot` | `^1.5.6` | Polymorphic component composition |
| `class-variance-authority` | `^0.7.1` | Variant-driven component styling |
| `clsx` | `^2.1.1` | Conditional class names |
| `tailwind-merge` | `^3.7.3` | Tailwind class conflict resolution |
| `lucide-react` | `^1.96.0` | Icon set |
| `motion` | `^15.0.3` | Animations and transitions |
| `recharts` | `^3.11.3` | Charts for dashboards |
| `sonner` | `^2.0.8` | Toast notifications |
| `sharp` | `^0.35.6` | Image processing for the brand asset generator |

### Development dependencies

| Package | Version | Purpose |
| --- | --- | --- |
| `typescript` | `~5.9.3` | Type checking |
| `eslint` | `^10.17.0` | Linting |
| `eslint-config-next` | `16.5.3` | Next.js ESLint rules |
| `@tailwindcss/turbopack` | `4.3.5` | Tailwind CSS integration for Turbopack |
| `tailwindcss` | `4.3.5` | Utility-first CSS framework |
| `@types/node` | `^24.19.5` | Node.js type definitions |
| `@types/react` | `^19.3.4` | React type definitions |
| `@types/react-dom` | `^19.3.0` | React DOM type definitions |
| `vitest` | `^5.1.2` | Unit/component test runner |
| `vite` | `^8.4.6` | Vite tooling behind Vitest |
| `@vitejs/plugin-react` | `^6.4.0` | React support in Vitest |
| `jsdom` | `^31.3.0` | Browser environment for component tests |
| `@testing-library/react` | `^16.3.3` | Component testing utilities |
| `@testing-library/jest-dom` | `^8.0.0` | DOM matchers for assertions |
| `@testing-library/user-event` | `^14.6.15` | User interaction simulation |
| `@playwright/test` | `^1.66.1` | End-to-end browser tests |
| `@axe-core/playwright` | `^4.14.1` | Accessibility checks in Playwright |

## Requirements

- Node.js `>=20.9.0` and npm
- Google Chrome installed for Playwright E2E (`channel: "chrome"`, so no browser download is required)
- The API from the `NityoBazar-server` repository running on `http://localhost:4000` for full functionality and E2E

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Start the API separately (from the server repository, e.g. `node scripts/e2e-server.mjs` for a zero-config seeded in-memory API, or `npm run dev` with a real `.env` and MongoDB).

### Environment values

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public site URL used for metadata, canonical URLs and OAuth redirects (default `http://localhost:3000`) |
| `API_ORIGIN` | Express API origin used by the Next.js `/api/*` rewrite (default `http://localhost:4000`). Server-side only. Read at build time, so set it before `npm run build` in deployments. |

Only `NEXT_PUBLIC_*` values are exposed to the browser. Never put API keys, database URLs, OAuth secrets or payment credentials in this app.

## Administrator access

Administrators sign in through the shared `/login` page and are redirected to `/admin`. Public registration never creates admin accounts.

- **Production or local API with a real database:** set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server repository's local `.env` (never commit it), then run `npm run seed:admin` in `NityoBazar-server`.
- **Zero-config local demo:** after `npm run build` in `NityoBazar-server`, run `node scripts/e2e-server.mjs` there, then open `http://localhost:3000/login` and sign in as `admin.e2e@nityobazar.test` / `Password1`. These fixed credentials exist only in the disposable in-memory E2E database and are not a production default.

The `/admin` workspace currently covers manager approval and access management only.

## Scripts

Run from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on port 3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build on port 3000 |
| `npm run typecheck` | Generate Next.js route types and run `tsc --noEmit` |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit/component tests (no API needed) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run the Playwright E2E suite (requires a running API on `:4000` or `E2E_API_COMMAND`) |
| `npm run brand:assets` | Regenerate brand assets from `brand/source/nityobazar-logo-original.png` |

## E2E suite

Playwright runs against production builds: build the client with `npm run build`, then either start the API yourself on `:4000` or let Playwright launch it.

```bash
# Option A: start the API manually from the NityoBazar-server repository
#   npm run build && node scripts/e2e-server.mjs

# Option B: let Playwright start the API automatically
#   E2E_API_CWD=/absolute/path/to/NityoBazar-server \
#   E2E_API_COMMAND="node scripts/e2e-server.mjs" \
#   npm run test:e2e
```

Relevant environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `E2E_BASE_URL` | `http://localhost:3000` | Client URL under test |
| `E2E_API_ORIGIN` | `http://localhost:4000` | API origin expected by the suite |
| `E2E_API_COMMAND` | unset | Command Playwright runs to start the API; when unset, no API process is started or stopped |
| `E2E_API_CWD` | current directory | Working directory for `E2E_API_COMMAND` |

The server repository's `scripts/e2e-server.mjs` seeds the demo catalogue, an E2E manager (`manager.e2e@nityobazar.test` / `Password1` on `shonali-bazar`) and an E2E administrator (`admin.e2e@nityobazar.test` / `Password1`) into a disposable in-memory MongoDB. External integrations remain explicitly unconfigured.

## Project structure

```text
src/
  app/                     App Router routes
    (auth)/                Login, register, forgot/reset password
    (dashboard)/           Customer account, orders, profile
    (manager)/             Store manager workspace, products, orders
    (admin)/               Administrator workspace (manager approvals)
    (public)/              Storefront, shop, product/store pages, etc.
  components/              UI, brand and shared components
  features/                Feature modules (auth, catalogue, cart, orders, manager, admin, ...)
  lib/                     API client, formatting, validation and site config
  providers/               Query and app providers
  proxy.ts                 Request/route middleware
public/brand/              Generated brand images served at /brand/*
brand/source/              Approved original logo used by the brand script
scripts/                   Brand asset generator
tests/                     Vitest suites, helpers and Playwright E2E specs
```

## Testing notes

- `npm test` covers components, hooks, API helpers and design/accessibility checks without needing the API or a browser.
- `npm run test:e2e` needs the API on `:4000` (see above) and Google Chrome; it includes `api.spec.ts`, `manager.spec.ts` and `admin.spec.ts` flows plus accessibility checks.
- `npm run build` fetches the Google Font (`Plus Jakarta Sans`) at build time, so a cold build requires network access.
- Never commit `.env.local` or other secrets; only `.env.example` is tracked.
