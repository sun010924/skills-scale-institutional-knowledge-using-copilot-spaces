/* =====================================================
   Trip Manager – Application Logic
   ===================================================== */

// ── State ────────────────────────────────────────────
const state = {
  currentUser: null,
  trips: [],
  activeTrip: null,
  activeTab: 'destinations',
};

// Demo credentials (client-side only for this prototype).
// NOTE: In a production app, authentication must be handled server-side
// (e.g. JWT / OAuth) — never store real credentials in client code.
const DEMO_USERS = [
  { username: 'demo',  password: 'demo123',  name: 'Demo User' },
  { username: 'admin', password: 'admin123', name: 'Admin' },
];

// Accommodation data catalogue
const ACCOM_DB = [
  {
    id: 1, name: 'Ocean View Suites', location: 'Miami Beach, FL',
    type: 'Hotel', price: 189, rating: 4.8,
    amenities: ['Free WiFi', 'Pool', 'Spa', 'Gym', 'Breakfast'],
    icon: '🏨',
  },
  {
    id: 2, name: 'Mountain Retreat Lodge', location: 'Aspen, CO',
    type: 'Lodge', price: 245, rating: 4.9,
    amenities: ['Free WiFi', 'Fireplace', 'Hot Tub', 'Parking'],
    icon: '🏔️',
  },
  {
    id: 3, name: 'City Center Hostel', location: 'New York, NY',
    type: 'Hostel', price: 49, rating: 4.2,
    amenities: ['Free WiFi', 'Lounge', '24h Reception'],
    icon: '🏙️',
  },
  {
    id: 4, name: 'Beachside Bungalow', location: 'Malibu, CA',
    type: 'Vacation Rental', price: 320, rating: 4.7,
    amenities: ['Beach Access', 'Kitchen', 'Free WiFi', 'BBQ'],
    icon: '🏖️',
  },
  {
    id: 5, name: 'Historic Downtown Inn', location: 'Charleston, SC',
    type: 'Inn', price: 155, rating: 4.6,
    amenities: ['Free WiFi', 'Breakfast', 'Parking', 'Garden'],
    icon: '🏛️',
  },
  {
    id: 6, name: 'Desert Oasis Resort', location: 'Scottsdale, AZ',
    type: 'Resort', price: 295, rating: 4.8,
    amenities: ['Pool', 'Spa', 'Free WiFi', 'Golf', 'Restaurant'],
    icon: '🌵',
  },
  {
    id: 7, name: 'Lakefront Cabin', location: 'Lake Tahoe, CA',
    type: 'Cabin', price: 210, rating: 4.5,
    amenities: ['Lake Access', 'Fireplace', 'Kitchen', 'Kayaks'],
    icon: '🛖',
  },
  {
    id: 8, name: 'The Grand Palace Hotel', location: 'Chicago, IL',
    type: 'Hotel', price: 275, rating: 4.9,
    amenities: ['Free WiFi', 'Pool', 'Gym', 'Bar', 'Concierge'],
    icon: '🏩',
  },
  {
    id: 9, name: 'Countryside Farmhouse', location: 'Napa Valley, CA',
    type: 'Vacation Rental', price: 380, rating: 4.7,
    amenities: ['Wine Tasting', 'Kitchen', 'Free WiFi', 'Garden'],
    icon: '🌾',
  },
  {
    id: 10, name: 'Urban Boutique Hotel', location: 'Austin, TX',
    type: 'Hotel', price: 165, rating: 4.4,
    amenities: ['Free WiFi', 'Gym', 'Bar', 'Rooftop'],
    icon: '🏗️',
  },
];

// ── Helpers ──────────────────────────────────────────
const MS_PER_DAY = 86400000; // milliseconds in one day

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function saveState() {
  // NOTE: localStorage is unencrypted. In production, sensitive trip data
  // should be stored server-side with proper authentication and encryption.
  try {
    localStorage.setItem('tripManager_trips', JSON.stringify(state.trips));
  } catch (_) {}
}

function loadState() {
  try {
    const saved = localStorage.getItem('tripManager_trips');
    if (saved) state.trips = JSON.parse(saved);
  } catch (_) {}
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function starsHTML(rating) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// ── Toast Notifications ───────────────────────────────
function showToast(message, type = '') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast' + (type ? ` toast-${type}` : '');
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// ── Auth ──────────────────────────────────────────────
function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl  = document.getElementById('loginError');

  const user = DEMO_USERS.find(u => u.username === username && u.password === password);
  if (!user) {
    errorEl.textContent = 'Invalid username or password. Try demo / demo123';
    errorEl.classList.remove('hidden');
    return;
  }

  errorEl.classList.add('hidden');
  state.currentUser = user;
  showHomePage();
}

function handleLogout() {
  state.currentUser = null;
  state.activeTrip  = null;
  showLoginPage();
}

// ── Page Switching ─────────────────────────────────────
function showLoginPage() {
  document.getElementById('loginPage').classList.remove('hidden');
  document.getElementById('homePage').classList.add('hidden');
  document.getElementById('loginUsername').value = '';
  document.getElementById('loginPassword').value = '';
}

