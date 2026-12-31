const SAVED_KEY = 'stayhub_tn_saved_ids';
const TOKEN_KEY = 'stayhub_tn_jwt';

let currentSession = null;
let savedIds = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
let allPublicProperties = [];
let activeDetailId = null;
let currentOrderPayload = null;
let pendingOwnerProp = null;

const FALLBACK_PROPERTIES = [
  { id: 1, title: 'T. Nagar Main Road Commercial Shop Space', purpose: 'RENT', category: 'SHOP', config: 'Commercial Shop', landmark: 'T. Nagar, Chennai', city: 'Chennai', lat: 13.0418, lng: 80.2341, audience: 'Retail Showroom, Boutique & Office', rent: 45000, deposit: 200000, discountPct: 10, website: 'https://tnagar-shops.example.com', images: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1567449303078-57ad995bd301?auto=format&fit=crop&w=800&q=80'], facilities: ['Prime Road Facing', '3-Phase Power', 'Covered Parking', 'CCTV Security'], rules: '• Ideal for retail, textile, or electronics showroom', contact: { phone: '+919876543210', email: 'darkgenisisapex@gmail.com' }, isFeatured: true, rating: 4.8, reviewSnippet: 'Prime footfall location with clean 3-phase power setup.' },
  { id: 2, title: 'Peelamedu Luxury 3 BHK Independent House', purpose: 'LEASE', category: 'HOME', config: '3 BHK House', landmark: 'Peelamedu, Coimbatore', city: 'Coimbatore', lat: 11.0285, lng: 77.0020, audience: 'Families & Executives', rent: 1200000, deposit: 50000, discountPct: 0, website: '', images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80'], facilities: ['Covered Parking', '24/7 Water', '3-Phase Power', 'Power Backup'], rules: '• 3 Years lease period with renewal option', contact: { phone: '+919443322110', email: 'darkgenisisapex@gmail.com' }, isFeatured: true, rating: 4.9, reviewSnippet: 'Spacious gated house near IT corridor with zero brokerage fees.' },
  { id: 3, title: 'Fairlands Furnished Single Studio Room', purpose: 'RENT', category: 'ROOM', config: 'Single Room', landmark: 'Fairlands, Salem', city: 'Salem', lat: 11.6746, lng: 78.1460, audience: 'Working Professionals & Students', rent: 7500, deposit: 20000, discountPct: 10, website: '', images: ['https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80'], facilities: ['Furnished / AC', 'High-Speed WiFi', 'Attached Bath', '24/7 Water'], rules: '• Suitable for working professionals or students', contact: { phone: '+919789012345', email: 'darkgenisisapex@gmail.com' }, isFeatured: true, rating: 4.7, reviewSnippet: 'Clean furnished room with fast Wi-Fi and peaceful neighborhood.' }
];

const FALLBACK_FEEDBACKS = [
  { user: 'Priya Sundaram', property: 'Peelamedu 3 BHK House, Coimbatore', role: 'USER', rating: 5, comment: 'Finding a direct lease house in Coimbatore without broker fees saved us ₹40,000!', date: '2026-11-18' },
  { user: 'Ramesh Babu', property: 'T. Nagar Commercial Shop, Chennai', role: 'OWNER', rating: 5, comment: 'Listed my commercial showroom on StayHub TN and got genuine tenant inquiries in 2 days.', date: '2026-11-24' },
  { user: 'Karthik Raja', property: 'Fairlands Studio Room, Salem', role: 'USER', rating: 4, comment: 'Clean room, accurate photos, and smooth online booking proof at check-in.', date: '2026-11-29' }
];

async function fetchPublicProperties() {
  try {
    const data = await api('/api/properties');
    return { properties: data.properties || FALLBACK_PROPERTIES, stats: data.stats || { listings: 3, cities: 3, users: 1450 } };
  } catch {
    return { properties: FALLBACK_PROPERTIES, stats: { listings: FALLBACK_PROPERTIES.length, cities: 3, users: 1450 } };
  }
}

async function fetchPublicFeedbacks() {
  try {
    const data = await api('/api/feedbacks');
    return data.feedbacks || FALLBACK_FEEDBACKS;
  } catch {
    return FALLBACK_FEEDBACKS;
  }
}

async function api(url, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function openModal(id) { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

function showAlert(msg, title = 'Notice') {
  ensureSharedModals();
  document.getElementById('alert-title').innerText = title;
  document.getElementById('alert-msg').innerText = msg;
  openModal('modal-custom-alert');
}

function buildNavLinks(activePage) {
  if (activePage === 'admin') {
    const tab = new URLSearchParams(location.search).get('tab') || 'pending';
    return `
      <a class="nav-tab ${tab === 'pending' ? 'active' : ''}" href="/admin?tab=pending">Pending &amp; Renewals</a>
      <a class="nav-tab ${tab === 'all' ? 'active' : ''}" href="/admin?tab=all">All Listings</a>
      <a class="nav-tab ${tab === 'escrow' ? 'active' : ''}" href="/admin?tab=escrow">Payments</a>
      <a class="nav-tab ${tab === 'feedbacks' ? 'active' : ''}" href="/admin?tab=feedbacks">Feedbacks</a>
    `;
  }
  if (activePage === 'owner' || activePage === 'owner-login' || (currentSession?.role === 'OWNER' && activePage === 'feedback')) {
    return `
      <a class="nav-tab ${activePage === 'owner' ? 'active' : ''}" href="/owner">Owner Dashboard</a>
      <a class="nav-tab ${activePage === 'feedback' ? 'active' : ''}" href="/feedback">Feedback</a>
    `;
  }
  return `
    <a class="nav-tab ${activePage === 'home' ? 'active' : ''}" href="/">Home</a>
    <a class="nav-tab ${activePage === 'listings' ? 'active' : ''}" href="/listings">Listings</a>
    <a class="nav-tab ${activePage === 'saved' ? 'active' : ''}" href="/saved">Saved (<span id="saved-count">${savedIds.length}</span>)</a>
    <a class="nav-tab ${activePage === 'bookings' ? 'active' : ''}" href="/bookings">My Bookings</a>
    <a class="nav-tab ${activePage === 'feedback' ? 'active' : ''}" href="/feedback">Feedback</a>
  `;
}

function injectLayout(activePage) {
  window._activePage = activePage;
  const headerEl = document.getElementById('app-header');
  if (headerEl) {
    headerEl.innerHTML = `
      <div class="header-inner">
        <a class="brand-group" href="/">
          <div class="brand-logo-box">🏡</div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="brand-wordmark">StayHub TN</span>
            <span class="brand-sub-pill"><img src="/dga-logo.jpg" alt="DGA" style="width:18px; height:18px; border-radius:50%; object-fit:cover;"> Dark Genesis Apex</span>
          </div>
        </a>
        <nav id="user-nav">${buildNavLinks(activePage)}</nav>
        <div class="header-actions" id="header-actions"></div>
      </div>
    `;
  }

  const footerEl = document.getElementById('app-footer');
  if (footerEl) {
    footerEl.innerHTML = `
      <div class="footer-grid">
        <div class="footer-col">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
            <img src="/dga-logo.jpg" alt="DGA" style="width:36px; height:36px; border-radius:50%; object-fit:cover; border:1.5px solid #fcd34d;">
            <h4 style="margin:0;">🏡 StayHub TN</h4>
          </div>
          <p style="font-size:0.84rem; line-height:1.6;">Tamil Nadu's direct marketplace for House, Commercial Shop &amp; Room Rentals and Leases with ₹0 brokerage.</p>
        </div>
        <div class="footer-col">
          <h4>Tenant &amp; Lessee</h4>
          <a href="/">Home</a>
          <a href="/listings">Browse properties</a>
          <a href="/saved">Saved properties</a>
          <a href="/bookings">My Bookings</a>
          <a href="/feedback">Feedback</a>
          <a href="/login">Sign in or create account</a>
        </div>
        <div class="footer-col">
          <h4>Property Owners</h4>
          <a href="/owner-login">List your property</a>
          <a href="/owner">Owner Dashboard</a>
          <a href="/terms#owner-terms">Owner Terms &amp; Launch Offer</a>
          <a href="/listings?near=1">Properties Near Me</a>
        </div>
        <div class="footer-col">
          <h4>Before you book &amp; Legal</h4>
          <p style="font-size:0.8rem; color:#94a3b8; margin-bottom:8px;">Verify agreement tenure, deposit, and facilities directly with the owner.</p>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
          <a href="mailto:darkgenisisapex@gmail.com">Ask a booking question</a>
        </div>
        <div class="footer-col">
          <h4>Support (DGA Tech)</h4>
          <a href="mailto:DarkGenisisApex@gmail.com">DarkGenisisApex@gmail.com</a>
          <a href="tel:+919176287736">+91 9176287736</a>
          <a href="tel:+918667063662">+91 8667063662</a>
          <span style="font-size:0.82rem; display:block; margin-bottom:7px;">Tamil Nadu, India</span>
          <button class="footer-link" onclick="window.scrollTo({top:0, behavior:'smooth'})">↑ Back to top</button>
        </div>
      </div>
      <div class="dga-banner">
        <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
          <img src="/dga-logo.jpg" alt="Dark Genesis Apex" style="width:48px; height:48px; border-radius:12px; object-fit:cover; border:2px solid #d97706; background:#fff; padding:2px;">
          <div>
            <div style="font-size:0.98rem; font-weight:800; color:#fff;">Product of Dark Genesis Apex (<button id="secret-dga-admin-btn" onclick="openAdminLogin()" style="color:#fff; text-decoration:none; font-size:0.98rem; font-weight:800; background:none; border:none; padding:0; cursor:pointer;">DGA Tech</button>)</div>
            <div class="footer-motto">“A powerful new beginning that rises to the highest level.”</div>
          </div>
        </div>
        <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
          <span style="border:1px solid rgba(255,255,255,0.22); border-radius:999px; padding:4px 12px; font-size:0.75rem; color:#e2e8f0; background:rgba(255,255,255,0.05);">Enterprise Quality • Verified Digital Platform</span>
          <a href="mailto:DarkGenisisApex@gmail.com" style="font-size:0.78rem; color:#94a3b8; text-decoration:none;">DarkGenisisApex@gmail.com</a>
          <a href="tel:+919176287736" style="font-size:0.76rem; color:#94a3b8; text-decoration:none;">📞 +91 9176287736</a>
          <a href="tel:+918667063662" style="font-size:0.76rem; color:#94a3b8; text-decoration:none;">📞 +91 8667063662</a>
        </div>
      </div>
      <div style="text-align:center; font-size:0.8rem; color:#94a3b8;">
        &copy; 2026 StayHub TN • Product of Dark Genesis Apex (DGA Tech)
      </div>
    `;
  }
  ensureSharedModals();
}

function ensureSharedModals() {
  if (document.getElementById('modal-custom-alert')) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = `
    <div id="modal-pg-details" class="modal-overlay">
      <div class="modal-box">
        <div class="modal-head">
          <h3 id="det-title" style="font-size:1.15rem; font-weight:800;">Property Details</h3>
          <button class="btn btn-outline btn-sm" onclick="closeModal('modal-pg-details')">Close</button>
        </div>
        <div class="modal-body">
          <div class="card-img-wrap" style="height:230px; border-radius:12px; margin-bottom:14px;">
            <div class="card-carousel-track" id="det-carousel"></div>
            <div class="card-img-counter" id="det-img-counter">1 / 3</div>
            <button class="gallery-nav prev" onclick="scrollDetailCarousel(-1)">‹</button>
            <button class="gallery-nav next" onclick="scrollDetailCarousel(1)">›</button>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
            <div>
              <div id="det-badges" style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:6px;"></div>
              <div id="det-location" style="font-size:0.88rem; color:var(--muted);">📍 Location</div>
            </div>
            <div style="text-align:right;">
              <div id="det-price" style="font-size:1.35rem; font-weight:800; color:var(--primary);">₹0</div>
              <div style="font-size:0.8rem; color:var(--muted);">Security Deposit: <b id="det-deposit">₹0</b></div>
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <h4 style="font-size:0.86rem; margin-bottom:6px;">Included Facilities &amp; Features</h4>
            <div id="det-facilities" class="card-spec-row"></div>
          </div>
          <div style="background:var(--accent-light); border:1px solid #fde68a; border-radius:10px; padding:12px; margin-bottom:12px;">
            <h4 style="font-size:0.86rem; color:var(--accent-dark); margin-bottom:4px;">📋 Property Rules &amp; Lease Terms</h4>
            <p id="det-rules" style="font-size:0.82rem; color:#92400e; white-space:pre-line;"></p>
          </div>
          <div style="background:#f8fafc; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
            <h4 style="font-size:0.86rem; margin-bottom:8px;">Owner Contact</h4>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <a id="det-call" href="#" class="btn btn-primary btn-sm">📞 Call Owner</a>
              <a id="det-wa" href="#" target="_blank" class="btn btn-wa btn-sm">💬 WhatsApp</a>
              <a id="det-email" href="#" class="btn btn-outline btn-sm">✉️ Email</a>
              <a id="det-web" href="#" target="_blank" class="btn btn-outline btn-sm">🌐 Website</a>
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <h4 style="font-size:0.86rem; margin-bottom:6px;">Location Map View</h4>
            <iframe id="det-map" style="width:100%; height:180px; border:1px solid var(--border); border-radius:10px;" loading="lazy"></iframe>
          </div>
          <div style="background:var(--primary-light); border:1px solid #c7d2fe; border-radius:10px; padding:12px; font-size:0.82rem; color:#3730a3;">
            ⚡ <b>10% First-Booking Offer</b> — Applicable when booking/reserving through StayHub TN for the first time with ₹0 brokerage.
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-outline" onclick="toggleSave(activeDetailId)">❤️ Save / Unsave</button>
          <button class="btn btn-outline" onclick="closeModal('modal-pg-details')">Close</button>
          <button class="btn btn-primary" onclick="startBookingFlow()">Proceed to Book</button>
        </div>
      </div>
    </div>

    <div id="modal-booking" class="modal-overlay">
      <div class="modal-box" style="max-width:520px;">
        <div class="modal-head">
          <h3 style="font-size:1.1rem; font-weight:800;">Property Booking &amp; Check-In Details</h3>
          <button class="btn btn-outline btn-sm" onclick="closeModal('modal-booking')">Close</button>
        </div>
        <div class="modal-body">
          <div id="bk-summary" style="background:var(--primary-light); padding:10px 12px; border-radius:8px; font-size:0.84rem; margin-bottom:14px;"></div>
          <div class="form-group"><label>Full Name</label><input type="text" id="bk-name" placeholder="Your full name"></div>
          <div class="form-group"><label>10-Digit Mobile Number</label><input type="tel" id="bk-phone" placeholder="9876543210"></div>
          <div class="form-group"><label>Email Address</label><input type="email" id="bk-email" placeholder="you@gmail.com"></div>
          <div class="form-group"><label>Hometown / Native Place</label><input type="text" id="bk-hometown" placeholder="e.g. Madurai, Tamil Nadu"></div>
          <div class="form-group">
            <label>Purpose of Stay / Lease</label>
            <select id="bk-purpose">
              <option value="Family / Residential">Family / Residential</option>
              <option value="Commercial / Business">Commercial / Business</option>
              <option value="Working Professional / Student">Working Professional / Student</option>
            </select>
          </div>
          <div class="form-group"><label>Move-In / Agreement Notes</label><textarea id="bk-notes" rows="2"></textarea></div>
          <div style="background:#f8fafc; border:1px solid var(--border); border-radius:10px; padding:12px; font-size:0.83rem;">
            <div style="font-weight:700; margin-bottom:6px; color:var(--primary);">💳 Payment &amp; Escrow Breakdown</div>
            <div style="display:flex; justify-content:space-between;"><span>Booking Amount:</span><b id="bk-pay-amt">₹0</b></div>
            <div style="display:flex; justify-content:space-between;"><span>Platform / Brokerage Fee:</span><b style="color:var(--success);">₹0</b></div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-outline" onclick="closeModal('modal-booking')">Cancel</button>
          <button class="btn btn-primary" onclick="initiatePayment('BOOKING')">Proceed to Payment</button>
        </div>
      </div>
    </div>

    <div id="modal-payment-gateway" class="modal-overlay">
      <div class="modal-box" style="max-width:440px;">
        <div class="modal-head">
          <h3 style="font-size:1.05rem; font-weight:800;">🔒 Demo Secure Checkout</h3>
          <button class="btn btn-outline btn-sm" onclick="closeModal('modal-payment-gateway')">Cancel</button>
        </div>
        <div class="modal-body">
          <div style="background:#f8fafc; border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:0.85rem; color:var(--muted);" id="pg-desc">Amount</span>
            <b style="font-size:1.2rem; color:var(--primary);" id="pg-amount">₹0</b>
          </div>
          <div class="pg-method-tabs">
            <button class="pg-method-tab active" onclick="selectPgMethod(this)">UPI / QR</button>
            <button class="pg-method-tab" onclick="selectPgMethod(this)">Card</button>
            <button class="pg-method-tab" onclick="selectPgMethod(this)">NetBanking</button>
          </div>
          <div class="form-group"><label>UPI ID / Reference</label><input type="text" id="pg-ref" value="tenant@okaxis"></div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-success" style="width:100%;" onclick="completeDemoPayment()">Pay Securely &amp; Confirm</button>
        </div>
      </div>
    </div>

    <div id="modal-admin-login" class="modal-overlay">
      <div class="modal-box" style="max-width:400px;">
        <div class="modal-head" style="background:#0f172a; color:#fff; border-bottom:2px solid var(--accent);">
          <h3 style="font-size:1.05rem;">⚡ Master Admin Console</h3>
          <button class="btn btn-outline btn-sm" onclick="closeModal('modal-admin-login')">Close</button>
        </div>
        <div class="modal-body">
          <div class="form-group"><label>Admin Email</label><input type="email" id="adm-email" value="darkgenisisapex@gmail.com"></div>
          <div class="form-group"><label>Password</label><input type="password" id="adm-pass" value="admin123"></div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-accent" style="width:100%;" onclick="submitAdminLogin()">Authenticate &amp; Enter Console</button>
        </div>
      </div>
    </div>

    <div id="modal-custom-alert" class="modal-overlay">
      <div class="modal-box" style="max-width:400px;">
        <div class="modal-head"><h3 id="alert-title" style="font-size:1.05rem; font-weight:800;">Notice</h3></div>
        <div class="modal-body"><p id="alert-msg" style="font-size:0.9rem; white-space:pre-line;"></p></div>
        <div class="modal-foot"><button class="btn btn-primary" style="width:100%;" onclick="closeModal('modal-custom-alert')">OK</button></div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
}

function renderHeaderActions() {
  const nav = document.getElementById('user-nav');
  if (nav && window._activePage) nav.innerHTML = buildNavLinks(window._activePage);
  const box = document.getElementById('header-actions');
  const cnt = document.getElementById('saved-count');
  if (cnt) cnt.innerText = savedIds.length;
  if (!box) return;
  if (!currentSession) {
    box.innerHTML = `
      <a class="btn btn-primary btn-sm" href="/login">Sign in</a>
      <a class="btn btn-accent btn-sm" href="/owner-login">List Property +</a>
    `;
  } else if (currentSession.role === 'USER') {
    box.innerHTML = `
      <span id="header-user-tag">${currentSession.email.split('@')[0]}</span>
      <a class="btn btn-outline btn-sm" href="/bookings">My Bookings</a>
      <button class="btn btn-danger btn-sm" onclick="logout()">Sign out</button>
    `;
  } else {
    const dashUrl = currentSession.role === 'ADMIN' ? '/admin' : '/owner';
    const dashLabel = currentSession.role === 'ADMIN' ? 'Admin Console' : 'Owner Dashboard';
    box.innerHTML = `
      <span id="header-user-tag">${currentSession.email.split('@')[0]} (${currentSession.role})</span>
      ${currentSession.role === 'OWNER' ? '<a class="btn btn-outline btn-sm" href="/owner#owner-notifications-area" title="Owner Notifications">🔔</a>' : ''}
      <a class="btn btn-outline btn-sm" href="${dashUrl}">${dashLabel}</a>
      <button class="btn btn-danger btn-sm" onclick="logout()">Sign out</button>
    `;
  }
}

async function restoreSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    try {
      const me = await api('/api/auth/me');
      currentSession = me.user;
    } catch {
      localStorage.removeItem(TOKEN_KEY);
    }
  }
  renderHeaderActions();
}

function openAdminLogin() {
  if (currentSession && currentSession.role === 'ADMIN') {
    window.location.href = '/admin';
  } else {
    openModal('modal-admin-login');
  }
}

async function submitAdminLogin() {
  const email = document.getElementById('adm-email').value.trim();
  const password = document.getElementById('adm-pass').value;
  try {
    const res = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (res.user.role !== 'ADMIN') { showAlert('This account does not have Master Admin privileges.', 'Access Denied'); return; }
    localStorage.setItem(TOKEN_KEY, res.token);
    window.location.href = '/admin';
  } catch (err) {
    showAlert(err.message, 'Access Denied');
  }
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  window.location.href = '/';
}

function buildPropertyCard(p) {
  const card = document.createElement('div');
  card.className = `card${p.isFeatured ? ' card-featured' : ''}`;
  const isSaved = savedIds.includes(p.id);
  const isLease = p.purpose === 'LEASE';
  const catLabel = p.category === 'HOME' ? 'House' : (p.category === 'SHOP' ? 'Shop' : 'Room');
  const finalPrice = p.discountPct ? Math.round(p.rent * (1 - p.discountPct / 100)) : p.rent;

  card.innerHTML = `
    <div class="card-top-header">
      <div class="card-top-row">
        <h3>${p.title}</h3>
        ${p.isFeatured ? '<span class="badge badge-featured">⚡ Featured</span>' : ''}
      </div>
      <div class="card-loc">📍 ${p.landmark}${p._dist ? ` · ${p._dist.toFixed(1)} km` : ''}</div>
    </div>
    <div class="card-img-wrap">
      <div class="card-carousel-track" id="track-${p.id}">
        ${p.images.map(src => `<img src="${src}" alt="${p.title}">`).join('')}
      </div>
      ${p.discountPct ? `<div class="card-discount-ribbon">${p.discountPct}% OFF</div>` : ''}
      <div class="card-img-counter" id="cnt-${p.id}">1 / ${p.images.length}</div>
      <button class="card-like-btn ${isSaved ? 'saved' : ''}" onclick="toggleSave(${p.id}, event)" title="Save property">${isSaved ? '❤️' : '🤍'}</button>
      ${p.images.length > 1 ? `
        <button class="gallery-nav prev" onclick="slideCard(${p.id}, -1)">‹</button>
        <button class="gallery-nav next" onclick="slideCard(${p.id}, 1)">›</button>
      ` : ''}
    </div>
    <div class="card-body">
      <div class="card-badges-row">
        <span class="badge badge-info">${p.purpose}</span>
        <span class="badge badge-muted">${catLabel}</span>
        <span class="badge badge-muted">${p.config}</span>
      </div>
      <div class="card-audience">Ideal for: ${p.audience || 'Tenants & Lessees'}</div>
      <div class="card-spec-row">
        <span class="card-spec-pill">Deposit: ₹${p.deposit.toLocaleString('en-IN')}</span>
        ${p.facilities.slice(0, 2).map(f => `<span class="card-spec-pill">${f}</span>`).join('')}
      </div>
      <div class="card-stars">${'★'.repeat(Math.round(p.rating))} (${Number(p.rating).toFixed(1)})</div>
      <div class="card-review">"${p.reviewSnippet || 'Verified direct owner listing with transparent terms.'}"</div>
      <div class="card-price">
        <span class="price-now">₹${finalPrice.toLocaleString('en-IN')}</span>
        ${p.discountPct ? `<span class="price-old">₹${p.rent.toLocaleString('en-IN')}</span>` : ''}
        <span class="price-unit">${isLease ? '/ lease sum' : (p.discountPct ? '/ 1st mo' : '/ month')}</span>
      </div>
      <button class="btn btn-primary" style="width:100%;" onclick="openDetailModal(${p.id})">View Details &amp; Book</button>
    </div>
  `;
  return card;
}

function slideCard(id, dir) {
  const track = document.getElementById(`track-${id}`);
  const cnt = document.getElementById(`cnt-${id}`);
  const imgs = track.querySelectorAll('img').length;
  const w = track.clientWidth;
  const nextIdx = Math.max(0, Math.min(imgs - 1, Math.round(track.scrollLeft / w) + dir));
  track.scrollTo({ left: nextIdx * w, behavior: 'smooth' });
  cnt.innerText = `${nextIdx + 1} / ${imgs}`;
}

function toggleSave(id, ev) {
  if (ev) ev.stopPropagation();
  if (savedIds.includes(id)) savedIds = savedIds.filter(x => x !== id);
  else savedIds.push(id);
  localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
  renderHeaderActions();
  if (typeof window.onSavedUpdated === 'function') window.onSavedUpdated();
}

function openDetailModal(id, customList) {
  activeDetailId = id;
  const p = (customList || allPublicProperties).find(x => x.id === id);
  if (!p) return;
  const isLease = p.purpose === 'LEASE';
  const finalPrice = p.discountPct ? Math.round(p.rent * (1 - p.discountPct / 100)) : p.rent;

  document.getElementById('det-title').innerText = p.title;
  document.getElementById('det-carousel').innerHTML = p.images.map(s => `<img src="${s}" alt="${p.title}">`).join('');
  document.getElementById('det-img-counter').innerText = `1 / ${p.images.length}`;
  document.getElementById('det-badges').innerHTML = `
    <span class="badge badge-info">${p.purpose}</span>
    <span class="badge badge-muted">${p.category === 'HOME' ? 'House' : (p.category === 'SHOP' ? 'Shop' : 'Room')}</span>
    <span class="badge badge-muted">${p.config}</span>
  `;
  document.getElementById('det-location').innerText = `📍 ${p.landmark}`;
  document.getElementById('det-price').innerHTML = `₹${finalPrice.toLocaleString('en-IN')} <span style="font-size:0.8rem; color:var(--muted);">${isLease ? '/ lease' : '/ month'}</span>`;
  document.getElementById('det-deposit').innerText = `₹${p.deposit.toLocaleString('en-IN')}`;
  document.getElementById('det-facilities').innerHTML = p.facilities.map(f => `<span class="card-spec-pill">${f}</span>`).join('');
  document.getElementById('det-rules').innerText = p.rules || 'Standard rental/lease agreement applies.';
  const cleanPhone = p.contact.phone.replace(/[^0-9]/g, '');
  document.getElementById('det-call').href = `tel:${p.contact.phone}`;
  document.getElementById('det-wa').href = `https://wa.me/${cleanPhone}`;
  document.getElementById('det-email').href = `mailto:${p.contact.email}`;
  const webEl = document.getElementById('det-web');
  if (p.website) { webEl.href = p.website; webEl.style.display = 'inline-flex'; }
  else { webEl.style.display = 'none'; }
  document.getElementById('det-map').src = `https://maps.google.com/maps?q=${encodeURIComponent(p.landmark + ', Tamil Nadu')}&output=embed`;
  openModal('modal-pg-details');
}

function scrollDetailCarousel(dir) {
  const track = document.getElementById('det-carousel');
  const imgs = track.querySelectorAll('img').length;
  const w = track.clientWidth;
  const nextIdx = Math.max(0, Math.min(imgs - 1, Math.round(track.scrollLeft / w) + dir));
  track.scrollTo({ left: nextIdx * w, behavior: 'smooth' });
  document.getElementById('det-img-counter').innerText = `${nextIdx + 1} / ${imgs}`;
}

function startBookingFlow() {
  closeModal('modal-pg-details');
  if (!currentSession) {
    window.location.href = '/login';
    return;
  }
  const p = allPublicProperties.find(x => x.id === activeDetailId);
  const finalPrice = p.discountPct ? Math.round(p.rent * (1 - p.discountPct / 100)) : p.rent;
  document.getElementById('bk-summary').innerHTML = `<b>${p.title}</b><br>${p.config} (${p.purpose}) · Booking Amount: <b>₹${finalPrice.toLocaleString('en-IN')}</b> · ₹0 Brokerage`;
  document.getElementById('bk-pay-amt').innerText = `₹${finalPrice.toLocaleString('en-IN')}`;
  document.getElementById('bk-email').value = currentSession.email;
  document.getElementById('bk-name').value = currentSession.name || '';
  openModal('modal-booking');
}

async function initiatePayment(type) {
  try {
    let body = { type };
    if (type === 'BOOKING') {
      const name = document.getElementById('bk-name').value.trim();
      const phone = document.getElementById('bk-phone').value.trim();
      if (!name || !phone) { showAlert('Please enter your Full Name and 10-digit Mobile Number.'); return; }
      body.propertyId = activeDetailId;
    } else {
      body.listingPlan = window.selectedListingPlan;
      body.featuredPlan = window.selectedFeaturedPlan;
    }
    const order = await api('/api/payments/create-order', { method: 'POST', body: JSON.stringify(body) });
    currentOrderPayload = { type, order };
    if (type === 'BOOKING') closeModal('modal-booking');

    if (order.mode === 'free') {
      await verifyAndFinalizePayment(order.orderId, 'free_launch_offer', 'free', true);
    } else if (order.mode === 'razorpay' && window.Razorpay) {
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: Math.round(order.amountInr * 100),
        currency: 'INR',
        name: 'StayHub TN',
        description: order.description,
        order_id: order.orderId,
        handler: async resp => verifyAndFinalizePayment(resp.razorpay_order_id, resp.razorpay_payment_id, resp.razorpay_signature, false),
        prefill: { email: currentSession?.email || '' },
        theme: { color: '#4f46e5' }
      });
      rzp.open();
    } else {
      document.getElementById('pg-desc').innerText = order.description;
      document.getElementById('pg-amount').innerText = `₹${order.amountInr.toLocaleString('en-IN')}`;
      openModal('modal-payment-gateway');
    }
  } catch (err) {
    showAlert(err.message, 'Payment Error');
  }
}

function selectPgMethod(btn) {
  document.querySelectorAll('.pg-method-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

async function completeDemoPayment() {
  closeModal('modal-payment-gateway');
  await verifyAndFinalizePayment(currentOrderPayload.order.orderId, `pay_demo_${Date.now()}`, 'demo_sig', false);
}

async function verifyAndFinalizePayment(orderId, paymentId, signature, isFree = false) {
  try {
    const type = currentOrderPayload.type;
    const payload = { type, orderId, paymentId, signature, isFree };
    if (type === 'BOOKING') {
      payload.bookingData = {
        propertyId: activeDetailId,
        guestName: document.getElementById('bk-name').value.trim(),
        guestPhone: document.getElementById('bk-phone').value.trim(),
        hometown: document.getElementById('bk-hometown').value.trim(),
        purpose: document.getElementById('bk-purpose').value,
        notes: document.getElementById('bk-notes').value.trim()
      };
    } else {
      payload.propertyData = pendingOwnerProp;
    }
    const res = await api('/api/payments/verify', { method: 'POST', body: JSON.stringify(payload) });
    if (type === 'BOOKING') {
      showAlert(`Booking Confirmed! (ID: ${res.bookingCode})\n\nProperty: ${res.propertyTitle}\nAmount Held in Escrow: ₹${res.amount.toLocaleString('en-IN')}\nView your Official Booking Proof on the My Bookings page.`, 'Booking Confirmed');
    } else {
      pendingOwnerProp = null;
      closeModal('modal-owner-add-pg');
      if (typeof window.onOwnerUpdated === 'function') window.onOwnerUpdated();
      showAlert('Payment verified & property submitted for Admin Verification!', 'Listing Submitted');
    }
  } catch (err) {
    showAlert(err.message, 'Verification Failed');
  }
}
