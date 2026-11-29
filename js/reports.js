// Dashboard Analytics, Prescriptions, Suppliers & CSV Export
function renderDashboard() {
  const meds = getData(STORAGE_KEYS.MEDS);
  const sales = getData(STORAGE_KEYS.SALES);

  const lowStockMeds = meds.filter(m => m.stock < 15);
  const expiringMeds = meds.filter(m => getExpiryDays(m.expiry) <= 30);
  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);

  document.getElementById('kpi-total-meds').textContent = meds.length;
  document.getElementById('kpi-low-stock').textContent = lowStockMeds.length;
  document.getElementById('kpi-expiry').textContent = expiringMeds.length;
  document.getElementById('kpi-revenue').textContent = `₹${totalRevenue.toFixed(2)}`;
  document.getElementById('kpi-sales-count').textContent = `${sales.length} ${sales.length === 1 ? 'invoice' : 'invoices'} issued`;

  // Category Bar Chart — single accent on leading category, neutral ramp for others
  const catTotals = {};
  meds.forEach(m => {
    catTotals[m.category] = (catTotals[m.category] || 0) + m.stock;
  });
  const sortedEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
  const maxStock = Math.max(...sortedEntries.map(([, qty]) => qty), 1);

  const barsHtml = sortedEntries.map(([cat, qty], idx) => `
    <div class="bar-row">
      <div class="bar-label">
        <span>${escapeHtml(cat)}</span>
        <strong>${qty} units</strong>
      </div>
      <div class="bar-track">
        <div class="bar-fill ${idx === 0 ? 'is-lead' : ''}" style="width: ${(qty / maxStock) * 100}%"></div>
      </div>
    </div>
  `).join('');

  document.getElementById('category-chart').innerHTML = sortedEntries.length
    ? `${barsHtml}<div class="chart-axis"><span>0</span><span>${Math.round(maxStock / 2)}</span><span>${maxStock} units</span></div>`
    : '<p class="empty-cell">No stock data available</p>';

  // Priority Alerts
  const alerts = [];
  meds.forEach(m => {
    const days = getExpiryDays(m.expiry);
    if (days <= 0) alerts.push({ name: m.name, tag: 'Expired', cls: 'badge-danger' });
    else if (days <= 30) alerts.push({ name: m.name, tag: `Exp in ${days}d`, cls: 'badge-warn' });
    if (m.stock < 15) alerts.push({ name: m.name, tag: `${m.stock} left`, cls: 'badge-warn' });
  });

  document.getElementById('alert-list').innerHTML = alerts.map(a => `
    <li><span>${escapeHtml(a.name)}</span><span class="badge ${a.cls}">${a.tag}</span></li>
  `).join('') || '<li class="alert-empty">All stock and expiry levels are within thresholds</li>';

  // Recent Invoices
  document.getElementById('recent-sales-body').innerHTML = sales.slice(0, 5).map(s => `
    <tr>
      <td class="mono">${escapeHtml(s.invoiceId)}</td>
      <td class="mono">${escapeHtml(s.date)}</td>
      <td>${escapeHtml(s.customer)}</td>
      <td class="num">${s.items.length}</td>
      <td class="num">₹${s.total.toFixed(2)}</td>
      <td class="actions-col">
        <button type="button" class="btn btn-outline btn-sm" data-action="view-invoice" data-invoice-id="${escapeHtml(s.invoiceId)}">Receipt</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty-cell">No invoices recorded</td></tr>';
}

function addPrescription(e) {
  e.preventDefault();
  const patient = document.getElementById('rx-patient').value.trim();
  const doctor = document.getElementById('rx-doctor').value.trim();
  const diagnosis = document.getElementById('rx-diagnosis').value.trim() || 'General';
  const meds = document.getElementById('rx-meds').value.trim();

  if (!VALIDATORS.personName.test(patient)) {
    showToast('Enter a valid patient name (letters and spaces only)', 'error');
    return;
  }
  if (!VALIDATORS.personName.test(doctor)) {
    showToast('Enter a valid doctor name (letters, dots, and spaces only)', 'error');
    return;
  }

  const rxList = getData(STORAGE_KEYS.RX);
  rxList.unshift({
    id: 'RX-' + Math.floor(1000 + Math.random() * 9000),
    date: new Date().toISOString().split('T')[0],
    patient,
    doctor,
    diagnosis,
    meds
  });
  setData(STORAGE_KEYS.RX, rxList);
  e.target.reset();
  renderPrescriptions();
  showToast('Prescription record saved', 'success');
}

function renderPrescriptions() {
  const rxList = getData(STORAGE_KEYS.RX);
  const tbody = document.getElementById('rx-body');
  if (!tbody) return;
  tbody.innerHTML = rxList.map(r => `
    <tr>
      <td class="mono">${escapeHtml(r.id)}</td>
      <td class="mono">${escapeHtml(r.date)}</td>
      <td>${escapeHtml(r.patient)}</td>
      <td>${escapeHtml(r.doctor)}</td>
      <td><span class="card-subtitle">${escapeHtml(r.diagnosis)}:</span> ${escapeHtml(r.meds)}</td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty-cell">No prescriptions recorded</td></tr>';
}

