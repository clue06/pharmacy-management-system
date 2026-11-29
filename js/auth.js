// Authentication, Role Management, Navigation & Event Binding
const ADMIN_ONLY_VIEWS = ['suppliers', 'reports'];

function switchAuthTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
}

function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const username = document.getElementById('reg-user').value.trim();
  const role = document.getElementById('reg-role').value;
  const password = document.getElementById('reg-pass').value;

  if (!VALIDATORS.personName.test(name)) {
    showToast('Enter a valid full name (letters and spaces only)', 'error');
    return;
  }
  if (!VALIDATORS.username.test(username)) {
    showToast('Username must be 3 to 20 letters, numbers, or underscores', 'error');
    return;
  }
  if (!VALIDATORS.password.test(password)) {
    showToast('Password must be at least 4 characters', 'error');
    return;
  }

  const users = getData(STORAGE_KEYS.USERS);
  if (users.some(u => u.username === username)) {
    showToast('Username already exists', 'error');
    return;
  }

  const newUser = { name, username, role, password };
  users.push(newUser);
  setData(STORAGE_KEYS.USERS, users);
  startSession(newUser);
}

function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-user').value.trim();
  const password = document.getElementById('login-pass').value;

  if (username === 'admin' && password === 'admin') {
    startSession({ name: 'Admin Manager', username: 'admin', role: 'Admin' });
    return;
  }

  const users = getData(STORAGE_KEYS.USERS);
  const found = users.find(u => u.username === username && u.password === password);
  if (!found) {
    showToast('Invalid credentials. Use demo access or register a staff account.', 'error');
    return;
  }
  startSession(found);
}

function demoLogin(role) {
  startSession({
    name: role === 'Admin' ? 'Dr. Vansh (Admin)' : 'Staff Pharmacist',
    username: role.toLowerCase(),
    role
  });
}

function startSession(user) {
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
  bootApp();
}

function applyRolePermissions() {
  const admin = isAdmin();
  document.querySelectorAll('[data-admin-only="true"]').forEach(el => {
    el.classList.toggle('hidden', !admin);
  });
}

function logout() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
  if (typeof cart !== 'undefined') cart = [];
  const searchInput = document.getElementById('pos-med-search');
  if (searchInput) searchInput.value = '';
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

function navigate(viewName) {
  if (ADMIN_ONLY_VIEWS.indexOf(viewName) !== -1 && !isAdmin()) {
    showToast('Admin access required for this section', 'error');
    return;
  }

  document.querySelectorAll('.view-section').forEach(sec => sec.classList.add('hidden'));
  document.getElementById(`view-${viewName}`).classList.remove('hidden');

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  const titles = {
    dashboard: 'Dashboard overview',
    inventory: 'Medicine inventory',
    pos: 'Billing & POS',
    prescriptions: 'Prescriptions',
    suppliers: 'Suppliers & restock',
    reports: 'Sales reports'
  };
  document.getElementById('page-title').textContent = titles[viewName] || 'Dashboard overview';
  refreshAllViews();
}

function bootApp() {
  initSeedData(false);
  const session = getCurrentSession();
  if (!session) return;

  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('display-username').textContent = session.name;
  document.getElementById('display-role').textContent = session.role;
  document.getElementById('user-avatar').textContent = session.name.charAt(0).toUpperCase();
  document.getElementById('live-date').textContent = new Date().toISOString().split('T')[0];

  applyRolePermissions();
  navigate('dashboard');
}

function bindAppEvents() {
  // Auth & Demo
  document.getElementById('tab-login').addEventListener('click', () => switchAuthTab('login'));
  document.getElementById('tab-register').addEventListener('click', () => switchAuthTab('register'));
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('register-form').addEventListener('submit', handleRegister);

  document.querySelectorAll('[data-demo-role]').forEach(btn => {
    btn.addEventListener('click', () => demoLogin(btn.dataset.demoRole));
  });

  // Navigation & Global Controls
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => navigate(btn.dataset.view));
  });
  document.getElementById('logout-btn').addEventListener('click', logout);
  document.getElementById('reset-demo-btn').addEventListener('click', resetDemoData);
  document.getElementById('view-all-reports-btn').addEventListener('click', () => navigate('reports'));

  // Inventory
  document.getElementById('inv-search').addEventListener('input', renderInventory);
  document.getElementById('inv-category-filter').addEventListener('change', renderInventory);
  document.getElementById('inv-status-filter').addEventListener('change', renderInventory);
  document.getElementById('add-med-btn').addEventListener('click', () => openMedModal());

  // POS & Billing
  document.getElementById('pos-med-search').addEventListener('input', filterPosMedicines);
  document.getElementById('pos-add-btn').addEventListener('click', addToCart);
  document.getElementById('pos-discount').addEventListener('input', renderCart);
  document.getElementById('pos-gst').addEventListener('input', renderCart);
  document.getElementById('pos-checkout-btn').addEventListener('click', checkoutSale);

  // Prescriptions, Suppliers & Reports
  document.getElementById('rx-form').addEventListener('submit', addPrescription);
  document.getElementById('supplier-form').addEventListener('submit', addSupplier);
  document.getElementById('restock-form').addEventListener('submit', restockMedicine);
  document.getElementById('report-search').addEventListener('input', renderReports);
  document.getElementById('export-csv-btn').addEventListener('click', exportSalesCSV);

  // Modals
  document.getElementById('med-form').addEventListener('submit', saveMedicine);
  document.getElementById('close-med-modal-btn').addEventListener('click', closeMedModal);
  document.getElementById('cancel-med-modal-btn').addEventListener('click', closeMedModal);
  document.getElementById('close-invoice-modal-btn').addEventListener('click', closeInvoiceModal);
  document.getElementById('download-receipt-btn').addEventListener('click', downloadActiveReceipt);
  document.getElementById('confirm-cancel-btn').addEventListener('click', () => resolveConfirm(false));
  document.getElementById('confirm-accept-btn').addEventListener('click', () => resolveConfirm(true));

  // Event delegation for dynamic table row actions
  document.getElementById('inventory-body').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === 'edit-med') openMedModal(id);
    else if (btn.dataset.action === 'delete-med') deleteMedicine(id);
  });

  document.getElementById('cart-body').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (btn.dataset.action === 'qty-dec') updateCartQty(idx, -1);
    else if (btn.dataset.action === 'qty-inc') updateCartQty(idx, 1);
    else if (btn.dataset.action === 'remove-cart') removeFromCart(idx);
  });

  document.getElementById('supplier-body').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action="delete-supplier"]');
    if (btn) deleteSupplier(Number(btn.dataset.id));
  });

  const handleInvoiceClick = e => {
    const btn = e.target.closest('button[data-action="view-invoice"]');
    if (btn) viewInvoice(btn.dataset.invoiceId);
  };
  document.getElementById('recent-sales-body').addEventListener('click', handleInvoiceClick);
  document.getElementById('reports-body').addEventListener('click', handleInvoiceClick);
}

window.addEventListener('DOMContentLoaded', () => {
  bindAppEvents();
  bootApp();
});
