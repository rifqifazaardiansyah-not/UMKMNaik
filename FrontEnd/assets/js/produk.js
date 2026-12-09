/**
 * Produk Page Logic
 * Simplified for small UMKM: name, category, prices, product kind
 */

import api from './api.js';
import { DEFAULT_PAGE_SIZE, paginateItems, renderPagination } from './pagination.js';

// State
let products = [];
let categories = [];
let editingProductId = null;
let currentPage = 1;

// Initialize
export function initProdukPage() {
  console.log('📦 Init Produk Page');
  
  loadCategories();
  loadProducts();
  
  setupEventListeners();
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
  // Search & filter
  document.getElementById('p-cari')?.addEventListener('input', filterProducts);
  document.getElementById('p-kat')?.addEventListener('change', filterProducts);
  
  // Product form
  const form = document.getElementById('product-form');
  form?.addEventListener('submit', handleProductSubmit);
  
  // Add product button
  document.getElementById('add-prod-btn')?.addEventListener('click', () => {
    resetForm();
    document.getElementById('product-form')?.scrollIntoView({ behavior: 'smooth' });
  });
  
  // Product kind change
  document.getElementById('pf-kind')?.addEventListener('change', handleProductKindChange);
  
  // Advanced toggle
  document.getElementById('toggle-advanced')?.addEventListener('click', () => {
    const advanced = document.getElementById('advanced-fields');
    const isHidden = advanced.style.display === 'none';
    advanced.style.display = isHidden ? 'block' : 'none';
    document.getElementById('toggle-advanced').textContent = isHidden ? '▲ Sembunyikan opsi lanjutan' : '▼ Tampilkan opsi lanjutan';
  });
}

// ============================================
// LOAD DATA
// ============================================
async function loadCategories() {
  try {
    const response = await api.getProductCategories();
    categories = response.categories || [];
    
    renderCategoryOptions();
  } catch (error) {
    console.error('Load categories error:', error);
    // Use empty if API fails
    categories = [];
    renderCategoryOptions();
  }
}

async function loadProducts() {
  try {
    const response = await api.getProducts();
    products = response.products || [];
    
    renderProducts();
    checkHPPWarning();
  } catch (error) {
    console.error('Load products error:', error);
    showError('Gagal memuat produk: ' + error.message);
  }
}

// ============================================
// RENDER
// ============================================
function renderCategoryOptions() {
  const filterSelect = document.getElementById('p-kat');
  const formSelect = document.getElementById('pf-kat');
  
  if (!filterSelect || !formSelect) return;
  
  // Keep "Semua" for filter
  const filterOptions = '<option value="all">Semua</option>' + 
    categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
  filterSelect.innerHTML = filterOptions;
  
  // Form select
  const formOptions = '<option value="">Pilih kategori</option>' +
    categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('');
  formSelect.innerHTML = formOptions;
}

function getFilteredProducts() {
  const searchText = document.getElementById('p-cari')?.value.trim().toLowerCase() || '';
  const categoryId = document.getElementById('p-kat')?.value || 'all';

  return products.filter(prod => {
    const nameMatch = (prod.name || '').toLowerCase().includes(searchText);
    const skuMatch = (prod.sku || '').toLowerCase().includes(searchText);
    const matchSearch = !searchText || nameMatch || skuMatch;
    const matchCategory = categoryId === 'all' || String(prod.product_category_id || '') === categoryId;
    return matchSearch && matchCategory;
  });
}

