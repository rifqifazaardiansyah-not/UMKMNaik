/**
 * UMKMNaik Main Application Script
 * Handles API integration for all pages
 */

import api from './api.js';

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 UMKMNaik App Initialized');
  
  // Get current page
  const page = document.body.dataset.page;
  console.log('📄 Current page:', page);
  
  // Check authentication for protected pages
  const publicPages = ['login', 'masuk', 'register', 'daftar', 'reset-password', 'lupa-password'];
  const isPublicPage = publicPages.includes(page);
  
  // Check if user is logged in
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const businessId = localStorage.getItem('business_id');
  
  if (!isPublicPage && !user) {
    // Redirect to login if not authenticated
    console.log('⚠️ Not authenticated, redirecting to login...');
    window.location.href = '/masuk';
    return;
  }
  
  if (user) {
    console.log('✅ User logged in:', user.name);
    
    // For dashboard and other main pages (not onboarding), suggest onboarding if no business
    const businessRequiredPages = ['dashboard', 'transaksi', 'produk', 'stok', 'kontak', 'piutang', 'laporan', 'insight', 'konten'];
    
    if (businessId) {
      api.setBusinessId(businessId);
      console.log('✅ Business ID set:', businessId);
      
      // Update business info in sidebar
      const currentBusiness = JSON.parse(localStorage.getItem('current_business') || 'null');
      if (currentBusiness && window.UMKMUp) {
        window.UMKMUp.setBusinessInfo(
          currentBusiness.name,
          `${currentBusiness.location || 'Lokasi'}`,
          'Usaha Aktif'
        );
      }
    } else if (businessRequiredPages.includes(page)) {
      // User logged in but no business - show notice but allow access
      console.log('⚠️ No business selected. User can still access pages but with limited functionality.');
      
      // Show a notice to user
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('Anda belum mengisi profil usaha. Beberapa fitur mungkin terbatas.');
      }
    }
  }
  
  // Load page-specific logic
  switch(page) {
    case 'login':
    case 'masuk':
      initLoginPage();
      break;
    case 'register':
    case 'daftar':
      initRegisterPage();
      break;
    case 'dashboard':
      initDashboardPage();
      break;
    case 'transaksi':
      initTransaksiPage();
      break;
    case 'produk':
      console.log('📦 Init Produk Page - Loading external module');
      import('./produk.js').then(module => {
        module.initProdukPage();
      }).catch(error => {
        console.error('Failed to load produk module:', error);
      });
      break;
    case 'stok':
      console.log('📦 Init Stok Page - Loading external module');
      import('./stok.js').then(module => {
        module.initStokPage();
      }).catch(error => {
        console.error('Failed to load stok module:', error);
      });
      break;
    case 'kontak':
    case 'pelanggan-pemasok':
      console.log('👥 Init Kontak Page - Loading external module');
      import('./kontak.js').then(module => {
        module.initKontakPage();
      }).catch(error => {
        console.error('Failed to load kontak module:', error);
      });
      break;
    case 'piutang':
    case 'piutang-utang':
      initPiutangPage();
      break;
    case 'laporan':
      initLaporanPage();
      break;
    case 'insight':
    case 'insight-bisnis':
      console.log('🧠 Init Insight Page - Loading external module');
      import('./insight.js').then(module => {
        module.initInsightPage();
      }).catch(error => {
        console.error('Failed to load insight module:', error);
      });
      break;
    case 'konten':
    case 'konten-generator':
      console.log('✨ Init Konten Page - Loading external module');
      import('./konten.js').then(module => {
        module.initKonten();
      }).catch(error => {
        console.error('Failed to load konten module:', error);
      });
      break;
    case 'sumber':
    case 'sumber-data':
      initSumberDataPage();
      break;
    case 'eksternal':
    case 'data-eksternal':
      initDataEksternalPage();
      break;
    case 'notifikasi':
      initNotifikasiPage();
      break;
    case 'pengaturan':
      initPengaturanPage();
      break;
    case 'onboarding':
      initOnboardingPage();
      break;
    case 'reset-password':
    case 'lupa-password':
      initResetPasswordPage();
      break;
    case 'catat':
    case 'catat-otomatis':
      initCatatOtomatisPage();
      break;
    case 'detail-transaksi':
      initDetailTransaksiPage();
      break;
    default:
      console.log('⚠️ No specific handler for page:', page);
  }
});

