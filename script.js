/* ================================================
   MEDICORE — Unified Healthcare Data Platform
   script.js — Complete Application Logic
================================================ */

'use strict';

// ── State ──────────────────────────────────────
const STATE = {
  patients: [],
  imaging:  [],
  supplies: [],
  activity: [],
  insights: [],
  charts:   { severity: null, supply: null },

  // ── Autonomous Engine State ─────────────────
  autonomousActions: [],   // All executed autonomous actions
  outcomes:          [],   // Outcome tracking per action
  learning: {              // Adaptive learning model
    successRates: {},      // { actionType: { success: N, total: N } }
    actionStats:  {}       // { actionType: { count: N } }
  }
};

// ── localStorage Keys ──────────────────────────
const KEYS = {
  patients: 'medicore_patients',
  imaging:  'medicore_imaging',
  supplies: 'medicore_supplies',
  activity: 'medicore_activity'
};

// ── Boot ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadFromStorage();
  initNav();
  initHamburger();
  initClock();
  renderDashboard();
  renderPatients();
  renderImaging();
  renderSupply();
  seedDemoData();
});

// ── Seed demo data if empty ────────────────────
function seedDemoData() {
  if (STATE.patients.length > 0 || STATE.supplies.length > 0) return;

  const demoPatients = [
    { id: uid(), name: 'Arjun Mehta',    age: 54, disease: 'Lung Cancer',     severity: 'Critical', date: fmtDate(new Date()) },
    { id: uid(), name: 'Priya Sharma',   age: 38, disease: 'Hypertension',    severity: 'Medium',   date: fmtDate(new Date()) },
    { id: uid(), name: 'Rahul Gupta',    age: 67, disease: 'Cardiac Arrest',  severity: 'Critical', date: fmtDate(new Date()) },
    { id: uid(), name: 'Anita Patel',    age: 29, disease: 'Fracture',        severity: 'Low',      date: fmtDate(new Date()) },
    { id: uid(), name: 'Sanjay Desai',   age: 71, disease: 'Pneumonia',       severity: 'Critical', date: fmtDate(new Date()) },
  ];

  const demoSupplies = [
    { id: uid(), name: 'Ventilator',    qty: 2,   category: 'Equipment',   status: 'Low' },
    { id: uid(), name: 'Morphine',      qty: 0,   category: 'Medicine',    status: 'Out of Stock' },
    { id: uid(), name: 'Oncology Drugs',qty: 0,   category: 'Oncology',    status: 'Out of Stock' },
    { id: uid(), name: 'PPE Kit',       qty: 80,  category: 'PPE',         status: 'Available' },
    { id: uid(), name: 'Oxygen Tank',   qty: 5,   category: 'Equipment',   status: 'Low' },
    { id: uid(), name: 'IV Fluids',     qty: 120, category: 'Consumable',  status: 'Available' },
  ];

  STATE.patients = demoPatients;
  STATE.supplies = demoSupplies;
  save(KEYS.patients, STATE.patients);
  save(KEYS.supplies, STATE.supplies);
  addActivity('System seeded with demo patient and supply data', 'blue');
  refreshAll();
}

// ── Navigation ─────────────────────────────────
function initNav() {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      const sec = el.dataset.section;
      switchSection(sec);
      // Close sidebar on mobile
      if (window.innerWidth < 768) {
        document.getElementById('sidebar').classList.remove('open');
      }
    });
  });
}

function switchSection(sec) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`.nav-item[data-section="${sec}"]`).classList.add('active');
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(`section-${sec}`).classList.add('active');

  const titles = {
    dashboard: ['Dashboard', 'Real-time overview of your healthcare ecosystem'],
    patients:  ['Patient Registry', 'Manage and monitor patient records'],
    imaging:   ['Medical Imaging', 'AI-assisted diagnostic imaging analysis'],
    supply:    ['Supply Chain', 'Inventory management and shortage detection'],
    insights:  ['Unified Insights', 'Cross-system data intelligence and AI decisions']
  };
  document.getElementById('pageTitle').textContent = titles[sec][0];
  document.getElementById('pageSub').textContent   = titles[sec][1];

  if (sec === 'insights') { runInsightEngine(); runAutonomousEngine(); }
  if (sec === 'dashboard') { renderDashboard(); }
}

// ── Hamburger ──────────────────────────────────
function initHamburger() {
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  // Close on outside click
  document.addEventListener('click', e => {
    const sb = document.getElementById('sidebar');
    if (window.innerWidth < 768 && sb.classList.contains('open') &&
        !sb.contains(e.target) && !document.getElementById('hamburger').contains(e.target)) {
      sb.classList.remove('open');
    }
  });
}

