const path = require('path');
const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_SECRET_KEY = (process.env.SUPABASE_SECRET_KEY || '').trim();
const useSupabase = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY && !SUPABASE_SECRET_KEY.includes('•'));

const supabase = useSupabase ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY) : null;
let sqlite = null;

function formatProperty(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    purpose: row.purpose,
    category: row.category,
    config: row.config,
    landmark: row.landmark,
    city: row.city,
    lat: row.lat,
    lng: row.lng,
    audience: row.audience,
    rent: row.rent,
    deposit: row.deposit,
    discountPct: row.discount_pct,
    website: row.website,
    images: JSON.parse(row.images_json || '[]'),
    facilities: JSON.parse(row.facilities_json || '[]'),
    rules: row.rules,
    contact: { phone: row.contact_phone, email: row.contact_email },
    status: row.status,
    hiddenByAdmin: Boolean(row.hidden_by_admin),
    hideReason: row.hide_reason || '',
    isFeatured: Boolean(row.is_featured),
    ownerId: row.owner_email,
    rating: row.rating,
    reviewSnippet: row.review_snippet,
    listingPlan: JSON.parse(row.listing_plan_json || '{}'),
    featuredPlan: JSON.parse(row.featured_plan_json || '{}'),
    createdAt: row.created_at
  };
}

