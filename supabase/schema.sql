-- StayHub TN — Supabase PostgreSQL Schema & Seed Data
-- Run this in Supabase Dashboard -> SQL Editor (or use `npm run prisma:push`)

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'OWNER', 'ADMIN')),
  phone TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('RENT', 'LEASE')),
  category TEXT NOT NULL CHECK (category IN ('HOME', 'SHOP', 'ROOM')),
  config TEXT NOT NULL,
  landmark TEXT NOT NULL,
  city TEXT NOT NULL,
  lat DOUBLE PRECISION DEFAULT 13.0827,
  lng DOUBLE PRECISION DEFAULT 80.2707,
  audience TEXT DEFAULT '',
  rent DOUBLE PRECISION NOT NULL,
  deposit DOUBLE PRECISION DEFAULT 0,
  discount_pct INTEGER DEFAULT 0,
  website TEXT DEFAULT '',
  images_json TEXT NOT NULL,
  facilities_json TEXT NOT NULL,
  rules TEXT DEFAULT '',
  contact_phone TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  hidden_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  hide_reason TEXT DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  owner_email TEXT NOT NULL,
  rating DOUBLE PRECISION DEFAULT 4.8,
  review_snippet TEXT DEFAULT '',
  listing_plan_json TEXT NOT NULL,
  featured_plan_json TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGSERIAL PRIMARY KEY,
  booking_code TEXT UNIQUE NOT NULL,
  property_id BIGINT NOT NULL,
  property_title TEXT NOT NULL,
  user_email TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_phone TEXT NOT NULL,
  hometown TEXT DEFAULT '',
  purpose TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  amount DOUBLE PRECISION NOT NULL,
  razorpay_order_id TEXT DEFAULT '',
  razorpay_payment_id TEXT DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'PAID',
  escrow_status TEXT NOT NULL DEFAULT 'HELD_IN_ESCROW' CHECK (escrow_status IN ('HELD_IN_ESCROW', 'RELEASED_TO_OWNER')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedbacks (
  id BIGSERIAL PRIMARY KEY,
  user_name TEXT NOT NULL,
  property_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'OWNER')),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at DATE DEFAULT CURRENT_DATE
);