// ── Live Clock ─────────────────────────────────
function initClock() {
  const el = document.getElementById('liveClock');
  function tick() {
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  tick();
  setInterval(tick, 1000);
}

// ── LocalStorage ───────────────────────────────
function save(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function load(key)       { return JSON.parse(localStorage.getItem(key) || '[]'); }

function loadFromStorage() {
  STATE.patients = load(KEYS.patients);
  STATE.imaging  = load(KEYS.imaging);
  STATE.supplies = load(KEYS.supplies);
  STATE.activity = load(KEYS.activity);

  // Rehydrate autonomous engine state
  const savedAE = JSON.parse(localStorage.getItem('medicore_ae') || 'null');
  if (savedAE) {
    STATE.autonomousActions = savedAE.autonomousActions || [];
    STATE.outcomes          = savedAE.outcomes          || [];
    STATE.learning          = savedAE.learning          || { successRates: {}, actionStats: {} };
  }
}

// ── Helpers ────────────────────────────────────
function uid() { return '_' + Math.random().toString(36).slice(2, 9); }
function fmtDate(d) {
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}
function fmtTime(d) {
  return d.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
}

// ── Activity Log ───────────────────────────────
function addActivity(msg, color = 'blue') {
  const entry = { id: uid(), msg, color, time: fmtTime(new Date()) };
  STATE.activity.unshift(entry);
  if (STATE.activity.length > 40) STATE.activity.pop();
  save(KEYS.activity, STATE.activity);
  renderActivity();
}

function renderActivity() {
  const list = document.getElementById('activityList');
  if (!STATE.activity.length) {
    list.innerHTML = '<li class="activity-empty">No activity yet.</li>';
    return;
  }
  const colors = { blue: '#3b82f6', teal: '#14b8a6', red: '#ef4444', amber: '#f59e0b', green: '#22c55e', purple: '#a78bfa' };
  list.innerHTML = STATE.activity.slice(0, 12).map(a => `
    <li class="activity-item">
      <span class="activity-dot" style="background:${colors[a.color] || colors.blue}"></span>
      <span>${a.msg}</span>
      <span class="activity-time">${a.time}</span>
    </li>
  `).join('');
}

function clearActivity() {
  STATE.activity = [];
  save(KEYS.activity, []);
  renderActivity();
}

// ═══════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════
function renderDashboard() {
  updateKPIs();
  renderSeverityChart();
  renderSupplyChart();
  renderActivity();
  updateAlertBell();
}

function updateKPIs() {
  const critCount = STATE.patients.filter(p => p.severity === 'Critical').length;
  const supplyOk  = STATE.supplies.filter(s => s.status === 'Available').length;
  const lowStock  = STATE.supplies.filter(s => s.status === 'Low').length;
  const outStock  = STATE.supplies.filter(s => s.status === 'Out of Stock').length;

  animateCount('kpi-total',    STATE.patients.length);
  animateCount('kpi-critical', critCount);
  animateCount('kpi-supplies', STATE.supplies.length);
  animateCount('kpi-imaging',  STATE.imaging.length);

  // Trend labels
  document.getElementById('kpi-critical-trend').textContent = critCount > 0 ? `${critCount} Need Attention` : 'None';
  document.getElementById('kpi-critical-trend').className   = 'kpi-trend' + (critCount > 0 ? ' up' : '');
  document.getElementById('kpi-supply-trend').textContent   = outStock > 0 ? `${outStock} Out of Stock` : 'All OK';
  document.getElementById('kpi-imaging-trend').textContent  = STATE.imaging.length + ' Scans';
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  const start = parseInt(el.textContent) || 0;
  const diff  = target - start;
  if (diff === 0) return;
  const steps = 20;
  let step = 0;
  const timer = setInterval(() => {
    step++;
    el.textContent = Math.round(start + diff * (step / steps));
    if (step >= steps) { el.textContent = target; clearInterval(timer); }
  }, 20);
}

function updateAlertBell() {
  const critCount = STATE.patients.filter(p => p.severity === 'Critical').length;
  const outStock  = STATE.supplies.filter(s => s.status !== 'Available').length;
  const alerts    = critCount + outStock;
  const bc = document.getElementById('bellCount');
  bc.textContent = alerts;
  bc.className   = alerts > 0 ? 'bell-count' : 'bell-count hidden';
  document.getElementById('insightBadge').textContent = computeInsights().length;
}

// ── Severity Chart ─────────────────────────────
function renderSeverityChart() {
  const ctx = document.getElementById('severityChart').getContext('2d');
  const low  = STATE.patients.filter(p => p.severity === 'Low').length;
  const med  = STATE.patients.filter(p => p.severity === 'Medium').length;
  const crit = STATE.patients.filter(p => p.severity === 'Critical').length;

  if (STATE.charts.severity) STATE.charts.severity.destroy();

  STATE.charts.severity = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Low Severity', 'Medium Severity', 'Critical'],
      datasets: [{
        data: [low, med, crit],
        backgroundColor: ['rgba(34,197,94,0.7)', 'rgba(245,158,11,0.7)', 'rgba(239,68,68,0.7)'],
        borderColor:     ['#22c55e', '#f59e0b', '#ef4444'],
        borderWidth: 1.5,
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111e35',
          titleColor: '#8399b8',
          bodyColor: '#f0f4ff',
          borderColor: 'rgba(255,255,255,0.07)',
          borderWidth: 1
        }
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8399b8', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8399b8', font: { size: 11 }, stepSize: 1 }, beginAtZero: true }
      }
    }
  });
}

// ── Supply Pie Chart ───────────────────────────
function renderSupplyChart() {
  const ctx = document.getElementById('supplyChart').getContext('2d');
  const avail = STATE.supplies.filter(s => s.status === 'Available').length;
  const low   = STATE.supplies.filter(s => s.status === 'Low').length;
  const out   = STATE.supplies.filter(s => s.status === 'Out of Stock').length;

  if (STATE.charts.supply) STATE.charts.supply.destroy();

  const total = avail + low + out;
  if (total === 0) {
    if (STATE.charts.supply) STATE.charts.supply.destroy();
    return;
  }

  STATE.charts.supply = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Available', 'Low Stock', 'Out of Stock'],
      datasets: [{
        data: [avail, low, out],
        backgroundColor: ['rgba(34,197,94,0.8)', 'rgba(245,158,11,0.8)', 'rgba(239,68,68,0.8)'],
        borderColor: ['#22c55e', '#f59e0b', '#ef4444'],
        borderWidth: 2,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#8399b8', font: { size: 11 }, padding: 14, boxWidth: 12, boxHeight: 12 }
        },
        tooltip: {
          backgroundColor: '#111e35',
          titleColor: '#8399b8',
          bodyColor: '#f0f4ff',
          borderColor: 'rgba(255,255,255,0.07)',
          borderWidth: 1
        }
      }
    }
  });
}

// ═══════════════════════════════════════════════
//  PATIENTS MODULE
// ═══════════════════════════════════════════════
function addPatient() {
  const name     = document.getElementById('patientName').value.trim();
  const age      = parseInt(document.getElementById('patientAge').value);
  const severity = document.getElementById('patientSeverity').value;
  const disease  = document.getElementById('patientDisease').value.trim();

  if (!name)            return showToast('Please enter patient name', 'error');
  if (!age || age < 0 || age > 130) return showToast('Enter a valid age', 'error');
  if (!disease)         return showToast('Please enter diagnosis/disease', 'error');

  const patient = { id: uid(), name, age, disease, severity, date: fmtDate(new Date()) };
  STATE.patients.push(patient);
  save(KEYS.patients, STATE.patients);

  // Clear form
  document.getElementById('patientName').value    = '';
  document.getElementById('patientAge').value     = '';
  document.getElementById('patientDisease').value = '';
  document.getElementById('patientSeverity').value = 'Low';

  addActivity(`Patient "${name}" registered (${severity} severity)`, severity === 'Critical' ? 'red' : severity === 'Medium' ? 'amber' : 'green');
  showToast(`Patient "${name}" registered successfully`, 'success');

  if (severity === 'Critical') {
    checkAIAlerts(patient);
  }

  refreshAll();
  runAutonomousEngine();
}

function deletePatient(id) {
  const p = STATE.patients.find(x => x.id === id);
  STATE.patients = STATE.patients.filter(x => x.id !== id);
  save(KEYS.patients, STATE.patients);
  if (p) addActivity(`Patient "${p.name}" removed from registry`, 'amber');
  refreshAll();
}

function renderPatients() {
  const query  = (document.getElementById('patientSearch')?.value || '').toLowerCase();
  const filtered = STATE.patients.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.disease.toLowerCase().includes(query) ||
    p.severity.toLowerCase().includes(query)
  );
  document.getElementById('patientCount').textContent = `${filtered.length} records`;
  const tbody = document.getElementById('patientBody');

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-row">${query ? 'No matching patients.' : 'No patients registered yet.'}</td></tr>`;
    return;
  }

  const severityBadge = (s) => {
    const map = { Low: 'badge-low', Medium: 'badge-medium', Critical: 'badge-critical' };
    return `<span class="badge ${map[s] || ''}">${s}</span>`;
  };

  tbody.innerHTML = filtered.map((p, i) => `
    <tr>
      <td style="color:#4a5c78;font-family:var(--font-mono);font-size:0.75rem">${String(i+1).padStart(2,'0')}</td>
      <td style="font-weight:600;color:var(--text-primary)">${p.name}</td>
      <td>${p.age}</td>
      <td>${p.disease}</td>
      <td>${severityBadge(p.severity)}</td>
      <td style="font-size:0.75rem;font-family:var(--font-mono)">${p.date}</td>
      <td><button class="btn-delete" onclick="deletePatient('${p.id}')">Remove</button></td>
    </tr>
  `).join('');
}