function getSeedData() {
  const users = [
    { name: 'Master Admin', email: 'darkgenisisapex@gmail.com', password_hash: bcrypt.hashSync('admin123', 10), role: 'ADMIN', phone: '+919176287736' },
    { name: 'Master Admin (StayHub)', email: 'admin@stayhub.in', password_hash: bcrypt.hashSync('admin123', 10), role: 'ADMIN', phone: '+919176287736' },
    { name: 'Demo Owner', email: 'owner@stayhub.in', password_hash: bcrypt.hashSync('owner123', 10), role: 'OWNER', phone: '+919876543210' },
    { name: 'Demo Tenant', email: 'tenant@gmail.com', password_hash: bcrypt.hashSync('tenant123', 10), role: 'USER', phone: '+919876501234' }
  ];

  const properties = [
    {
      title: 'T. Nagar Main Road Commercial Shop Space', purpose: 'RENT', category: 'SHOP', config: 'Commercial Shop',
      landmark: 'T. Nagar, Chennai', city: 'Chennai', lat: 13.0418, lng: 80.2341, audience: 'Retail Showroom, Boutique & Office',
      rent: 45000, deposit: 200000, discount_pct: 10, website: 'https://tnagar-shops.example.com',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1567449303078-57ad995bd301?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1582037928769-181f2644ecb7?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Prime Road Facing', '3-Phase Power', 'Covered Parking', 'CCTV Security']),
      rules: '• Ideal for retail, textile, or electronics showroom\n• Sub-lease not permitted without written consent',
      contact_phone: '+919876543210', contact_email: 'chennai_retail@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: true, owner_email: 'owner@stayhub.in',
      rating: 4.8, review_snippet: 'Prime footfall location with clean 3-phase power setup and direct owner agreement.',
      listing_plan_json: JSON.stringify({ duration: '6 Months Plan', price: 1999 }),
      featured_plan_json: JSON.stringify({ duration: '1 Month Featured', price: 799 })
    },
    {
      title: 'Peelamedu Luxury 3 BHK Independent House', purpose: 'LEASE', category: 'HOME', config: '3 BHK House',
      landmark: 'Peelamedu, Coimbatore', city: 'Coimbatore', lat: 11.0285, lng: 77.0020, audience: 'Families & Executives',
      rent: 1200000, deposit: 50000, discount_pct: 0, website: 'https://coimbatore-villas.example.com',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Covered Parking', '24/7 Water', '3-Phase Power', 'Power Backup']),
      rules: '• 3 Years lease period with renewal option\n• Maintenance charge ₹2,000 / month extra',
      contact_phone: '+919443322110', contact_email: 'coimbatore_homes@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: true, owner_email: 'owner@stayhub.in',
      rating: 4.9, review_snippet: 'Spacious gated house near IT corridor with zero brokerage fees.',
      listing_plan_json: JSON.stringify({ duration: '1 Year Plan', price: 3499 }),
      featured_plan_json: JSON.stringify({ duration: '3 Months Featured', price: 1899 })
    },
    {
      title: 'Fairlands Furnished Single Studio Room', purpose: 'RENT', category: 'ROOM', config: 'Single Room',
      landmark: 'Fairlands, Salem', city: 'Salem', lat: 11.6746, lng: 78.1460, audience: 'Working Professionals & Students',
      rent: 7500, deposit: 20000, discount_pct: 10, website: '',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Furnished / AC', 'High-Speed WiFi', 'Attached Bath', '24/7 Water']),
      rules: '• Suitable for working professionals or students\n• No smoking inside the room',
      contact_phone: '+919789012345', contact_email: 'salem_rooms@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: true, owner_email: 'salem_rooms@stayhub.in',
      rating: 4.7, review_snippet: 'Clean furnished room with fast Wi-Fi and peaceful neighborhood.',
      listing_plan_json: JSON.stringify({ duration: '3 Months Plan', price: 1199 }),
      featured_plan_json: JSON.stringify({ duration: '1 Month Featured', price: 799 })
    },
    {
      title: 'K.K. Nagar Spacious 2 BHK Residential House', purpose: 'RENT', category: 'HOME', config: '2 BHK House',
      landmark: 'K.K. Nagar, Madurai', city: 'Madurai', lat: 9.9391, lng: 78.1419, audience: 'Families',
      rent: 18000, deposit: 75000, discount_pct: 0, website: '',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['24/7 Water', 'Covered Parking', 'CCTV Security']),
      rules: '• Strictly for family residency\n• 11 months standard rent agreement',
      contact_phone: '+919123456789', contact_email: 'madurai_owner@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: false, owner_email: 'madurai_owner@stayhub.in',
      rating: 4.5, review_snippet: 'Well-ventilated 2 BHK close to schools and main bus stop.',
      listing_plan_json: JSON.stringify({ duration: '3 Months Plan', price: 1199 }),
      featured_plan_json: JSON.stringify({ duration: 'Standard', price: 0 })
    },
    {
      title: 'Charing Cross Private 1 RK Room (Lease)', purpose: 'LEASE', category: 'ROOM', config: 'Studio / 1 RK Room',
      landmark: 'Charing Cross, Ooty', city: 'Ooty', lat: 11.4102, lng: 76.6950, audience: 'Solo Residents & Remote Workers',
      rent: 180000, deposit: 25000, discount_pct: 0, website: '',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Attached Bath', '24/7 Water', 'CCTV Security']),
      rules: '• 2 Years lease agreement\n• Quiet residential neighborhood',
      contact_phone: '+919654321098', contact_email: 'ooty_rooms@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: false, owner_email: 'ooty_rooms@stayhub.in',
      rating: 4.6, review_snippet: 'Cozy private studio room in a scenic, quiet locality.',
      listing_plan_json: JSON.stringify({ duration: '6 Months Plan', price: 1999 }),
      featured_plan_json: JSON.stringify({ duration: 'Standard', price: 0 })
    },
    {
      title: 'Thillai Nagar Commercial Corner Shop', purpose: 'RENT', category: 'SHOP', config: 'Commercial Shop',
      landmark: 'Thillai Nagar, Tiruchirappalli', city: 'Tiruchirappalli', lat: 10.8242, lng: 78.6856, audience: 'Clinic, Cafe & Retail',
      rent: 28000, deposit: 150000, discount_pct: 0, website: 'https://trichy-shops.example.com',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1567449303078-57ad995bd301?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Prime Road Facing', '3-Phase Power', '24/7 Water']),
      rules: '• Pending verification by platform admin',
      contact_phone: '+919988776655', contact_email: 'trichy_owner@stayhub.in', status: 'PENDING',
      hidden_by_admin: false, hide_reason: '', is_featured: false, owner_email: 'owner@stayhub.in',
      rating: 4.4, review_snippet: 'Corner visibility with wide frontage.',
      listing_plan_json: JSON.stringify({ duration: '1 Month Plan', price: 0 }),
      featured_plan_json: JSON.stringify({ duration: 'Standard', price: 0 })
    },
    {
      title: 'Katpadi Main Road Showroom & Office Lease', purpose: 'LEASE', category: 'SHOP', config: 'Commercial Shop',
      landmark: 'Katpadi, Vellore', city: 'Vellore', lat: 12.9698, lng: 79.1459, audience: 'Showrooms, Clinics & Coaching Centers',
      rent: 850000, deposit: 100000, discount_pct: 0, website: '',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1582037928769-181f2644ecb7?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Prime Road Facing', '3-Phase Power', 'Covered Parking', 'CCTV Security']),
      rules: '• 5 Years commercial lease\n• Ground + Mezzanine floor included',
      contact_phone: '+919842211009', contact_email: 'vellore_spaces@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: false, owner_email: 'owner@stayhub.in',
      rating: 4.7, review_snippet: 'High-visibility commercial space near VIT & railway junction.',
      listing_plan_json: JSON.stringify({ duration: '3 Months Plan', price: 9 }),
      featured_plan_json: JSON.stringify({ duration: '1 Week Featured', price: 19 })
    },
    {
      title: 'Perundurai Road Shared & Single AC Rooms', purpose: 'RENT', category: 'ROOM', config: 'Shared Room',
      landmark: 'Sampath Nagar, Erode', city: 'Erode', lat: 11.3410, lng: 77.7172, audience: 'Students & Working Professionals',
      rent: 6000, deposit: 12000, discount_pct: 10, website: '',
      images_json: JSON.stringify([
        'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80'
      ]),
      facilities_json: JSON.stringify(['Furnished / AC', 'High-Speed WiFi', 'CCTV Security', 'Power Backup']),
      rules: '• Biometric entry & 24/7 water\n• 1 month notice before vacating',
      contact_phone: '+919790112233', contact_email: 'erode_rooms@stayhub.in', status: 'APPROVED',
      hidden_by_admin: false, hide_reason: '', is_featured: false, owner_email: 'owner@stayhub.in',
      rating: 4.6, review_snippet: 'Safe, clean rooms with uninterrupted Wi-Fi and parking.',
      listing_plan_json: JSON.stringify({ duration: '1 Month Plan', price: 0 }),
      featured_plan_json: JSON.stringify({ duration: 'Standard', price: 0 })
    }
  ];

  const feedbacks = [
    { user_name: 'Priya Sundaram', property_name: 'Peelamedu 3 BHK House, Coimbatore', role: 'USER', rating: 5, comment: 'Finding a direct lease house in Coimbatore without broker fees saved us ₹40,000!', created_at: '2026-11-18' },
    { user_name: 'Ramesh Babu', property_name: 'T. Nagar Commercial Shop, Chennai', role: 'OWNER', rating: 5, comment: 'Listed my commercial showroom on StayHub TN and got genuine tenant inquiries in 2 days.', created_at: '2026-11-24' },
    { user_name: 'Karthik Raja', property_name: 'Fairlands Studio Room, Salem', role: 'USER', rating: 4, comment: 'Clean room, accurate photos, and smooth online booking proof at check-in.', created_at: '2026-11-29' }
  ];

  return { users, properties, feedbacks };
}