function showHomePage() {
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('homePage').classList.remove('hidden');
  document.getElementById('navUserName').textContent = state.currentUser.name;
  renderTrips();
  renderDetailPanel();
}

// ── Trip CRUD ─────────────────────────────────────────
function openCreateTripModal() {
  document.getElementById('tripName').value        = '';
  document.getElementById('tripDescription').value = '';
  document.getElementById('modalCreateTrip').classList.remove('hidden');
}

function closeCreateTripModal() {
  document.getElementById('modalCreateTrip').classList.add('hidden');
}

function saveTrip() {
  const name = document.getElementById('tripName').value.trim();
  const desc = document.getElementById('tripDescription').value.trim();
  if (!name) { showToast('Trip name is required', 'error'); return; }

  const trip = {
    id: generateId(),
    name,
    description: desc,
    destinations: [],
    createdAt: new Date().toISOString(),
  };
  state.trips.unshift(trip);
  saveState();
  closeCreateTripModal();
  state.activeTrip = trip;
  renderTrips();
  renderDetailPanel();
  showToast(`Trip "${name}" created!`, 'success');
}

function deleteTrip(id) {
  if (!confirm('Delete this trip? This action cannot be undone.')) return;
  state.trips = state.trips.filter(t => t.id !== id);
  if (state.activeTrip && state.activeTrip.id === id) state.activeTrip = null;
  saveState();
  renderTrips();
  renderDetailPanel();
  showToast('Trip deleted');
}

function selectTrip(id) {
  state.activeTrip = state.trips.find(t => t.id === id) || null;
  state.activeTab = 'destinations';
  renderTrips();
  renderDetailPanel();
}

// ── Render Trips List ─────────────────────────────────
function renderTrips() {
  const container = document.getElementById('tripsContainer');

  if (state.trips.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <span class="empty-icon">✈️</span>
        <p>No trips yet. Create your first trip!</p>
      </div>`;
    return;
  }

  container.innerHTML = state.trips.map(trip => {
    const destCount = trip.destinations.length;
    const isActive  = state.activeTrip && state.activeTrip.id === trip.id;
    return `
      <div class="trip-card ${isActive ? 'active-trip' : ''}" onclick="selectTrip('${trip.id}')">
        <div class="trip-card-header">
          <h3>✈️ ${escHtml(trip.name)}</h3>
          <p>${escHtml(trip.description) || 'No description'}</p>
        </div>
        <div class="trip-card-body">
          <div class="trip-meta">
            <span class="badge badge-blue">${destCount} destination${destCount !== 1 ? 's' : ''}</span>
            <span class="badge badge-sky">${new Date(trip.createdAt).toLocaleDateString()}</span>
          </div>
          <div class="trip-actions">
            <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); selectTrip('${trip.id}')">Open</button>
            <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); deleteTrip('${trip.id}')">Delete</button>
          </div>
        </div>
      </div>`;
  }).join('');
}

// ── Render Detail Panel ────────────────────────────────
function renderDetailPanel() {
  const panel = document.getElementById('detailPanel');
  if (!state.activeTrip) {
    panel.classList.add('hidden');
    return;
  }
  panel.classList.remove('hidden');
  document.getElementById('detailTripName').textContent = state.activeTrip.name;

  // Sync tab visibility
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === state.activeTab);
  });
  document.querySelectorAll('.tab-pane').forEach(p => {
    p.classList.toggle('hidden', p.id !== 'tab-' + state.activeTab);
  });

  if (state.activeTab === 'destinations') renderDestinations();
  if (state.activeTab === 'accommodation') renderAccomPanel();
}

function switchTab(tabName) {
  state.activeTab = tabName;
  renderDetailPanel();
}

// ── Destinations ──────────────────────────────────────
function openAddDestModal() {
  document.getElementById('destName').value       = '';
  document.getElementById('destArrival').value    = '';
  document.getElementById('destDeparture').value  = '';
  document.getElementById('destNotes').value      = '';
  document.getElementById('modalAddDest').classList.remove('hidden');
}

function closeAddDestModal() {
  document.getElementById('modalAddDest').classList.add('hidden');
}

function saveDestination() {
  const name      = document.getElementById('destName').value.trim();
  const arrival   = document.getElementById('destArrival').value;
  const departure = document.getElementById('destDeparture').value;
  const notes     = document.getElementById('destNotes').value.trim();

  if (!name)    { showToast('Destination name is required', 'error'); return; }
  if (!arrival) { showToast('Arrival date is required', 'error'); return; }

  if (departure && departure < arrival) {
    showToast('Departure must be on or after arrival date', 'error');
    return;
  }

  const dest = { id: generateId(), name, arrival, departure, notes };
  state.activeTrip.destinations.push(dest);
  saveState();
  closeAddDestModal();
  renderDestinations();
  showToast(`Destination "${name}" added!`, 'success');
}

function deleteDestination(destId) {
  if (!state.activeTrip) return;
  state.activeTrip.destinations = state.activeTrip.destinations.filter(d => d.id !== destId);
  saveState();
  renderDestinations();
  showToast('Destination removed');
}

function renderDestinations() {
  const list = document.getElementById('destinationList');
  const dests = state.activeTrip ? state.activeTrip.destinations : [];

  if (dests.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">📍</span>
        <p>No destinations yet. Add your first destination!</p>
      </div>`;
    return;
  }

  list.innerHTML = dests.map((d, i) => `
    <div class="destination-item">
      <span class="dest-icon">📍</span>
      <div class="dest-info">
        <strong>${escHtml(d.name)}</strong>
        <span>📅 ${formatDate(d.arrival)} → ${d.departure ? formatDate(d.departure) : 'Open-ended'}
          ${d.notes ? ` &nbsp;·&nbsp; 📝 ${escHtml(d.notes)}` : ''}</span>
      </div>
      <div class="dest-actions">
        <button class="btn btn-danger btn-sm" onclick="deleteDestination('${d.id}')">✕</button>
      </div>
    </div>`).join('');
}

