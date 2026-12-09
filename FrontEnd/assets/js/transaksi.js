/**
 * Transaksi Page Logic
 * Handles transaction list, filters, create, update, delete
 */

import api from './api.js';
import { DEFAULT_PAGE_SIZE, renderPagination } from './pagination.js';

// State
let currentFilters = {
  period: 'month',
  type: 'all',
  source: 'all',
  status: 'all',
  q: ''
};
let currentPage = 1;
const pageLimit = DEFAULT_PAGE_SIZE;

// Transaction items (for multi-item support)
let transactionItems = [];

// Initialize
export function initTransaksiPage() {
  console.log('💰 Init Transaksi Page');
  
  // Set default datetime to now
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.getElementById('t-tgl').value = now.toISOString().slice(0, 16);
  
  // Load initial data
  loadDataSources();
  loadContacts();
  loadProducts();
  loadExpenseCategories();
  loadTransactions();
  
  // Setup event listeners
  setupFilterListeners();
  setupFormListeners();
  setupPaginationListeners();
}

// ============================================
// FILTERS
// ============================================
function setupFilterListeners() {
  // Period filter
  document.getElementById('f-periode').addEventListener('change', (e) => {
    currentFilters.period = e.target.value;
    currentPage = 1;
    loadTransactions();
  });
  
  // Type filter
  document.getElementById('f-tipe').addEventListener('change', (e) => {
    currentFilters.type = e.target.value;
    currentPage = 1;
    loadTransactions();
  });
  
  // Source filter
  document.getElementById('f-sumber').addEventListener('change', (e) => {
    currentFilters.source = e.target.value;
    currentPage = 1;
    loadTransactions();
  });
  
  // Status filter
  document.getElementById('f-status').addEventListener('change', (e) => {
    currentFilters.status = e.target.value;
    currentPage = 1;
    loadTransactions();
  });
  
  // Search (with debounce)
  let searchTimeout;
  document.getElementById('f-cari').addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      currentFilters.q = e.target.value;
      currentPage = 1;
      loadTransactions();
    }, 500);
  });
}

function setupPaginationListeners() {
  // Handled dynamically by renderPagination in renderTransactions
}

// ============================================
// LOAD DATA
// ============================================
async function loadDataSources() {
  try {
    const data = await api.getDataSources();
    const sources = data.data_sources || [];
    
    const select = document.getElementById('f-sumber');
    select.innerHTML = '<option value="all">Semua sumber</option>' +
      sources.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    
    console.log('✅ Data sources loaded:', sources.length);
  } catch (error) {
    console.error('Load data sources error:', error);
  }
}

async function loadContacts() {
  try {
    const data = await api.getContacts();
    const contacts = data.contacts || [];
    
    const select = document.getElementById('t-kontak');
    select.innerHTML = '<option value="">Tanpa kontak</option>' +
      contacts.map(c => `<option value="${c.id}">${c.name}${c.role ? ` (${c.role})` : ''}</option>`).join('');
    
    console.log('✅ Contacts loaded:', contacts.length);
  } catch (error) {
    console.error('Load contacts error:', error);
    // Not critical, can continue without contacts
  }
}

async function loadProducts() {
  try {
    const data = await api.getProducts();
    const products = data.products || [];
    
    const select = document.getElementById('t-produk');
    select.innerHTML = '<option value="">-- Pilih produk --</option>' +
      products.map(p => `<option value="${p.id}" data-price="${p.selling_price || 0}" data-unit="${p.unit || 'pcs'}">${p.name}</option>`).join('');
    
    // Auto-fill price when product selected
    select.addEventListener('change', (e) => {
      const option = e.target.selectedOptions[0];
      if (option && option.dataset.price) {
        document.getElementById('t-harga').value = option.dataset.price;
      }
    });
    
    console.log('✅ Products loaded:', products.length);
  } catch (error) {
    console.error('Load products error:', error);
  }
}

