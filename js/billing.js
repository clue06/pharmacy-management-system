// Point of Sale (POS), Stock Deduction & Receipt Generation
let cart = [];
let activeInvoiceId = null;

function populatePosDropdowns() {
  const meds = getData(STORAGE_KEYS.MEDS);
  const posSelect = document.getElementById('pos-med-select');
  const restockSelect = document.getElementById('restock-med-select');
  const searchEl = document.getElementById('pos-med-search');
  const query = searchEl ? searchEl.value.toLowerCase().trim() : '';

  const filteredMeds = query
    ? meds.filter(m => m.name.toLowerCase().includes(query) || m.batch.toLowerCase().includes(query))
    : meds;

  const optionsHtml = filteredMeds.map(m => {
    const expired = getExpiryDays(m.expiry) <= 0;
    return `<option value="${m.id}" ${expired ? 'disabled' : ''}>${escapeHtml(m.name)} (${escapeHtml(m.batch)}) — ₹${Number(m.price).toFixed(2)} · Stock ${m.stock}${expired ? ' [Expired]' : ''}</option>`;
  }).join('') || '<option value="" disabled>No matching medicines</option>';

  if (posSelect) posSelect.innerHTML = optionsHtml;
  if (restockSelect) {
    restockSelect.innerHTML = meds.map(m => `<option value="${m.id}">${escapeHtml(m.name)} (${m.stock} in stock)</option>`).join('');
  }
}

function filterPosMedicines() {
  populatePosDropdowns();
}

function clampPercent(raw, max) {
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.min(Math.max(n, 0), max);
}

function computeCartTotals() {
  const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const discEl = document.getElementById('pos-discount');
  const gstEl = document.getElementById('pos-gst');
  const discPct = clampPercent(discEl ? discEl.value : 0, 50);
  const gstPct = clampPercent(gstEl ? gstEl.value : 0, 28);
  const discount = subtotal * (discPct / 100);
  const taxable = subtotal - discount;
  const gst = taxable * (gstPct / 100);
  return { subtotal, discount, gst, total: taxable + gst };
}

function addToCart() {
  const medId = Number(document.getElementById('pos-med-select').value);
  const qty = Number(document.getElementById('pos-qty').value);
  const meds = getData(STORAGE_KEYS.MEDS);
  const med = meds.find(m => m.id === medId);

  if (!med || !Number.isInteger(qty) || qty <= 0) {
    showToast('Enter a valid whole quantity', 'error');
    return;
  }
  if (getExpiryDays(med.expiry) <= 0) {
    showToast('Expired medicines cannot be billed', 'error');
    return;
  }

  const existing = cart.find(item => item.id === medId);
  const totalRequested = (existing ? existing.qty : 0) + qty;
  if (totalRequested > med.stock) {
    showToast(`Insufficient stock — only ${med.stock} units available`, 'error');
    return;
  }

  if (existing) {
    existing.qty += qty;
    existing.subtotal = existing.qty * existing.price;
  } else {
    cart.push({ id: med.id, name: med.name, batch: med.batch, price: med.price, qty, subtotal: med.price * qty });
  }
  renderCart();
}

function updateCartQty(idx, delta) {
  const item = cart[idx];
  if (!item) return;
  const nextQty = item.qty + delta;
  if (nextQty <= 0) {
    removeFromCart(idx);
    return;
  }
  const med = getData(STORAGE_KEYS.MEDS).find(m => m.id === item.id);
  if (med && nextQty > med.stock) {
    showToast(`Insufficient stock — only ${med.stock} units available`, 'error');
    return;
  }
  item.qty = nextQty;
  item.subtotal = item.qty * item.price;
  renderCart();
}

function removeFromCart(idx) {
  cart.splice(idx, 1);
  renderCart();
}

