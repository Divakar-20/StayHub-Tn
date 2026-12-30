# StayHub TN — Full-Stack Rent & Lease Platform

**Product of Dark Genesis Apex (DGA Tech)** • Support: `darkgenisisapex@gmail.com`

StayHub TN is a full-stack marketplace for **Rent & Lease** of **Houses (`HOME`)**, **Commercial Shops (`SHOP`)**, and **Rooms (`ROOM`)** across Tamil Nadu:

- **Backend**: Node.js + Express (`server.js`) with JWT authentication & `bcryptjs` password hashing
- **Database**: Supabase PostgreSQL (`@supabase/supabase-js` + `supabase/schema.sql` + `prisma/schema.prisma`) with automatic local SQLite fallback (`stayhub.db`)
- **Payment Integration**: Razorpay Orders, HMAC-SHA256 signature verification, and webhook support (`/api/payments/create-order`, `/api/payments/verify`, `/api/payments/webhook`), with Demo Secure Checkout fallback and ₹0 1-Month Launch Offer support
- **Frontend & Legal Pages**: PGHub-style responsive SPA (`public/index.html`) plus dedicated `/terms` (`public/terms.html`) and `/privacy` (`public/privacy.html`) pages

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:4500`.

### Supabase & Razorpay Setup (`.env`)

Copy `.env.example` to `.env`, run `supabase/schema.sql` in **Supabase Dashboard → SQL Editor**, and set:

```env
PORT=4500
JWT_SECRET=your_secret_here
SUPABASE_URL=https://flzzobtzemouzzbtnkrt.supabase.co
SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SECRET_KEY=your_secret_key
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxx
```

## Demo Accounts

- **Tenant / Lessee**: `tenant@gmail.com` / `tenant123`
- **Property Owner**: `owner@stayhub.in` / `owner123`
- **Master Admin** (via footer `DGA Tech` button): `darkgenisisapex@gmail.com` / `admin123` (or `admin@stayhub.in` / `admin123`)