async function loadExpenseCategories() {
  try {
    const data = await api.getExpenseCategories();
    const categories = data.categories || [];
    
    const select = document.getElementById('t-kategori');
    if (select) {
      select.innerHTML = '<option value="">-- Pilih kategori --</option>' +
        categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }
    
    console.log('✅ Expense categories loaded:', categories.length);
  } catch (error) {
    console.error('Load expense categories error:', error);
    // Not critical, can continue without categories
  }
}

async function loadTransactions() {
  try {
    const params = {
      ...currentFilters,
      page: currentPage,
      limit: pageLimit
    };
    
    const data = await api.getTransactions(params);
    
    console.log('✅ Transactions loaded:', data);
    
    renderTransactions(data);
    
  } catch (error) {
    console.error('Load transactions error:', error);
    showError('Gagal memuat transaksi: ' + error.message);
  }
}

// ============================================
// RENDER
// ============================================
function renderTransactions(data) {
  const tbody = document.querySelector('#tx-tbody');
  if (!tbody) return;

  const countEl = document.getElementById('tx-count-label');
  const controlsEl = document.getElementById('tx-pagination');
  
  if (!data.transactions || data.transactions.length === 0) {
    const businessId = localStorage.getItem('business_id');
    if (!businessId) {
      tbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="6" style="text-align:center;padding:40px;">
            <div style="margin-bottom:12px;">📝</div>
            <div><b>Belum ada transaksi</b></div>
            <div class="sub" style="margin-top:8px;">
              Lengkapi profil usaha terlebih dahulu di <a href="/onboarding" style="color:var(--primary);">halaman onboarding</a>
            </div>
          </td>
        </tr>
      `;
    } else {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Belum ada transaksi.</td></tr>';
    }
    
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, pageSize: pageLimit, itemLabel: 'transaksi' });
    return;
  }
  
  tbody.innerHTML = data.transactions.map(tx => `
    <tr data-id="${tx.id}" style="cursor:pointer;" onclick="window.location.href='/detail-transaksi?id=${tx.id}'">
      <td>${formatDate(tx.transaction_date)}</td>
      <td>
        <div>${escapeHtml(tx.description)}</div>
        <div class="sub">${tx.source_reference || '-'}</div>
      </td>
      <td><span class="tag sm">${getSourceName(tx.data_source_id)}</span></td>
      <td><span class="tag sm ${getStatusClass(tx.transaction_status)}">${translateStatus(tx.transaction_status)}</span></td>
      <td><span class="tag sm ${tx.transaction_type === 'sale' ? '' : 'warn'}">${tx.transaction_type === 'sale' ? 'Penjualan' : 'Pengeluaran'}</span></td>
      <td class="num">${formatCurrency(tx.total_amount)}</td>
    </tr>
  `).join('');
  
  // Update pagination
  const totalItems = Number(data.total ?? data.transactions.length);
  const totalPages = Math.max(1, Number(data.total_pages) || Math.ceil(totalItems / pageLimit));
  renderPagination({
    countEl,
    controlsEl,
    page: currentPage,
    totalPages,
    totalItems,
    pageSize: pageLimit,
    itemLabel: 'transaksi',
    onPageChange: (nextPage) => {
      currentPage = nextPage;
      loadTransactions();
      tbody.closest('.tw')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function getSourceName(sourceId) {
  // Try to get name from select options
  const select = document.getElementById('f-sumber');
  const option = Array.from(select.options).find(opt => opt.value === sourceId);
  return option ? option.text : 'Manual';
}

function translateStatus(status) {
  const translations = {
    'pending': 'Pending',
    'confirmed': 'Dikonfirmasi',
    'auto_confirmed': 'Auto Confirmed',
    'completed': 'Selesai',
    'rejected': 'Ditolak',
    'reverted': 'Dibatalkan',
    'failed': 'Gagal'
  };
  return translations[status] || status;
}

function getStatusClass(status) {
  if (status === 'completed' || status === 'confirmed' || status === 'auto_confirmed') return '';
  if (status === 'rejected' || status === 'failed' || status === 'reverted') return 'warn';
  return 'info';
}

// ============================================
// FORM HANDLING
// ============================================
function setupFormListeners() {
  // Transaction type toggle
  document.querySelectorAll('#manual-type-seg button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#manual-type-seg button').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      const type = btn.dataset.val;
      document.getElementById('tx-type-input').value = type;
      
      // Show/hide expense category field
      const expenseCategoryField = document.getElementById('expense-category-field');
      if (expenseCategoryField) {
        expenseCategoryField.style.display = type === 'expense' ? 'block' : 'none';
        
        // Set required attribute
        const categorySelect = document.getElementById('t-kategori');
        if (categorySelect) {
          if (type === 'expense') {
            categorySelect.setAttribute('required', 'required');
          } else {
            categorySelect.removeAttribute('required');
          }
        }
      }
    });
  });
  
  // Add item to list
  document.getElementById('add-item-btn').addEventListener('click', addItemToList);
  
  // Calculate totals on input
  const qtyIn = document.getElementById('t-qty');
  const hargaIn = document.getElementById('t-harga');
  const diskIn = document.getElementById('t-diskon');
  
  [qtyIn, hargaIn, diskIn].forEach(el => {
    el.addEventListener('input', updateCalculation);
  });
  
  // Show/hide due date field based on payment status
  document.getElementById('t-bayar')?.addEventListener('change', (e) => {
    const dueDateField = document.getElementById('due-date-field');
    if (dueDateField) {
      dueDateField.style.display = (e.target.value !== 'paid') ? 'block' : 'none';
    }
  });
  
  // Form submit
  document.getElementById('tambah').addEventListener('submit', handleCreateTransaction);
}

function addItemToList() {
  const productSelect = document.getElementById('t-produk');
  const qtyInput = document.getElementById('t-qty');
  const hargaInput = document.getElementById('t-harga');
  
  const productId = productSelect.value;
  const qty = parseFloat(qtyInput.value);
  const unitPrice = parseFloat(hargaInput.value);
  
  if (!qty || qty <= 0 || !unitPrice || unitPrice < 0) {
    alert('Mohon isi jumlah dan harga satuan');
    return;
  }
  
  // Get product name and unit
  let productName = 'Item';
  let unit = 'pcs';
  
  if (productId) {
    const option = productSelect.options[productSelect.selectedIndex];
    productName = option.text;
    unit = option.dataset.unit || 'pcs';
  } else {
    productName = prompt('Nama produk/item:') || 'Item';
  }
  
  // Add to items array
  transactionItems.push({
    product_id: productId || null,
    item_name: productName,
    quantity: qty,
    unit: unit,
    unit_price: unitPrice,
    unit_cost: null
  });
  
  // Reset item inputs
  productSelect.value = '';
  qtyInput.value = 1;
  hargaInput.value = '';
  
  // Show items list
  renderItemsList();
  updateCalculation();
}

function renderItemsList() {
  // Create or get items container
  let container = document.getElementById('tx-items-list');
  if (!container) {
    container = document.createElement('div');
    container.id = 'tx-items-list';
    container.style.cssText = 'margin: 10px 0; padding: 10px; background: var(--grey-50); border-radius: 8px;';
    
    const addBtn = document.getElementById('add-item-btn');
    addBtn.parentNode.insertBefore(container, addBtn.nextSibling);
  }
  
  if (transactionItems.length === 0) {
    container.style.display = 'none';
    return;
  }
  
  container.style.display = 'block';
  container.innerHTML = '<div style="margin-bottom:8px;"><b>Items:</b></div>' +
    transactionItems.map((item, idx) => `
      <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span>${item.item_name} - ${item.quantity} ${item.unit} × Rp ${formatNumber(item.unit_price)}</span>
        <button type="button" class="btn sm ghost" onclick="window.removeTransactionItem(${idx})">Hapus</button>
      </div>
    `).join('');
}

// Make removeTransactionItem global
window.removeTransactionItem = function(index) {
  transactionItems.splice(index, 1);
  renderItemsList();
  updateCalculation();
};

function updateCalculation() {
  const qtyIn = document.getElementById('t-qty');
  const hargaIn = document.getElementById('t-harga');
  const diskIn = document.getElementById('t-diskon');
  const calcNote = document.getElementById('tx-calc-note');
  
  // Calculate subtotal from items list + current input
  let subtotal = transactionItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  
  // Add current input if has values
  const currentQty = parseFloat(qtyIn.value) || 0;
  const currentPrice = parseFloat(hargaIn.value) || 0;
  subtotal += currentQty * currentPrice;
  
  const discount = parseFloat(diskIn.value) || 0;
  
  const total = Math.max(0, subtotal - discount);
  
  calcNote.textContent = `Subtotal: Rp ${formatNumber(subtotal)} | Total: Rp ${formatNumber(total)}`;
}

async function handleCreateTransaction(e) {
  e.preventDefault();
  
  const form = e.target;
  const formData = new FormData(form);
  
  // Get current item if not yet added to list
  const productId = formData.get('product_id');
  const qty = parseFloat(formData.get('qty') || 0);
  const unitPrice = parseFloat(formData.get('unit_price') || 0);
  
  // Add current item to list if has values
  if (qty > 0 && unitPrice >= 0) {
    let productName = 'Item';
    let unit = 'pcs';
    
    if (productId) {
      const productSelect = form.querySelector('#t-produk');
      const option = productSelect.options[productSelect.selectedIndex];
      productName = option.text;
      unit = option.dataset.unit || 'pcs';
    } else {
      const descInput = formData.get('description');
      productName = descInput || 'Item';
    }
    
    transactionItems.push({
      product_id: productId || null,
      item_name: productName,
      quantity: qty,
      unit: unit,
      unit_price: unitPrice,
      unit_cost: null
    });
  }
  
  // Validate at least one item
  if (transactionItems.length === 0) {
    alert('Mohon tambahkan minimal 1 item transaksi');
    return;
  }
  
  // Build transaction data
  const description = formData.get('description') || `Transaksi ${transactionItems.length} item`;
  const transactionType = formData.get('tx_type') || 'sale';
  
  const transactionData = {
    data_source_id: 'cf0affb1-cbbd-4826-939c-3bcd11fa2276', // Manual entry
    transaction_type: transactionType,
    transaction_date: formData.get('transaction_date') || new Date().toISOString(),
    description: description,
    contact_id: null,
    due_date: formData.get('due_date') || null,
    discount_amount: parseFloat(formData.get('discount') || 0),
    fee_amount: 0, // No platform fee
    payment_method: formData.get('payment_method') || 'cash',
    payment_status: formData.get('payment_status') || 'paid',
    expense_category_id: transactionType === 'expense' ? (formData.get('expense_category_id') || null) : null,
    items: transactionItems
  };
  
  try {
    console.log('💾 Creating transaction:', transactionData);
    
    const result = await api.createTransaction(transactionData);
    
    console.log('✅ Transaction created:', result);
    
    showSuccess('Transaksi berhasil disimpan!');
    
    // Reset form
    form.reset();
    document.getElementById('tx-type-input').value = 'sale';
    transactionItems = [];
    renderItemsList();
    
    // Set datetime to now again
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('t-tgl').value = now.toISOString().slice(0, 16);
    
    updateCalculation();
    
    // Reload list
    loadTransactions();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
  } catch (error) {
    console.error('Create transaction error:', error);
    showError('Gagal menyimpan transaksi: ' + error.message);
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function formatCurrency(amount) {
  return 'Rp ' + formatNumber(amount);
}

function formatNumber(num) {
  return Number(num).toLocaleString('id-ID');
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showSuccess(message) {
  if (window.UMKMUp && window.UMKMUp.showToast) {
    window.UMKMUp.showToast(message);
  } else {
    alert(message);
  }
}

function showError(message) {
  alert(message);
}

// Export for window access
window.transaksiPage = {
  loadTransactions,
  removeTransactionItem: window.removeTransactionItem
};