// ═══════════════════════════════════════════════
//  MEDICAL IMAGING MODULE
// ═══════════════════════════════════════════════
let uploadedImageData = null;

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    uploadedImageData = e.target.result;
    const wrap = document.getElementById('imagePreviewWrap');
    const img  = document.getElementById('imagePreview');
    img.src = uploadedImageData;
    wrap.style.display = 'block';
    document.getElementById('uploadZone').style.display = 'none';
  };
  reader.readAsDataURL(file);
}

function simulateAIDiagnosis(manualChoice, scanType) {
  if (manualChoice !== 'auto') return { result: manualChoice, confidence: (Math.random() * 10 + 88).toFixed(1) };

  // Pseudo-random rule-based AI simulation
  const seed = Math.random();
  if (scanType === 'CT Scan' || scanType === 'PET Scan') {
    if (seed < 0.38) return { result: 'Tumor Detected',      confidence: (Math.random() * 12 + 82).toFixed(1) };
    if (seed < 0.55) return { result: 'Hemorrhage',          confidence: (Math.random() * 10 + 80).toFixed(1) };
  }
  if (scanType === 'X-Ray') {
    if (seed < 0.30) return { result: 'Fracture Detected',   confidence: (Math.random() * 8 + 88).toFixed(1) };
    if (seed < 0.50) return { result: 'Pneumonia',           confidence: (Math.random() * 10 + 85).toFixed(1) };
  }
  if (scanType === 'MRI') {
    if (seed < 0.35) return { result: 'Tumor Detected',      confidence: (Math.random() * 12 + 80).toFixed(1) };
    if (seed < 0.55) return { result: 'Hemorrhage',          confidence: (Math.random() * 10 + 82).toFixed(1) };
  }
  return { result: 'Normal', confidence: (Math.random() * 5 + 94).toFixed(1) };
}

function addImagingReport() {
  const patient   = document.getElementById('imagingPatient').value.trim();
  const scanType  = document.getElementById('imagingType').value;
  const diagChoice = document.getElementById('imagingDiagnosis').value;

  if (!patient) return showToast('Please enter a patient name', 'error');

  const ai = simulateAIDiagnosis(diagChoice, scanType);

  const report = {
    id: uid(),
    patient,
    scanType,
    result: ai.result,
    confidence: ai.confidence,
    imageData: uploadedImageData,
    date: fmtDate(new Date()),
    time: fmtTime(new Date())
  };

  STATE.imaging.push(report);
  save(KEYS.imaging, STATE.imaging);

  // Reset form
  document.getElementById('imagingPatient').value = '';
  document.getElementById('imagingDiagnosis').value = 'auto';
  uploadedImageData = null;
  document.getElementById('imagePreviewWrap').style.display = 'none';
  document.getElementById('uploadZone').style.display = 'block';
  document.getElementById('imageUpload').value = '';

  const isAbnormal = ai.result !== 'Normal';
  addActivity(`Imaging report: ${patient} — ${ai.result} (${ai.confidence}% confidence)`, isAbnormal ? 'red' : 'green');
  showToast(`Analysis complete: ${ai.result}`, isAbnormal ? 'warning' : 'success');

  refreshAll();
  runAutonomousEngine();
}

function deleteImagingReport(id) {
  STATE.imaging = STATE.imaging.filter(r => r.id !== id);
  save(KEYS.imaging, STATE.imaging);
  refreshAll();
}

function renderImaging() {
  const list = document.getElementById('imagingList');
  document.getElementById('imagingCount').textContent = `${STATE.imaging.length} reports`;

  if (!STATE.imaging.length) {
    list.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p>No imaging reports yet. Upload a scan to begin.</p>
    </div>`;
    return;
  }

  const isNormal = r => r.result === 'Normal';

  list.innerHTML = [...STATE.imaging].reverse().map(r => {
    const thumbHtml = r.imageData
      ? `<img class="imaging-thumb" src="${r.imageData}" alt="Scan" />`
      : `<div class="imaging-thumb-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>`;

    return `
    <div class="imaging-card">
      ${thumbHtml}
      <div class="imaging-info">
        <div class="imaging-patient">${r.patient}</div>
        <div class="imaging-meta">${r.scanType} · ${r.date} at ${r.time}</div>
      </div>
      <div class="imaging-result">
        <div class="imaging-ai-label">AI DIAGNOSIS</div>
        <span class="badge ${isNormal(r) ? 'badge-low' : 'badge-critical'}">${r.result}</span>
        <div class="imaging-confidence">Conf: ${r.confidence}%</div>
      </div>
      <button class="btn-delete" onclick="deleteImagingReport('${r.id}')">Delete</button>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════
//  SUPPLY CHAIN MODULE
// ═══════════════════════════════════════════════
function addSupply() {
  const name     = document.getElementById('supplyName').value.trim();
  const qty      = parseInt(document.getElementById('supplyQty').value);
  const category = document.getElementById('supplyCategory').value;
  const status   = document.getElementById('supplyStatus').value;

  if (!name)           return showToast('Please enter item name', 'error');
  if (isNaN(qty) || qty < 0) return showToast('Enter a valid quantity', 'error');

  const item = { id: uid(), name, qty, category, status };
  STATE.supplies.push(item);
  save(KEYS.supplies, STATE.supplies);

  document.getElementById('supplyName').value = '';
  document.getElementById('supplyQty').value  = '';
  document.getElementById('supplyStatus').value = 'Available';

  addActivity(`Supply "${name}" added — ${status} (Qty: ${qty})`, status === 'Out of Stock' ? 'red' : status === 'Low' ? 'amber' : 'green');
  showToast(`"${name}" added to inventory`, 'success');
  refreshAll();
  runAutonomousEngine();
}

function deleteSupply(id) {
  const s = STATE.supplies.find(x => x.id === id);
  STATE.supplies = STATE.supplies.filter(x => x.id !== id);
  save(KEYS.supplies, STATE.supplies);
  if (s) addActivity(`Supply "${s.name}" removed from inventory`, 'amber');
  refreshAll();
}

function renderSupply() {
  const grid = document.getElementById('supplyGrid');
  const avail = STATE.supplies.filter(s => s.status === 'Available').length;
  const low   = STATE.supplies.filter(s => s.status === 'Low').length;
  const out   = STATE.supplies.filter(s => s.status === 'Out of Stock').length;

  document.getElementById('supplyAvailCount').textContent = avail;
  document.getElementById('supplyLowCount').textContent   = low;
  document.getElementById('supplyOutCount').textContent   = out;

  if (!STATE.supplies.length) {
    grid.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
      <p>No supply items added. Start building your inventory.</p>
    </div>`;
    return;
  }

  const cssClass = s => s.status === 'Available' ? 'available' : s.status === 'Low' ? 'low' : 'out';

  grid.innerHTML = STATE.supplies.map(s => `
    <div class="supply-item ${cssClass(s)}">
      <button class="supply-del-btn" onclick="deleteSupply('${s.id}')" title="Remove">✕</button>
      <div class="supply-item-name">${s.name}</div>
      <div class="supply-item-cat">${s.category}</div>
      <div class="supply-qty">${s.qty}</div>
      <div class="supply-status-label">${s.status.toUpperCase()}</div>
    </div>
  `).join('');
}

