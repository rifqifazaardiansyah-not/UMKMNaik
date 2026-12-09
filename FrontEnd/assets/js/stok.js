/**
 * Stok Page Logic
 * Simplified for UMKM: current stock, stock movements (in/out/adjustment)
 */

import api from './api.js';
import { DEFAULT_PAGE_SIZE, paginateItems, renderPagination } from './pagination.js';

// State
let products = [];
let stockLevels = [];
let stockMovements = [];
let levelsPage = 1;
let movementsPage = 1;

// Initialize
export function initStokPage() {
  console.log('📦 Init Stok Page');
  
  loadProducts();
  loadStockData();
  
  setupEventListeners();
  
  // Set default datetime to now
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.getElementById('s-waktu').value = now.toISOString().slice(0, 16);
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
  // Stock mutation form
  const form = document.getElementById('stock-mutation-form');
  form?.addEventListener('submit', handleStockMutation);
  
  // Movement type change - show/hide fields
  document.getElementById('s-jenis')?.addEventListener('change', handleMovementTypeChange);
}

// ============================================
// LOAD DATA
// ============================================
async function loadProducts() {
  try {
    const response = await api.getProducts();
    // Filter only products with track_stock enabled
    products = (response.products || []).filter(p => p.track_stock);
    
    renderProductOptions();
  } catch (error) {
    console.error('Load products error:', error);
  }
}

async function loadStockData() {
  try {
    // Load stock levels and movements
    const [levelsResponse, movementsResponse] = await Promise.all([
      api.fetch(`/stok?business_id=${api.businessId}`),
      api.fetch(`/stok/movements?business_id=${api.businessId}&limit=200`)
    ]);
    
    stockLevels = levelsResponse.stock_levels || [];
    stockMovements = movementsResponse.movements || [];
    
    renderStockLevels();
    renderStockMovements();
    updateKPIs();
  } catch (error) {
    console.error('Load stock data error:', error);
    showError('Gagal memuat data stok: ' + error.message);
  }
}

// ============================================
// RENDER
// ============================================
function renderProductOptions() {
  const select = document.getElementById('s-produk');
  if (!select) return;
  
  if (products.length === 0) {
    select.innerHTML = '<option value="">Tidak ada produk dengan tracking stok</option>';
    return;
  }
  
  const options = '<option value="">Pilih produk...</option>' +
    products.map(p => `<option value="${p.id}">${p.name} (${p.unit})</option>`).join('');
  
  select.innerHTML = options;
}