// ============================================
// LOGIN PAGE
// ============================================
function initLoginPage() {
  console.log('📝 Init Login Page');
  
  // Check if already logged in
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (user) {
    console.log('User already logged in, redirecting...');
    window.location.href = '/';
    return;
  }
  
  const form = document.querySelector('form');
  const alertEl = document.querySelector('[data-bind="auth-alert"]');
  
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = form.querySelector('[name="email"]')?.value;
    const password = form.querySelector('[name="password"]')?.value;
    
    if (!email || !password) {
      showAlert(alertEl, 'Email dan password harus diisi', 'error');
      return;
    }
    
    try {
      showAlert(alertEl, 'Logging in...', 'info');
      
      const result = await api.login(email, password);
      
      console.log('✅ Login result:', result);
      
      showAlert(alertEl, 'Login berhasil! Redirecting...', 'success');
      
      // Check if user has business
      if (!result.businesses || result.businesses.length === 0) {
        // Redirect to onboarding
        setTimeout(() => {
          window.location.href = '/onboarding';
        }, 500);
      } else {
        // Redirect to dashboard
        setTimeout(() => {
          window.location.href = '/';
        }, 500);
      }
      
    } catch (error) {
      console.error('Login error:', error);
      showAlert(alertEl, error.message || 'Login gagal', 'error');
    }
  });
}

// ============================================
// REGISTER PAGE
// ============================================
function initRegisterPage() {
  console.log('📝 Init Register Page');
  
  // Check if already logged in
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (user) {
    console.log('User already logged in, redirecting...');
    window.location.href = '/';
    return;
  }
  
  const form = document.querySelector('form');
  const alertEl = document.querySelector('[data-bind="register-alert"]');
  
  if (!form) return;
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const name = form.querySelector('[name="full_name"]')?.value;
    const email = form.querySelector('[name="email"]')?.value;
    const password = form.querySelector('[name="password"]')?.value;
    const confirmPassword = form.querySelector('[name="password_confirm"]')?.value;
    const agreeTerms = form.querySelector('[name="agree_terms"]')?.checked;
    
    if (!name || !email || !password) {
      showAlert(alertEl, 'Semua field harus diisi', 'error');
      return;
    }
    
    if (!agreeTerms) {
      showAlert(alertEl, 'Anda harus menyetujui syarat penggunaan', 'error');
      return;
    }
    
    if (password !== confirmPassword) {
      showAlert(alertEl, 'Password tidak cocok', 'error');
      return;
    }
    
    if (password.length < 6) {
      showAlert(alertEl, 'Password minimal 6 karakter', 'error');
      return;
    }
    
    try {
      showAlert(alertEl, 'Mendaftar...', 'info');
      
      await api.register(name, email, password);
      
      showAlert(alertEl, 'Registrasi berhasil! Silakan login.', 'success');
      
      setTimeout(() => {
        window.location.href = '/masuk';
      }, 1500);
      
    } catch (error) {
      console.error('Register error:', error);
      showAlert(alertEl, error.message || 'Registrasi gagal', 'error');
    }
  });
}

// ============================================
// DASHBOARD PAGE
// ============================================
function initDashboardPage() {
  console.log('📊 Init Dashboard Page');
  
  loadDashboard('bulan');
  
  // Period selector
  document.querySelectorAll('#dash-period-seg button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#dash-period-seg button').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      loadDashboard(btn.dataset.period);
    });
  });
}

