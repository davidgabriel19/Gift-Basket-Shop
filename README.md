# Gift Basket Shop

A full-stack e-commerce template for a niche storefront that sells **ready-made
gift baskets** and lets customers **assemble custom baskets** through a guided
wizard. Includes a customer-facing SPA, a checkout flow with shipping
calculation by ZIP code, payment integration, and a complete admin dashboard.

> Originally built as a real-world production storefront. This repository is a
> sanitized, generalized version intended as a portfolio reference and a
> starting point for similar single-vendor stores.

## Highlights

- **Vanilla JavaScript SPA** — no frameworks, no build step. The customer
  experience (catalog, basket builder, cart, checkout) is rendered client-side
  from a single `index.html`.
- **Serverless backend** on Vercel Functions — nine endpoints under `api/`
  covering products, orders, payments, uploads, admin CRUD, auth, and health.
- **Postgres + Storage** via Supabase, with a clear three-table schema and a
  public storage bucket for product images.
- **Payments** wired to Mercado Pago (Brazilian PIX/card/boleto) — easy to
  swap for Stripe, PayPal or any other provider.
- **Transactional email** via Resend (customer confirmation + admin
  notification).
- **ZIP-code shipping**: address auto-fill via ViaCEP and distance-based
  freight calculation using OpenStreetMap Nominatim with Haversine.
- **Admin dashboard** with password auth, products CRUD (with image upload),
  orders management with status workflow, and basket-options CRUD.

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│                       Customer (browser)                           │
│   ┌─────────────────────────────┐  ┌─────────────────────────┐     │
│   │  Storefront SPA             │  │  Admin SPA              │     │
│   │  public/index.html          │  │  public/admin/          │     │
│   │  state.js → api.js          │  │  state.js → orders.js   │     │
│   │  views.js → app.js          │  │  products.js options.js │     │
│   └──────────────┬──────────────┘  └────────────┬────────────┘     │
└──────────────────┼────────────────────────────────┼─────────────────┘
                   │                                │
                   │ fetch()                        │ fetch() + Bearer
                   ▼                                ▼
┌────────────────────────────────────────────────────────────────────┐
│                  Vercel Serverless Functions (api/)                │
│  products  basket-options  payments  orders  uploads  config       │
│  health    auth            admin                                   │
└──────────────────────────────┬─────────────────────────────────────┘
                               │
              ┌────────────────┼────────────────┬─────────────┐
              ▼                ▼                ▼             ▼
        ┌──────────┐    ┌──────────┐     ┌──────────┐   ┌──────────┐
        │ Supabase │    │  Mercado │     │  Resend  │   │  ViaCEP  │
        │ Postgres │    │   Pago   │     │  email   │   │+Nominatim│
        │ +Storage │    │ payments │     │          │   │ shipping │
        └──────────┘    └──────────┘     └──────────┘   └──────────┘
```

## Repository layout

```
gift-basket-shop/
├── api/                       # Vercel serverless functions (Node.js)
│   ├── admin.js               # Admin CRUD (products, orders, options, stats)
│   ├── auth.js                # Admin login → returns bearer token
│   ├── basket-options.js      # Public: list basket sizes & card types
│   ├── config.js              # Public payment-provider config
│   ├── health.js              # Status of Supabase / payments / email
│   ├── orders.js              # Create / list / update orders
│   ├── payments.js            # Register order + payment webhook
│   ├── products.js            # Public: list active products
│   └── uploads.js             # Image upload → Supabase Storage
├── lib/                       # Shared modules imported by api/
│   ├── auth.js                # Token verification helper
│   ├── email.js               # Transactional email (Resend)
│   ├── mercadopago.js         # Payment SDK init
│   ├── supabase.js            # Database client init
│   └── whatsapp.js            # WhatsApp link helpers (manual share)
├── public/                    # Static frontend served by Vercel
│   ├── index.html             # Storefront SPA shell
│   ├── sucesso.html           # Payment success page
│   ├── falha.html             # Payment failure page
│   ├── pendente.html          # Payment pending page
│   ├── css/styles.css         # All styles (CSS variables, responsive)
│   ├── js/                    # Storefront SPA (4 files, no framework)
│   │   ├── state.js           # Global state, constants, utilities
│   │   ├── api.js             # Backend client + cart service
│   │   ├── views.js           # HTML templates per route
│   │   └── app.js             # Router + checkout + shipping
│   ├── admin/                 # Admin dashboard
│   │   ├── index.html
│   │   └── js/
│   │       ├── state.js       # Auth token, helpers, modals
│   │       ├── auth.js        # Login / logout
│   │       ├── orders.js      # Orders table + status changes
│   │       ├── products.js    # Products CRUD with image upload
│   │       └── options.js     # Basket sizes & card types CRUD
│   └── images/                # Static placeholder images
├── package.json               # @supabase/supabase-js, mercadopago, resend
├── vercel.json                # Routes & function memory/timeout config
├── .env.example               # All environment variables, documented
├── .gitignore
├── LICENSE
└── README.md                  # (this file)
```

## Database schema

Three tables in Supabase Postgres:

```sql
-- Products: ready-made baskets and individual items
CREATE TABLE products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  description     TEXT,
  price           DECIMAL(10,2) NOT NULL,
  category        TEXT NOT NULL,        -- e.g. 'ready', 'sweet', 'savory'
  image_url       TEXT,                 -- Supabase Storage URL
  items_included  TEXT,                 -- JSON or text list
  active          BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Orders placed by customers