function renderStockLevels() {
  const tbody = document.getElementById('stok-levels-body');
  if (!tbody) return;

  const countEl = document.getElementById('stok-levels-count-label');
  const controlsEl = document.getElementById('stok-levels-pagination');
  
  if (stockLevels.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="7">Belum ada produk dengan pelacakan stok aktif.</td></tr>';
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'produk' });
    return;
  }

  const paged = paginateItems(stockLevels, levelsPage, DEFAULT_PAGE_SIZE);
  levelsPage = paged.page;
  
  tbody.innerHTML = paged.pageItems.map(stock => {
    const currentStock = parseFloat(stock.current_stock || 0);
    const minStock = parseFloat(stock.min_stock || 0);
    const purchased = parseFloat(stock.total_in || 0);
    const sold = parseFloat(stock.total_out || 0);
    const adjusted = parseFloat(stock.total_adjustment || 0);
    
    let statusTag = 'acc';
    let statusText = 'Normal';
    
    if (currentStock < 0) {
      statusTag = 'err';
      statusText = 'Negatif!';
    } else if (currentStock < minStock) {
      statusTag = 'warn';
      statusText = 'Menipis';
    } else if (currentStock >= minStock * 2) {
      statusTag = 'acc';
      statusText = 'Aman';
    }
    
    return `
      <tr>
        <td><strong>${stock.product_name}</strong></td>
        <td class="num">${formatNumber(adjusted)}</td>
        <td class="num">${formatNumber(purchased)}</td>
        <td class="num">${formatNumber(sold)}</td>
        <td class="num"><strong>${formatNumber(currentStock)} ${stock.unit || 'pcs'}</strong></td>
        <td class="num">${minStock > 0 ? formatNumber(minStock) : '-'}</td>
        <td><span class="tag ${statusTag}">${statusText}</span></td>
      </tr>
    `;
  }).join('');

  renderPagination({
    countEl,
    controlsEl,
    page: paged.page,
    totalPages: paged.totalPages,
    totalItems: paged.totalItems,
    pageSize: DEFAULT_PAGE_SIZE,
    itemLabel: 'produk',
    onPageChange: (nextPage) => {
      levelsPage = nextPage;
      renderStockLevels();
      tbody.closest('.tw')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function renderStockMovements() {
  const tbody = document.getElementById('stok-history-body');
  if (!tbody) return;

  const countEl = document.getElementById('stok-history-count-label');
  const controlsEl = document.getElementById('stok-history-pagination');
  
  if (stockMovements.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">Belum ada riwayat perubahan stok.</td></tr>';
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'riwayat' });
    return;
  }

  const paged = paginateItems(stockMovements, movementsPage, DEFAULT_PAGE_SIZE);
  movementsPage = paged.page;
  
  tbody.innerHTML = paged.pageItems.map(movement => {
    const quantity = parseFloat(movement.quantity_delta || 0);
    const isPositive = quantity > 0;
    
    let typeLabel = movement.movement_type;
    if (movement.movement_type === 'adjustment') typeLabel = 'Penyesuaian';
    else if (movement.movement_type === 'opening') typeLabel = 'Stok Awal';
    else if (movement.movement_type === 'waste') typeLabel = 'Rusak/Hilang';
    else if (movement.movement_type === 'production') typeLabel = 'Produksi';
    
    const quantityDisplay = isPositive 
      ? `<span style="color:green;">+${formatNumber(quantity)}</span>`
      : `<span style="color:red;">${formatNumber(quantity)}</span>`;
    
    return `
      <tr>
        <td>${formatDateTime(movement.occurred_at)}</td>
        <td>${movement.product_name || '-'}</td>
        <td>${typeLabel}</td>
        <td class="num">${quantityDisplay}</td>
        <td>${movement.reason || '-'}</td>
      </tr>
    `;
  }).join('');

  renderPagination({
    countEl,
    controlsEl,
    page: paged.page,
    totalPages: paged.totalPages,
    totalItems: paged.totalItems,
    pageSize: DEFAULT_PAGE_SIZE,
    itemLabel: 'riwayat',
    onPageChange: (nextPage) => {
      movementsPage = nextPage;
      renderStockMovements();
      tbody.closest('.tw')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function updateKPIs() {
  const trackedCount = stockLevels.length;
  const lowStockCount = stockLevels.filter(s => {
    const current = parseFloat(s.current_stock || 0);
    const min = parseFloat(s.min_stock || 0);
    return current > 0 && current < min;
  }).length;
  const negativeCount = stockLevels.filter(s => parseFloat(s.current_stock || 0) < 0).length;
  
  // Tracked products
  document.querySelector('[data-bind="kpi-tracked-count"]').textContent = trackedCount;
  document.querySelector('[data-bind="kpi-tracked-sub"]').textContent = 
    trackedCount > 0 ? `${trackedCount} produk dilacak` : 'Belum ada produk dilacak';
  
  // Low stock
  document.querySelector('[data-bind="kpi-low-count"]').textContent = lowStockCount;
  document.querySelector('[data-bind="kpi-low-sub"]').textContent = 
    lowStockCount > 0 ? `${lowStockCount} produk perlu diisi ulang` : 'Semua stok aman';
  
  // Negative stock
  document.querySelector('[data-bind="kpi-neg-count"]').textContent = negativeCount;
  const negSub = document.querySelector('[data-bind="kpi-neg-sub"]');
  if (negativeCount > 0) {
    negSub.textContent = `${negativeCount} produk stok negatif - perlu diperbaiki!`;
    negSub.className = 'err';
  } else {
    negSub.textContent = 'Data stok konsisten';
    negSub.className = 'up';
  }
}

// ============================================
// FORM HANDLING
// ============================================
function handleMovementTypeChange() {
  const type = document.getElementById('s-jenis')?.value;
  const qtyField = document.getElementById('s-jumlah');
  const noteEl = document.querySelector('#stock-mutation-form .note');
  
  if (!qtyField || !noteEl) return;
  
  // Update placeholder and note based on type
  if (type === 'opening' || type === 'production') {
    qtyField.placeholder = '+ (positif)';
    noteEl.textContent = 'Stok awal dan produksi harus bernilai positif.';
  } else if (type === 'waste') {
    qtyField.placeholder = '- (negatif)';
    noteEl.textContent = 'Barang rusak/hilang harus bernilai negatif.';
  } else {
    qtyField.placeholder = '+ untuk masuk, - untuk keluar';
    noteEl.textContent = 'Gunakan + untuk menambah stok, - untuk mengurangi stok.';
  }
}

async function handleStockMutation(e) {
  e.preventDefault();
  
  const formData = {
    product_id: document.getElementById('s-produk').value,
    movement_type: document.getElementById('s-jenis').value,
    quantity_delta: parseFloat(document.getElementById('s-jumlah').value),
    unit_cost: parseFloat(document.getElementById('s-biaya').value) || null,
    occurred_at: document.getElementById('s-waktu').value,
    reason: document.getElementById('s-alasan').value.trim() || null
  };
  
  // Validation
  if (!formData.product_id) {
    showError('Pilih produk terlebih dahulu');
    return;
  }
  
  if (!formData.quantity_delta || formData.quantity_delta === 0) {
    showError('Jumlah tidak boleh kosong atau nol');
    return;
  }
  
  // Validate positive/negative based on type
  if ((formData.movement_type === 'opening' || formData.movement_type === 'production') && formData.quantity_delta < 0) {
    showError('Stok awal dan produksi harus positif');
    return;
  }
  
  if (formData.movement_type === 'waste' && formData.quantity_delta > 0) {
    showError('Barang rusak/hilang harus negatif');
    return;
  }
  
  try {
    await api.fetch('/stok/mutasi', {
      method: 'POST',
      body: JSON.stringify({
        business_id: api.businessId,
        ...formData
      })
    });
    
    showSuccess('Perubahan stok berhasil dicatat');
    
    // Reset form
    document.getElementById('stock-mutation-form').reset();
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    document.getElementById('s-waktu').value = now.toISOString().slice(0, 16);
    
    // Reload data (show latest movement on page 1)
    movementsPage = 1;
    loadStockData();
  } catch (error) {
    console.error('Stock mutation error:', error);
    showError('Gagal mencatat perubahan stok: ' + error.message);
  }
}

// ============================================
// HELPERS
// ============================================
function formatNumber(num) {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(num);
}

function formatDateTime(dateString) {
  if (!dateString) return '-';
  
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function showError(message) {
  alert('❌ ' + message);
}

function showSuccess(message) {
  alert('✅ ' + message);
}
