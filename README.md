# SPM SUPERMARKET — Supermarket Management & E-Commerce Platform

A full-stack Next.js, TypeScript, Tailwind CSS, and Supabase application for **SPM SUPERMARKET** with four role-based portals:

1. **Admin Portal (`/admin/*`)** — Executive dashboard (Recharts), GRN approval & atomic stock posting, product image approval, inventory ledger, staff & supplier management, store settings, and GoFrugal POS integration dashboard.
2. **Staff 1 Portal (`/staff/*`)** — Manual GRN entry, Excel GRN template download & validated bulk import (SheetJS), product catalogue management, and Supabase Storage image uploads.
3. **Staff 2 Portal (`/fulfilment/*`)** — Incoming order acceptance, barcode-assisted picking checklist, packing, A4 / 4x6 document printing (Packing Slip, GST Tax Invoice, Shipping Label), and dispatch tracking.
4. **Customer Storefront (`/shop/*`)** — Blinkit-inspired green & white online grocery store, category browsing, product search, cart, Cash on Delivery checkout, and order tracking.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase credentials:
```bash
cp .env.example .env.local
```
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only, used for Admin staff provisioning)
- `GOFRUGAL_ENABLED=false` (MVP runs cleanly without GoFrugal credentials)

### 3. Run Supabase Migrations
Apply the SQL migrations in `supabase/migrations/` in order via the Supabase SQL Editor or Supabase CLI:
1. `0001_initial_schema.sql` — 26 tables, enums, constraints, and `handle_new_user` trigger.
2. `0002_rls_and_storage.sql` — Row Level Security policies and Storage buckets (`product-images`, `grn-documents`).
3. `0003_functions_and_seed.sql` — Atomic RPCs (`post_grn_to_inventory`, `reserve_order_stock`, `release_order_stock`) and clearly marked `DEMO` seed data.

### 4. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.