CREATE TABLE orders (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name       TEXT NOT NULL,
  customer_email      TEXT NOT NULL,
  customer_whatsapp   TEXT,
  customer_address    TEXT,
  items               JSONB,
  subtotal            DECIMAL(10,2),
  shipping_cost       DECIMAL(10,2),
  shipping_info       TEXT,
  total_amount        DECIMAL(10,2) NOT NULL,
  status              TEXT DEFAULT 'pending',
  payment_method      TEXT DEFAULT 'mercadopago_link',
  mp_payment_id       TEXT,
  mp_status           TEXT,
  mp_status_detail    TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Basket customization options (sizes, card types)
CREATE TABLE basket_options (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  type        TEXT NOT NULL,        -- 'basket' or 'card'
  price       DECIMAL(10,2) DEFAULT 0,
  description TEXT,
  image_url   TEXT,
  dimensions  TEXT,
  max_items   INTEGER,
  active      BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

A public Supabase Storage bucket named `images` holds product photos.

## API endpoints

### Public

| Method | Path                        | Description                            |
|--------|-----------------------------|----------------------------------------|
| GET    | `/api/products`             | List active products                   |
| GET    | `/api/basket-options`       | List basket sizes and card types       |
| POST   | `/api/payments`             | Register order, return total + link    |
| GET    | `/api/payments?payment_id=` | Look up payment status                 |
| GET    | `/api/config`               | Public payment-provider config         |
| GET    | `/api/health`               | Status of Supabase / Mercado Pago / Resend |

### Admin (Bearer token from `/api/auth`)

| Method | Path                                   | Description           |
|--------|----------------------------------------|-----------------------|
| POST   | `/api/auth`                            | Login                 |
| GET/POST/PUT/DELETE | `/api/admin?action=products` | Products CRUD        |
| GET/PATCH/DELETE | `/api/admin?action=orders`       | Orders management    |
| GET    | `/api/admin?action=stats`              | Dashboard statistics |
| GET/POST/PUT/DELETE | `/api/admin?action=basket-options` | Options CRUD     |
| POST   | `/api/uploads`                         | Image upload         |

## Environment variables

See [`.env.example`](.env.example) for the full, documented list. The minimum
required for the storefront to function:

| Variable                    | Purpose                                  |
|-----------------------------|------------------------------------------|
| `SUPABASE_URL`              | Postgres + Storage connection            |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase access key          |
| `ADMIN_PASSWORD`            | Single password for the admin dashboard  |
| `MP_ACCESS_TOKEN`           | Mercado Pago access token                |

Recommended for transactional email:

| Variable         | Purpose                                       |
|------------------|-----------------------------------------------|
| `RESEND_API_KEY` | Resend API key                                |
| `EMAIL_FROM`     | "Display Name <noreply@yourdomain.com>"       |
| `ADMIN_EMAIL`    | Where new-order notifications are sent        |

## Running locally

This project is designed for **Vercel**. Local development uses the Vercel CLI,
which spins up the serverless functions and the static frontend together:

```bash
npm install -g vercel
git clone <your-repo-url>
cd gift-basket-shop
npm install
cp .env.example .env.local        # then fill in real values
vercel dev
```

Open [http://localhost:3000](http://localhost:3000) for the storefront,
[http://localhost:3000/admin](http://localhost:3000/admin) for the dashboard.

## Deployment

```bash
vercel --prod
```

Set the environment variables in **Vercel → Project → Settings → Environment
Variables**. Every `git push` to your default branch triggers a fresh deploy.

## Adapting to your domain

1. **Replace product categories** in `public/js/state.js` and the admin form
   to match what you sell (e.g. flowers, hampers, hardware kits).
2. **Update shipping logic** in `public/js/app.js` — current implementation
   uses ZIP code → city name (ViaCEP) and falls back to Haversine distance
   from a center point. Change the center coordinates and the freight rules.
3. **Swap the payment provider** by replacing `lib/mercadopago.js` and
   `api/payments.js` with your provider's SDK. The `orders` table is provider-
   agnostic — only the `mp_*` fields would need renaming.
4. **Update email templates** in `lib/email.js` and the colors/fonts in
   `public/css/styles.css` (CSS variables at the top of the file).

## Tech stack

- **Frontend**: vanilla HTML / CSS / JavaScript (no build, no framework)
- **Backend**: Node.js serverless functions on Vercel
- **Database**: Supabase (Postgres + Storage)
- **Payments**: Mercado Pago
- **Email**: Resend
- **Shipping**: ViaCEP + OpenStreetMap Nominatim + Haversine
- **Auth**: bearer token (admin password compared server-side)

## Security notes

- Admin auth uses a single shared password compared against
  `ADMIN_PASSWORD`. For multi-user admin or production hardening, replace
  `lib/auth.js` with a proper auth provider (Supabase Auth, Auth0, Clerk).
- The `SUPABASE_SERVICE_ROLE_KEY` bypasses Row Level Security and **must
  never** be exposed to the browser. It only ever lives in `api/` and `lib/`.
- The `images` storage bucket is public-read by design (product photos).
  Don't put anything sensitive there.
- `/api/health` is unauthenticated and is fine for platform probes — keep
  that in mind if you put the deployment behind a private network.

## License

[MIT](LICENSE).
