require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Razorpay = require('razorpay');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 4500;
const JWT_SECRET = process.env.JWT_SECRET || 'stayhub_tn_dev_secret_key';

const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();
const RAZORPAY_WEBHOOK_SECRET = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
const isRazorpayLive = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
const razorpay = isRazorpayLive ? new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET }) : null;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let dbInitPromise = null;
app.use(async (req, res, next) => {
  try {
    if (!dbInitPromise) dbInitPromise = db.initDb();
    await dbInitPromise;
    next();
  } catch (err) {
    dbInitPromise = null;
    res.status(500).json({ error: `Database initialization failed: ${err.message}` });
  }
});

function requireAuth(roles = []) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (roles.length && !roles.includes(payload.role)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }
      req.user = payload;
      next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }
  };
}

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    database: db.isSupabase ? 'supabase' : 'sqlite',
    payments: isRazorpayLive ? 'razorpay' : 'demo'
  });
});

/* ================= AUTH ROUTES ================= */
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role = 'USER', phone = '' } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const allowedRole = role === 'OWNER' ? 'OWNER' : 'USER';
    const cleanEmail = email.trim().toLowerCase();

    const existing = await db.findUserByEmail(cleanEmail);
    if (existing) return res.status(409).json({ error: 'Account already exists with this email' });

    const password_hash = bcrypt.hashSync(password, 10);
    const user = await db.createUser({
      name: name || cleanEmail.split('@')[0],
      email: cleanEmail,
      password_hash,
      role: allowedRole,
      phone
    });
    res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const cleanEmail = email.trim().toLowerCase();
    const user = await db.findUserByEmail(cleanEmail);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    res.json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/google', async (req, res) => {
  try {
    const { role = 'USER' } = req.body;
    const allowedRole = role === 'OWNER' ? 'OWNER' : 'USER';
    const email = allowedRole === 'OWNER' ? 'owner.google@stayhub.in' : 'tenant.google@gmail.com';
    let user = await db.findUserByEmail(email);
    if (!user) {
      const password_hash = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
      user = await db.createUser({
        name: allowedRole === 'OWNER' ? 'Google Owner' : 'Google Tenant',
        email,
        password_hash,
        role: allowedRole
      });
    }
    res.json({ token: signToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth(), (req, res) => {
  res.json({ user: req.user });
});

/* ================= PUBLIC PROPERTIES & STATS ================= */
app.get('/api/properties', async (req, res) => {
  try {
    const properties = await db.getPublicProperties();
    const userCount = await db.countUsers();
    const cities = new Set(properties.map(p => p.city));
    res.json({
      properties,
      stats: { listings: properties.length, cities: cities.size, users: 1450 + userCount }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= OWNER ROUTES ================= */
app.get('/api/owner/properties', requireAuth(['OWNER', 'ADMIN']), async (req, res) => {
  try {
    const properties = req.user.role === 'ADMIN'
      ? await db.getAllProperties()
      : await db.getOwnerProperties(req.user.email);
    res.json({ properties });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/properties/:id', requireAuth(['OWNER']), async (req, res) => {
  try {
    const prop = await db.getPropertyById(req.params.id);
    if (!prop) return res.status(404).json({ error: 'Property not found' });
    if (prop.owner_email !== req.user.email) return res.status(403).json({ error: 'Not your listing' });

    const b = req.body;
    const city = (b.landmark || prop.landmark).split(',').pop().trim() || prop.city;
    await db.updateProperty(prop.id, {
      title: b.title || prop.title,
      purpose: b.purpose || prop.purpose,
      category: b.category || prop.category,
      config: b.config || prop.config,
      landmark: b.landmark || prop.landmark,
      city,
      audience: b.audience ?? prop.audience,
      rent: Number(b.rent) || prop.rent,
      deposit: Number(b.deposit) || 0,
      website: b.website ?? prop.website,
      images_json: b.images && b.images.length ? JSON.stringify(b.images) : prop.images_json,
      facilities_json: b.facilities && b.facilities.length ? JSON.stringify(b.facilities) : prop.facilities_json,
      rules: b.rules ?? prop.rules,
      contact_phone: b.contact?.phone || prop.contact_phone,
      contact_email: b.contact?.email || prop.contact_email,
      status: 'PENDING'
    });
    res.json({ ok: true, message: 'Listing updated and moved to Pending Review.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/properties/:id', requireAuth(['OWNER']), async (req, res) => {
  try {
    const prop = await db.getPropertyById(req.params.id);
    if (!prop) return res.status(404).json({ error: 'Property not found' });
    if (prop.owner_email !== req.user.email) return res.status(403).json({ error: 'Not your listing' });
    await db.deleteProperty(prop.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= RAZORPAY & PAYMENT INTEGRATION ================= */
app.get('/api/payments/config', (req, res) => {
  res.json({ mode: isRazorpayLive ? 'razorpay' : 'demo', keyId: isRazorpayLive ? RAZORPAY_KEY_ID : null });
});

app.post('/api/payments/create-order', requireAuth(['USER', 'OWNER', 'ADMIN']), async (req, res) => {
  try {
    const { type, propertyId, listingPlan, featuredPlan } = req.body;
    let amountInr = 0;
    let description = '';

    if (type === 'BOOKING') {
      const prop = await db.getPropertyById(propertyId);
      if (!prop || prop.status !== 'APPROVED' || prop.hidden_by_admin) {
        return res.status(404).json({ error: 'Property not available for booking' });
      }
      amountInr = prop.discount_pct ? Math.round(prop.rent * (1 - prop.discount_pct / 100)) : prop.rent;
      description = `Escrow Booking: ${prop.title}`;
    } else if (type === 'OWNER_LISTING') {
      const planPrice = listingPlan && listingPlan.price !== undefined ? Number(listingPlan.price) : 0;
      const featPrice = featuredPlan && featuredPlan.price !== undefined ? Number(featuredPlan.price) : 0;
      amountInr = planPrice + featPrice;
      description = `${listingPlan?.duration || '1 Month Launch Offer'} + ${featuredPlan?.duration || 'Standard'}`;
      if (amountInr === 0) {
        return res.json({ mode: 'free', orderId: `order_free_${Date.now()}`, amountInr: 0, description });
      }
    } else {
      return res.status(400).json({ error: 'Invalid payment type' });
    }

    if (isRazorpayLive) {
      const order = await razorpay.orders.create({
        amount: Math.round(amountInr * 100),
        currency: 'INR',
        receipt: `stayhub_${Date.now()}`
      });
      return res.json({ mode: 'razorpay', keyId: RAZORPAY_KEY_ID, orderId: order.id, amountInr, description });
    }

    return res.json({ mode: 'demo', orderId: `order_demo_${Date.now()}`, amountInr, description });
  } catch (err) {
    res.status(502).json({ error: `Payment order failed: ${err.message}` });
  }
});

app.post('/api/payments/verify', requireAuth(['USER', 'OWNER', 'ADMIN']), async (req, res) => {
  try {
    const { type, orderId, paymentId, signature, isFree, bookingData, propertyData } = req.body;

    if (isRazorpayLive && !isFree) {
      const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex');
      if (expected !== signature) {
        return res.status(400).json({ error: 'Razorpay signature verification failed' });
      }
    }

    if (type === 'BOOKING') {
      const prop = await db.getPropertyById(bookingData?.propertyId);
      if (!prop) return res.status(404).json({ error: 'Property not found' });
      const amt = prop.discount_pct ? Math.round(prop.rent * (1 - prop.discount_pct / 100)) : prop.rent;
      const bookingCode = `SH-${Date.now().toString().slice(-6)}`;

      await db.createBooking({
        booking_code: bookingCode,
        property_id: prop.id,
        property_title: prop.title,
        user_email: req.user.email,
        guest_name: bookingData.guestName || req.user.name,
        guest_phone: bookingData.guestPhone || '',
        hometown: bookingData.hometown || '',
        purpose: bookingData.purpose || '',
        notes: bookingData.notes || '',
        amount: amt,
        razorpay_order_id: orderId || `order_demo_${Date.now()}`,
        razorpay_payment_id: paymentId || `pay_demo_${Date.now()}`,
        payment_status: isRazorpayLive ? 'PAID' : 'DEMO_PAID',
        escrow_status: 'HELD_IN_ESCROW'
      });

      return res.json({ ok: true, bookingCode, amount: amt, propertyTitle: prop.title });
    }

    if (type === 'OWNER_LISTING' && propertyData) {
      const b = propertyData;
      const city = (b.landmark || 'Chennai, Tamil Nadu').split(',').pop().trim() || 'Chennai';
      const defaultImgs = [
        'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80'
      ];
      const imgs = b.images && b.images.length ? b.images : defaultImgs;
      const facs = b.facilities && b.facilities.length ? b.facilities : ['24/7 Water'];
      const isFeatured = Boolean(b.featuredPlan && b.featuredPlan.duration !== 'Standard');

      const propertyId = await db.createProperty({
        title: b.title,
        purpose: b.purpose,
        category: b.category,
        config: b.config,
        landmark: b.landmark,
        city,
        audience: b.audience || 'Families, Professionals & Businesses',
        rent: Number(b.rent),
        deposit: Number(b.deposit) || 0,
        discount_pct: 0,
        website: b.website || '',
        images_json: JSON.stringify(imgs),
        facilities_json: JSON.stringify(facs),
        rules: b.rules || '',
        contact_phone: b.contact?.phone || '',
        contact_email: b.contact?.email || req.user.email,
        status: 'PENDING',
        is_featured: isFeatured,
        owner_email: req.user.email,
        review_snippet: 'Newly listed verified owner property.',
        listing_plan_json: JSON.stringify(b.listingPlan || { duration: '1 Month Plan', price: 499 }),
        featured_plan_json: JSON.stringify(b.featuredPlan || { duration: 'Standard', price: 0 })
      });
      return res.json({ ok: true, propertyId });
    }

    res.status(400).json({ error: 'Invalid verification payload' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payments/webhook', (req, res) => {
  if (RAZORPAY_WEBHOOK_SECRET) {
    const sig = req.headers['x-razorpay-signature'];
    const expected = crypto.createHmac('sha256', RAZORPAY_WEBHOOK_SECRET).update(JSON.stringify(req.body)).digest('hex');
    if (sig !== expected) return res.status(400).json({ error: 'Invalid webhook signature' });
  }
  res.json({ received: true });
});

app.get('/api/bookings/mine', requireAuth(['USER', 'OWNER', 'ADMIN']), async (req, res) => {
  try {
    const bookings = await db.getUserBookings(req.user.email);
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= FEEDBACK ROUTES ================= */
app.get('/api/feedbacks', async (req, res) => {
  try {
    const feedbacks = await db.getFeedbacks();
    res.json({ feedbacks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/feedbacks', async (req, res) => {
  try {
    const { user, property, role = 'USER', rating, comment } = req.body;
    if (!user || !comment) return res.status(400).json({ error: 'Name and review message are required' });
    const r = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
    await db.createFeedback({
      user_name: user.trim(),
      property_name: (property || 'StayHub TN Property').trim(),
      role: role === 'OWNER' ? 'OWNER' : 'USER',
      rating: r,
      comment: comment.trim()
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= ADMIN ROUTES ================= */
app.get('/api/admin/overview', requireAuth(['ADMIN']), async (req, res) => {
  try {
    const properties = await db.getAllProperties();
    const bookings = await db.getAllBookings();
    const feedbacks = await db.getFeedbacks();
    res.json({ properties, bookings, feedbacks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/properties/:id/status', requireAuth(['ADMIN']), async (req, res) => {
  try {
    const { status } = req.body;
    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    await db.updateProperty(req.params.id, { status });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/properties/:id/visibility', requireAuth(['ADMIN']), async (req, res) => {
  try {
    const { hiddenByAdmin, hideReason = '' } = req.body;
    await db.updateProperty(req.params.id, {
      hidden_by_admin: Boolean(hiddenByAdmin),
      hide_reason: hiddenByAdmin ? hideReason : ''
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/bookings/:id/release', requireAuth(['ADMIN']), async (req, res) => {
  try {
    await db.releaseBookingEscrow(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const pageRoutes = {
  '/': 'index.html',
  '/listings': 'listings.html',
  '/saved': 'saved.html',
  '/bookings': 'bookings.html',
  '/feedback': 'feedback.html',
  '/login': 'login.html',
  '/owner-login': 'owner-login.html',
  '/owner': 'owner.html',
  '/admin': 'admin.html',
  '/terms': 'terms.html',
  '/privacy': 'privacy.html'
};

Object.entries(pageRoutes).forEach(([routePath, fileName]) => {
  app.get(routePath, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', fileName));
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  db.initDb()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`StayHub TN server running at http://localhost:${PORT}`);
        console.log(`Database mode: ${db.isSupabase ? 'Supabase (PostgreSQL)' : 'Local SQLite (set SUPABASE_SECRET_KEY in .env for Supabase)'}`);
        console.log(`Payment gateway mode: ${isRazorpayLive ? 'Razorpay Live/Test' : 'Demo Secure Checkout'}`);
      });
    })
    .catch(err => {
      console.error('Database initialization failed:', err.message);
      process.exit(1);
    });
}

module.exports = app;