// ── Accommodation ─────────────────────────────────────
function renderAccomPanel() {
  // Pre-fill location from first destination if available
  const dests = state.activeTrip ? state.activeTrip.destinations : [];
  const locInput = document.getElementById('accomLocation');
  if (dests.length > 0 && !locInput.value) {
    locInput.value = dests[0].name;
  }
  searchAccommodations();
}

function searchAccommodations() {
  const location  = document.getElementById('accomLocation').value.trim().toLowerCase();
  const checkIn   = document.getElementById('accomCheckIn').value;
  const checkOut  = document.getElementById('accomCheckOut').value;
  const typeFilter = document.getElementById('accomType').value;

  let results = ACCOM_DB;

  if (location) {
    results = results.filter(a =>
      a.location.toLowerCase().includes(location) ||
      a.name.toLowerCase().includes(location)
    );
  }
  if (typeFilter) {
    results = results.filter(a => a.type === typeFilter);
  }

  renderAccomResults(results, checkIn, checkOut);
}

function renderAccomResults(results, checkIn, checkOut) {
  const container = document.getElementById('accomResults');

  if (results.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <span class="empty-icon">🏨</span>
        <p>No accommodations found. Try a different location or type.</p>
      </div>`;
    return;
  }

  const nights = (checkIn && checkOut)
    ? Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / MS_PER_DAY))
    : null;

  container.innerHTML = results.map(a => {
    const totalLabel = nights ? ` / ${nights} night${nights !== 1 ? 's' : ''}: $${(a.price * nights).toLocaleString()}` : '';
    return `
      <div class="accom-card">
        <div class="accom-img">${a.icon}</div>
        <div class="accom-body">
          <h4>${escHtml(a.name)}</h4>
          <p class="accom-location">📍 ${escHtml(a.location)}</p>
          <div class="accom-meta">
            <span class="star-rating">${starsHTML(a.rating)}</span>
            <span class="badge badge-blue">${escHtml(a.type)}</span>
          </div>
          <div class="accom-amenities">
            ${a.amenities.map(am => `<span class="amenity">${escHtml(am)}</span>`).join('')}
          </div>
          <p class="accom-price">$${a.price}<span>/night${totalLabel}</span></p>
          <div class="accom-actions">
            <button class="btn btn-primary btn-sm" onclick="bookAccommodation(${a.id})">Book Now</button>
            <button class="btn btn-outline btn-sm" onclick="viewAccommodation(${a.id})">Details</button>
          </div>
        </div>
      </div>`;
  }).join('');
}

function bookAccommodation(id) {
  const a = ACCOM_DB.find(x => x.id === id);
  if (!a) return;
  showToast(`Booking request sent for "${a.name}"! 🎉`, 'success');
}

function viewAccommodation(id) {
  const a = ACCOM_DB.find(x => x.id === id);
  if (!a) return;
  document.getElementById('accomDetailName').textContent      = a.name;
  document.getElementById('accomDetailLocation').textContent  = `📍 ${a.location}`;
  document.getElementById('accomDetailType').textContent      = a.type;
  document.getElementById('accomDetailRating').textContent    = `${starsHTML(a.rating)} (${a.rating})`;
  document.getElementById('accomDetailPrice').textContent     = `$${a.price} / night`;
  document.getElementById('accomDetailAmenities').innerHTML   =
    a.amenities.map(am => `<span class="amenity">${escHtml(am)}</span>`).join('');
  document.getElementById('accomDetailIcon').textContent = a.icon;
  document.getElementById('modalAccomDetail').classList.remove('hidden');
}

function closeAccomDetailModal() {
  document.getElementById('modalAccomDetail').classList.add('hidden');
}

// ── Security helper ───────────────────────────────────
function escHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Keyboard shortcuts ────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(m => m.classList.add('hidden'));
  }
});

// ── Boot ──────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  loadState();
  // Start on login page; home page is hidden via CSS class in HTML
});