// ═══════════════════════════════════════════════
//  INSIGHTS ENGINE (CORE FEATURE)
// ═══════════════════════════════════════════════
function computeInsights() {
  const insights = [];
  const patients = STATE.patients;
  const supplies = STATE.supplies;
  const imaging  = STATE.imaging;

  const critCount  = patients.filter(p => p.severity === 'Critical').length;
  const medCount   = patients.filter(p => p.severity === 'Medium').length;
  const lowCount   = patients.filter(p => p.severity === 'Low').length;
  const totalPat   = patients.length;

  const ventilators  = supplies.find(s => s.name.toLowerCase().includes('ventilat'));
  const oncoDrugs    = supplies.filter(s => s.category === 'Oncology' || s.name.toLowerCase().includes('oncolog'));
  const morphine     = supplies.find(s => s.name.toLowerCase().includes('morphin') || s.name.toLowerCase().includes('pain'));
  const oxygen       = supplies.find(s => s.name.toLowerCase().includes('oxygen'));
  const ppe          = supplies.find(s => s.category === 'PPE' || s.name.toLowerCase().includes('ppe'));
  const outOfStockItems = supplies.filter(s => s.status === 'Out of Stock');
  const lowStockItems   = supplies.filter(s => s.status === 'Low');

  const tumorCases   = imaging.filter(r => r.result === 'Tumor Detected').length;
  const abnormalCases = imaging.filter(r => r.result !== 'Normal').length;
  const pneumoniaCases = imaging.filter(r => r.result === 'Pneumonia').length;
  const fractureCases  = imaging.filter(r => r.result === 'Fracture Detected').length;

  // ── RULE 1: Critical patients + ventilator shortage
  if (critCount > 0 && ventilators && (ventilators.status === 'Low' || ventilators.status === 'Out of Stock')) {
    insights.push({
      type: 'alert',
      title: 'Critical Shortage: Ventilators vs Critical Patients',
      body: `${critCount} critical patient${critCount > 1 ? 's' : ''} require respiratory support, but ventilator stock is "${ventilators.status}" (${ventilators.qty} units). Immediate procurement required.`,
      action: 'Escalate Procurement',
      icon: 'alert'
    });
  }

  // ── RULE 2: Tumor imaging + no oncology drugs
  if (tumorCases > 0 && oncoDrugs.length > 0 && oncoDrugs.every(d => d.status === 'Out of Stock')) {
    insights.push({
      type: 'alert',
      title: 'Oncology Crisis: Tumor Cases Without Medication',
      body: `${tumorCases} imaging scan${tumorCases > 1 ? 's' : ''} show tumor detections, but all oncology drugs are out of stock. Patients may face critical treatment delays.`,
      action: 'Emergency Order',
      icon: 'alert'
    });
  }

  // ── RULE 3: Critical patients + morphine/pain shortage
  if (critCount >= 2 && morphine && morphine.status === 'Out of Stock') {
    insights.push({
      type: 'alert',
      title: 'Pain Management Gap for Critical Patients',
      body: `${critCount} critical patients may require pain management, but morphine/pain medication is out of stock. Quality of care is severely impacted.`,
      action: 'Order Urgently',
      icon: 'alert'
    });
  }

  // ── RULE 4: Pneumonia imaging + oxygen shortage
  if (pneumoniaCases > 0 && oxygen && oxygen.status !== 'Available') {
    insights.push({
      type: 'alert',
      title: 'Respiratory Risk: Pneumonia Patients & Oxygen Supply',
      body: `${pneumoniaCases} pneumonia case${pneumoniaCases > 1 ? 's' : ''} detected in imaging. Oxygen tank supply is "${oxygen.status}". Respiratory failure risk is elevated.`,
      action: 'Restock Oxygen',
      icon: 'alert'
    });
  }

  // ── RULE 5: High critical ratio warning
  if (totalPat > 0 && (critCount / totalPat) > 0.5) {
    insights.push({
      type: 'warning',
      title: 'ICU Overload Risk Detected',
      body: `${critCount} out of ${totalPat} patients (${Math.round(critCount/totalPat*100)}%) are in critical condition. This exceeds safe ICU thresholds. Staff reallocation recommended.`,
      action: 'Review Staffing',
      icon: 'warning'
    });
  }

  // ── RULE 6: Multiple out-of-stock items
  if (outOfStockItems.length >= 2) {
    insights.push({
      type: 'warning',
      title: 'Multiple Supply Shortages Detected',
      body: `${outOfStockItems.length} items are completely out of stock: ${outOfStockItems.map(s => s.name).join(', ')}. Supply fragmentation is affecting care delivery.`,
      action: 'Generate PO',
      icon: 'warning'
    });
  }

  // ── RULE 7: Abnormal imaging rate high
  if (imaging.length >= 3 && (abnormalCases / imaging.length) > 0.6) {
    insights.push({
      type: 'warning',
      title: 'High Abnormality Rate in Imaging',
      body: `${abnormalCases} of ${imaging.length} scans (${Math.round(abnormalCases/imaging.length*100)}%) show abnormal findings. Recommend increasing diagnostic resource allocation and specialist consultation.`,
      action: 'Notify Specialists',
      icon: 'warning'
    });
  }

  // ── RULE 8: Low PPE + patients present
  if (totalPat > 5 && ppe && ppe.status !== 'Available') {
    insights.push({
      type: 'warning',
      title: 'Infection Control Risk: PPE Shortage',
      body: `With ${totalPat} active patients and PPE stock at "${ppe.status}", healthcare workers face elevated infection exposure risk. Compliance with safety protocols may be compromised.`,
      action: 'Order PPE',
      icon: 'warning'
    });
  }

  // ── RULE 9: Fracture cases info
  if (fractureCases > 0) {
    insights.push({
      type: 'info',
      title: `${fractureCases} Fracture Case${fractureCases > 1 ? 's' : ''} Require Orthopedic Review`,
      body: `Imaging has flagged ${fractureCases} fracture detection${fractureCases > 1 ? 's' : ''}. Ensure orthopedic specialist availability and surgical suite readiness.`,
      action: 'Schedule Review',
      icon: 'info'
    });
  }

  // ── RULE 10: Good state
  if (critCount === 0 && outOfStockItems.length === 0 && totalPat > 0) {
    insights.push({
      type: 'success',
      title: 'All Systems Operating Normally',
      body: `No critical patients detected. All essential supplies are in stock. Current patient count: ${totalPat}. System health is GREEN.`,
      action: 'View Report',
      icon: 'success'
    });
  }

  // ── RULE 11: No data
  if (totalPat === 0 && STATE.supplies.length === 0 && imaging.length === 0) {
    insights.push({
      type: 'info',
      title: 'No Data Loaded — Begin Data Entry',
      body: 'Add patients, imaging reports, and supply items to enable the unified insight engine to generate cross-system intelligence.',
      action: 'Add Data',
      icon: 'info'
    });
  }

  // ── RULE 12: Tumor + cancer patients cross-match
  const cancerPatients = patients.filter(p =>
    p.disease.toLowerCase().includes('cancer') || p.disease.toLowerCase().includes('tumor') || p.disease.toLowerCase().includes('oncolog')
  );
  if (tumorCases > 0 && cancerPatients.length > 0) {
    insights.push({
      type: 'info',
      title: 'Imaging-Patient Cross-Match: Oncology Cohort',
      body: `${cancerPatients.length} registered cancer/tumor patient${cancerPatients.length > 1 ? 's' : ''} align with ${tumorCases} tumor-positive imaging result${tumorCases > 1 ? 's' : ''}. Unified record correlation enabled for treatment planning.`,
      action: 'View Cohort',
      icon: 'info'
    });
  }

  return insights;
}