async function loadDashboard(period) {
  try {
    console.log('📊 Loading dashboard for period:', period);
    
    const data = await api.getDashboard(period);
    
    console.log('✅ Dashboard data:', data);
    
    // Check if user has no business
    if (data.no_business) {
      // Show welcome state for users without business
      updateElement('[data-bind="sales_amount"]', formatCurrency(0));
      updateElement('[data-bind="expense_amount"]', formatCurrency(0));
      updateElement('[data-bind="platform_fee_amount"]', formatCurrency(0));
      updateElement('[data-bind="operating_surplus"]', formatCurrency(0));
      
      updateElement('[data-bind="period_label"]', 'Selamat Datang');
      updateElement('#chart-period-tag', 'Belum ada data');
      
      // Show welcome message in transactions table
      const tbody = document.querySelector('#dash-recent-body');
      if (tbody) {
        tbody.innerHTML = `
          <tr class="empty-row">
            <td colspan="4" style="text-align:center;padding:40px;">
              <div style="margin-bottom:12px;">👋</div>
              <div><b>Selamat datang di UMKMNaik!</b></div>
              <div class="sub" style="margin-top:8px;">
                Lengkapi profil usaha Anda di <a href="/onboarding" style="color:var(--primary);">halaman onboarding</a> 
                atau mulai <a href="/transaksi" style="color:var(--primary);">catat transaksi</a> pertama Anda.
              </div>
            </td>
          </tr>
        `;
      }
      
      // Show welcome in top products
      const productsList = document.querySelector('#top-products-list');
      if (productsList) {
        productsList.innerHTML = `
          <div style="text-align:center;padding:20px;color:var(--grey-600);">
            Belum ada produk
          </div>
        `;
      }
      
      // Show attention item
      if (data.attention_items && data.attention_items.length > 0) {
        updateAttentionItems(data.attention_items);
      }
      
      return;
    }
    
    // Normal dashboard with business data
    // Update KPIs
    updateElement('[data-bind="sales_amount"]', formatCurrency(data.sales_amount || 0));
    updateElement('[data-bind="expense_amount"]', formatCurrency(data.expense_amount || 0));
    updateElement('[data-bind="platform_fee_amount"]', formatCurrency(data.platform_fee_amount || 0));
    updateElement('[data-bind="operating_surplus"]', formatCurrency(data.operating_surplus || 0));
    
    // Update period label
    updateElement('[data-bind="period_label"]', data.period_label || 'Ringkasan');
    
    // Update chart tag
    updateElement('#chart-period-tag', data.period_label || '');
    
    // Update transactions table
    if (data.recent_transactions && data.recent_transactions.length > 0) {
      updateRecentTransactions(data.recent_transactions);
    } else {
      const tbody = document.querySelector('#dash-recent-body');
      if (tbody) {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="4">Belum ada transaksi.</td></tr>';
      }
    }
    
    // Update top products
    if (data.top_products && data.top_products.length > 0) {
      updateTopProducts(data.top_products);
    } else {
      const list = document.querySelector('#top-products-list');
      if (list) {
        list.innerHTML = '<div style="text-align:center;padding:20px;color:var(--grey-600);">Belum ada data produk</div>';
      }
    }
    
    // Update attention items
    if (data.attention_items && data.attention_items.length > 0) {
      updateAttentionItems(data.attention_items);
    }
    
    // Show success toast
    if (window.UMKMUp && window.UMKMUp.showToast) {
      window.UMKMUp.showToast('Dashboard berhasil dimuat');
    }
    
  } catch (error) {
    console.error('Dashboard error:', error);
    alert('Gagal memuat dashboard: ' + error.message);
  }
}

function updateRecentTransactions(transactions) {
  const tbody = document.querySelector('#dash-recent-body');
  if (!tbody) return;
  
  tbody.innerHTML = transactions.map(tx => `
    <tr>
      <td>${formatDate(tx.transaction_date)}</td>
      <td>${tx.description}</td>
      <td><span class="tag">${tx.transaction_type === 'sale' ? 'Penjualan' : 'Pengeluaran'}</span></td>
      <td class="num">${formatCurrency(tx.total_amount)}</td>
    </tr>
  `).join('');
}

function updateTopProducts(products) {
  const list = document.querySelector('#top-products-list');
  if (!list) return;
  
  list.innerHTML = products.map((p, i) => `
    <div class="li">
      <span>${i + 1}. ${p.item_name}</span>
      <span class="tag">${formatCurrency(p.net_revenue || 0)}</span>
    </div>
  `).join('');
}

