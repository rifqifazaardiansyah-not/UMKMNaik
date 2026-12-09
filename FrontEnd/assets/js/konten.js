/**
 * Konten Generator Module
 * AI content generation for marketing (captions, product descriptions, promos)
 */

import api from './api.js';
import { API_BASE_URL } from './config.js';

let currentGeneratedVersions = [];
let currentContentId = null;
let selectedVersion = 0;
let businessId = null;

export function initKonten() {
  businessId = localStorage.getItem('business_id') || localStorage.getItem('businessId');
  
  if (!businessId) {
    if (window.showToast) window.showToast('Silakan pilih bisnis terlebih dahulu');
    setTimeout(() => {
      window.location.href = '/dashboard.html';
    }, 1500);
    return;
  }

  loadProducts();
  loadSavedContents();
  setupEventListeners();
}

function setupEventListeners() {
  // Generate content
  window.addEventListener('umkm:content-generate', async (e) => {
    await handleGenerateContent(e.detail);
  });

  // Regenerate alternative
  window.addEventListener('umkm:content-regenerate', async (e) => {
    await handleRegenerateContent(e.detail);
  });

  // Save content
  window.addEventListener('umkm:content-save', async (e) => {
    await handleSaveContent(e.detail);
  });

  // Rate content
  window.addEventListener('umkm:content-rate', async (e) => {
    await handleRateContent(e.detail);
  });

  // Version select
  window.addEventListener('umkm:content-version-select', (e) => {
    handleVersionSelect(e.detail);
  });

  // Product select - show price note
  const productSelect = document.getElementById('k-produk');
  if (productSelect) {
    productSelect.addEventListener('change', (e) => {
      const noteEl = document.querySelector('[data-bind="product-price-note"]');
      if (e.target.value && noteEl) {
        const selectedOption = e.target.selectedOptions[0];
        const price = selectedOption.dataset.price;
        noteEl.textContent = `Harga produk: Rp ${Number(price).toLocaleString('id-ID')}`;
        noteEl.classList.add('info');
      } else if (noteEl) {
        noteEl.textContent = 'Pilih produk untuk memuat harga dan detail produk dari sistem.';
        noteEl.classList.remove('info');
      }
    });
  }

  // Tone select - show/hide custom tone field
  const toneSelect = document.getElementById('k-tone');
  const customToneField = document.getElementById('custom-tone-field');
  if (toneSelect && customToneField) {
    toneSelect.addEventListener('change', (e) => {
      if (e.target.value === 'custom') {
        customToneField.style.display = 'block';
      } else {
        customToneField.style.display = 'none';
      }
    });
  }

  // Goal select - show/hide custom goal field
  const goalSelect = document.getElementById('k-tujuan');
  const customGoalField = document.getElementById('custom-goal-field');
  if (goalSelect && customGoalField) {
    goalSelect.addEventListener('change', (e) => {
      if (e.target.value === 'custom') {
        customGoalField.style.display = 'block';
      } else {
        customGoalField.style.display = 'none';
      }
    });
  }
}

