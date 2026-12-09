/**
 * Kontak Page Logic
 * Simplified for UMKM: customer & supplier contacts with minimal fields
 * Focus: kontak dengan transaksi/piutang/utang
 */

import api from './api.js';
import { DEFAULT_PAGE_SIZE, paginateItems, renderPagination } from './pagination.js';

// State
let contacts = [];
let selectedContactId = null;
let contactTransactions = [];
let currentPage = 1;

// Initialize
export function initKontakPage() {
  console.log('👥 Init Kontak Page');
  
  loadContacts();
  
  setupEventListeners();
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
  // Filter tabs
  document.querySelectorAll('#kontak-seg button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#kontak-seg button').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      filterContacts();
    });
  });
  
  // Search
  document.getElementById('k-cari')?.addEventListener('input', filterContacts);
  
  // New contact button
  document.getElementById('new-contact-btn')?.addEventListener('click', () => {
    resetForm();
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' });
  });
  
  // Contact form submit
  document.getElementById('contact-form')?.addEventListener('submit', handleContactSubmit);
  
  // Advanced toggle
  document.getElementById('toggle-advanced-contact')?.addEventListener('click', () => {
    const advanced = document.getElementById('advanced-contact-fields');
    const isHidden = advanced.style.display === 'none';
    advanced.style.display = isHidden ? 'block' : 'none';
    document.getElementById('toggle-advanced-contact').textContent = isHidden ? '▲ Sembunyikan field tambahan' : '▼ Tampilkan field tambahan';
  });
}

// ============================================
// LOAD DATA
// ============================================
async function loadContacts() {
  try {
    const response = await api.fetch(`/contacts?business_id=${api.businessId}`);
    contacts = response.contacts || [];
    
    // Calculate balance for each contact
    await enrichContactsWithBalance();
    
    renderContacts();
  } catch (error) {
    console.error('Load contacts error:', error);
    showError('Gagal memuat kontak: ' + error.message);
  }
}

async function enrichContactsWithBalance() {
  // Get receivables data to calculate balance
  try {
    const response = await api.fetch(`/receivables?business_id=${api.businessId}`);
    const receivables = response.receivables || [];
    
    // Map balance to contacts
    contacts = contacts.map(contact => {
      const contactReceivables = receivables.filter(r => r.contact_id === contact.id);
      
      const totalAmount = contactReceivables.reduce((sum, r) => sum + parseFloat(r.total_amount || 0), 0);
      const totalPaid = contactReceivables.reduce((sum, r) => sum + parseFloat(r.paid_amount || 0), 0);
      const balance = totalAmount - totalPaid;
      
      return {
        ...contact,
        transaction_count: contactReceivables.length,
        total_amount: totalAmount,
        balance: balance
      };
    });
  } catch (error) {
    console.warn('Could not enrich contacts with balance:', error);
  }
}

async function loadContactTransactions(contactId) {
  try {
    const response = await api.fetch(`/transactions?business_id=${api.businessId}&contact_id=${contactId}`);
    contactTransactions = response.transactions || [];
    
    renderContactDetail(contactId);
  } catch (error) {
    console.error('Load contact transactions error:', error);
  }
}

// ============================================
// RENDER
// ============================================
function getContactTypeBadge(contact) {
  return contact.contact_type === 'customer' ? 'Pelanggan'
    : contact.contact_type === 'supplier' ? 'Pemasok'
    : 'Keduanya';
}

function getFilteredContacts() {
  const activeTab = document.querySelector('#kontak-seg button.on')?.dataset.type || 'all';
  const searchText = document.getElementById('k-cari')?.value.trim().toLowerCase() || '';

  return contacts.filter(contact => {
    const typeBadge = getContactTypeBadge(contact);
    const name = (contact.name || '').toLowerCase();
    const phone = (contact.phone || '').toLowerCase();

    const matchType = activeTab === 'all' || typeBadge === activeTab;
    const matchSearch = !searchText || name.includes(searchText) || phone.includes(searchText);
    return matchType && matchSearch;
  });
}

