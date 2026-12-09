/* ==========================================================================
   UMKM Up - Shared Layout Shell (Clean / Backend-Ready)
   ========================================================================== */

(function () {
  window.UMKM_LOGO_SVG = function (size = 34) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M32 5L43 17L32 13.5L21 17L32 5Z" fill="#1DB954"/>
        <path d="M14 21V37C14 47.4934 22.0589 56 32 56C41.9411 56 50 47.4934 50 37V21" stroke="#152D6B" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M14 21L32 37L50 21" stroke="#152D6B" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M17.5 39H46.5" stroke="#152D6B" stroke-width="6" stroke-linecap="round"/>
      </svg>
    `;
  };

  const NAV_ITEMS = [
    { href: '/', id: 'dashboard', label: 'Dashboard', icon: 'home' },
    { href: '/catat-otomatis', id: 'catat', label: 'Catat Otomatis', badge: 'AI', icon: 'mic' },
    { href: '/transaksi', id: 'transaksi', label: 'Transaksi', icon: 'receipt' },
    { href: '/piutang-utang', id: 'piutang', label: 'Piutang dan Utang', icon: 'wallet' },
    { href: '/laporan', id: 'laporan', label: 'Laporan', icon: 'chart' },
    { href: '/produk', id: 'produk', label: 'Produk', icon: 'box' },
    { href: '/stok', id: 'stok', label: 'Stok', icon: 'layers' },
    { href: '/pelanggan-pemasok', id: 'kontak', label: 'Pelanggan dan Pemasok', icon: 'users' },
    // { href: '/sumber-data', id: 'sumber', label: 'Sumber Data', icon: 'upload' }, // Hidden: Defer to Phase 2
    { section: 'AI' },
    { href: '/insight-bisnis', id: 'insight', label: 'Insight Bisnis', icon: 'spark' },
    { href: '/konten-generator', id: 'konten', label: 'Konten Generator', icon: 'pen' },
    { section: 'Lainnya' },
    { href: '/data-eksternal', id: 'eksternal', label: 'Data Eksternal', icon: 'globe' },
    { href: '/notifikasi', id: 'notifikasi', label: 'Notifikasi', badgeId: 'nav-notif-count', badgeClass: 'red', icon: 'bell' },
    { href: '/pengaturan', id: 'pengaturan', label: 'Pengaturan', icon: 'settings' }
  ];

  function getIcon(name) {
    const icons = {
      home: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
      mic: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>',
      receipt: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14H7v-2h5v2zm5-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
      wallet: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M21 7H3c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-1 9h-4c-.55 0-1-.45-1-1s.45-1 1-1h4v2zM19 5H5V3h14v2z"/></svg>',
      chart: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z"/></svg>',
      box: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M18 6h-2c0-2.21-1.79-4-4-4S8 3.79 8 6H6c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-6-2c1.1 0 2 .9 2 2h-4c0-1.1.9-2 2-2z"/></svg>',
      layers: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27L12 16z"/></svg>',
      users: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>',
      upload: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>',
      spark: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>',
      pen: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
      globe: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>',
      bell: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>',
      settings: '<svg fill="currentColor" viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87a.49.49 0 00.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 00-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1112 8.4a3.6 3.6 0 010 7.2z"/></svg>'
    };
    return icons[name] || '';
  }

  function renderSidebar() {
    const mount = document.getElementById('app-sidebar');
    if (!mount) return;

    mount.setAttribute('data-lenis-prevent', '');
    mount.setAttribute('data-lenis-prevent-wheel', '');
    mount.setAttribute('data-lenis-prevent-touch', '');

    const activePage = document.body.dataset.page || 'dashboard';
    let navHtml = '';

    for (const item of NAV_ITEMS) {
      if (item.section) {
        navHtml += `<div class="nav-section-label">${item.section}</div>`;
        continue;
      }
      const isActive = item.id === activePage || (activePage === 'detail-transaksi' && item.id === 'transaksi');
      let badgeHtml = '';
      if (item.badge) {
        badgeHtml = `<span class="nav-pill ${item.badgeClass || ''}">${item.badge}</span>`;
      } else if (item.badgeId) {
        badgeHtml = `<span class="nav-pill ${item.badgeClass || ''}" id="${item.badgeId}" style="display:none;">0</span>`;
      }
      navHtml += `
        <a class="nav-item ${isActive ? 'active' : ''}" href="${item.href}">
          <span class="nav-item-left">
            ${getIcon(item.icon)}
            <span>${item.label}</span>
          </span>
          ${badgeHtml}
        </a>
      `;
    }

    mount.innerHTML = `
      <a class="sidebar-brand" href="/">
        ${window.UMKM_LOGO_SVG(34)}
        <span class="brand-wordmark">UMKM <span>Up</span></span>
      </a>
      <div class="biz-box">
        <b id="biz-name" data-bind="business.name">Nama Usaha</b>
        <span id="biz-meta" data-bind="business.meta">Kategori · Kota</span>
        <div class="biz-status">
          <svg viewBox="0 0 24 24" fill="none" stroke="#152D6B" stroke-width="2.2" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" fill="#FFFFFF" stroke="#152D6B" stroke-width="2"/>
            <path stroke="#1DB954" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M8.5 12.5l2.3 2.3 4.8-4.8"/>
          </svg>
          <span id="biz-status-text" data-bind="business.status">Usaha Aktif</span>
        </div>
      </div>
      ${navHtml}
      <div style="margin-top:auto;padding-top:14px;border-top:1px solid var(--border);display:flex;flex-direction:column;gap:4px;">
        <a class="nav-item" href="/onboarding">
          <span class="nav-item-left">
            <svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
            <span>Onboarding Usaha</span>
          </span>
        </a>
        <a class="nav-item" href="#" onclick="event.preventDefault(); window.UMKMNaikApp?.logout();" style="color:var(--coral-red-dark);">
          <span class="nav-item-left">
            <svg style="color:var(--coral-red-dark)" fill="currentColor" viewBox="0 0 24 24"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>
            <span>Keluar</span>
          </span>
        </a>
      </div>
    `;
  }

  function renderTopbar() {
    const mount = document.getElementById('app-topbar');
    if (!mount) return;

    const pageTitle = document.body.dataset.title || 'UMKM Up';
    mount.innerHTML = `
      <div class="top-header-inner">
        <div class="top-header-left">
          <button type="button" class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Buka menu">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" d="M4 6h16M4 12h16M4 18h16"/>
            </svg>
          </button>
          <span style="font-size:13px;font-weight:600;color:var(--text-muted);">UMKM Up</span>
          <span style="color:var(--border-strong);">/</span>
          <span style="font-size:13.5px;font-weight:700;color:var(--navy);">${pageTitle}</span>
        </div>
        <div class="top-header-right">
          <a href="/catat-otomatis" class="btn sm pri" title="Catat Otomatis AI">
            <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
            Catat AI
          </a>
          <a href="/notifikasi" class="icon-circle-btn" title="Notifikasi">
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/></svg>
            <span class="notif-badge-dot" id="topbar-notif-dot" style="display:none;"></span>
          </a>
          <a href="/pengaturan" class="icon-circle-btn" title="Akun & Pengaturan" style="background:var(--navy);color:#fff;border-color:var(--navy);">
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          </a>
        </div>
      </div>
    `;

    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const sidebar = document.getElementById('app-sidebar');
    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (window.innerWidth <= 900 && sidebar.classList.contains('open')) {
          if (!sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
            sidebar.classList.remove('open');
          }
        }
      });
    }
  }

  function renderBrandMounts() {
    document.querySelectorAll('[data-umkm-logo]').forEach((el) => {
      const size = Number(el.getAttribute('data-size') || 46);
      el.innerHTML = `
        <div style="display:inline-flex;align-items:center;gap:10px;">
          ${window.UMKM_LOGO_SVG(size)}
          <span class="brand-wordmark" style="font-size:${Math.round(size * 0.48)}px;">UMKM <span>Up</span></span>
        </div>
      `;
    });
  }

  function ensureToastElement() {
    if (!document.getElementById('umkm-toast')) {
      const toast = document.createElement('div');
      toast.id = 'umkm-toast';
      document.body.appendChild(toast);
    }
  }

  let toastTimer = null;
  window.showToast = function (message) {
    ensureToastElement();
    const toast = document.getElementById('umkm-toast');
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  };

  // Helper API for backend/database integration
  window.UMKMUp = {
    setBusinessInfo(name, meta, status) {
      const nEl = document.getElementById('biz-name');
      const mEl = document.getElementById('biz-meta');
      const sEl = document.getElementById('biz-status-text');
      if (nEl && name) nEl.textContent = name;
      if (mEl && meta) mEl.textContent = meta;
      if (sEl && status) sEl.textContent = status;
    },
    setNotifCount(count) {
      const n = Number(count) || 0;
      const pill = document.getElementById('nav-notif-count');
      const dot = document.getElementById('topbar-notif-dot');
      if (pill) {
        pill.textContent = String(n);
        pill.style.display = n > 0 ? 'inline-block' : 'none';
      }
      if (dot) {
        dot.style.display = n > 0 ? 'block' : 'none';
      }
    },
    showToast: window.showToast
  };

  window.initLayout = function () {
    renderSidebar();
    renderTopbar();
    renderBrandMounts();
    ensureToastElement();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.initLayout);
  } else {
    window.initLayout();
  }
})();