function addSupplier(e) {
  e.preventDefault();
  if (!isAdmin()) {
    showToast('Admin access required to manage suppliers', 'error');
    return;
  }
  const name = document.getElementById('sup-name').value.trim();
  const contact = document.getElementById('sup-contact').value.trim() || 'N/A';
  const phone = document.getElementById('sup-phone').value.trim();
  const category = document.getElementById('sup-category').value.trim() || 'General';

  if (!VALIDATORS.phone.test(phone) && !VALIDATORS.email.test(phone)) {
    showToast('Enter a valid 10-digit mobile number or email address', 'error');
    return;
  }

  const suppliers = getData(STORAGE_KEYS.SUPPLIERS);
  suppliers.push({
    id: Date.now(),
    name,
    contact,
    phone,
    category
  });
  setData(STORAGE_KEYS.SUPPLIERS, suppliers);
  e.target.reset();
  renderSuppliers();
  showToast('Supplier added', 'success');
}

function deleteSupplier(id) {
  if (!isAdmin()) {
    showToast('Admin access required to remove suppliers', 'error');
    return;
  }
  const sup = getData(STORAGE_KEYS.SUPPLIERS).find(s => s.id === id);
  showConfirm(
    'Remove supplier',
    `Remove ${sup ? sup.name : 'this supplier'} from the directory.`,
    () => {
      setData(STORAGE_KEYS.SUPPLIERS, getData(STORAGE_KEYS.SUPPLIERS).filter(s => s.id !== id));
      renderSuppliers();
      showToast('Supplier removed');
    },
    'Remove'
  );
}

function renderSuppliers() {
  const suppliers = getData(STORAGE_KEYS.SUPPLIERS);
  const tbody = document.getElementById('supplier-body');
  if (!tbody) return;
  tbody.innerHTML = suppliers.map(s => `
    <tr>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.contact)}</td>
      <td class="mono">${escapeHtml(s.phone)}</td>
      <td>${escapeHtml(s.category)}</td>
      <td class="actions-col">
        <button type="button" class="btn btn-danger btn-sm" data-action="delete-supplier" data-id="${s.id}">Remove</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="5" class="empty-cell">No suppliers registered</td></tr>';
}

function restockMedicine(e) {
  e.preventDefault();
  if (!isAdmin()) {
    showToast('Admin access required to restock inventory', 'error');
    return;
  }
  const medId = Number(document.getElementById('restock-med-select').value);
  const qty = Number(document.getElementById('restock-qty').value);
  if (!Number.isInteger(qty) || qty <= 0) {
    showToast('Restock quantity must be a positive whole number', 'error');
    return;
  }
  const meds = getData(STORAGE_KEYS.MEDS);
  const med = meds.find(m => m.id === medId);
  if (med) {
    med.stock += qty;
    setData(STORAGE_KEYS.MEDS, meds);
    refreshAllViews();
    showToast(`Added ${qty} units to ${med.name} (${med.stock} in stock)`, 'success');
  }
}

function renderReports() {
  const sales = getData(STORAGE_KEYS.SALES);
  const searchEl = document.getElementById('report-search');
  const q = searchEl ? searchEl.value.toLowerCase() : '';
  const filtered = sales.filter(s => s.invoiceId.toLowerCase().includes(q) || s.customer.toLowerCase().includes(q));

  const tbody = document.getElementById('reports-body');
  if (!tbody) return;
  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td class="mono">${escapeHtml(s.invoiceId)}</td>
      <td class="mono">${escapeHtml(s.date)}</td>
      <td>${escapeHtml(s.customer)}</td>
      <td>${escapeHtml(s.doctor)}</td>
      <td>${s.items.map(i => `${escapeHtml(i.name)} ×${i.qty}`).join(', ')}</td>
      <td class="num">₹${s.total.toFixed(2)}</td>
      <td class="actions-col">
        <button type="button" class="btn btn-outline btn-sm" data-action="view-invoice" data-invoice-id="${escapeHtml(s.invoiceId)}">View</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="7" class="empty-cell">No matching invoices</td></tr>';
}

function csvCell(value) {
  const safeValue = value === null || value === undefined ? '' : value;
  return `"${String(safeValue).replace(/"/g, '""')}"`;
}

function exportSalesCSV() {
  if (!isAdmin()) {
    showToast('Admin access required to export reports', 'error');
    return;
  }
  const sales = getData(STORAGE_KEYS.SALES);
  if (sales.length === 0) {
    showToast('No sales records available to export', 'error');
    return;
  }

  const headers = ['Invoice ID', 'Date', 'Customer', 'Phone', 'Doctor', 'Items', 'Subtotal', 'Discount', 'GST', 'Total'];
  const rows = sales.map(s => [
    csvCell(s.invoiceId),
    csvCell(s.date),
    csvCell(s.customer),
    csvCell(s.phone),
    csvCell(s.doctor),
    csvCell(s.items.map(i => `${i.name} (${i.batch}) x${i.qty}`).join('; ')),
    s.subtotal.toFixed(2),
    s.discount.toFixed(2),
    s.gst.toFixed(2),
    s.total.toFixed(2)
  ]);

  const csvContent = [headers.map(csvCell).join(','), ...rows.map(r => r.join(','))].join('\n');
  const link = document.createElement('a');
  link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent);
  link.download = `pharmacare_sales_report_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  showToast('Sales report exported as CSV', 'success');
}

function refreshAllViews() {
  renderDashboard();
  renderInventory();
  populatePosDropdowns();
  renderCart();
  renderPrescriptions();
  renderSuppliers();
  renderReports();
}