function runInsightEngine() {
  const overlay = document.getElementById('aiOverlay');
  overlay.classList.add('active');

  setTimeout(() => {
    const insights = computeInsights();
    STATE.insights = insights;
    renderInsights(insights);
    renderCorrelationMatrix();
    updateAIStatus(insights);
    document.getElementById('insightBadge').textContent = insights.length;
    overlay.classList.remove('active');

    // Render autonomous engine panel below correlation matrix
    AE.renderPanel();
  }, 1200);
}

function updateAIStatus(insights) {
  const alerts   = insights.filter(i => i.type === 'alert').length;
  const warnings = insights.filter(i => i.type === 'warning').length;
  const el = document.getElementById('aiStatusText');

  if (alerts > 0) {
    el.textContent = `⚠ Engine detected ${alerts} critical alert${alerts > 1 ? 's' : ''} and ${warnings} warning${warnings !== 1 ? 's' : ''} requiring immediate attention.`;
  } else if (warnings > 0) {
    el.textContent = `Engine found ${warnings} warning${warnings > 1 ? 's' : ''} — no critical alerts. Review supply chain and imaging data.`;
  } else if (insights.length > 0) {
    el.textContent = `Analysis complete — ${insights.length} insight${insights.length > 1 ? 's' : ''} generated. System status is GREEN.`;
  } else {
    el.textContent = 'Awaiting data to analyze...';
  }
}

function renderInsights(insights) {
  const grid = document.getElementById('insightsGrid');

  if (!insights.length) {
    grid.innerHTML = `<div class="insight-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
      <h4>No insights yet</h4>
      <p>Add patients, imaging reports, and supply items. Then click "Re-run Analysis".</p>
    </div>`;
    return;
  }

  const icons = {
    alert:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
    success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
  };

  const typeLabels = { alert: '🔴 CRITICAL ALERT', warning: '🟡 WARNING', info: '🔵 INSIGHT', success: '🟢 ALL CLEAR' };

  grid.innerHTML = insights.map(ins => `
    <div class="insight-card ${ins.type}">
      <div class="insight-top">
        <div class="insight-icon">${icons[ins.icon]}</div>
        <div class="insight-header">
          <div class="insight-type">${typeLabels[ins.type]}</div>
          <div class="insight-title">${ins.title}</div>
        </div>
      </div>
      <div class="insight-body">${ins.body}</div>
      <button class="insight-action" onclick="showToast('Action: ${ins.action} — Feature in production mode', 'info')">${ins.action} →</button>
    </div>
  `).join('');
}

function renderCorrelationMatrix() {
  const section = document.getElementById('correlationSection');
  const grid    = document.getElementById('corrGrid');

  const totalPat    = STATE.patients.length;
  const critRate    = totalPat ? Math.round((STATE.patients.filter(p => p.severity === 'Critical').length / totalPat) * 100) : 0;
  const supplyHealth = STATE.supplies.length ? Math.round((STATE.supplies.filter(s => s.status === 'Available').length / STATE.supplies.length) * 100) : 100;
  const imagingAbnorm = STATE.imaging.length ? Math.round((STATE.imaging.filter(r => r.result !== 'Normal').length / STATE.imaging.length) * 100) : 0;
  const overallRisk   = Math.round((critRate + imagingAbnorm + (100 - supplyHealth)) / 3);

  section.style.display = 'block';

  const cells = [
    { label: 'Total Patients',       value: totalPat,       color: '#3b82f6', bar: Math.min(totalPat * 5, 100) },
    { label: 'Critical Rate',        value: critRate + '%',  color: '#ef4444', bar: critRate },
    { label: 'Supply Health',        value: supplyHealth+'%',color: '#22c55e', bar: supplyHealth },
    { label: 'Imaging Abnormality',  value: imagingAbnorm+'%',color: '#a78bfa', bar: imagingAbnorm },
    { label: 'Active Alerts',        value: STATE.insights.filter(i=>i.type==='alert').length, color: '#f59e0b', bar: Math.min(STATE.insights.filter(i=>i.type==='alert').length * 20, 100) },
    { label: 'Overall Risk Score',   value: overallRisk+'%', color: overallRisk > 60 ? '#ef4444' : overallRisk > 30 ? '#f59e0b' : '#22c55e', bar: overallRisk }
  ];

  grid.innerHTML = cells.map(c => `
    <div class="corr-cell">
      <div class="corr-label">${c.label}</div>
      <div class="corr-value" style="color:${c.color}">${c.value}</div>
      <div class="corr-bar-wrap">
        <div class="corr-bar" style="width:${c.bar}%;background:${c.color}"></div>
      </div>
    </div>
  `).join('');
}

// ── AI Alerts ──────────────────────────────────
function checkAIAlerts(patient) {
  const vents = STATE.supplies.find(s => s.name.toLowerCase().includes('ventilat'));
  if (vents && vents.status !== 'Available') {
    showToast(`⚠ AI Alert: Critical patient "${patient.name}" but ventilators are ${vents.status}!`, 'warning');
  }
}

// ═══════════════════════════════════════════════
//  GLOBAL REFRESH
// ═══════════════════════════════════════════════
function refreshAll() {
  updateKPIs();
  renderSeverityChart();
  renderSupplyChart();
  renderPatients();
  renderImaging();
  renderSupply();
  renderActivity();
  updateAlertBell();
}

// ═══════════════════════════════════════════════
//  CLOSED-LOOP AUTONOMOUS HEALTHCARE ENGINE
//  Detect → Decide → Act → Track → Learn → Improve
// ═══════════════════════════════════════════════

/**
 * AE — Autonomous Engine namespace.
 * All six stages are isolated here. No external dependencies
 * beyond STATE, uid(), fmtTime(), addActivity(), showToast(),
 * and updateAlertBell() — all of which already exist.
 */
