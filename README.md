# الصفا المروة · Al-Safa Al-Marwa

A bilingual (Arabic-first) gold jewelry gallery for الصفا المروة in Egypt. Browse 18K, 21K and
24K pieces at a live gold rate, save favourites, and order directly on WhatsApp. There is no cart
or online payment — every piece links straight to the shop.

## Features

- **Live gold prices** — a server function (`src/lib/gold-api.ts`) reads the public Daleelak
  Egyptian market API (licensed-seller prices in EGP per gram for 24K/21K/18K) and caches it for 5
  minutes, revalidating with `ETag`/`If-None-Match`. Daleelak is the only automatic source: if it
  is unavailable the storefront hides all prices rather than showing another rate. An admin
  override always wins over live prices. Product prices show the gold value only (weight × gram
  rate) with a «does not include workmanship» note.
- **Arabic / English** — toggle in the header. Arabic is the default and the document switches to
  RTL automatically (`src/lib/i18n.tsx`).
- **Light & dark themes** — warm ivory/white by default with a refined black/gold dark mode. The
  choice is remembered per browser and applies to the storefront and admin portal. All design
  tokens live in `src/styles.css` (Tailwind v4, CSS-first).
- **Flexible layout** — fluid containers and responsive grids from mobile through wide desktop.
- **Wishlist** — saved locally in the browser.
- **WhatsApp ordering** — product cards, quick view and product pages build a prefilled message.
- **Safe & accounts ledger** — the admin portal also runs the daily gold-shop ledger (from
  `golden-safe-ledger`): open the business day with an opening balance, record one or many
  sale/purchase rows, add or deduct cash manually, and review every day's history. All writes are
  atomic SQLite transactions with idempotent request ids and a Cairo business day.

## Stack

TanStack Start + TanStack Router, React 19, Vite, Tailwind CSS v4, shadcn/ui, React Query,
TypeScript.

## Development

```sh
npm install
npm run dev
```

Other scripts: `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`.

## Admin portal

Visit `/admin` and sign in with the shop password. The portal is the single back-office for both
modules:

- **Shop** — products, categories, price ranges, gold-rate overrides, WhatsApp enquiries and shop
  settings.
- **Accounts (الحسابات)** — `/admin/ledger` dashboard, `/admin/ledger/operations`,
  `/admin/ledger/safe` and `/admin/ledger/history`, plus a detail page per day.

Data lives in SQLite (`data/shop.db`; categories, price ranges and settings are seeded on first
run) and uploaded images in `data/uploads`; both directories are git-ignored. Products are managed
manually in the admin portal.

Money is stored as integer piastres (`*_cents` columns) to avoid floating-point drift and exposed
in EGP. The ledger enforces the shop rules in `src/server/ledger.server.ts`: the opening balance is
entered manually, every sale/purchase updates the safe exactly once, `request_id` makes writes
idempotent, withdrawals cannot exceed the balance, and
`closing = opening + sales − purchases + additions − deductions`.

Configure these environment variables before deploying (see `.env.example`):

| Variable               | Purpose                                                   |
| ---------------------- | --------------------------------------------------------- |
| `ADMIN_PASSWORD`       | Admin login password. Required in production.             |
| `ADMIN_SESSION_SECRET` | HMAC secret for session cookies. Use a long random value. |
| `DATABASE_PATH`        | SQLite file path. Default `./data/shop.db`.               |
| `UPLOAD_DIR`           | Uploaded image directory. Default `./data/uploads`.       |

SQLite uses Node's built-in `node:sqlite`, so Node 22.5+ is required (no native build step).

Build and run on a VPS:

```sh
npm ci
npm run build
ADMIN_PASSWORD=... ADMIN_SESSION_SECRET=... PORT=3000 npm start
```

Back up `data/shop.db` and `data/uploads` regularly.

## GitHub Pages demo

The `main` branch deploys a static storefront to GitHub Pages. It includes the catalog defined in
`src/lib/products.ts` (empty by default) and a Daleelak rate snapshot fetched during the build; the
displayed rate does not update until the next deployment. Admin, SQLite-backed catalog changes, uploads and enquiry tracking need
the server-hosted app and are unavailable in the static demo. WhatsApp ordering remains available.

To build the demo locally, run `npm run build:pages`. The generated site is in `dist/client`.

## Gold price API

`GET`-style server function `getGoldRates` resolves prices in this order:

1. Admin override (`/admin/prices`), if enabled.
2. **Daleelak** — `https://getdaleelak.com/api/v1/feed.json?category=metals`, the documented
   public API for Egypt's licensed currency and gold market. The `sell.best` value is the price a
   buyer pays at the best licensed seller, which is what the storefront uses (falling back within
   the feed to the asset's `global` then `benchmark.sell`). The `buy.best` side is exposed as
   `buyRates` for display. Requests send `X-Contact` and reuse `ETag`s so the free tier is
   respected; set `DALEELAK_CONTACT` to your own URL/email in production.

There is no automatic fallback provider. If Daleelak fails, the payload returns
`available: false` with no rates, and the ticker plus every product price is hidden until the next
successful fetch.

To use a different provider, edit the endpoints in `src/lib/gold-api.ts`. Keep any API keys
server-side (inside the server function), never in `VITE_*` variables.