function renderCart() {
  const tbody = document.getElementById('cart-body');
  if (!tbody) return;

  tbody.innerHTML = cart.map((item, idx) => `
    <tr>
      <td>${escapeHtml(item.name)}</td>
      <td class="mono">${escapeHtml(item.batch)}</td>
      <td class="num">₹${item.price.toFixed(2)}</td>
      <td class="num">
        <div class="qty-stepper">
          <button type="button" class="qty-btn" data-action="qty-dec" data-idx="${idx}" aria-label="Decrease quantity">−</button>
          <span class="qty-val">${item.qty}</span>
          <button type="button" class="qty-btn" data-action="qty-inc" data-idx="${idx}" aria-label="Increase quantity">+</button>
        </div>
      </td>
      <td class="num">₹${item.subtotal.toFixed(2)}</td>
      <td class="actions-col">
        <button type="button" class="btn btn-outline btn-sm" data-action="remove-cart" data-idx="${idx}" aria-label="Remove item">Remove</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="6" class="empty-cell">No items added to bill</td></tr>';

  const totals = computeCartTotals();
  document.getElementById('bill-subtotal').textContent = `₹${totals.subtotal.toFixed(2)}`;
  document.getElementById('bill-discount').textContent = `-₹${totals.discount.toFixed(2)}`;
  document.getElementById('bill-gst').textContent = `+₹${totals.gst.toFixed(2)}`;
  document.getElementById('bill-total').textContent = `₹${totals.total.toFixed(2)}`;
}

function checkoutSale() {
  if (cart.length === 0) {
    showToast('Add at least one medicine before generating an invoice', 'error');
    return;
  }

  const rawCustomer = document.getElementById('pos-cust-name').value.trim();
  const rawPhone = document.getElementById('pos-cust-phone').value.trim();
  const rawDoctor = document.getElementById('pos-doc-name').value.trim();

  if (rawCustomer && !VALIDATORS.personName.test(rawCustomer)) {
    showToast('Customer name should contain letters and spaces only', 'error');
    return;
  }
  if (rawPhone && !VALIDATORS.phone.test(rawPhone)) {
    showToast('Enter a valid 10-digit Indian mobile number', 'error');
    return;
  }

  const customer = rawCustomer || 'Walk-in customer';
  const phone = rawPhone || 'N/A';
  const doctor = rawDoctor || 'OTC';
  const totals = computeCartTotals();

  const meds = getData(STORAGE_KEYS.MEDS);
  cart.forEach(item => {
    const target = meds.find(m => m.id === item.id);
    if (target) target.stock = Math.max(0, target.stock - item.qty);
  });
  setData(STORAGE_KEYS.MEDS, meds);

  const sales = getData(STORAGE_KEYS.SALES);
  const invoice = {
    invoiceId: 'INV-' + Math.floor(100000 + Math.random() * 900000),
    date: new Date().toISOString().split('T')[0],
    customer,
    phone,
    doctor,
    items: [...cart],
    subtotal: totals.subtotal,
    discount: totals.discount,
    gst: totals.gst,
    total: totals.total
  };
  sales.unshift(invoice);
  setData(STORAGE_KEYS.SALES, sales);

  cart = [];
  document.getElementById('pos-cust-name').value = '';
  document.getElementById('pos-cust-phone').value = '';
  document.getElementById('pos-doc-name').value = '';
  const searchInput = document.getElementById('pos-med-search');
  if (searchInput) searchInput.value = '';
  refreshAllViews();
  viewInvoice(invoice.invoiceId);
  showToast(`Invoice ${invoice.invoiceId} recorded`, 'success');
}

function viewInvoice(invoiceId) {
  const sale = getData(STORAGE_KEYS.SALES).find(s => s.invoiceId === invoiceId);
  if (!sale) return;
  activeInvoiceId = sale.invoiceId;

  const rows = sale.items.map(i => `
    <tr>
      <td>${escapeHtml(i.name)} <span class="mono">(${escapeHtml(i.batch)})</span></td>
      <td class="num">${i.qty}</td>
      <td class="num">₹${i.price.toFixed(2)}</td>
      <td class="num">₹${i.subtotal.toFixed(2)}</td>
    </tr>
  `).join('');

  document.getElementById('receipt-details').innerHTML = `
    <div class="receipt-meta">
      <div><strong>Invoice:</strong> <span class="mono">${escapeHtml(sale.invoiceId)}</span> · <span class="mono">${escapeHtml(sale.date)}</span></div>
      <div><strong>Customer:</strong> ${escapeHtml(sale.customer)} (<span class="mono">${escapeHtml(sale.phone)}</span>) · <strong>Doctor:</strong> ${escapeHtml(sale.doctor)}</div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="num">Qty</th>
          <th class="num">Rate</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="bill-summary">
      <div><span>Subtotal</span> <strong class="mono">₹${sale.subtotal.toFixed(2)}</strong></div>
      <div><span>Discount</span> <strong class="mono">-₹${sale.discount.toFixed(2)}</strong></div>
      <div><span>GST</span> <strong class="mono">+₹${sale.gst.toFixed(2)}</strong></div>
      <div class="grand-total"><span>Total paid</span> <strong class="mono">₹${sale.total.toFixed(2)}</strong></div>
    </div>
  `;
  document.getElementById('invoice-modal').classList.remove('hidden');
}

function downloadActiveReceipt() {
  const sale = getData(STORAGE_KEYS.SALES).find(s => s.invoiceId === activeInvoiceId);
  if (!sale) return;

  const receiptBody = document.getElementById('receipt-details').innerHTML;
  const htmlDoc = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${escapeHtml(sale.invoiceId)}</title><style>body{font-family:'Segoe UI',system-ui,sans-serif;max-width:520px;margin:32px auto;padding:24px;color:#181a18;border:1px solid #ddd;border-radius:8px}h2{margin:0 0 4px}p.meta{margin:0 0 16px;color:#666;font-size:12px}table{width:100%;border-collapse:collapse;margin:16px 0;font-size:14px}th,td{padding:8px;border-bottom:1px solid #e5e5e5;text-align:left}.num{text-align:right;font-family:Consolas,monospace}.mono{font-family:Consolas,monospace}.bill-summary{background:#f5f5f3;padding:12px;border-radius:6px}.bill-summary div{display:flex;justify-content:space-between;margin-bottom:6px}.grand-total{border-top:1px solid #ddd;padding-top:8px;font-weight:600;color:#0d6e66}</style></head><body><h2>PharmaCare</h2><p class="meta">124 Health Avenue, Medical District · GSTIN 07AABCU9603R1ZM</p>${receiptBody}</body></html>`;

  const link = document.createElement('a');
  link.href = 'data:text/html;charset=utf-8,' + encodeURIComponent(htmlDoc);
  link.download = `${sale.invoiceId}.html`;
  link.click();
  showToast(`Receipt ${sale.invoiceId}.html downloaded`, 'success');
}

function closeInvoiceModal() {
  document.getElementById('invoice-modal').classList.add('hidden');
}
