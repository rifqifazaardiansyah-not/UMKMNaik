/**
 * Insight Bisnis Page Logic
 * AI-powered business insights dari data internal + eksternal
 */

import api from './api.js';

// State
let currentInsight = null;
let externalDatasets = [];

// Initialize
export function initInsightPage() {
  console.log('🧠 Init Insight Bisnis Page');
  
  // Set default date range (last 30 days)
  const today = new Date();
  const lastMonth = new Date();
  lastMonth.setDate(today.getDate() - 30);
  
  document.getElementById('i-akhir').value = today.toISOString().split('T')[0];
  document.getElementById('i-mulai').value = lastMonth.toISOString().split('T')[0];
  
  loadLatestInsight();
  loadExternalDatasets();
  
  setupEventListeners();
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
  // Generate insight form
  document.getElementById('insight-filter-form')?.addEventListener('submit', handleGenerateInsight);
}

// ============================================
// LOAD DATA
// ============================================
async function loadLatestInsight() {
  try {
    const response = await api.fetch(`/insights/latest?business_id=${api.businessId}`);
    
    if (response.insight) {
      currentInsight = response.insight;
      renderInsight(currentInsight);
    } else {
      showEmptyState();
    }
  } catch (error) {
    console.error('Load latest insight error:', error);
    showEmptyState();
  }
}

async function loadExternalDatasets() {
  try {
    const response = await api.fetch(`/external-datasets?business_id=${api.businessId}`);
    externalDatasets = response.datasets || [];
    
    renderExternalDatasets();
  } catch (error) {
    console.error('Load external datasets error:', error);
  }
}

// ============================================
// RENDER
// ============================================
function renderInsight(insight) {
  if (!insight) {
    showEmptyState();
    return;
  }
  
  // Status
  const statusEl = document.getElementById('insight-status');
  statusEl.textContent = insight.status === 'completed' ? 'Selesai' : 'Processing...';
  statusEl.className = `tag ${insight.status === 'completed' ? 'acc' : 'warn'}`;
  
  // Summary
  document.getElementById('insight-summary').textContent = insight.summary || 'Tidak ada ringkasan.';
  
  // Data Basis (KPI cards)
  const basis = insight.data_basis || {};
  document.querySelector('[data-bind="basis-sales"]').textContent = formatCurrency(basis.total_sales || 0);
  document.querySelector('[data-bind="basis-expense"]').textContent = formatCurrency(basis.total_expense || 0);
  document.querySelector('[data-bind="basis-surplus"]').textContent = formatCurrency((basis.total_sales || 0) - (basis.total_expense || 0));
  
  // Findings
  renderFindings(insight.findings);
  
  // Risks
  renderRisks(insight.risks);
  
  // Recommendations
  renderRecommendations(insight.recommendations);
}

function renderFindings(findings) {
  const container = document.getElementById('insight-findings');
  if (!container) return;
  
  if (!findings || (!findings.positive && !findings.negative)) {
    container.innerHTML = '<div class="empty-state">Belum ada temuan analisis.</div>';
    return;
  }
  
  let html = '';
  
  // Positive findings
  if (findings.positive && findings.positive.length > 0) {
    html += '<div style="margin-bottom:20px;"><strong style="color:#16a34a;">✅ Temuan Positif</strong></div>';
    findings.positive.forEach(finding => {
      const impactColor = finding.impact === 'high' ? '#16a34a' : finding.impact === 'medium' ? '#eab308' : '#6b7280';
      html += `
        <div style="padding:12px; margin-bottom:10px; border-left:3px solid ${impactColor}; background:#f9fafb; border-radius:4px;">
          <div style="font-weight:600; margin-bottom:4px;">${finding.title}</div>
          <div style="font-size:13px; color:#6b7280;">${finding.description}</div>
        </div>
      `;
    });
  }
  
  // Negative findings
  if (findings.negative && findings.negative.length > 0) {
    html += '<div style="margin:20px 0 15px;"><strong style="color:#dc2626;">⚠️ Temuan Negatif</strong></div>';
    findings.negative.forEach(finding => {
      const impactColor = finding.impact === 'high' ? '#dc2626' : finding.impact === 'medium' ? '#f59e0b' : '#6b7280';
      html += `
        <div style="padding:12px; margin-bottom:10px; border-left:3px solid ${impactColor}; background:#fef2f2; border-radius:4px;">
          <div style="font-weight:600; margin-bottom:4px;">${finding.title}</div>
          <div style="font-size:13px; color:#6b7280;">${finding.description}</div>
        </div>
      `;
    });
  }
  
  container.innerHTML = html;
}

function renderRisks(risks) {
  const container = document.getElementById('insight-risks');
  if (!container) return;
  
  if (!risks || risks.length === 0) {
    container.innerHTML = '<div class="empty-state">Tidak ada risiko teridentifikasi.</div>';
    return;
  }
  
  const html = risks.map(risk => {
    const severityColor = risk.severity === 'high' ? '#dc2626' : risk.severity === 'medium' ? '#f59e0b' : '#6b7280';
    return `
      <div style="padding:12px; margin-bottom:10px; border-left:3px solid ${severityColor}; background:#fef2f2; border-radius:4px;">
        <div style="font-weight:600; margin-bottom:4px;">${risk.title}</div>
        <div style="font-size:13px; color:#6b7280; margin-bottom:6px;">${risk.description}</div>
        ${risk.mitigation ? `<div style="font-size:12px; color:#16a34a;">💡 ${risk.mitigation}</div>` : ''}
      </div>
    `;
  }).join('');
  
  container.innerHTML = html;
}