async function loadProducts() {
  try {
    const url = `${API_BASE_URL}/content-generations/products?business_id=${businessId}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error('Failed to load products');
    }

    const { products } = await response.json();
    renderProductOptions(products);
  } catch (error) {
    console.error('Load products error:', error);
    if (window.showToast) window.showToast('Gagal memuat produk');
  }
}

function renderProductOptions(products) {
  const selectEl = document.querySelector('[data-bind="content-product-options"]');
  if (!selectEl) return;

  // Keep the placeholder option
  const placeholder = selectEl.querySelector('option[value=""]');
  selectEl.innerHTML = '';
  if (placeholder) {
    selectEl.appendChild(placeholder);
  }

  products.forEach(product => {
    const option = document.createElement('option');
    option.value = product.id;
    option.textContent = product.name;
    option.dataset.price = product.selling_price;
    option.dataset.description = product.description || '';
    selectEl.appendChild(option);
  });
}

async function handleGenerateContent(formData) {
  const btn = document.getElementById('gen-konten-btn');
  if (!btn) return;

  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Membuat konten...';

  try {
    // Get product details if selected
    let productData = null;
    if (formData.product_id) {
      const productSelect = document.getElementById('k-produk');
      const selectedOption = productSelect?.selectedOptions[0];
      if (selectedOption) {
        productData = {
          id: formData.product_id,
          name: selectedOption.textContent,
          selling_price: selectedOption.dataset.price,
          description: selectedOption.dataset.description
        };
      }
    }

    const response = await fetch(`${API_BASE_URL}/content-generations/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        business_id: businessId,
        content_type: formData.content_type,
        platform: formData.platform,
        product_id: formData.product_id || null,
        tone: formData.tone,
        goal: formData.goal,
        instructions: formData.instructions
      })
    });

    if (!response.ok) {
      throw new Error('Failed to generate content');
    }

    const { versions } = await response.json();
    currentGeneratedVersions = versions;
    selectedVersion = 0;
    currentContentId = null;

    // Display first version
    displayContentVersion(versions[0]);
    
    if (window.showToast) window.showToast('Konten berhasil dibuat! 🎉');
  } catch (error) {
    console.error('Generate content error:', error);
    if (window.showToast) window.showToast('Gagal membuat konten');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

async function handleRegenerateContent(detail) {
  const btn = document.getElementById('alt-konten-btn');
  if (!btn) return;

  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Membuat alternatif...';

  try {
    // Get current form data
    const formData = {
      content_type: document.getElementById('k-jenis').value,
      platform: document.getElementById('k-platform').value,
      product_id: document.getElementById('k-produk').value || null,
      tone: document.getElementById('k-tone').value,
      goal: document.getElementById('k-tujuan').value,
      instructions: document.getElementById('k-extra').value
    };

    const response = await fetch(`${API_BASE_URL}/content-generations/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        business_id: businessId,
        ...formData
      })
    });

    if (!response.ok) {
      throw new Error('Failed to regenerate content');
    }

    const { versions } = await response.json();
    currentGeneratedVersions = versions;
    
    // Display the same version index (or first if out of bounds)
    const versionToShow = versions[detail.version] || versions[0];
    displayContentVersion(versionToShow);
    
    if (window.showToast) window.showToast('Konten baru berhasil dibuat! 🎉');
  } catch (error) {
    console.error('Regenerate content error:', error);
    if (window.showToast) window.showToast('Gagal membuat alternatif');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function displayContentVersion(version) {
  // Update form fields
  document.getElementById('k-judul').value = version.title || '';
  document.getElementById('k-isi').value = version.body || '';
  document.getElementById('k-cta').value = version.cta || '';

  // Display hashtags
  const hashtagsContainer = document.querySelector('[data-bind="content-hashtags"]');
  if (hashtagsContainer) {
    if (version.hashtags && version.hashtags.length > 0) {
      hashtagsContainer.innerHTML = version.hashtags
        .map(tag => `<span class="chip">${tag}</span>`)
        .join('');
    } else {
      hashtagsContainer.innerHTML = '<span class="sub">Tidak ada hashtag untuk konten ini.</span>';
    }
  }

  // Reset rating
  document.querySelectorAll('#konten-rate .rate-num').forEach(btn => {
    btn.classList.remove('on');
  });
}

function handleVersionSelect(detail) {
  selectedVersion = detail.version;
  
  if (currentGeneratedVersions[selectedVersion]) {
    displayContentVersion(currentGeneratedVersions[selectedVersion]);
  }
}

async function handleSaveContent(detail) {
  const btn = document.getElementById('save-konten-btn');
  if (!btn) return;

  // Validate required fields
  if (!detail.body || detail.body.trim() === '') {
    showToast('Konten tidak boleh kosong');
    return;
  }

  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  try {
    // Get hashtags from DOM
    const hashtagEls = document.querySelectorAll('[data-bind="content-hashtags"] .chip');
    const hashtags = Array.from(hashtagEls).map(el => el.textContent.trim());

    const saveData = {
      business_id: businessId,
      product_id: detail.product_id || null,
      content_type: detail.content_type,
      platform: detail.platform,
      tone: document.getElementById('k-tone').value,
      goal: document.getElementById('k-tujuan').value,
      instructions: document.getElementById('k-extra').value,
      generated_versions: currentGeneratedVersions,
      selected_version: detail.version,
      edited_title: detail.title,
      edited_body: detail.body,
      edited_cta: detail.cta,
      edited_hashtags: hashtags
    };

    let response;
    if (currentContentId) {
      // Update existing
      response = await fetch(`${API_BASE_URL}/content-generations/${currentContentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          edited_title: saveData.edited_title,
          edited_body: saveData.edited_body,
          edited_cta: saveData.edited_cta,
          edited_hashtags: saveData.edited_hashtags,
          selected_version: saveData.selected_version
        })
      });
    } else {
      // Create new
      response = await fetch(`${API_BASE_URL}/content-generations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saveData)
      });
    }

    if (!response.ok) {
      throw new Error('Failed to save content');
    }

    const { content } = await response.json();
    currentContentId = content.id;

    if (window.showToast) window.showToast('Konten berhasil disimpan! ✅');
    loadSavedContents();
  } catch (error) {
    console.error('Save content error:', error);
    if (window.showToast) window.showToast('Gagal menyimpan konten');
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

async function handleRateContent(detail) {
  if (!currentContentId) {
    if (window.showToast) window.showToast('Simpan konten terlebih dahulu sebelum memberi nilai');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/content-generations/${currentContentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_rating: detail.score
      })
    });

    if (!response.ok) {
      throw new Error('Failed to rate content');
    }

    if (window.showToast) window.showToast(`Terima kasih atas penilaiannya! (${detail.score}/5)`);
  } catch (error) {
    console.error('Rate content error:', error);
    if (window.showToast) window.showToast('Gagal menyimpan rating');
  }
}

async function loadSavedContents() {
  try {
    const response = await fetch(`${API_BASE_URL}/content-generations?business_id=${businessId}`);

    if (!response.ok) {
      throw new Error('Failed to load saved contents');
    }

    const { contents } = await response.json();
    renderSavedContents(contents);
  } catch (error) {
    console.error('Load saved contents error:', error);
    // Don't show error toast on initial load
  }
}

function renderSavedContents(contents) {
  const gridEl = document.querySelector('[data-bind="saved-contents"]');
  if (!gridEl) return;

  if (!contents || contents.length === 0) {
    gridEl.innerHTML = '<div class="empty-state" style="grid-column:1 / -1;">Belum ada konten tersimpan.</div>';
    return;
  }

  gridEl.innerHTML = contents.map(content => {
    const contentTypeLabel = getContentTypeLabel(content.content_type);
    const platformLabel = getPlatformLabel(content.platform);
    const productName = content.products?.name || 'Tanpa produk';
    
    // Use actual column names
    const displayTitle = content.headline || 'Tanpa judul';
    const displayBody = content.edited_body || content.generated_body || '';
    
    // Format date
    const createdDate = new Date(content.created_at).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
    
    return `
      <div class="card-item" data-content-id="${content.id}">
        <div class="item-head">
          <div>
            <div class="item-label">${contentTypeLabel} · ${platformLabel}</div>
            <div class="item-title">${escapeHtml(displayTitle)}</div>
          </div>
          <button type="button" class="btn-icon" onclick="kontenModule.deleteContent('${content.id}')">🗑️</button>
        </div>
        <div class="item-desc">${escapeHtml(truncate(displayBody, 100))}</div>
        <div class="item-meta">
          <span class="tag">${productName}</span>
          <span class="sub">${createdDate}</span>
        </div>
        <div class="item-actions">
          <button type="button" class="btn sm" onclick="kontenModule.loadContent('${content.id}')">Edit</button>
          <button type="button" class="btn sm" onclick="kontenModule.copyContent('${content.id}')">Salin</button>
        </div>
      </div>
    `;
  }).join('');
}

function getContentTypeLabel(type) {
  const labels = {
    caption: 'Caption',
    description: 'Deskripsi',
    promo: 'Promo',
    ideas: 'Ide Konten',
    hashtag: 'Hashtag',
    calendar: 'Kalender',
    cta: 'CTA'
  };
  return labels[type] || type;
}

function getPlatformLabel(platform) {
  const labels = {
    instagram: 'Instagram',
    tiktok: 'TikTok',
    facebook: 'Facebook',
    whatsapp: 'WhatsApp',
    marketplace: 'Marketplace'
  };
  return labels[platform] || platform;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function truncate(text, maxLength) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

// Public methods
export async function loadContent(contentId) {
  try {
    const response = await fetch(`${API_BASE_URL}/content-generations?business_id=${businessId}`);

    if (!response.ok) {
      throw new Error('Failed to load content');
    }

    const { contents } = await response.json();
    const content = contents.find(c => c.id === contentId);

    if (!content) {
      if (window.showToast) window.showToast('Konten tidak ditemukan');
      return;
    }

    // Load to form
    document.getElementById('k-jenis').value = content.content_type;
    document.getElementById('k-platform').value = content.platform;
    document.getElementById('k-produk').value = content.product_id || '';
    document.getElementById('k-tone').value = content.tone;
    document.getElementById('k-tujuan').value = content.goal;
    document.getElementById('k-extra').value = content.instructions || '';

    // Load versions
    currentGeneratedVersions = content.generated_versions || [];
    selectedVersion = content.selected_version || 0;
    currentContentId = content.id;

    // Display content using actual column names
    const displayVersion = {
      title: content.headline || '',
      body: content.edited_body || content.generated_body || '',
      cta: content.call_to_action || '',
      hashtags: content.hashtags || []
    };

    displayContentVersion(displayVersion);

    // Update tab selection
    document.querySelectorAll('#ver-tabs button').forEach((tab, idx) => {
      tab.classList.toggle('on', idx === selectedVersion);
    });

    // Show rating if exists
    if (content.user_rating) {
      document.querySelectorAll('#konten-rate .rate-num').forEach(btn => {
        btn.classList.toggle('on', Number(btn.dataset.score) === content.user_rating);
      });
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (window.showToast) window.showToast('Konten dimuat');
  } catch (error) {
    console.error('Load content error:', error);
    if (window.showToast) window.showToast('Gagal memuat konten');
  }
}

export async function copyContent(contentId) {
  try {
    const response = await fetch(`${API_BASE_URL}/content-generations?business_id=${businessId}`);

    if (!response.ok) {
      throw new Error('Failed to load content');
    }

    const { contents } = await response.json();
    const content = contents.find(c => c.id === contentId);

    if (!content) {
      if (window.showToast) window.showToast('Konten tidak ditemukan');
      return;
    }

    const title = content.headline || '';
    const body = content.edited_body || content.generated_body || '';
    const cta = content.call_to_action || '';
    const hashtags = content.hashtags || [];

    const textToCopy = [
      title,
      body,
      cta,
      hashtags.join(' ')
    ].filter(Boolean).join('\n\n');

    if (!textToCopy) {
      if (window.showToast) window.showToast('Konten kosong');
      return;
    }

    await navigator.clipboard.writeText(textToCopy);
    if (window.showToast) window.showToast('Konten disalin ke clipboard! 📋');
  } catch (error) {
    console.error('Copy content error:', error);
    if (window.showToast) window.showToast('Gagal menyalin konten');
  }
}

export async function deleteContent(contentId) {
  if (!confirm('Yakin ingin menghapus konten ini?')) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/content-generations/${contentId}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error('Failed to delete content');
    }

    if (window.showToast) window.showToast('Konten berhasil dihapus');
    loadSavedContents();

    // Clear form if this was the loaded content
    if (currentContentId === contentId) {
      currentContentId = null;
      currentGeneratedVersions = [];
      selectedVersion = 0;
      document.getElementById('k-judul').value = '';
      document.getElementById('k-isi').value = '';
      document.getElementById('k-cta').value = '';
      document.querySelector('[data-bind="content-hashtags"]').innerHTML = '<span class="sub">Hashtag akan ditampilkan setelah konten dibuat.</span>';
    }
  } catch (error) {
    console.error('Delete content error:', error);
    if (window.showToast) window.showToast('Gagal menghapus konten');
  }
}

// Export for window access
if (typeof window !== 'undefined') {
  window.kontenModule = {
    loadContent,
    copyContent,
    deleteContent
  };
}