const AE = {

  // ─────────────────────────────────────────────
  // STAGE 1 — DETECT: Build a signal list from
  //           current STATE. Pure, no side-effects.
  // ─────────────────────────────────────────────
  detect() {
    const signals = [];

    // Critical patients
    STATE.patients
      .filter(p => p.severity === 'Critical')
      .forEach(p => {
        signals.push({
          id:       `sig_crit_${p.id}`,
          type:     'critical_patient',
          refId:    p.id,
          label:    p.name,
          severity: 'critical',
          meta:     { disease: p.disease, age: p.age }
        });
      });

    // Abnormal imaging results
    STATE.imaging
      .filter(r => r.result !== 'Normal')
      .forEach(r => {
        const isCriticalFinding = ['Tumor Detected', 'Hemorrhage'].includes(r.result);
        signals.push({
          id:       `sig_img_${r.id}`,
          type:     'abnormal_imaging',
          refId:    r.id,
          label:    r.patient,
          severity: isCriticalFinding ? 'critical' : 'warning',
          meta:     { result: r.result, scanType: r.scanType, confidence: r.confidence }
        });
      });

    // Supply shortages — Low stock
    STATE.supplies
      .filter(s => s.status === 'Low')
      .forEach(s => {
        signals.push({
          id:       `sig_low_${s.id}`,
          type:     'low_supply',
          refId:    s.id,
          label:    s.name,
          severity: 'warning',
          meta:     { category: s.category, qty: s.qty, status: s.status }
        });
      });

    // Supply shortages — Out of Stock
    STATE.supplies
      .filter(s => s.status === 'Out of Stock')
      .forEach(s => {
        signals.push({
          id:       `sig_oos_${s.id}`,
          type:     'out_of_stock',
          refId:    s.id,
          label:    s.name,
          severity: 'critical',
          meta:     { category: s.category, qty: s.qty, status: s.status }
        });
      });

    return signals;
  },

  // ─────────────────────────────────────────────
  // STAGE 2 — DECIDE: Map each signal to a
  //           structured decision object.
  //           IMPROVE is embedded here via learning.
  // ─────────────────────────────────────────────
  decide(signals) {
    const decisions = [];

    signals.forEach(sig => {
      let action, priority, reason;

      switch (sig.type) {
        case 'critical_patient':
          action   = 'schedule_intervention';
          priority = 'high';
          reason   = `Critical patient "${sig.label}" (${sig.meta.disease}, age ${sig.meta.age}) requires urgent clinical intervention.`;
          break;

        case 'abnormal_imaging':
          action   = 'diagnostic_followup';
          priority = sig.severity === 'critical' ? 'high' : 'medium';
          reason   = `${sig.meta.result} detected for "${sig.label}" via ${sig.meta.scanType} at ${sig.meta.confidence}% confidence. Specialist follow-up required.`;
          break;

        case 'low_supply':
          action   = 'restock_recommendation';
          priority = 'medium';
          reason   = `"${sig.label}" (${sig.meta.category}) is at Low stock with only ${sig.meta.qty} units remaining. Restock before stockout.`;
          break;

        case 'out_of_stock':
          action   = 'emergency_procurement';
          priority = 'high';
          reason   = `"${sig.label}" (${sig.meta.category}) is completely out of stock. Emergency procurement must be initiated immediately.`;
          break;

        default:
          return; // Unknown signal type — skip
      }

      // ── IMPROVE: Adaptive priority escalation ──────
      // If this action type has a proven high success rate,
      // escalate medium → high so it gets faster execution.
      const learnStats = STATE.learning.successRates[action];
      if (learnStats && learnStats.total >= 3) {
        const rate = learnStats.success / learnStats.total;
        if (rate > 0.75 && priority === 'medium') {
          priority = 'high'; // Adaptive escalation
        }
      }

      // ── IMPROVE: Early supply alert if shortages repeat ─
      // If emergency_procurement has been triggered 3+ times
      // for the same category, escalate any 'low_supply'
      // in that same category to 'high'.
      if (sig.type === 'low_supply') {
        const repeatShortages = STATE.autonomousActions.filter(
          a => a.type === 'emergency_procurement' && a.label === sig.label
        ).length;
        if (repeatShortages >= 2 && priority === 'medium') {
          priority = 'high'; // Repeated shortage pattern detected
          reason += ' [ADAPTIVE: Repeated shortage pattern — priority escalated.]';
        }
      }

      decisions.push({
        id:         `dec_${sig.id}`,
        signalId:   sig.id,
        refId:      sig.refId,
        action,
        priority,
        reason,
        signalType: sig.type,
        label:      sig.label,
        timestamp:  new Date().toISOString()
      });
    });

    return decisions;
  },

  // ─────────────────────────────────────────────
  // STAGE 3 — ACT: Execute decisions as simulated
  //           real-world actions. Deduplicates to
  //           prevent re-firing for stable signals.
  // ─────────────────────────────────────────────
  act(decisions) {
    const newActions = [];

    const actionDescriptions = {
      schedule_intervention:  name => `AUTO: Doctor assigned & urgent intervention scheduled for patient "${name}"`,
      diagnostic_followup:    name => `AUTO: Specialist diagnostic follow-up queued for "${name}" — radiology team notified`,
      restock_recommendation: name => `AUTO: Restock order recommended for "${name}" — procurement team alerted`,
      emergency_procurement:  name => `AUTO: Emergency procurement triggered for "${name}" — critical shortage flagged`
    };

    decisions.forEach(dec => {
      // ── Deduplication guard ─────────────────────────
      // If an action of the same type already exists for
      // this exact refId and is not superseded, skip it.
      const existing = STATE.autonomousActions.find(
        a => a.refId === dec.refId && a.type === dec.action && a.status !== 'superseded'
      );
      if (existing) return;

      const descFn = actionDescriptions[dec.action];
      const description = descFn ? descFn(dec.label) : `AUTO: Action taken for "${dec.label}"`;

      const action = {
        id:          uid(),
        type:        dec.action,
        refId:       dec.refId,
        signalType:  dec.signalType,
        description,
        priority:    dec.priority,
        label:       dec.label,
        reason:      dec.reason,
        status:      'completed',
        timestamp:   new Date().toISOString(),
        time:        fmtTime(new Date())
      };

      STATE.autonomousActions.push(action);
      newActions.push(action);

      // ── Activity log entry (colored by severity) ────
      const logColor = dec.priority === 'high' ? 'red' : 'amber';
      addActivity(description, logColor);

      // ── Toast for high-priority actions only ────────
      if (dec.priority === 'high') {
        showToast(`🤖 AE: ${description.replace('AUTO: ', '')}`, 'warning');
      }
    });

    // Trim action history — retain last 100 entries
    if (STATE.autonomousActions.length > 100) {
      STATE.autonomousActions = STATE.autonomousActions.slice(-100);
    }

    AE._persist();
    return newActions;
  },

  // ─────────────────────────────────────────────
  // STAGE 4 — TRACK: Record outcome per action.
  //           Uses probabilistic simulation since
  //           there's no real clinical feedback loop.
  // ─────────────────────────────────────────────
  track(newActions) {
    if (!newActions.length) return;

    // Base resolution probabilities per action type
    const baseProbability = {
      schedule_intervention:  0.82,
      diagnostic_followup:    0.76,
      restock_recommendation: 0.88,
      emergency_procurement:  0.70
    };

    const outcomeLabels = {
      schedule_intervention:  { success: 'stabilized',          failure: 'pending_review' },
      diagnostic_followup:    { success: 'diagnosis_confirmed', failure: 'inconclusive' },
      restock_recommendation: { success: 'restocked',           failure: 'delayed' },
      emergency_procurement:  { success: 'procured',            failure: 'escalated' }
    };

    newActions.forEach(action => {
      // Blend base probability with learned rate if enough data exists
      const learnStats  = STATE.learning.successRates[action.type];
      const learnedRate = learnStats && learnStats.total >= 5
        ? learnStats.success / learnStats.total
        : null;

      const probability = learnedRate !== null
        ? (baseProbability[action.type] * 0.4 + learnedRate * 0.6) // weighted blend
        : (baseProbability[action.type] || 0.75);

      const success = Math.random() < probability;
      const labels  = outcomeLabels[action.type] || { success: 'resolved', failure: 'pending' };

      const outcome = {
        id:         uid(),
        actionId:   action.id,
        actionType: action.type,
        refId:      action.refId,
        label:      action.label,
        outcome:    success ? labels.success : labels.failure,
        success,
        timestamp:  new Date().toISOString()
      };

      STATE.outcomes.push(outcome);

      // Feed result directly into the learning model
      AE.learn(action.type, success);
    });

    // Trim outcomes history — retain last 200 entries
    if (STATE.outcomes.length > 200) {
      STATE.outcomes = STATE.outcomes.slice(-200);
    }

    AE._persist();
  },

  // ─────────────────────────────────────────────
  // STAGE 5 — LEARN: Update success rate counters
  //           and action frequency stats.
  // ─────────────────────────────────────────────
  learn(actionType, success) {
    // Success rate tracking
    if (!STATE.learning.successRates[actionType]) {
      STATE.learning.successRates[actionType] = { success: 0, total: 0 };
    }
    STATE.learning.successRates[actionType].total += 1;
    if (success) STATE.learning.successRates[actionType].success += 1;

    // Frequency / usage tracking
    if (!STATE.learning.actionStats[actionType]) {
      STATE.learning.actionStats[actionType] = { count: 0 };
    }
    STATE.learning.actionStats[actionType].count += 1;
  },

  // ─────────────────────────────────────────────
  // STAGE 6 — IMPROVE: (Integrated into decide()
  //           via STATE.learning lookup above.)
  //
  // Additionally, this method marks old actions as
  // superseded when an entity's status has resolved
  // (e.g., supply becomes Available again), so the
  // dedup guard allows fresh actions next cycle.
  // ─────────────────────────────────────────────
  improve() {
    // Supersede actions for supplies that are now Available
    const availableSupplyIds = new Set(
      STATE.supplies.filter(s => s.status === 'Available').map(s => s.id)
    );

    STATE.autonomousActions.forEach(a => {
      if (
        (a.type === 'emergency_procurement' || a.type === 'restock_recommendation') &&
        availableSupplyIds.has(a.refId) &&
        a.status !== 'superseded'
      ) {
        a.status = 'superseded'; // Supply resolved — allow re-detection if it drops again
      }
    });

    // Supersede patient interventions for patients no longer in STATE
    const patientIds = new Set(STATE.patients.map(p => p.id));
    STATE.autonomousActions.forEach(a => {
      if (a.type === 'schedule_intervention' && !patientIds.has(a.refId)) {
        a.status = 'superseded'; // Patient removed from registry
      }
    });

    // Supersede imaging followups for deleted reports
    const reportIds = new Set(STATE.imaging.map(r => r.id));
    STATE.autonomousActions.forEach(a => {
      if (a.type === 'diagnostic_followup' && !reportIds.has(a.refId)) {
        a.status = 'superseded';
      }
    });
  },

  // ─────────────────────────────────────────────
  // INSIGHTS UI — Renders the Autonomous Engine
  //   panel into the insights section.
  //   Injected below the correlationSection.
  //   Idempotent — creates or updates the panel.
  // ─────────────────────────────────────────────
  renderPanel() {
    // Ensure container exists — inject once, update always
    let panel = document.getElementById('autonomousPanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'autonomousPanel';
      panel.style.marginTop = '2rem';
      const corrSection = document.getElementById('correlationSection');
      corrSection.parentNode.insertBefore(panel, corrSection.nextSibling);
    }

    const signals   = AE.detect();
    const decisions = AE.decide(signals);
    const recentActions = [...STATE.autonomousActions].reverse().slice(0, 8);
    const outcomes  = STATE.outcomes;

    // Aggregate success stats
    const totalOutcomes = outcomes.length;
    const successCount  = outcomes.filter(o => o.success).length;
    const successPct    = totalOutcomes > 0
      ? Math.round((successCount / totalOutcomes) * 100)
      : 0;

    const successColor = successPct >= 75 ? '#22c55e' : successPct >= 50 ? '#f59e0b' : '#ef4444';
    const successBg    = successPct >= 75
      ? 'rgba(34,197,94,0.1)'
      : successPct >= 50
        ? 'rgba(245,158,11,0.1)'
        : 'rgba(239,68,68,0.1)';
    const successBorder = successPct >= 75
      ? 'rgba(34,197,94,0.25)'
      : successPct >= 50
        ? 'rgba(245,158,11,0.25)'
        : 'rgba(239,68,68,0.25)';

    // ── Signal pills ─────────────────────────────────
    const sigHtml = signals.length
      ? signals.map(s => {
          const isCrit  = s.severity === 'critical';
          const bg      = isCrit ? 'rgba(239,68,68,0.12)'    : 'rgba(245,158,11,0.12)';
          const color   = isCrit ? '#ef4444'                  : '#f59e0b';
          const border  = isCrit ? 'rgba(239,68,68,0.3)'     : 'rgba(245,158,11,0.3)';
          const icon    = isCrit ? '●' : '◆';
          return `<span style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px 3px 8px;border-radius:20px;font-size:0.71rem;font-weight:600;margin:2px 3px 2px 0;background:${bg};color:${color};border:1px solid ${border}">
            <span style="font-size:0.55rem">${icon}</span>${s.type.replace(/_/g,' ')}: <em style="font-style:normal;color:var(--text-primary)">${s.label}</em>
          </span>`;
        }).join('')
      : '<span style="color:#4a5c78;font-size:0.8rem;font-style:italic">No active signals — all systems nominal</span>';

    // ── Decision rows ────────────────────────────────
    const decHtml = decisions.length
      ? decisions.slice(0, 8).map(d => {
          const isHigh  = d.priority === 'high';
          const dotClr  = isHigh ? '#ef4444' : '#f59e0b';
          const badgeBg = isHigh ? 'rgba(239,68,68,0.12)' : 'rgba(245,158,11,0.12)';
          const badgeCl = isHigh ? '#ef4444' : '#f59e0b';
          return `<div style="display:flex;align-items:flex-start;gap:10px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.04)">
            <span style="flex-shrink:0;width:7px;height:7px;border-radius:50%;margin-top:5px;background:${dotClr}"></span>
            <div style="flex:1;min-width:0">
              <div style="font-size:0.75rem;color:var(--text-primary);font-weight:700;text-transform:uppercase;letter-spacing:0.04em">${d.action.replace(/_/g,' ')}</div>
              <div style="font-size:0.71rem;color:#8399b8;margin-top:2px;line-height:1.4">${d.reason}</div>
            </div>
            <span style="flex-shrink:0;font-size:0.63rem;padding:2px 7px;border-radius:10px;font-weight:700;background:${badgeBg};color:${badgeCl};text-transform:uppercase">${d.priority}</span>
          </div>`;
        }).join('')
      : '<div style="color:#4a5c78;font-size:0.8rem;font-style:italic;padding:8px 0">No active decisions — system stable</div>';

    // ── Action log rows ──────────────────────────────
    const actHtml = recentActions.length
      ? recentActions.map(a => {
          const isHigh = a.priority === 'high';
          const clr    = isHigh ? '#ef4444' : '#f59e0b';
          const tag    = a.status === 'superseded'
            ? `<span style="font-size:0.63rem;padding:2px 7px;border-radius:10px;background:rgba(71,85,105,0.3);color:#4a5c78">SUPERSEDED</span>`
            : `<span style="font-size:0.63rem;padding:2px 7px;border-radius:10px;background:rgba(34,197,94,0.12);color:#22c55e">DONE</span>`;
          return `<div style="display:flex;align-items:flex-start;gap:9px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.04)">
            <svg viewBox="0 0 24 24" fill="none" stroke="${clr}" stroke-width="2" style="width:13px;height:13px;flex-shrink:0;margin-top:2px"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            <span style="font-size:0.73rem;color:var(--text-secondary);flex:1;line-height:1.4">${a.description.replace('AUTO: ','')}</span>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex-shrink:0">
              ${tag}
              <span style="font-size:0.63rem;color:#4a5c78;font-family:var(--font-mono)">${a.time}</span>
            </div>
          </div>`;
        }).join('')
      : '<div style="color:#4a5c78;font-size:0.8rem;font-style:italic;padding:7px 0">No actions executed yet</div>';

    // ── Learning model cards ─────────────────────────
    const learnEntries = Object.entries(STATE.learning.successRates);
    const learnHtml = learnEntries.length
      ? learnEntries.map(([type, s]) => {
          const pct   = s.total > 0 ? Math.round((s.success / s.total) * 100) : 0;
          const clr   = pct >= 75 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';
          const count = (STATE.learning.actionStats[type] || {}).count || s.total;
          return `<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:9px;padding:11px 14px">
            <div style="font-size:0.67rem;color:#8399b8;text-transform:uppercase;letter-spacing:0.07em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${type.replace(/_/g,' ')}</div>
            <div style="font-size:1.25rem;font-weight:800;color:${clr};margin:3px 0 1px;line-height:1">${pct}%</div>
            <div style="font-size:0.67rem;color:#4a5c78">${s.success}/${s.total} resolved · ${count} runs</div>
            <div style="height:3px;border-radius:2px;background:rgba(255,255,255,0.07);margin-top:7px">
              <div style="height:100%;width:${pct}%;border-radius:2px;background:${clr};transition:width 0.6s ease"></div>
            </div>
          </div>`;
        }).join('')
      : '<div style="color:#4a5c78;font-size:0.8rem;font-style:italic">Learning model accumulates data as actions are executed.</div>';

    // ── KPI row ─────────────────────────────────────
    const kpiRow = `
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <div style="text-align:center;padding:10px 18px;border-radius:9px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);min-width:90px">
          <div style="font-size:1.6rem;font-weight:800;color:#ef4444;line-height:1">${signals.filter(s=>s.severity==='critical').length}</div>
          <div style="font-size:0.63rem;color:#8399b8;text-transform:uppercase;letter-spacing:0.06em;margin-top:3px">Critical Signals</div>
        </div>
        <div style="text-align:center;padding:10px 18px;border-radius:9px;background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.2);min-width:90px">
          <div style="font-size:1.6rem;font-weight:800;color:#f59e0b;line-height:1">${decisions.length}</div>
          <div style="font-size:0.63rem;color:#8399b8;text-transform:uppercase;letter-spacing:0.06em;margin-top:3px">Decisions</div>
        </div>
        <div style="text-align:center;padding:10px 18px;border-radius:9px;background:rgba(167,139,250,0.1);border:1px solid rgba(167,139,250,0.2);min-width:90px">
          <div style="font-size:1.6rem;font-weight:800;color:#a78bfa;line-height:1">${STATE.autonomousActions.filter(a=>a.status!=='superseded').length}</div>
          <div style="font-size:0.63rem;color:#8399b8;text-transform:uppercase;letter-spacing:0.06em;margin-top:3px">Active Actions</div>
        </div>
        <div style="text-align:center;padding:10px 18px;border-radius:9px;background:${successBg};border:1px solid ${successBorder};min-width:90px">
          <div style="font-size:1.6rem;font-weight:800;color:${successColor};line-height:1">${totalOutcomes > 0 ? successPct + '%' : '—'}</div>
          <div style="font-size:0.63rem;color:#8399b8;text-transform:uppercase;letter-spacing:0.06em;margin-top:3px">Success Rate</div>
        </div>
      </div>`;

    // ── Assemble panel ────────────────────────────────
    panel.innerHTML = `
      <div style="border:1px solid rgba(167,139,250,0.18);border-radius:14px;padding:1.5rem;background:rgba(167,139,250,0.02)">

        <!-- Header -->
        <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:1.5rem">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:36px;height:36px;border-radius:9px;flex-shrink:0;background:linear-gradient(135deg,rgba(167,139,250,0.3),rgba(59,130,246,0.2));display:flex;align-items:center;justify-content:center">
              <svg viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2" style="width:18px;height:18px"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
            </div>
            <div>
              <h3 style="font-size:0.95rem;font-weight:700;color:var(--text-primary);margin:0;letter-spacing:0.01em">Autonomous Engine</h3>
              <p style="font-size:0.71rem;color:#8399b8;margin:1px 0 0;font-family:var(--font-mono)">Detect → Decide → Act → Track → Learn → Improve</p>
            </div>
          </div>
          ${kpiRow}
        </div>

        <!-- Active Signals -->
        <div style="margin-bottom:1.25rem">
          <div style="font-size:0.68rem;font-weight:700;color:#8399b8;text-transform:uppercase;letter-spacing:0.09em;margin-bottom:8px;display:flex;align-items:center;gap:6px">
            <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#ef4444"></span>Active Signals (${signals.length})
          </div>
          <div style="line-height:2">${sigHtml}</div>
        </div>

        <!-- Decisions + Actions 2-col -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.25rem">
          <div>
            <div style="font-size:0.68rem;font-weight:700;color:#8399b8;text-transform:uppercase;letter-spacing:0.09em;margin-bottom:8px;display:flex;align-items:center;gap:6px">
              <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#f59e0b"></span>Decisions Taken (${decisions.length})
            </div>
            ${decHtml}
          </div>
          <div>
            <div style="font-size:0.68rem;font-weight:700;color:#8399b8;text-transform:uppercase;letter-spacing:0.09em;margin-bottom:8px;display:flex;align-items:center;gap:6px">
              <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#a78bfa"></span>Actions Executed (${STATE.autonomousActions.length})
            </div>
            ${actHtml}
          </div>
        </div>

        <!-- Learning Model -->
        <div>
          <div style="font-size:0.68rem;font-weight:700;color:#8399b8;text-transform:uppercase;letter-spacing:0.09em;margin-bottom:10px;display:flex;align-items:center;gap:6px">
            <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#22c55e"></span>Adaptive Learning Model — Action Success Rates
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px">${learnHtml}</div>
        </div>

      </div>
    `;
  },

  // ── Internal: persist AE state to localStorage ──
  _persist() {
    localStorage.setItem('medicore_ae', JSON.stringify({
      autonomousActions: STATE.autonomousActions,
      outcomes:          STATE.outcomes,
      learning:          STATE.learning
    }));
  }

};

// ═══════════════════════════════════════════════
//  runAutonomousEngine — Public entry point.
//  Called from: addPatient(), addImagingReport(),
//  addSupply(), switchSection('insights').
// ═══════════════════════════════════════════════
function runAutonomousEngine() {
  AE.improve();                          // Stage 6: supersede stale actions
  const signals    = AE.detect();        // Stage 1: build signal list
  const decisions  = AE.decide(signals); // Stage 2: map signals to decisions
  const newActions = AE.act(decisions);  // Stage 3: execute + dedup
  AE.track(newActions);                  // Stage 4+5: outcomes + learning
  updateAlertBell();                     // Refresh bell badge count
}


function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast     = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-dot"></span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-fade');
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}