function updateAttentionItems(items) {
  const list = document.querySelector('#attention-list');
  const countEl = document.querySelector('#attention-count');
  
  if (!list) return;
  
  if (countEl) countEl.textContent = `${items.length} item`;
  
  list.innerHTML = items.map(item => `
    <div class="note ${item.type === 'overdue' ? 'warn' : 'info'}">
      ${item.message}
    </div>
  `).join('');
}

// ============================================
// TRANSAKSI PAGE
// ============================================
function initTransaksiPage() {
  console.log('💰 Init Transaksi Page - Loading external module');
  
  // Load transaksi module
  import('./transaksi.js').then(module => {
    module.initTransaksiPage();
  }).catch(error => {
    console.error('Failed to load transaksi module:', error);
    // Fallback to basic functionality
    loadTransactions();
  });
}

async function loadProductsForTransactionForm() {
  try {
    const data = await api.getProducts();
    const products = data.products || [];
    
    const select = document.querySelector('#t-produk');
    if (!select) return;
    
    select.innerHTML = '<option value="">-- Pilih produk --</option>' +
      products.map(p => `<option value="${p.id}" data-price="${p.selling_price}">${p.name} - Rp ${formatCurrency(p.selling_price)}</option>`).join('');
    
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

async function loadTransactions() {
  try {
    const data = await api.getTransactions();
    
    console.log('✅ Transactions:', data);
    
    const tbody = document.querySelector('#tx-tbody');
    if (!tbody) return;
    
    if (data.transactions.length === 0) {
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
      return;
    }
    
    tbody.innerHTML = data.transactions.map(tx => `
      <tr>
        <td>${formatDate(tx.transaction_date)}</td>
        <td>${tx.description}</td>
        <td><span class="tag">${tx.transaction_type === 'sale' ? 'Penjualan' : 'Pengeluaran'}</span></td>
        <td><span class="tag">${tx.data_source_id || 'Manual'}</span></td>
        <td><span class="tag ${tx.transaction_status === 'completed' ? '' : 'warn'}">${tx.transaction_status}</span></td>
        <td class="num">${formatCurrency(tx.total_amount)}</td>
      </tr>
    `).join('');
    
    document.querySelector('#tx-count-label').textContent = `Menampilkan ${data.transactions.length} transaksi`;
    
  } catch (error) {
    console.error('Load transactions error:', error);
  }
}

async function handleCreateTransaction(e) {
  e.preventDefault();
  
  const form = e.target;
  const formData = new FormData(form);
  
  // Get single item from form (simple version)
  const productId = formData.get('product_id');
  const qty = parseFloat(formData.get('qty') || 0);
  const unitPrice = parseFloat(formData.get('unit_price') || 0);
  const description = formData.get('description') || 'Transaksi manual';
  
  if (!description || qty <= 0 || unitPrice <= 0) {
    alert('Mohon lengkapi: Deskripsi, Jumlah, dan Harga');
    return;
  }
  
  // Get product name if product selected
  let itemName = 'Item';
  if (productId) {
    const productSelect = form.querySelector('#t-produk');
    const selectedOption = productSelect?.options[productSelect.selectedIndex];
    itemName = selectedOption?.text.split(' - ')[0] || 'Item';
  }
  
  const items = [{
    product_id: productId || null,
    item_name: itemName,
    quantity: qty,
    unit_price: unitPrice,
    unit_cost: null
  }];
  
  const transactionData = {
    data_source_id: '087d1659-776e-4061-b8ac-2641da4c28f9', // Manual entry
    transaction_type: formData.get('tx_type') || 'sale',
    transaction_date: formData.get('transaction_date') || new Date().toISOString(),
    description: description,
    contact_id: formData.get('contact_id') || null,
    due_date: formData.get('due_date') || null,
    discount_amount: parseFloat(formData.get('discount') || 0),
    fee_amount: parseFloat(formData.get('platform_fee') || 0),
    payment_method: formData.get('payment_method') || 'cash',
    payment_status: formData.get('payment_status') || 'paid',
    items
  };
  
  try {
    console.log('💾 Creating transaction:', transactionData);
    
    const result = await api.createTransaction(transactionData);
    
    console.log('✅ Transaction created:', result);
    
    if (window.UMKMUp && window.UMKMUp.showToast) {
      window.UMKMUp.showToast('Transaksi berhasil disimpan!');
    }
    
    // Reset form
    form.reset();
    document.getElementById('tx-type-input').value = 'sale';
    
    // Reload list
    loadTransactions();
    
    // Scroll to transactions list
    document.querySelector('#tx-tbody').scrollIntoView({ behavior: 'smooth', block: 'start' });
    
  } catch (error) {
    console.error('Create transaction error:', error);
    alert('Gagal menyimpan transaksi: ' + error.message);
  }
}

// ============================================
// PRODUK PAGE
// ============================================
function initProdukPage() {
  console.log('📦 Init Produk Page');
  loadProducts();
}

async function loadProducts() {
  try {
    const data = await api.getProducts();
    
    console.log('✅ Products:', data);
    
    const tbody = document.querySelector('#prod-tbody');
    if (!tbody) return;
    
    if (data.products.length === 0) {
      const businessId = localStorage.getItem('business_id');
      if (!businessId) {
        tbody.innerHTML = `
          <tr class="empty-row">
            <td colspan="6" style="text-align:center;padding:40px;">
              <div style="margin-bottom:12px;">📦</div>
              <div><b>Belum ada produk</b></div>
              <div class="sub" style="margin-top:8px;">
                Lengkapi profil usaha terlebih dahulu di <a href="/onboarding" style="color:var(--primary);">halaman onboarding</a>
              </div>
            </td>
          </tr>
        `;
      } else {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Belum ada produk.</td></tr>';
      }
      return;
    }
    
    tbody.innerHTML = data.products.map(p => `
      <tr data-id="${p.id}">
        <td>${p.name}</td>
        <td>${p.product_category_id || '-'}</td>
        <td class="num">${formatCurrency(p.selling_price || 0)}</td>
        <td class="num">${formatCurrency(p.cost_price || 0)}</td>
        <td class="num">-</td>
        <td>${p.track_stock ? 'Ya' : 'Tidak'}</td>
      </tr>
    `).join('');
    
  } catch (error) {
    console.error('Load products error:', error);
  }
}

// ============================================
// STOK PAGE
// ============================================
function initStokPage() {
  console.log('📊 Init Stok Page');
  loadStock();
}

async function loadStock() {
  try {
    const data = await api.getStock();
    
    console.log('✅ Stock:', data);
    
    const tbody = document.querySelector('#stok-levels-body');
    if (!tbody) return;
    
    if (data.stock_levels.length === 0) {
      const businessId = localStorage.getItem('business_id');
      if (!businessId) {
        tbody.innerHTML = `
          <tr class="empty-row">
            <td colspan="7" style="text-align:center;padding:40px;">
              <div style="margin-bottom:12px;">📊</div>
              <div><b>Belum ada data stok</b></div>
              <div class="sub" style="margin-top:8px;">
                Lengkapi profil usaha terlebih dahulu di <a href="/onboarding" style="color:var(--primary);">halaman onboarding</a>
              </div>
            </td>
          </tr>
        `;
      } else {
        tbody.innerHTML = '<tr class="empty-row"><td colspan="7">Belum ada produk dengan pelacakan stok.</td></tr>';
      }
      return;
    }
    
    tbody.innerHTML = data.stock_levels.map(s => `
      <tr>
        <td>${s.name}</td>
        <td class="num">${s.ledger_qty || 0}</td>
        <td class="num">${s.purchased_qty || 0}</td>
        <td class="num">${s.sold_qty || 0}</td>
        <td class="num">${s.on_hand || 0}</td>
        <td class="num">${s.min_stock || 0}</td>
        <td>${s.on_hand <= s.min_stock ? '<span class="tag warn">Menipis</span>' : '<span class="tag">OK</span>'}</td>
      </tr>
    `).join('');
    
  } catch (error) {
    console.error('Load stock error:', error);
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function updateElement(selector, value) {
  const el = document.querySelector(selector);
  if (el) el.textContent = value;
}

function showAlert(element, message, type = 'info') {
  if (!element) return;
  
  element.textContent = message;
  element.className = `note ${type === 'error' ? 'warn' : type === 'success' ? 'info' : 'info'}`;
  element.style.display = 'block';
}

function formatCurrency(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric' 
  });
}

// Export for use in other scripts
window.UMKMNaikApp = {
  api,
  formatCurrency,
  formatDate,
  updateElement,
  showAlert,
  logout: async () => {
    try {
      await api.logout();
      window.location.href = '/masuk';
    } catch (error) {
      console.error('Logout error:', error);
      // Clear local storage anyway
      localStorage.clear();
      window.location.href = '/masuk';
    }
  }
};

// ============================================
// KONTAK PAGE (Pelanggan & Pemasok)
// ============================================
function initKontakPage() {
  console.log('👥 Init Kontak Page');
  // TODO: Load contacts from API
  console.log('⚠️ Kontak page - API integration coming soon');
}

// ============================================
// PIUTANG UTANG PAGE
// ============================================
function initPiutangPage() {
  console.log('💰 Init Piutang Utang Page - Loading external module');
  
  // Load piutang module
  import('./piutang.js').then(module => {
    module.initPiutangPage();
  }).catch(error => {
    console.error('Failed to load piutang module:', error);
  });
}

// ============================================
// LAPORAN PAGE
// ============================================
function initLaporanPage() {
  console.log('📊 Init Laporan Page - Loading external module');
  
  // Load laporan module
  import('./laporan.js').then(module => {
    module.initLaporanPage();
  }).catch(error => {
    console.error('Failed to load laporan module:', error);
  });
}

// ============================================
// INSIGHT BISNIS PAGE
// ============================================
function initInsightPage() {
  console.log('💡 Init Insight Bisnis Page');
  // TODO: Load insights from API
  console.log('⚠️ Insight page - API integration coming soon');
}

// ============================================
// KONTEN GENERATOR PAGE
// ============================================
function initKontenPage() {
  console.log('✍️ Init Konten Generator Page');
  // TODO: Load content features from API
  console.log('⚠️ Konten generator page - API integration coming soon');
}

// ============================================
// SUMBER DATA PAGE
// ============================================
function initSumberDataPage() {
  console.log('🔗 Init Sumber Data Page');
  // TODO: Load data sources from API
  console.log('⚠️ Sumber data page - API integration coming soon');
}

// ============================================
// DATA EKSTERNAL PAGE
// ============================================
function initDataEksternalPage() {
  console.log('🌐 Init Data Eksternal Page');
  // TODO: Load external data from API
  console.log('⚠️ Data eksternal page - API integration coming soon');
}

// ============================================
// NOTIFIKASI PAGE
// ============================================
function initNotifikasiPage() {
  console.log('🔔 Init Notifikasi Page');
  // TODO: Load notifications from API
  console.log('⚠️ Notifikasi page - API integration coming soon');
}

// ============================================
// PENGATURAN PAGE
// ============================================
function initPengaturanPage() {
  console.log('⚙️ Init Pengaturan Page');
  // TODO: Load settings from API
  console.log('⚠️ Pengaturan page - API integration coming soon');
}

// ============================================
// ONBOARDING PAGE
// ============================================
function initOnboardingPage() {
  console.log('🚀 Init Onboarding Page');
  
  // Check if user is logged in
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) {
    console.log('⚠️ Not logged in, redirecting to login...');
    window.location.href = '/masuk';
    return;
  }
  
  const form = document.querySelector('#onboarding-form');
  const alertContainer = document.querySelector('.authwrap');
  
  if (!form) return;
  
  // Handle "Lewati" (skip) button click
  const skipButton = form.querySelector('a.btn.ghost[href="/"]');
  if (skipButton) {
    skipButton.addEventListener('click', (e) => {
      e.preventDefault();
      
      // User wants to skip onboarding, go to dashboard without business
      console.log('⏭️ Skipping onboarding...');
      
      // Show message
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('Onboarding dilewati. Anda bisa mengisi profil usaha di Pengaturan nanti.');
      }
      
      // Redirect to dashboard after short delay
      setTimeout(() => {
        window.location.href = '/';
      }, 500);
    });
  }
  
  // Handle form submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(form);
    const businessData = {
      business_name: formData.get('business_name'),
      category: formData.get('category'),
      city: formData.get('city'),
      description: formData.get('description'),
      main_products: formData.get('main_products'),
      target_customers: formData.get('target_customers'),
      brand_tone: formData.get('brand_tone') || 'Santai dan ramah',
      ai_auto_record: document.getElementById('o-auto')?.checked || false
    };
    
    // Validate required field
    if (!businessData.business_name || businessData.business_name.trim() === '') {
      showOnboardingAlert('Nama usaha harus diisi', 'error', alertContainer);
      return;
    }
    
    try {
      console.log('💾 Creating business:', businessData);
      showOnboardingAlert('Menyimpan profil usaha...', 'info', alertContainer);
      
      const result = await api.createBusiness(businessData);
      
      console.log('✅ Business created:', result);
      
      // Store new business data
      if (result.business) {
        const newBusiness = result.business;
        
        // Set as current business
        api.setBusinessId(newBusiness.id);
        localStorage.setItem('current_business', JSON.stringify(newBusiness));
        
        // Add to businesses list
        const businesses = JSON.parse(localStorage.getItem('businesses') || '[]');
        businesses.push(newBusiness);
        localStorage.setItem('businesses', JSON.stringify(businesses));
      }
      
      showOnboardingAlert('Profil usaha berhasil disimpan! Redirecting...', 'success', alertContainer);
      
      // Show success toast
      if (window.UMKMUp && window.UMKMUp.showToast) {
        window.UMKMUp.showToast('Selamat datang di UMKMNaik! 🎉');
      }
      
      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = '/';
      }, 1500);
      
    } catch (error) {
      console.error('Create business error:', error);
      showOnboardingAlert(error.message || 'Gagal menyimpan profil usaha', 'error', alertContainer);
    }
  });
}