function renderProducts() {
  const tbody = document.getElementById('prod-tbody');
  if (!tbody) return;
  tbody.dataset.paginated = '1';

  const countEl = document.getElementById('prod-count-label');
  const controlsEl = document.getElementById('prod-pagination');
  const filtered = getFilteredProducts();

  if (products.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Belum ada produk. Klik "Tambah produk" untuk mulai.</td></tr>';
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'produk' });
    return;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Tidak ada produk yang cocok dengan pencarian atau kategori.</td></tr>';
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'produk' });
    return;
  }

  const paged = paginateItems(filtered, currentPage, DEFAULT_PAGE_SIZE);
  currentPage = paged.page;

  tbody.innerHTML = paged.pageItems.map(prod => {
    const categoryName = categories.find(c => c.id === prod.product_category_id)?.name || '-';
    const sellingPrice = parseFloat(prod.selling_price || 0);
    const costPrice = parseFloat(prod.cost_price || 0);
    const margin = sellingPrice > 0 && costPrice > 0 
      ? (((sellingPrice - costPrice) / sellingPrice) * 100).toFixed(1) 
      : '-';
    
    const stockText = prod.track_stock 
      ? `<span class="tag ${prod.current_stock < prod.min_stock ? 'err' : 'acc'}">${prod.current_stock || 0} ${prod.unit || 'pcs'}</span>`
      : '<span class="tag">Tidak dilacak</span>';
    
    return `
      <tr data-id="${prod.id}" data-cat="${prod.product_category_id || ''}" onclick="window.editProduct('${prod.id}')" style="cursor:pointer;">
        <td>
          <strong>${prod.name}</strong>
          ${prod.product_kind === 'service' ? '<span class="tag">Jasa</span>' : ''}
          ${!prod.is_active ? '<span class="tag">Nonaktif</span>' : ''}
        </td>
        <td>${categoryName}</td>
        <td class="num">${formatCurrency(sellingPrice)}</td>
        <td class="num">${costPrice > 0 ? formatCurrency(costPrice) : '-'}</td>
        <td class="num">${margin !== '-' ? margin + '%' : '-'}</td>
        <td>${stockText}</td>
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
      currentPage = nextPage;
      renderProducts();
      tbody.closest('.tw')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function checkHPPWarning() {
  const productsWithoutHPP = products.filter(p => !p.cost_price || parseFloat(p.cost_price) === 0);
  const banner = document.getElementById('hpp-warning-banner');
  
  if (!banner) return;
  
  if (productsWithoutHPP.length > 0) {
    banner.textContent = `⚠️ ${productsWithoutHPP.length} produk belum ada HPP. Isi HPP untuk perhitungan laba kotor yang akurat.`;
    banner.style.display = 'block';
  } else {
    banner.style.display = 'none';
  }
}

// ============================================
// FILTER
// ============================================
function filterProducts() {
  currentPage = 1;
  renderProducts();
}

// ============================================
// FORM HANDLING
// ============================================
function resetForm() {
  editingProductId = null;
  document.getElementById('prod-form-title').textContent = 'Tambah produk baru';
  document.getElementById('product-form')?.reset();
  document.getElementById('pf-id').value = '';
  
  // Hide advanced by default
  document.getElementById('advanced-fields').style.display = 'none';
  document.getElementById('toggle-advanced').textContent = '▼ Tampilkan opsi lanjutan';
  
  // Show track stock field based on product kind
  handleProductKindChange();
}

window.editProduct = function(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;
  
  editingProductId = productId;
  document.getElementById('prod-form-title').textContent = 'Edit produk';
  
  // Fill form
  document.getElementById('pf-id').value = product.id;
  document.getElementById('pf-nama').value = product.name;
  document.getElementById('pf-kat').value = product.product_category_id || '';
  document.getElementById('pf-jual').value = product.selling_price || '';
  document.getElementById('pf-hpp').value = product.cost_price || '';
  document.getElementById('pf-kind').value = product.product_kind || 'goods';
  document.getElementById('pf-satuan').value = product.unit || '';
  
  // Advanced fields
  document.getElementById('pf-sku').value = product.sku || '';
  document.getElementById('pf-desk').value = product.description || '';
  document.getElementById('pf-unggul').value = product.highlights || '';
  document.getElementById('pf-track').checked = product.track_stock || false;
  document.getElementById('pf-min').value = product.min_stock || '';
  document.getElementById('pf-aktif').checked = product.is_active;
  
  // Show advanced if has data
  const hasAdvanced = product.sku || product.description || product.highlights || product.track_stock;
  if (hasAdvanced) {
    document.getElementById('advanced-fields').style.display = 'block';
    document.getElementById('toggle-advanced').textContent = '▲ Sembunyikan opsi lanjutan';
  }
  
  handleProductKindChange();
  
  document.getElementById('product-form')?.scrollIntoView({ behavior: 'smooth' });
};

function handleProductKindChange() {
  const kind = document.getElementById('pf-kind')?.value || 'goods';
  const trackStockRow = document.getElementById('track-stock-row');
  
  if (trackStockRow) {
    // Hide track stock for service
    trackStockRow.style.display = kind === 'service' ? 'none' : 'block';
    if (kind === 'service') {
      document.getElementById('pf-track').checked = false;
    }
  }
}

async function handleProductSubmit(e) {
  e.preventDefault();
  
  const formData = {
    name: document.getElementById('pf-nama').value.trim(),
    product_category_id: document.getElementById('pf-kat').value || null,
    selling_price: parseFloat(document.getElementById('pf-jual').value) || 0,
    cost_price: parseFloat(document.getElementById('pf-hpp').value) || null,
    product_kind: document.getElementById('pf-kind').value || 'goods',
    unit: document.getElementById('pf-satuan').value.trim() || 'pcs',
    
    // Advanced (optional)
    sku: document.getElementById('pf-sku')?.value.trim() || null,
    description: document.getElementById('pf-desk')?.value.trim() || null,
    highlights: document.getElementById('pf-unggul')?.value.trim() || null,
    track_stock: document.getElementById('pf-track')?.checked || false,
    min_stock: parseFloat(document.getElementById('pf-min')?.value) || null,
    is_active: document.getElementById('pf-aktif')?.checked ?? true
  };
  
  // Validation
  if (!formData.name) {
    showError('Nama produk wajib diisi');
    return;
  }
  
  if (formData.selling_price <= 0) {
    showError('Harga jual harus lebih dari 0');
    return;
  }
  
  try {
    if (editingProductId) {
      // Update existing product
      const response = await api.fetch(`/products/${editingProductId}`, {
        method: 'PUT',
        body: JSON.stringify({
          business_id: api.businessId,
          ...formData
        })
      });
      showSuccess('Produk berhasil diupdate');
    } else {
      // Create new product
      await api.saveProduct(formData);
      showSuccess('Produk berhasil ditambahkan');
    }
    
    resetForm();
    loadProducts();
  } catch (error) {
    console.error('Save product error:', error);
    showError('Gagal menyimpan produk: ' + error.message);
  }
}

// ============================================
// HELPERS
// ============================================
function formatCurrency(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount);
}

function showError(message) {
  alert('❌ ' + message);
}

function showSuccess(message) {
  alert('✅ ' + message);
}
