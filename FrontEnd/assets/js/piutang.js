/**
 * Piutang & Utang Page Logic
 * Handles receivables, payables, and payment recording
 */

import api from './api.js';
import { DEFAULT_PAGE_SIZE, paginateItems, renderPagination } from './pagination.js';

// State
let currentDirection = 'receivable'; // 'receivable' or 'payable'
let currentFilters = {
  contact_id: 'all',
  status: 'all'
};
let selectedTransaction = null;
let allReceivables = [];
let currentPage = 1;

// Initialize
export function initPiutangPage() {
  console.log('💰 Init Piutang & Utang Page');
  
  // Load initial data
  loadContacts();
  loadReceivables();
  
  // Setup event listeners
  setupDirectionToggle();
  setupFilterListeners();
  setupFormListeners();
}

// ============================================
// DIRECTION TOGGLE
// ============================================
function setupDirectionToggle() {
  document.querySelectorAll('#dir-seg button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#dir-seg button').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      currentDirection = btn.dataset.dir;
      
      // Update column header
      const colHeader = document.getElementById('col-pihak');
      if (colHeader) {
        colHeader.textContent = currentDirection === 'receivable' ? 'Pelanggan' : 'Pemasok';
      }
      
      currentPage = 1;
      loadReceivables();
    });
  });
}

// ============================================
// FILTERS
// ============================================
function setupFilterListeners() {
  document.getElementById('pf-kontak').addEventListener('change', (e) => {
    currentFilters.contact_id = e.target.value;
    currentPage = 1;
    loadReceivables();
  });
  
  document.getElementById('pf-status').addEventListener('change', (e) => {
    currentFilters.status = e.target.value;
    currentPage = 1;
    loadReceivables();
  });
}

// ============================================
// LOAD DATA
// ============================================
async function loadContacts() {
  try {
    const data = await api.getContacts();
    const contacts = data.contacts || [];
    
    const select = document.getElementById('pf-kontak');
    select.innerHTML = '<option value="all">Semua</option>' +
      contacts.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    
    console.log('✅ Contacts loaded:', contacts.length);
  } catch (error) {
    console.error('Load contacts error:', error);
  }
}

async function loadReceivables() {
  try {
    const params = {
      direction: currentDirection,
      contact_id: currentFilters.contact_id,
      status: currentFilters.status
    };
    
    const data = await api.getReceivables(params);
    
    console.log('✅ Receivables loaded:', data);
    
    renderSummary(data.summary);
    allReceivables = data.receivables || [];
    renderReceivables(allReceivables);
    
  } catch (error) {
    console.error('Load receivables error:', error);
    showError('Gagal memuat data: ' + error.message);
  }
}

// ============================================
// RENDER
// ============================================
function renderSummary(summary) {
  if (!summary) return;
  
  updateElement('[data-bind="total_receivable"]', formatCurrency(summary.total_receivable || 0));
  updateElement('[data-bind="receivable_count"]', `${summary.receivable_count || 0} transaksi`);
  
  updateElement('[data-bind="total_overdue"]', formatCurrency(summary.total_overdue || 0));
  updateElement('[data-bind="overdue_count"]', `${summary.overdue_count || 0} transaksi lewat jatuh tempo`);
  
  updateElement('[data-bind="total_due_soon"]', formatCurrency(summary.total_due_soon || 0));
  updateElement('[data-bind="due_soon_count"]', `${summary.due_soon_count || 0} transaksi`);
  
  updateElement('[data-bind="total_payable"]', formatCurrency(summary.total_payable || 0));
  updateElement('[data-bind="payable_count"]', `${summary.payable_count || 0} transaksi`);
}

