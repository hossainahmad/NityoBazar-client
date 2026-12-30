# NityoBazar Client

Web client for **NityoBazar**, a multi-store grocery marketplace for Bangladesh. Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4, featuring a customer storefront, authentication and account dashboard, cart/checkout/orders, and a store-manager workspace.

The companion REST API lives in its own repository (`NityoBazar-server`). The browser always calls this app's `/api/*` routes, which Next.js rewrites to the API origin so authentication cookies stay first-party.

## Tech stack

- Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9
- Tailwind CSS 4, Radix UI primitives, Motion, Lucide icons, Recharts, Sonner
- TanStack Query, React Hook Form + Zod
- Vitest + Testing Library (unit/component), Playwright + axe-core (E2E and accessibility)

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

The server repository's `scripts/e2e-server.mjs` seeds the demo catalogue and an E2E manager (`manager.e2e@nityobazar.test` / `Password1` on `shonali-bazar`) into a disposable in-memory MongoDB. External integrations remain explicitly unconfigured.

## Project structure

```text
src/
  app/                     App Router routes
    (auth)/                Login, register, forgot/reset password
    (dashboard)/           Customer account, orders, profile
    (manager)/             Store manager workspace, products, orders
    (public)/              Storefront, shop, product/store pages, etc.
  components/              UI, brand and shared components
  features/                Feature modules (auth, catalogue, cart, orders, manager, ...)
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
- `npm run test:e2e` needs the API on `:4000` (see above) and Google Chrome; it includes `api.spec.ts` and `manager.spec.ts` flows plus accessibility checks.
- `npm run build` fetches the Google Font (`Plus Jakarta Sans`) at build time, so a cold build requires network access.
- Never commit `.env.local` or other secrets; only `.env.example` is tracked.