function showOnboardingAlert(message, type = 'info', container) {
  // Remove existing alerts
  const existingAlert = container.querySelector('.onboarding-alert');
  if (existingAlert) existingAlert.remove();
  
  // Create alert
  const alert = document.createElement('div');
  alert.className = `note ${type === 'error' ? 'warn' : 'info'} onboarding-alert`;
  alert.style.cssText = 'margin: 10px auto; max-width: 980px;';
  alert.textContent = message;
  
  // Insert at top of container
  container.insertBefore(alert, container.firstChild);
  
  // Auto-remove after 5 seconds for non-error messages
  if (type !== 'error') {
    setTimeout(() => alert.remove(), 5000);
  }
}

// ============================================
// RESET PASSWORD PAGE
// ============================================
function initResetPasswordPage() {
  console.log('🔑 Init Reset Password Page');
  
  const requestForm = document.querySelector('#request-form');
  const resetForm = document.querySelector('#reset-form');
  
  if (requestForm) {
    requestForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      // TODO: Request password reset via API
      console.log('⚠️ Password reset request - API integration coming soon');
      alert('Fitur reset password akan segera tersedia!');
    });
  }
  
  if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      // TODO: Reset password via API
      console.log('⚠️ Password reset - API integration coming soon');
      alert('Fitur reset password akan segera tersedia!');
    });
  }
}

// ============================================
// CATAT OTOMATIS PAGE (AI Chat)
// ============================================
async function initCatatOtomatisPage() {
  console.log('🤖 Init Catat Otomatis Page (AI Chat)');
  
  // Dynamically import AI chat module
  const aiChatModule = await import('./ai-chat.js');
  const aiChat = aiChatModule.default;
  
  // Initialize AI chat
  await aiChat.init();
  
  console.log('✅ AI Chat ready!');
}

// ============================================
// DETAIL TRANSAKSI PAGE
// ============================================
function initDetailTransaksiPage() {
  console.log('📄 Init Detail Transaksi Page');
  
  // Get transaction ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const txId = urlParams.get('id');
  
  if (txId) {
    loadTransactionDetail(txId);
  } else {
    console.warn('⚠️ No transaction ID in URL');
  }
}

async function loadTransactionDetail(txId) {
  try {
    console.log('📄 Loading transaction detail:', txId);
    // TODO: Load transaction detail from API
    console.log('⚠️ Transaction detail - API integration coming soon');
  } catch (error) {
    console.error('Load transaction detail error:', error);
  }
}
