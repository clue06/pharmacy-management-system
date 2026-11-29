// Centralized localStorage State, Seed Data, RegExp Validators & Shared UI Helpers
const STORAGE_KEYS = {
  USERS: 'pms_users',
  SESSION: 'pms_session',
  MEDS: 'pms_medicines',
  SALES: 'pms_sales',
  SUPPLIERS: 'pms_suppliers',
  RX: 'pms_prescriptions'
};

// Regular expression patterns for client-side form validation
const VALIDATORS = {
  username: /^[a-zA-Z0-9_]{3,20}$/,
  password: /^.{4,32}$/,
  personName: /^[A-Za-z.\s]{2,50}$/,
  batch: /^[A-Za-z0-9-]{3,15}$/,
  phone: /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
};

let pendingConfirmCallback = null;

function escapeHtml(value) {
  const safeValue = value === null || value === undefined ? '' : value;
  return String(safeValue)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toastType = type || 'info';
  const toast = document.createElement('div');
  toast.className = 'toast' + (toastType === 'error' ? ' is-error' : toastType === 'success' ? ' is-success' : '');
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

function showConfirm(title, message, onConfirm, confirmLabel) {
  const modal = document.getElementById('confirm-modal');
  if (!modal) {
    return;
  }
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  document.getElementById('confirm-accept-btn').textContent = confirmLabel || 'Confirm';
  pendingConfirmCallback = onConfirm;
  modal.classList.remove('hidden');
}

function resolveConfirm(accepted) {
  const modal = document.getElementById('confirm-modal');
  if (modal) modal.classList.add('hidden');
  const cb = pendingConfirmCallback;
  pendingConfirmCallback = null;
  if (accepted && typeof cb === 'function') cb();
}

function getFutureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function initSeedData(force) {
  if (force || !localStorage.getItem(STORAGE_KEYS.MEDS)) {
    const sampleMedicines = [
      { id: 101, name: 'Paracetamol 500mg (Dolo)', batch: 'PCM-201', category: 'Tablet', price: 30, stock: 140, expiry: getFutureDate(365), supplier: 'Micro Labs' },
      { id: 102, name: 'Amoxicillin 500mg', batch: 'AMX-404', category: 'Capsule', price: 95, stock: 9, expiry: getFutureDate(180), supplier: 'Cipla Ltd' },
      { id: 103, name: 'Cetirizine 10mg', batch: 'CTZ-112', category: 'Tablet', price: 22, stock: 85, expiry: getFutureDate(18), supplier: 'Sun Pharma' },
      { id: 104, name: 'Benadryl Cough Syrup 100ml', batch: 'BND-89', category: 'Syrup', price: 118, stock: 42, expiry: getFutureDate(240), supplier: 'Johnson & Johnson' },
      { id: 105, name: 'Pantoprazole 40mg', batch: 'PNT-330', category: 'Tablet', price: 145, stock: 11, expiry: getFutureDate(290), supplier: 'Alkem Labs' },
      { id: 106, name: 'Insulin Glargine 100IU', batch: 'INS-09', category: 'Injection', price: 650, stock: 6, expiry: getFutureDate(-5), supplier: 'Biocon' },
      { id: 107, name: 'Betadine Ointment 20g', batch: 'BTD-55', category: 'Ointment', price: 110, stock: 34, expiry: getFutureDate(410), supplier: 'Win-Medicare' }
    ];
    localStorage.setItem(STORAGE_KEYS.MEDS, JSON.stringify(sampleMedicines));
  }

  if (force || !localStorage.getItem(STORAGE_KEYS.SUPPLIERS)) {
    const sampleSuppliers = [
      { id: 1, name: 'Cipla Wholesale Distributors', contact: 'Ramesh Nair', phone: '+91 98201 44510', category: 'Antibiotics, Respiratory' },
      { id: 2, name: 'Sun Pharma Direct', contact: 'Anita Deshmukh', phone: '+91 98112 77890', category: 'Chronic Care, OTC' },
      { id: 3, name: 'MedLife Healthcare Supply', contact: 'Vikram Malhotra', phone: '+91 99100 33211', category: 'Injections, Surgical' }
    ];
    localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(sampleSuppliers));
  }

  if (force || !localStorage.getItem(STORAGE_KEYS.RX)) {
    const sampleRx = [
      { id: 'RX-1001', date: getFutureDate(-1), patient: 'Aarav Patel', doctor: 'Dr. S. Kulkarni', diagnosis: 'Seasonal Flu', meds: 'Paracetamol 500mg (1-0-1), Cetirizine 10mg (0-0-1)' }
    ];
    localStorage.setItem(STORAGE_KEYS.RX, JSON.stringify(sampleRx));
  }

  if (force || !localStorage.getItem(STORAGE_KEYS.SALES)) {
    const sampleSales = [
      {
        invoiceId: 'INV-202601',
        date: new Date().toISOString().split('T')[0],
        customer: 'Neha Verma',
        phone: '9876543210',
        doctor: 'Dr. Mehta',
        items: [{ name: 'Paracetamol 500mg (Dolo)', batch: 'PCM-201', price: 30, qty: 2, subtotal: 60 }],
        subtotal: 60,
        discount: 0,
        gst: 3,
        total: 63
      }
    ];
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sampleSales));
  }
}

function getData(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch (err) {
    return [];
  }
}

function setData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getCurrentSession() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION) || 'null');
  } catch (err) {
    return null;
  }
}

function isAdmin() {
  const session = getCurrentSession();
  return Boolean(session && session.role === 'Admin');
}

function resetDemoData() {
  if (!isAdmin()) {
    showToast('Admin access required to reset sample data', 'error');
    return;
  }
  showConfirm(
    'Reset sample data',
    'Restore inventory, sales, prescriptions, and suppliers to the default sample records.',
    () => {
      initSeedData(true);
      refreshAllViews();
      showToast('Sample records restored', 'success');
    },
    'Reset data'
  );
}

// Modal keyboard & backdrop dismissal
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const confirmModal = document.getElementById('confirm-modal');
  const medModal = document.getElementById('med-modal');
  const invoiceModal = document.getElementById('invoice-modal');

  if (confirmModal && !confirmModal.classList.contains('hidden')) {
    resolveConfirm(false);
  } else if (medModal && !medModal.classList.contains('hidden')) {
    closeMedModal();
  } else if (invoiceModal && !invoiceModal.classList.contains('hidden')) {
    closeInvoiceModal();
  }
});

document.addEventListener('click', e => {
  if (!e.target || !e.target.classList || !e.target.classList.contains('modal')) return;
  if (e.target.id === 'confirm-modal') resolveConfirm(false);
  else if (e.target.id === 'med-modal') closeMedModal();
  else if (e.target.id === 'invoice-modal') closeInvoiceModal();
});