function renderRecommendations(recommendations) {
  const container = document.getElementById('insight-recommendations');
  if (!container) return;
  
  if (!recommendations || (!recommendations.urgent && !recommendations.strategic)) {
    container.innerHTML = '<div class="empty-state">Belum ada rekomendasi.</div>';
    return;
  }
  
  let html = '';
  
  // Urgent recommendations
  if (recommendations.urgent && recommendations.urgent.length > 0) {
    html += '<div style="margin-bottom:20px;"><strong style="color:#dc2626;">🔥 Rekomendasi Mendesak</strong></div>';
    recommendations.urgent.forEach(rec => {
      html += `
        <div style="padding:15px; margin-bottom:12px; border:2px solid #dc2626; border-radius:6px; background:#fef2f2;">
          <div style="font-weight:700; margin-bottom:6px; color:#dc2626;">${rec.title}</div>
          <div style="font-size:14px; color:#374151; line-height:1.6;">${rec.description}</div>
        </div>
      `;
    });
  }
  
  // Strategic recommendations
  if (recommendations.strategic && recommendations.strategic.length > 0) {
    html += '<div style="margin:25px 0 15px;"><strong style="color:#2563eb;">💡 Rekomendasi Strategis</strong></div>';
    recommendations.strategic.forEach(rec => {
      const priorityBadge = rec.priority === 'high' ? '<span style="background:#dc2626; color:white; padding:2px 8px; border-radius:3px; font-size:11px; font-weight:600;">HIGH</span>' 
                          : rec.priority === 'medium' ? '<span style="background:#f59e0b; color:white; padding:2px 8px; border-radius:3px; font-size:11px; font-weight:600;">MEDIUM</span>'
                          : '<span style="background:#6b7280; color:white; padding:2px 8px; border-radius:3px; font-size:11px; font-weight:600;">LOW</span>';
      
      html += `
        <div style="padding:15px; margin-bottom:12px; border:1px solid #e5e7eb; border-radius:6px; background:#f9fafb;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <div style="font-weight:600; color:#1f2937;">${rec.title}</div>
            ${priorityBadge}
          </div>
          <div style="font-size:14px; color:#6b7280; line-height:1.6;">${rec.description}</div>
        </div>
      `;
    });
  }
  
  container.innerHTML = html;
}

function renderExternalDatasets() {
  const container = document.getElementById('external-datasets-list');
  if (!container) return;
  
  if (externalDatasets.length === 0) {
    container.innerHTML = '<div class="empty-state">Belum ada data eksternal.</div>';
    return;
  }
  
  const html = externalDatasets.map(dataset => {
    const categoryBadge = {
      'commodity_price': '💰 Harga Komoditas',
      'consumer_behavior': '👥 Perilaku Konsumen',
      'competitor': '🏪 Kompetitor',
      'seasonal_event': '📅 Event & Musim',
      'market_demand': '📈 Demand Pasar',
      'industry_trend': '📊 Trend Industri'
    }[dataset.category] || '📋 Lainnya';
    
    return `
      <div style="padding:15px; margin-bottom:12px; border:1px solid #e5e7eb; border-radius:6px; background:white;">
        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom:8px;">
          <div style="font-weight:600; color:#1f2937;">${dataset.title}</div>
          <span style="font-size:12px; color:#6b7280;">${categoryBadge}</span>
        </div>
        <div style="font-size:13px; color:#6b7280; margin-bottom:8px;">${dataset.summary_text || dataset.description || '-'}</div>
        <div style="font-size:11px; color:#9ca3af;">
          ${dataset.region_name ? `📍 ${dataset.region_name}` : ''} 
          ${dataset.provider ? `• 🏢 ${dataset.provider}` : ''}
        </div>
      </div>
    `;
  }).join('');
  
  container.innerHTML = html;
}

function showEmptyState() {
  document.getElementById('insight-summary').textContent = 'Pilih jenis analisis dan periode di atas, lalu klik Buat insight untuk menghasilkan ringkasan dari data backend.';
  document.getElementById('insight-status').textContent = 'Belum dibuat';
  document.getElementById('insight-status').className = 'tag';
}

// ============================================
// GENERATE INSIGHT
// ============================================
async function handleGenerateInsight(e) {
  e.preventDefault();
  
  const formData = {
    insight_type: document.getElementById('i-jenis').value,
    period_start: document.getElementById('i-mulai').value,
    period_end: document.getElementById('i-akhir').value,
    compare: document.getElementById('i-banding')?.checked || false
  };
  
  // Validation
  if (!formData.period_start || !formData.period_end) {
    showError('Periode wajib diisi');
    return;
  }
  
  if (new Date(formData.period_start) > new Date(formData.period_end)) {
    showError('Periode mulai harus sebelum periode akhir');
    return;
  }
  
  try {
    // Show loading
    document.getElementById('insight-status').textContent = 'Generating...';
    document.getElementById('insight-status').className = 'tag warn';
    document.getElementById('gen-insight-btn').disabled = true;
    document.getElementById('gen-insight-btn').textContent = 'Membuat insight...';
    
    const response = await api.fetch('/insights/generate', {
      method: 'POST',
      body: JSON.stringify({
        business_id: api.businessId,
        ...formData
      })
    });
    
    if (response.insight) {
      currentInsight = response.insight;
      renderInsight(currentInsight);
      showSuccess('Insight berhasil dibuat!');
    }
  } catch (error) {
    console.error('Generate insight error:', error);
    showError('Gagal membuat insight: ' + error.message);
    showEmptyState();
  } finally {
    document.getElementById('gen-insight-btn').disabled = false;
    document.getElementById('gen-insight-btn').textContent = 'Buat insight';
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
