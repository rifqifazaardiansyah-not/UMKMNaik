/**
 * Laporan Page Logic
 * Handles monthly reports, expense categories, gross profit, data health
 */

import api from './api.js';

// State
let currentMonths = 6;

// Initialize
export function initLaporanPage() {
  console.log('📊 Init Laporan Page');
  
  // Load initial data
  loadAllReports();
  
  // Setup event listeners
  setupRangeToggle();
  setupExportButtons();
}

// ============================================
// RANGE TOGGLE
// ============================================
function setupRangeToggle() {
  document.querySelectorAll('#lap-range-seg button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#lap-range-seg button').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      currentMonths = Number(btn.dataset.months) || 6;
      document.getElementById('lap-range-tag').textContent = `${currentMonths} bulan terakhir`;
      
      loadAllReports();
    });
  });
}

function setupExportButtons() {
  document.getElementById('btn-export-excel')?.addEventListener('click', exportToExcel);
}

// ============================================
// LOAD DATA
// ============================================
async function loadAllReports() {
  try {
    // Load all reports in parallel
    const [monthly, expenseByCategory, grossProfit, dataHealth] = await Promise.all([
      api.getMonthlyReport(currentMonths),
      api.getExpenseByCategory(currentMonths),
      api.getGrossProfit(currentMonths),
      api.getDataHealth()
    ]);
    
    console.log('✅ Reports loaded:', { monthly, expenseByCategory, grossProfit, dataHealth });
    
    renderMonthlyReport(monthly.monthly_data);
    renderExpenseByCategory(expenseByCategory.categories);
    renderGrossProfit(grossProfit.gross_profit);
    renderDataHealth(dataHealth.health);
    
  } catch (error) {
    console.error('Load reports error:', error);
    showError('Gagal memuat laporan: ' + error.message);
  }
}

// ============================================
// RENDER MONTHLY REPORT
// ============================================
function renderMonthlyReport(monthlyData) {
  const tbody = document.getElementById('lap-tbody');
  const barsContainer = document.getElementById('lap-bars');
  
  if (!tbody || !barsContainer) return;
  
  if (!monthlyData || monthlyData.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Belum ada data laporan bulanan.</td></tr>';
    barsContainer.innerHTML = '<div class="empty-state" style="width:100%;">Belum ada data grafik bulanan.</div>';
    return;
  }
  
  // Render table
  tbody.innerHTML = monthlyData.map(row => {
    const sales = parseFloat(row.sale_amount || 0);
    const expenses = parseFloat(row.expense_amount || 0);
    const fees = parseFloat(row.platform_fee_amount || 0);
    const surplus = sales - expenses - fees;
    
    return `
      <tr>
        <td>${formatMonth(row.period_month)}</td>
        <td class="num">${formatCurrency(sales)}</td>
        <td class="num">${formatCurrency(expenses)}</td>
        <td class="num">${formatCurrency(fees)}</td>
        <td class="num ${surplus >= 0 ? '' : 'warn'}">${formatCurrency(surplus)}</td>
        <td class="num">${row.transaction_count || 0}</td>
      </tr>
    `;
  }).join('');
  
  // Render bars
  const maxAmount = Math.max(...monthlyData.map(row => 
    Math.max(parseFloat(row.sale_amount || 0), parseFloat(row.expense_amount || 0))
  ));
  
  barsContainer.innerHTML = monthlyData.map(row => {
    const sales = parseFloat(row.sale_amount || 0);
    const expenses = parseFloat(row.expense_amount || 0);
    const salesHeight = maxAmount > 0 ? (sales / maxAmount * 100) : 0;
    const expensesHeight = maxAmount > 0 ? (expenses / maxAmount * 100) : 0;
    
    return `
      <div class="bar-group">
        <div class="bar" style="height:${salesHeight}%" title="Penjualan: ${formatCurrency(sales)}"></div>
        <div class="bar b" style="height:${expensesHeight}%" title="Pengeluaran: ${formatCurrency(expenses)}"></div>
        <span class="label">${formatMonthShort(row.period_month)}</span>
      </div>
    `;
  }).join('');
}

// ============================================
// RENDER EXPENSE BY CATEGORY
// ============================================
function renderExpenseByCategory(categories) {
  const container = document.getElementById('expense-cat-grid');
  const totalEl = document.getElementById('expense-cat-total');
  
  if (!container) return;
  
  if (!categories || categories.length === 0) {
    container.innerHTML = '<div class="empty-state" style="grid-column:1 / -1;">Belum ada rincian pengeluaran per kategori.</div>';
    if (totalEl) totalEl.textContent = 'Total Rp 0';
    return;
  }
  
  // Calculate total
  const total = categories.reduce((sum, cat) => sum + parseFloat(cat.total_amount || 0), 0);
  if (totalEl) totalEl.textContent = `Total ${formatCurrency(total)}`;
  
  // Render categories
  container.innerHTML = categories.map(cat => {
    const amount = parseFloat(cat.total_amount || 0);
    const percentage = total > 0 ? (amount / total * 100) : 0;
    
    return `
      <div class="card kpi">
        <div class="row" style="align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:24px;">${cat.icon || '📋'}</span>
          <span class="tag">${percentage.toFixed(1)}%</span>
        </div>
        <span class="l">${cat.category_name || 'Lain-lain'}</span>
        <span class="v">${formatCurrency(amount)}</span>
        <span class="sub">${cat.transaction_count || 0} transaksi</span>
      </div>
    `;
  }).join('');
}