function renderReceivables(receivables) {
  const tbody = document.getElementById('piutang-tbody');
  if (!tbody) return;

  const countEl = document.getElementById('piutang-count-label');
  const controlsEl = document.getElementById('piutang-pagination');
  const list = receivables || [];
  
  if (list.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">Belum ada data ${currentDirection === 'receivable' ? 'piutang' : 'utang'}.</td></tr>`;
    renderPagination({ countEl, controlsEl, page: 1, totalPages: 1, totalItems: 0, itemLabel: 'transaksi' });
    return;
  }

  const paged = paginateItems(list, currentPage, DEFAULT_PAGE_SIZE);
  currentPage = paged.page;
  
  tbody.innerHTML = paged.pageItems.map(item => `
    <tr data-id="${item.transaction_id}" class="${selectedTransaction?.transaction_id === item.transaction_id ? 'selected' : ''}" onclick="window.piutangPage.selectTransaction('${item.transaction_id}')" style="cursor:pointer;">
      <td>${item.contact_name || '-'}</td>
      <td>
        <div>${formatDate(item.transaction_date)}</div>
        <div class="sub">ID: ${item.transaction_id.slice(0, 8)}</div>
      </td>
      <td>${item.due_date ? formatDate(item.due_date) : '-'}</td>
      <td class="num">${formatCurrency(item.total_amount)}</td>
      <td class="num">${formatCurrency(item.paid_amount)}</td>
      <td class="num"><b>${formatCurrency(item.outstanding_amount)}</b></td>
      <td>
        ${item.is_overdue 
          ? '<span class="tag warn">Terlambat</span>' 
          : '<span class="tag">Belum jatuh tempo</span>'}
      </td>
      <td>
        <button type="button" class="btn sm" onclick="event.stopPropagation(); window.piutangPage.selectTransaction('${item.transaction_id}')">Bayar</button>
      </td>
    </tr>
  `).join('');

  renderPagination({
    countEl,
    controlsEl,
    page: paged.page,
    totalPages: paged.totalPages,
    totalItems: paged.totalItems,
    pageSize: DEFAULT_PAGE_SIZE,
    itemLabel: 'transaksi',
    onPageChange: (nextPage) => {
      currentPage = nextPage;
      renderReceivables(allReceivables);
      tbody.closest('.tw')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

// ============================================
// SELECT TRANSACTION
// ============================================
async function selectTransaction(transactionId) {
  try {
    // Load transaction details
    const params = {
      direction: currentDirection,
      contact_id: 'all',
      status: 'all'
    };
    const data = await api.getReceivables(params);
    
    selectedTransaction = data.receivables.find(r => r.transaction_id === transactionId);
    
    if (!selectedTransaction) {
      showError('Transaksi tidak ditemukan');
      return;
    }
    
    // Update payment form
    document.getElementById('pay-tx-id').value = transactionId;
    document.getElementById('pay-total').textContent = formatCurrency(selectedTransaction.total_amount);
    document.getElementById('pay-paid').textContent = formatCurrency(selectedTransaction.paid_amount);
    document.getElementById('pay-remain').textContent = formatCurrency(selectedTransaction.outstanding_amount);
    
    const contactName = selectedTransaction.contact_name || 'Tanpa kontak';
    document.getElementById('pay-target-sub').textContent = `Bayar ${currentDirection === 'receivable' ? 'dari' : 'ke'}: ${contactName}`;
    
    // Set default amount to remaining
    document.getElementById('b-jumlah').value = selectedTransaction.outstanding_amount;
    
    // Set default date to today
    document.getElementById('b-tgl').value = new Date().toISOString().slice(0, 10);
    
    // Load payment history
    loadPaymentHistory(transactionId);
    
    // Highlight selected row
    document.querySelectorAll('#piutang-tbody tr').forEach(tr => tr.classList.remove('selected'));
    document.querySelector(`#piutang-tbody tr[data-id="${transactionId}"]`)?.classList.add('selected');
    
    // Scroll to form
    document.getElementById('payment-form').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    
  } catch (error) {
    console.error('Select transaction error:', error);
    showError('Gagal memuat transaksi: ' + error.message);
  }
}

// ============================================
// PAYMENT HISTORY
// ============================================
async function loadPaymentHistory(transactionId) {
  try {
    const data = await api.getPaymentHistory(transactionId);
    const payments = data.payments || [];
    
    const container = document.getElementById('pay-history');
    if (!container) return;
    
    if (payments.length === 0) {
      container.innerHTML = '<div class="empty-state">Belum ada riwayat pembayaran.</div>';
      return;
    }
    
    container.innerHTML = payments.map(p => `
      <div class="li" style="border-bottom:1px solid var(--grey-200);padding:8px 0;">
        <div class="row" style="justify-content:space-between;">
          <span>${formatDate(p.paid_at)}</span>
          <b class="num">${formatCurrency(p.amount)}</b>
        </div>
        <div class="sub">${p.payment_method || 'cash'} ${p.notes ? `• ${p.notes}` : ''}</div>
      </div>
    `).join('');
    
  } catch (error) {
    console.error('Load payment history error:', error);
  }
}

// ============================================
// FORM HANDLING
// ============================================
function setupFormListeners() {
  document.getElementById('payment-form').addEventListener('submit', handleRecordPayment);
  
  // Update remaining amount when amount input changes
  document.getElementById('b-jumlah').addEventListener('input', (e) => {
    if (!selectedTransaction) return;
    
    const paymentAmount = parseFloat(e.target.value) || 0;
    const remaining = selectedTransaction.outstanding_amount - paymentAmount;
    
    document.getElementById('pay-remain').textContent = formatCurrency(Math.max(0, remaining));
  });
}

async function handleRecordPayment(e) {
  e.preventDefault();
  
  if (!selectedTransaction) {
    showError('Pilih transaksi terlebih dahulu');
    return;
  }
  
  const form = e.target;
  const formData = new FormData(form);
  
  const amount = parseFloat(formData.get('amount') || 0);
  
  if (amount <= 0) {
    showError('Jumlah pembayaran harus lebih dari 0');
    return;
  }
  
  if (amount > selectedTransaction.outstanding_amount) {
    const confirm = window.confirm(`Jumlah pembayaran (${formatCurrency(amount)}) melebihi sisa (${formatCurrency(selectedTransaction.outstanding_amount)}). Lanjutkan?`);
    if (!confirm) return;
  }
  
  const paymentData = {
    amount,
    payment_method: formData.get('payment_method') || 'cash',
    paid_at: formData.get('paid_at') || new Date().toISOString(),
    notes: formData.get('notes') || null
  };
  
  try {
    console.log('💾 Recording payment:', paymentData);
    
    const result = await api.recordPayment(selectedTransaction.transaction_id, paymentData);
    
    console.log('✅ Payment recorded:', result);
    
    showSuccess('Pembayaran berhasil dicatat!');
    
    // Reset form
    form.reset();
    document.getElementById('b-tgl').value = new Date().toISOString().slice(0, 10);
    
    // Reload data
    loadReceivables();
    
    // If fully paid, deselect
    if (amount >= selectedTransaction.outstanding_amount) {
      selectedTransaction = null;
      document.getElementById('pay-target-sub').textContent = 'Pilih transaksi pada tabel untuk mencatat cicilan';
    } else {
      // Reload selected transaction
      selectTransaction(selectedTransaction.transaction_id);
    }
    
  } catch (error) {
    console.error('Record payment error:', error);
    showError('Gagal mencatat pembayaran: ' + error.message);
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function updateElement(selector, value) {
  const el = document.querySelector(selector);
  if (el) el.textContent = value;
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
window.piutangPage = {
  selectTransaction,
  loadReceivables
};