function renderContacts() {
  const tbody = document.getElementById('kontak-tbody');
  if (!tbody) return;
  tbody.dataset.paginated = '1';

  const countEl = document.getElementById('kontak-count-label');
  const controlsEl = document.getElementById('kontak-pagination');
  const filtered = getFilteredContacts();
  
  if (contacts.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">Belum ada kontak. Klik "Tambah kontak" untuk mulai.</td></tr>';
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'kontak' });
    return;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">Tidak ada kontak yang cocok dengan filter.</td></tr>';
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'kontak' });
    return;
  }

  const paged = paginateItems(filtered, currentPage, DEFAULT_PAGE_SIZE);
  currentPage = paged.page;
  
  tbody.innerHTML = paged.pageItems.map(contact => {
    const typeBadge = getContactTypeBadge(contact);
    
    const balance = parseFloat(contact.balance || 0);
    const balanceText = balance !== 0 ? formatCurrency(Math.abs(balance)) : '-';
    const balanceClass = balance > 0 ? 'text-green-600' : balance < 0 ? 'text-red-600' : '';
    
    return `
      <tr data-id="${contact.id}" data-type="${typeBadge}" data-name="${(contact.name || '').toLowerCase()}" data-phone="${contact.phone || ''}" onclick="window.selectContact('${contact.id}')" style="cursor:pointer;">
        <td><strong>${contact.name}</strong></td>
        <td><span class="tag">${typeBadge}</span></td>
        <td>${contact.phone || '-'}</td>
        <td class="num">${contact.transaction_count || 0}</td>
        <td class="num ${balanceClass}">${balanceText}</td>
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
    itemLabel: 'kontak',
    onPageChange: (nextPage) => {
      currentPage = nextPage;
      renderContacts();
      tbody.closest('.tw')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

function filterContacts() {
  currentPage = 1;
  renderContacts();
}

window.selectContact = async function(contactId) {
  selectedContactId = contactId;
  
  // Load transactions for this contact
  await loadContactTransactions(contactId);
};

function renderContactDetail(contactId) {
  const contact = contacts.find(c => c.id === contactId);
  if (!contact) return;
  
  // Update detail card
  document.getElementById('det-name').textContent = contact.name;
  
  const typeBadge = contact.contact_type === 'customer' ? 'Pelanggan' 
                  : contact.contact_type === 'supplier' ? 'Pemasok' 
                  : 'Keduanya';
  document.getElementById('det-type').textContent = typeBadge;
  
  document.getElementById('det-total').textContent = formatCurrency(contact.total_amount || 0);
  
  const balance = parseFloat(contact.balance || 0);
  const balanceEl = document.getElementById('det-sisa');
  balanceEl.textContent = formatCurrency(Math.abs(balance));
  balanceEl.style.color = balance > 0 ? '#16a34a' : balance < 0 ? '#dc2626' : '#000';
  
  document.getElementById('det-count').textContent = contactTransactions.length;
  
  if (contactTransactions.length > 0) {
    const lastTx = contactTransactions[0];
    document.getElementById('det-last').textContent = formatDate(lastTx.transaction_date || lastTx.created_at);
  } else {
    document.getElementById('det-last').textContent = '-';
  }
  
  // Render transaction list
  const txList = document.getElementById('det-tx-list');
  if (contactTransactions.length === 0) {
    txList.innerHTML = '<div class="empty-state">Belum ada transaksi dengan kontak ini.</div>';
  } else {
    txList.innerHTML = `
      <div style="margin-top:15px;">
        <strong>Transaksi Terakhir (${Math.min(5, contactTransactions.length)} dari ${contactTransactions.length})</strong>
        ${contactTransactions.slice(0, 5).map(tx => `
          <div style="padding:8px 0; border-bottom:1px solid #f0f0f0;">
            <div style="display:flex; justify-content:space-between;">
              <span>${formatDate(tx.transaction_date || tx.created_at)}</span>
              <strong>${formatCurrency(tx.total_amount)}</strong>
            </div>
            <div style="font-size:12px; color:#666;">${tx.transaction_type === 'sale' ? 'Penjualan' : 'Pembelian'} - ${tx.payment_status || 'Lunas'}</div>
          </div>
        `).join('')}
      </div>
    `;
  }
  
  // Load form for editing
  loadContactToForm(contact);
}

// ============================================
// FORM HANDLING
// ============================================
function resetForm() {
  selectedContactId = null;
  document.getElementById('contact-form-title').textContent = 'Tambah kontak baru';
  document.getElementById('contact-form')?.reset();
  document.getElementById('c-id').value = '';
}

function loadContactToForm(contact) {
  document.getElementById('contact-form-title').textContent = 'Edit kontak';
  document.getElementById('c-id').value = contact.id;
  document.getElementById('c-nama').value = contact.name;
  
  // Map contact_type enum to display value
  const typeMap = {
    'customer': 'Pelanggan',
    'supplier': 'Pemasok',
    'both': 'Keduanya'
  };
  document.getElementById('c-tipe').value = typeMap[contact.contact_type] || 'Pelanggan';
  
  document.getElementById('c-telp').value = contact.phone || '';
  document.getElementById('c-email').value = contact.email || '';
  document.getElementById('c-alamat').value = contact.address || '';
  document.getElementById('c-cat').value = contact.notes || '';
  
  document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth' });
}

async function handleContactSubmit(e) {
  e.preventDefault();
  
  const typeValue = document.getElementById('c-tipe').value;
  const typeMap = {
    'Pelanggan': 'customer',
    'Pemasok': 'supplier',
    'Keduanya': 'both'
  };
  
  const formData = {
    name: document.getElementById('c-nama').value.trim(),
    contact_type: typeMap[typeValue] || 'customer',
    phone: document.getElementById('c-telp').value.trim() || null,
    email: document.getElementById('c-email').value.trim() || null,
    address: document.getElementById('c-alamat').value.trim() || null,
    notes: document.getElementById('c-cat').value.trim() || null
  };
  
  // Validation
  if (!formData.name) {
    showError('Nama kontak wajib diisi');
    return;
  }
  
  try {
    const contactId = document.getElementById('c-id').value;
    
    if (contactId) {
      // Update existing contact
      await api.fetch(`/contacts/${contactId}`, {
        method: 'PUT',
        body: JSON.stringify({
          business_id: api.businessId,
          ...formData
        })
      });
      showSuccess('Kontak berhasil diupdate');
    } else {
      // Create new contact
      await api.fetch('/contacts', {
        method: 'POST',
        body: JSON.stringify({
          business_id: api.businessId,
          ...formData
        })
      });
      showSuccess('Kontak berhasil ditambahkan');
    }
    
    resetForm();
    loadContacts();
  } catch (error) {
    console.error('Save contact error:', error);
    showError('Gagal menyimpan kontak: ' + error.message);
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

function formatDate(dateString) {
  if (!dateString) return '-';
  
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function showError(message) {
  alert('❌ ' + message);
}

function showSuccess(message) {
  alert('✅ ' + message);
}