async function initDb() {
  if (useSupabase) {
    const [{ count: uCnt, error: uErr }, { count: pCnt }, { count: fCnt }] = await Promise.all([
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('properties').select('*', { count: 'exact', head: true }),
      supabase.from('feedbacks').select('*', { count: 'exact', head: true })
    ]);
    if (uErr) throw new Error(`Supabase tables not ready (${uErr.message}). Run supabase/schema.sql in Supabase SQL Editor.`);
    if (uCnt === 0 || pCnt === 0 || fCnt === 0) {
      const seed = getSeedData();
      await Promise.all([
        uCnt === 0 ? supabase.from('users').insert(seed.users) : Promise.resolve(),
        pCnt === 0 ? supabase.from('properties').insert(seed.properties) : Promise.resolve(),
        fCnt === 0 ? supabase.from('feedbacks').insert(seed.feedbacks) : Promise.resolve()
      ]);
    }
    return;
  }

  if (!sqlite) {
    try {
      const { DatabaseSync } = require('node:sqlite');
      const dbFile = process.env.VERCEL ? '/tmp/stayhub.db' : path.join(__dirname, 'stayhub.db');
      sqlite = new DatabaseSync(dbFile);
    } catch (err) {
      throw new Error(`SQLite unavailable (${err.message}). Set SUPABASE_URL and SUPABASE_SECRET_KEY in environment variables.`);
    }
  }

  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL, role TEXT NOT NULL, phone TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, purpose TEXT NOT NULL, category TEXT NOT NULL,
      config TEXT NOT NULL, landmark TEXT NOT NULL, city TEXT NOT NULL, lat REAL DEFAULT 13.0827, lng REAL DEFAULT 80.2707,
      audience TEXT DEFAULT '', rent REAL NOT NULL, deposit REAL DEFAULT 0, discount_pct INTEGER DEFAULT 0, website TEXT DEFAULT '',
      images_json TEXT NOT NULL, facilities_json TEXT NOT NULL, rules TEXT DEFAULT '', contact_phone TEXT NOT NULL,
      contact_email TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', hidden_by_admin INTEGER NOT NULL DEFAULT 0,
      hide_reason TEXT DEFAULT '', is_featured INTEGER NOT NULL DEFAULT 0, owner_email TEXT NOT NULL, rating REAL DEFAULT 4.8,
      review_snippet TEXT DEFAULT '', listing_plan_json TEXT NOT NULL, featured_plan_json TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT, booking_code TEXT UNIQUE NOT NULL, property_id INTEGER NOT NULL,
      property_title TEXT NOT NULL, user_email TEXT NOT NULL, guest_name TEXT NOT NULL, guest_phone TEXT NOT NULL,
      hometown TEXT DEFAULT '', purpose TEXT DEFAULT '', notes TEXT DEFAULT '', amount REAL NOT NULL,
      razorpay_order_id TEXT DEFAULT '', razorpay_payment_id TEXT DEFAULT '', payment_status TEXT NOT NULL DEFAULT 'PAID',
      escrow_status TEXT NOT NULL DEFAULT 'HELD_IN_ESCROW', created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS feedbacks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_name TEXT NOT NULL, property_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER', rating INTEGER NOT NULL, comment TEXT NOT NULL, created_at TEXT DEFAULT (date('now'))
    );
  `);
  try { sqlite.exec("ALTER TABLE feedbacks ADD COLUMN role TEXT NOT NULL DEFAULT 'USER'"); } catch {}

  const seed = getSeedData();
  if (sqlite.prepare('SELECT COUNT(*) AS c FROM users').get().c === 0) {
    const ins = sqlite.prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)');
    seed.users.forEach(u => ins.run(u.name, u.email, u.password_hash, u.role, u.phone));
  } else {
    const dgaAdmin = seed.users[0];
    sqlite.prepare('INSERT OR IGNORE INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)').run(
      dgaAdmin.name, dgaAdmin.email, dgaAdmin.password_hash, dgaAdmin.role, dgaAdmin.phone
    );
  }
  if (sqlite.prepare('SELECT COUNT(*) AS c FROM properties').get().c === 0) {
    const ins = sqlite.prepare(`
      INSERT INTO properties (title, purpose, category, config, landmark, city, lat, lng, audience, rent, deposit, discount_pct, website, images_json, facilities_json, rules, contact_phone, contact_email, status, hidden_by_admin, hide_reason, is_featured, owner_email, rating, review_snippet, listing_plan_json, featured_plan_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    seed.properties.forEach(p => ins.run(
      p.title, p.purpose, p.category, p.config, p.landmark, p.city, p.lat, p.lng, p.audience,
      p.rent, p.deposit, p.discount_pct, p.website, p.images_json, p.facilities_json, p.rules,
      p.contact_phone, p.contact_email, p.status, p.hidden_by_admin ? 1 : 0, p.hide_reason,
      p.is_featured ? 1 : 0, p.owner_email, p.rating, p.review_snippet, p.listing_plan_json, p.featured_plan_json
    ));
  }
  if (sqlite.prepare('SELECT COUNT(*) AS c FROM feedbacks').get().c === 0) {
    const ins = sqlite.prepare('INSERT INTO feedbacks (user_name, property_name, role, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    seed.feedbacks.forEach(f => ins.run(f.user_name, f.property_name, f.role, f.rating, f.comment, f.created_at));
  }
  if (sqlite.prepare('SELECT COUNT(*) AS c FROM bookings').get().c === 0) {
    sqlite.prepare(`
      INSERT INTO bookings (booking_code, property_id, property_title, user_email, guest_name, guest_phone, hometown, purpose, notes, amount, razorpay_order_id, razorpay_payment_id, payment_status, escrow_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run('SH-1001', 1, 'T. Nagar Main Road Commercial Shop Space', 'tenant@gmail.com', 'Ananth Krishnan', '9876501234', 'Chennai, TN', 'Commercial / Business', 'Move-in 1st of next month', 40500, 'order_demo_1001', 'pay_demo_1001', 'DEMO_PAID', 'HELD_IN_ESCROW');
  }
}

const dbAdapter = {
  isSupabase: useSupabase,
  initDb,

  async findUserByEmail(email) {
    if (useSupabase) {
      const { data } = await supabase.from('users').select('*').eq('email', email).maybeSingle();
      return data;
    }
    return sqlite.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  async createUser({ name, email, password_hash, role, phone = '' }) {
    if (useSupabase) {
      const { data, error } = await supabase.from('users').insert({ name, email, password_hash, role, phone }).select().single();
      if (error) throw new Error(error.message);
      return data;
    }
    const info = sqlite.prepare('INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)').run(name, email, password_hash, role, phone);
    return { id: info.lastInsertRowid, name, email, role, phone };
  },

  async countUsers() {
    if (useSupabase) {
      const { count } = await supabase.from('users').select('*', { count: 'exact', head: true });
      return count || 0;
    }
    return sqlite.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  },

  async getPublicProperties() {
    if (useSupabase) {
      const { data } = await supabase.from('properties').select('*').eq('status', 'APPROVED').eq('hidden_by_admin', false).order('is_featured', { ascending: false }).order('id', { ascending: false });
      return (data || []).map(formatProperty);
    }
    return sqlite.prepare("SELECT * FROM properties WHERE status = 'APPROVED' AND hidden_by_admin = 0 ORDER BY is_featured DESC, id DESC").all().map(formatProperty);
  },

  async getAllProperties() {
    if (useSupabase) {
      const { data } = await supabase.from('properties').select('*').order('id', { ascending: false });
      return (data || []).map(formatProperty);
    }
    return sqlite.prepare('SELECT * FROM properties ORDER BY id DESC').all().map(formatProperty);
  },

  async getOwnerProperties(ownerEmail) {
    if (useSupabase) {
      const { data } = await supabase.from('properties').select('*').eq('owner_email', ownerEmail).order('id', { ascending: false });
      return (data || []).map(formatProperty);
    }
    return sqlite.prepare('SELECT * FROM properties WHERE owner_email = ? ORDER BY id DESC').all(ownerEmail).map(formatProperty);
  },

  async getPropertyById(id) {
    if (useSupabase) {
      const { data } = await supabase.from('properties').select('*').eq('id', id).maybeSingle();
      return data;
    }
    return sqlite.prepare('SELECT * FROM properties WHERE id = ?').get(id);
  },

  async createProperty(row) {
    if (useSupabase) {
      const { data, error } = await supabase.from('properties').insert(row).select().single();
      if (error) throw new Error(error.message);
      return data.id;
    }
    const info = sqlite.prepare(`
      INSERT INTO properties (title, purpose, category, config, landmark, city, audience, rent, deposit, discount_pct, website, images_json, facilities_json, rules, contact_phone, contact_email, status, is_featured, owner_email, review_snippet, listing_plan_json, featured_plan_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, 'Newly listed verified owner property.', ?, ?)
    `).run(
      row.title, row.purpose, row.category, row.config, row.landmark, row.city, row.audience,
      row.rent, row.deposit, row.website, row.images_json, row.facilities_json, row.rules,
      row.contact_phone, row.contact_email, row.is_featured ? 1 : 0, row.owner_email,
      row.listing_plan_json, row.featured_plan_json
    );
    return info.lastInsertRowid;
  },

  async updateProperty(id, fields) {
    if (useSupabase) {
      const { error } = await supabase.from('properties').update(fields).eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }
    const keys = Object.keys(fields);
    const sets = keys.map(k => `${k} = ?`).join(', ');
    const vals = keys.map(k => (typeof fields[k] === 'boolean' ? (fields[k] ? 1 : 0) : fields[k]));
    sqlite.prepare(`UPDATE properties SET ${sets} WHERE id = ?`).run(...vals, id);
  },

  async deleteProperty(id) {
    if (useSupabase) {
      await supabase.from('properties').delete().eq('id', id);
      return;
    }
    sqlite.prepare('DELETE FROM properties WHERE id = ?').run(id);
  },

  async createBooking(row) {
    if (useSupabase) {
      const { error } = await supabase.from('bookings').insert(row);
      if (error) throw new Error(error.message);
      return;
    }
    sqlite.prepare(`
      INSERT INTO bookings (booking_code, property_id, property_title, user_email, guest_name, guest_phone, hometown, purpose, notes, amount, razorpay_order_id, razorpay_payment_id, payment_status, escrow_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.booking_code, row.property_id, row.property_title, row.user_email, row.guest_name,
      row.guest_phone, row.hometown, row.purpose, row.notes, row.amount,
      row.razorpay_order_id, row.razorpay_payment_id, row.payment_status, row.escrow_status
    );
  },

  async getUserBookings(email) {
    if (useSupabase) {
      const { data } = await supabase.from('bookings').select('*').eq('user_email', email).order('id', { ascending: false });
      return data || [];
    }
    return sqlite.prepare('SELECT * FROM bookings WHERE user_email = ? ORDER BY id DESC').all(email);
  },

  async getAllBookings() {
    if (useSupabase) {
      const { data } = await supabase.from('bookings').select('*').order('id', { ascending: false });
      return data || [];
    }
    return sqlite.prepare('SELECT * FROM bookings ORDER BY id DESC').all();
  },

  async releaseBookingEscrow(id) {
    if (useSupabase) {
      await supabase.from('bookings').update({ escrow_status: 'RELEASED_TO_OWNER' }).eq('id', id);
      return;
    }
    sqlite.prepare("UPDATE bookings SET escrow_status = 'RELEASED_TO_OWNER' WHERE id = ?").run(id);
  },

  async getFeedbacks() {
    if (useSupabase) {
      const { data } = await supabase.from('feedbacks').select('*').order('id', { ascending: false });
      return (data || []).map(f => ({ id: f.id, user: f.user_name, property: f.property_name, role: f.role || 'USER', rating: f.rating, comment: f.comment, date: f.created_at }));
    }
    return sqlite.prepare('SELECT id, user_name AS user, property_name AS property, role, rating, comment, created_at AS date FROM feedbacks ORDER BY id DESC').all();
  },

  async createFeedback({ user_name, property_name, role = 'USER', rating, comment }) {
    const cleanRole = role === 'OWNER' ? 'OWNER' : 'USER';
    if (useSupabase) {
      const { error } = await supabase.from('feedbacks').insert({ user_name, property_name, role: cleanRole, rating, comment });
      if (error) throw new Error(error.message);
      return;
    }
    sqlite.prepare('INSERT INTO feedbacks (user_name, property_name, role, rating, comment) VALUES (?, ?, ?, ?, ?)').run(user_name, property_name, cleanRole, rating, comment);
  }
};

module.exports = dbAdapter;
