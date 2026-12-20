// ==========================================
// PAWCARE - Pet health tracker page
// ==========================================
import { navigate } from '../router.js';
import { showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml } from '../lib/escape.js';

export function renderHealth() {
  const user = db.getCurrentUser();
  if (!user) {
    return `
      <div class="page-header"><h1>Pet Health Tracker</h1></div>
      <div class="empty-state">
        <i class="fas fa-lock" aria-hidden="true"></i>
        <h3>Login Required</h3>
        <p>Please login to access your pet's health records, vaccination tracker, and vet visit history.</p>
        <button type="button" class="btn btn-primary" onclick="window.location.hash='/login'"><i class="fas fa-sign-in-alt" aria-hidden="true"></i> Login</button>
      </div>
    `;
  }

  const vaccinations = db.getVaccinations().filter(v => v.userId === user.id);
  const visits = db.getVetVisits().filter(v => v.userId === user.id);

  return `
    <div class="page-header">
      <h1>Pet Health Tracker</h1>
      <p>Track vaccinations, deworming schedules, and complete vet visit history for your pets.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">

      <!-- Upcoming Reminders -->
      <div style="background: linear-gradient(135deg, rgba(245,158,11,0.1), rgba(244,63,94,0.05)); border: 1px solid rgba(245,158,11,0.2); border-radius: var(--radius-lg); padding: var(--space-xl); margin-bottom: var(--space-xl);">
        <h3 style="font-family: var(--font-heading); font-size: 18px; margin-bottom: var(--space-md);">
          <i class="fas fa-bell" style="color: var(--primary);" aria-hidden="true"></i> Upcoming Reminders
        </h3>
        <div style="display: flex; gap: var(--space-md); flex-wrap: wrap;">
          ${vaccinations.filter(v => v.status === 'upcoming').map(v => `
            <div style="background: var(--bg-card); border-radius: var(--radius-md); padding: 12px 16px; border: 1px solid var(--border-color); flex: 1; min-width: 250px;">
              <div style="font-weight: 600;">${escapeHtml(v.vaccineName)} — ${escapeHtml(v.petName)}</div>
              <div style="font-size: 13px; color: var(--accent); margin-top: 4px;">Due: ${escapeHtml(v.nextDue)}</div>
              <div style="font-size: 12px; color: var(--text-muted);">${escapeHtml(v.doctor)} · ${escapeHtml(v.hospital)}</div>
            </div>
          `).join('') || '<p style="color: var(--text-muted); font-size: 14px;">No upcoming reminders. All caught up! ✅</p>'}
        </div>
      </div>

      <div class="grid-2" style="gap: var(--space-xl);">
        <!-- Vaccinations -->
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-lg);">
            <h2 style="font-family: var(--font-heading); font-size: 24px;">💉 Vaccinations</h2>
            <button type="button" class="btn btn-primary btn-sm" id="add-vaccine-btn"><i class="fas fa-plus" aria-hidden="true"></i> Add</button>
          </div>

          <div class="health-timeline">
            ${vaccinations.map(v => `
              <div class="timeline-item">
                <div class="timeline-date">${escapeHtml(v.date)}</div>
                <div class="timeline-title">${escapeHtml(v.vaccineName)} — ${escapeHtml(v.petName)} (${escapeHtml(v.petType)})</div>
                <div class="timeline-desc">
                  <div>Doctor: ${escapeHtml(v.doctor)}</div>
                  <div>Hospital: ${escapeHtml(v.hospital)}</div>
                  <div>Next Due: <span style="color: ${v.status === 'upcoming' ? 'var(--accent)' : 'var(--secondary)'};">${escapeHtml(v.nextDue)}</span></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Vet Visits -->
        <div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-lg);">
            <h2 style="font-family: var(--font-heading); font-size: 24px;">🏥 Vet Visits</h2>
            <button type="button" class="btn btn-primary btn-sm" id="add-visit-btn"><i class="fas fa-plus" aria-hidden="true"></i> Add</button>
          </div>

          <div class="health-timeline">
            ${visits.map(v => `
              <div class="timeline-item">
                <div class="timeline-date">${escapeHtml(v.date)}</div>
                <div class="timeline-title">${escapeHtml(v.reason)} — ${escapeHtml(v.petName)}</div>
                <div class="timeline-desc">
                  <div><strong>Doctor:</strong> ${escapeHtml(v.doctor)} · ${escapeHtml(v.hospital)}</div>
                  <div><strong>Diagnosis:</strong> ${escapeHtml(v.diagnosis)}</div>
                  <div><strong>Prescription:</strong> ${escapeHtml(v.prescription)}</div>
                  <div style="margin-top: 6px; display: flex; gap: 16px; font-size: 12px;">
                    <span>Weight: ${escapeHtml(v.weight)}</span>
                    <span>Temp: ${escapeHtml(v.temperature)}</span>
                  </div>
                  ${v.notes ? `<div style="margin-top: 6px; font-style: italic; font-size: 12px; color: var(--text-muted);">Notes: ${escapeHtml(v.notes)}</div>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div style="margin-top: var(--space-2xl); padding: var(--space-xl); background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg);">
        <h3 style="font-family: var(--font-heading); font-size: 18px; margin-bottom: var(--space-md);">
          <i class="fas fa-info-circle" style="color: var(--secondary);" aria-hidden="true"></i> How Health Tracking Works
        </h3>
        <div class="grid-3" style="gap: var(--space-lg);">
          <div>
            <div style="font-weight: 600; margin-bottom: 4px;">📋 Full History</div>
            <p style="font-size: 13px; color: var(--text-secondary);">Every visit is recorded so you can review your pet's medical history before the next appointment.</p>
          </div>
          <div>
            <div style="font-weight: 600; margin-bottom: 4px;">🔔 Smart Reminders</div>
            <p style="font-size: 13px; color: var(--text-secondary);">Keep track of upcoming vaccinations, deworming schedules, and follow-up appointments.</p>
          </div>
          <div>
            <div style="font-weight: 600; margin-bottom: 4px;">🔐 Account Scoped</div>
            <p style="font-size: 13px; color: var(--text-secondary);">Health records are tied to your account and only shown when you are signed in.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initHealthEvents() {
  const addVaccineBtn = document.getElementById('add-vaccine-btn');
  if (addVaccineBtn) {
    addVaccineBtn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { navigate('/login'); return; }
      const modal = showModal('Add Vaccination Record', `
        <form id="add-vaccine-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vac-pet">Pet Name</label>
              <input type="text" class="form-input" id="vac-pet" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="vac-type">Pet Type</label>
              <select class="form-input" id="vac-type"><option>Dog</option><option>Cat</option><option>Other</option></select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="vac-name">Vaccine Name</label>
            <input type="text" class="form-input" id="vac-name" placeholder="e.g., Rabies, DHPP, Deworming" required>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vac-date">Date Given</label>
              <input type="date" class="form-input" id="vac-date" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="vac-next">Next Due Date</label>
              <input type="date" class="form-input" id="vac-next" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vac-doctor">Doctor</label>
              <input type="text" class="form-input" id="vac-doctor">
            </div>
            <div class="form-group">
              <label class="form-label" for="vac-hospital">Hospital</label>
              <input type="text" class="form-input" id="vac-hospital">
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i class="fas fa-plus" aria-hidden="true"></i> Add Record
          </button>
        </form>
      `);

      document.getElementById('add-vaccine-form').addEventListener('submit', (e) => {
        e.preventDefault();
        db.addVaccination({
          petName: document.getElementById('vac-pet').value,
          petType: document.getElementById('vac-type').value,
          vaccineName: document.getElementById('vac-name').value,
          date: document.getElementById('vac-date').value,
          nextDue: document.getElementById('vac-next').value,
          doctor: document.getElementById('vac-doctor').value,
          hospital: document.getElementById('vac-hospital').value,
          status: 'completed',
          userId: user.id,
        });
        modal.close();
        showToast('Vaccination record added! 💉', 'success');
        navigate('/health');
      });
    });
  }

  const addVisitBtn = document.getElementById('add-visit-btn');
  if (addVisitBtn) {
    addVisitBtn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { navigate('/login'); return; }
      const modal = showModal('Add Vet Visit Record', `
        <form id="add-visit-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vis-pet">Pet Name</label>
              <input type="text" class="form-input" id="vis-pet" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="vis-date">Date</label>
              <input type="date" class="form-input" id="vis-date" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vis-doctor">Doctor</label>
              <input type="text" class="form-input" id="vis-doctor" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="vis-hospital">Hospital</label>
              <input type="text" class="form-input" id="vis-hospital" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="vis-reason">Reason for Visit</label>
            <input type="text" class="form-input" id="vis-reason" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="vis-diagnosis">Diagnosis</label>
            <textarea class="form-input" id="vis-diagnosis" style="min-height: 60px;"></textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="vis-prescription">Prescription</label>
            <textarea class="form-input" id="vis-prescription" style="min-height: 60px;"></textarea>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i class="fas fa-plus" aria-hidden="true"></i> Add Record
          </button>
        </form>
      `);

      document.getElementById('add-visit-form').addEventListener('submit', (e) => {
        e.preventDefault();
        db.addVetVisit({
          petName: document.getElementById('vis-pet').value,
          petType: 'Dog',
          date: document.getElementById('vis-date').value,
          doctor: document.getElementById('vis-doctor').value,
          hospital: document.getElementById('vis-hospital').value,
          reason: document.getElementById('vis-reason').value,
          diagnosis: document.getElementById('vis-diagnosis').value,
          prescription: document.getElementById('vis-prescription').value,
          weight: '', temperature: '', notes: '',
          userId: user.id,
        });
        modal.close();
        showToast('Visit record added! 🏥', 'success');
        navigate('/health');
      });
    });
  }
}
