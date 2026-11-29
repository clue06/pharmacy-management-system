// Medicine Inventory CRUD, Search, Filtering & Expiry Monitoring
function getExpiryDays(expiryDateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiryDateStr);
  return Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
}

function getStockStatus(med) {
  const days = getExpiryDays(med.expiry);
  if (days <= 0) return { label: 'Expired', class: 'badge-danger', code: 'EXPIRING' };
  if (days <= 30) return { label: `Expiring (${days}d)`, class: 'badge-warn', code: 'EXPIRING' };
  if (med.stock < 15) return { label: 'Low stock', class: 'badge-warn', code: 'LOW' };
  return { label: 'In stock', class: 'badge-ok', code: 'OK' };
}

function renderInventory() {
  const meds = getData(STORAGE_KEYS.MEDS);
  const searchEl = document.getElementById('inv-search');
  const catEl = document.getElementById('inv-category-filter');
  const statusEl = document.getElementById('inv-status-filter');

  const search = searchEl ? searchEl.value.toLowerCase() : '';
  const catFilter = catEl ? catEl.value : 'ALL';
  const statusFilter = statusEl ? statusEl.value : 'ALL';

  const filtered = meds.filter(m => {
    const matchText =
      m.name.toLowerCase().includes(search) ||
      m.batch.toLowerCase().includes(search) ||
      m.supplier.toLowerCase().includes(search);
    const matchCat = catFilter === 'ALL' || m.category === catFilter;
    const status = getStockStatus(m);
    const matchStatus = statusFilter === 'ALL' || status.code === statusFilter;
    return matchText && matchCat && matchStatus;
  });

  const tbody = document.getElementById('inventory-body');
  if (!tbody) return;

  const admin = isAdmin();
  tbody.innerHTML = filtered.map(m => {
    const st = getStockStatus(m);
    const deleteBtn = admin
      ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-med" data-id="${m.id}">Delete</button>`
      : '';
    return `
      <tr>
        <td>${escapeHtml(m.name)}</td>
        <td class="mono">${escapeHtml(m.batch)}</td>
        <td>${escapeHtml(m.category)}</td>
        <td class="num">₹${Number(m.price).toFixed(2)}</td>
        <td class="num">${m.stock}</td>
        <td class="mono">${escapeHtml(m.expiry)}</td>
        <td>${escapeHtml(m.supplier)}</td>
        <td><span class="badge ${st.class}">${st.label}</span></td>
        <td class="actions-col">
          <div class="row-actions">
            <button type="button" class="btn btn-outline btn-sm" data-action="edit-med" data-id="${m.id}">Edit</button>
            ${deleteBtn}
          </div>
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="9" class="empty-cell">No matching medicines found</td></tr>';
}

function openMedModal(id) {
  document.getElementById('med-modal').classList.remove('hidden');
  if (id) {
    const med = getData(STORAGE_KEYS.MEDS).find(m => m.id === id);
    if (!med) return;
    document.getElementById('med-modal-title').textContent = 'Edit medicine';
    document.getElementById('med-id').value = med.id;
    document.getElementById('med-name').value = med.name;
    document.getElementById('med-batch').value = med.batch;
    document.getElementById('med-category').value = med.category;
    document.getElementById('med-price').value = med.price;
    document.getElementById('med-stock').value = med.stock;
    document.getElementById('med-expiry').value = med.expiry;
    document.getElementById('med-supplier').value = med.supplier;
  } else {
    document.getElementById('med-modal-title').textContent = 'Add medicine';
    document.getElementById('med-id').value = '';
    document.getElementById('med-name').value = '';
    document.getElementById('med-batch').value = '';
    document.getElementById('med-price').value = '';
    document.getElementById('med-stock').value = '';
    document.getElementById('med-expiry').value = '';
    document.getElementById('med-supplier').value = '';
  }
}

function closeMedModal() {
  document.getElementById('med-modal').classList.add('hidden');
}

function saveMedicine(e) {
  e.preventDefault();
  const meds = getData(STORAGE_KEYS.MEDS);
  const idVal = document.getElementById('med-id').value;
  const name = document.getElementById('med-name').value.trim();
  const batch = document.getElementById('med-batch').value.trim();
  const price = parseFloat(document.getElementById('med-price').value);
  const stock = Number(document.getElementById('med-stock').value);

  if (name.length < 2) {
    showToast('Medicine name must be at least 2 characters', 'error');
    return;
  }
  if (!VALIDATORS.batch.test(batch)) {
    showToast('Batch number must be 3 to 15 letters, numbers, or hyphens', 'error');
    return;
  }
  if (!Number.isFinite(price) || price <= 0) {
    showToast('Unit price must be greater than zero', 'error');
    return;
  }
  if (!Number.isInteger(stock) || stock < 0) {
    showToast('Stock quantity must be a whole number (0 or more)', 'error');
    return;
  }

  const medObj = {
    id: idVal ? Number(idVal) : Date.now(),
    name,
    batch: batch.toUpperCase(),
    category: document.getElementById('med-category').value,
    price,
    stock,
    expiry: document.getElementById('med-expiry').value,
    supplier: document.getElementById('med-supplier').value.trim() || 'General supplier'
  };

  if (idVal) {
    const idx = meds.findIndex(m => m.id === Number(idVal));
    if (idx !== -1) meds[idx] = medObj;
  } else {
    meds.push(medObj);
  }

  setData(STORAGE_KEYS.MEDS, meds);
  closeMedModal();
  refreshAllViews();
  showToast(idVal ? 'Medicine updated' : 'Medicine added to inventory', 'success');
}

function deleteMedicine(id) {
  if (!isAdmin()) {
    showToast('Admin access required to delete medicines', 'error');
    return;
  }
  const med = getData(STORAGE_KEYS.MEDS).find(m => m.id === id);
  showConfirm(
    'Delete medicine',
    `Remove ${med ? med.name : 'this medicine'} from inventory.`,
    () => {
      const meds = getData(STORAGE_KEYS.MEDS).filter(m => m.id !== id);
      setData(STORAGE_KEYS.MEDS, meds);
      refreshAllViews();
      showToast('Medicine removed from inventory');
    },
    'Delete'
  );
}