// ============================================
// RENDER GROSS PROFIT
// ============================================
function renderGrossProfit(grossProfit) {
  const badge = document.querySelector('[data-bind="gross-profit-badge"]');
  const message = document.querySelector('[data-bind="gross-profit-message"]');
  
  if (!grossProfit || grossProfit.transaction_count === 0) {
    if (badge) badge.textContent = '–';
    if (message) message.textContent = 'Belum ada data laba kotor. Lengkapi HPP produk setelah data tersedia.';
    return;
  }
  
  const marginPct = grossProfit.avg_margin_pct || 0;
  
  if (badge) {
    badge.textContent = `${marginPct.toFixed(1)}%`;
    badge.className = marginPct >= 30 ? 'tag' : marginPct >= 15 ? 'tag warn' : 'tag acc';
  }
  
  if (message) {
    message.innerHTML = `
      <div style="margin-bottom:8px;">
        <div class="row" style="justify-content:space-between;margin-bottom:4px;">
          <span>Pendapatan:</span>
          <b>${formatCurrency(grossProfit.total_revenue)}</b>
        </div>
        <div class="row" style="justify-content:space-between;margin-bottom:4px;">
          <span>HPP:</span>
          <b>${formatCurrency(grossProfit.total_cogs)}</b>
        </div>
        <div class="row" style="justify-content:space-between;border-top:1px solid var(--grey-200);padding-top:4px;">
          <span><b>Laba Kotor:</b></span>
          <b>${formatCurrency(grossProfit.total_gross_profit)}</b>
        </div>
      </div>
      <div class="sub">${grossProfit.transaction_count} transaksi penjualan</div>
    `;
  }
}

// ============================================
// RENDER DATA HEALTH
// ============================================
function renderDataHealth(health) {
  updateElement('[data-bind="audit-mismatch"]', health.subtotal_mismatch || 0);
  updateElement('[data-bind="audit-overpay"]', health.payment_exceeds_total || 0);
  updateElement('[data-bind="audit-neg-stock"]', health.negative_stock || 0);
  
  // Update tag colors
  const tags = {
    'audit-mismatch': health.subtotal_mismatch || 0,
    'audit-overpay': health.payment_exceeds_total || 0,
    'audit-neg-stock': health.negative_stock || 0
  };
  
  Object.keys(tags).forEach(bind => {
    const el = document.querySelector(`[data-bind="${bind}"]`);
    if (el) {
      el.className = tags[bind] > 0 ? 'tag warn' : 'tag';
    }
  });
}

// ============================================
// EXPORT FUNCTIONS
// ============================================
async function exportToExcel() {
  try {
    // Get current report data
    const [monthly, expenseByCategory] = await Promise.all([
      api.getMonthlyReport(currentMonths),
      api.getExpenseByCategory(currentMonths)
    ]);
    
    // Create CSV content
    let csvContent = '';
    
    // Monthly Summary Section
    csvContent += 'RINGKASAN BULANAN\n';
    csvContent += 'Bulan,Penjualan,Pengeluaran,Biaya Platform,Surplus Operasional,Transaksi\n';
    
    monthly.monthly_data.forEach(row => {
      const sales = parseFloat(row.sale_amount || 0);
      const expenses = parseFloat(row.expense_amount || 0);
      const fees = parseFloat(row.platform_fee_amount || 0);
      const surplus = sales - expenses - fees;
      
      csvContent += `${formatMonth(row.period_month)},${sales},${expenses},${fees},${surplus},${row.transaction_count}\n`;
    });
    
    // Expense by Category Section
    csvContent += '\nPENGELUARAN PER KATEGORI\n';
    csvContent += 'Kategori,Total,Transaksi,Persentase\n';
    
    const total = expenseByCategory.categories.reduce((sum, cat) => sum + parseFloat(cat.total_amount || 0), 0);
    
    expenseByCategory.categories.forEach(cat => {
      const amount = parseFloat(cat.total_amount || 0);
      const percentage = total > 0 ? (amount / total * 100).toFixed(1) : 0;
      csvContent += `${cat.category_name},${amount},${cat.transaction_count},${percentage}%\n`;
    });
    
    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    const fileName = `Laporan_${currentMonths}bulan_${new Date().toISOString().slice(0, 10)}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showSuccess('Laporan berhasil diunduh!');
  } catch (error) {
    console.error('Export error:', error);
    showError('Gagal export Excel: ' + error.message);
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

function formatMonth(monthStr) {
  // Input: "2026-12" → Output: "Desember 2026"
  const [year, month] = monthStr.split('-');
  const date = new Date(year, month - 1);
  return date.toLocaleDateString('id-ID', { year: 'numeric', month: 'long' });
}

function formatMonthShort(monthStr) {
  // Input: "2026-12" → Output: "Des"
  const [year, month] = monthStr.split('-');
  const date = new Date(year, month - 1);
  return date.toLocaleDateString('id-ID', { month: 'short' });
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
window.laporanPage = {
  loadAllReports
};
