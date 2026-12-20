// ==========================================
// PAWCARE - Bookings and orders pages
// ==========================================
import { navigate } from '../router.js';
import * as db from '../db.js';
import { escapeHtml, safeUrl, rupees, num } from '../lib/escape.js';

export function renderBookings() {
  const user = db.getCurrentUser();
  if (!user) { navigate('/login'); return ''; }

  const bookings = db.getBookings().filter(b => b.userId === user.id);

  return `
    <div class="page-header">
      <h1>My Bookings</h1>
      <p>View and manage your appointments and bookings</p>
    </div>

    <div style="max-width: 900px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      ${bookings.length === 0 ? `
        <div class="empty-state">
          <i class="fas fa-calendar-alt" aria-hidden="true"></i>
          <h3>No Bookings Yet</h3>
          <p>You haven't made any bookings. Book a vet appointment or boarding today!</p>
          <button type="button" class="btn btn-primary" onclick="window.location.hash='/vets'"><i class="fas fa-user-doctor" aria-hidden="true"></i> Find a Vet</button>
        </div>
      ` : `
        <div style="display: flex; flex-direction: column; gap: var(--space-md);">
          ${bookings.map(booking => `
            <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-xl);">
              <div style="display: flex; justify-content: space-between; align-items: start;">
                <div>
                  <span class="card-badge badge-verified">${escapeHtml(booking.status || 'confirmed')}</span>
                  <h3 style="font-family: var(--font-heading); font-size: 18px; margin-top: 8px;">${escapeHtml(booking.doctorName || booking.boardingName || booking.type || 'Booking')}</h3>
                  <div style="font-size: 13px; color: var(--text-muted); margin-top: 4px;">${escapeHtml(booking.hospital || '')}</div>
                  <div style="font-size: 14px; color: var(--text-secondary); margin-top: 8px;">
                    <span><i class="fas fa-calendar" aria-hidden="true"></i> ${escapeHtml(String(booking.date || '').split('T')[0])}</span>
                    ${booking.time ? ` · <span><i class="fas fa-clock" aria-hidden="true"></i> ${escapeHtml(booking.time)}</span>` : ''}
                  </div>
                  <div style="font-size: 14px; color: var(--text-secondary); margin-top: 4px;">
                    <span><i class="fas fa-paw" aria-hidden="true"></i> ${escapeHtml(booking.petName || '')}</span>
                  </div>
                </div>
                ${booking.fee ? `<div style="font-family: var(--font-heading); font-size: 22px; font-weight: 700; color: var(--primary);">${rupees(booking.fee)}</div>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

// ==========================================
// ORDERS PAGE
// ==========================================

export function renderOrders() {
  const user = db.getCurrentUser();
  if (!user) { navigate('/login'); return ''; }

  // Show this user's orders (legacy seeded orders without an owner are also shown).
  const orders = db.getOrders().filter(o => !o.userId || o.userId === user.id);

  return `
    <div class="page-header">
      <h1>My Orders</h1>
      <p>Track your recent orders</p>
    </div>

    <div style="max-width: 900px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      ${orders.length === 0 ? `
        <div class="empty-state">
          <i class="fas fa-box-open" aria-hidden="true"></i>
          <h3>No Orders Yet</h3>
          <p>Start shopping and your orders will appear here.</p>
          <button type="button" class="btn btn-primary" onclick="window.location.hash='/shop'"><i class="fas fa-shopping-bag" aria-hidden="true"></i> Shop Now</button>
        </div>
      ` : `
        <div style="display: flex; flex-direction: column; gap: var(--space-md);">
          ${orders.map(order => {
            const totals = db.calculateOrderTotals(order.items || []);
            const total = Number.isFinite(Number(order.total)) ? num(order.total) : totals.total;
            const dateLabel = order.date ? new Date(order.date).toLocaleString() : '';
            return `
            <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-xl);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                <div>
                  <span class="card-badge badge-verified">${escapeHtml(order.status || 'Processing')}</span>
                  <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">Order #${escapeHtml(order.id)}</div>
                </div>
                <div style="font-family: var(--font-heading); font-size: 22px; font-weight: 700; color: var(--primary);">${rupees(total)}</div>
              </div>
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                ${(order.items || []).map(item => `
                  <div style="display: flex; gap: 8px; align-items: center; background: var(--bg-surface); border-radius: var(--radius-md); padding: 8px 12px;">
                    <img src="${safeUrl(item.image)}" alt="" style="width: 36px; height: 36px; object-fit: cover; border-radius: 6px;">
                    <div>
                      <div style="font-size: 13px; font-weight: 600;">${escapeHtml(item.name)}</div>
                      <div style="font-size: 11px; color: var(--text-muted);">x${num(item.quantity, 1)}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
              <div style="font-size: 12px; color: var(--text-muted); margin-top: 8px;">${escapeHtml(dateLabel)}</div>
            </div>
          `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}
