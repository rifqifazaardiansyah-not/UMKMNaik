# UMKM Up — Frontend Kosong (Siap Integrasi Backend & Database)

Folder ini berisi antarmuka **UMKM Up** yang identik secara visual dan struktur dengan versi demo (`../FrontEnd`), namun **seluruh data dummy telah dikosongkan** (`Rp 0`, `0`, `–`, state kosong, input tanpa `value` contoh, dan tanpa generator data palsu).

Semua halaman sudah dilengkapi atribut `data-endpoint`, `data-bind`, `name` pada formulir, serta `CustomEvent` (`window.addEventListener('umkm:...', ...)`) agar mudah dihubungkan dengan REST API, Inertia/Laravel, Express, FastAPI, atau backend pilihan Anda.

---

## Struktur File

- **19 Halaman HTML**:
  - `index.html` — Dashboard ringkasan KPI, grafik harian, transaksi terbaru, produk terlaris, hal perlu perhatian, dan catat cepat.
  - `catat-otomatis.html` — Chat pencatatan transaksi AI (teks & voice-to-text Web Speech API `id-ID`), daftar menunggu konfirmasi, dan tercatat hari ini.
  - `transaksi.html` — Daftar transaksi + filter + form tambah transaksi manual & penyesuaian.
  - `detail-transaksi.html` — Detail transaksi lengkap, rincian item, riwayat pembayaran, penyesuaian, dan log audit.
  - `piutang-utang.html` — KPI jatuh tempo, tabel piutang/utang, dan form catat pembayaran.
  - `laporan.html` — Grafik ringkasan bulanan, tabel laporan, audit kesehatan data, dan pengeluaran per kategori.
  - `produk.html` — Katalog produk, form tambah/ubah produk (dengan `SKU`, `HPP`, foto), dan pengaturan stok per produk.
  - `stok.html` — Ringkasan level stok, riwayat mutasi stok, dan form catat perubahan stok manual.
  - `pelanggan-pemasok.html` — Daftar & filter kontak, panel detail transaksi kontak, dan form tambah/ubah kontak.
  - `sumber-data.html` — Status sumber data & wizard 5 langkah impor Excel/CSV (`mapping`, validasi, duplikat).
  - `insight-bisnis.html` — Filter & generator insight AI (ringkasan, dasar angka, temuan, risiko, rekomendasi, riwayat).
  - `konten-generator.html` — Generator copywriting AI multi-versi, hashtag, salin ke clipboard, dan arsip tersimpan.
  - `data-eksternal.html` — Manajemen dataset eksternal (bersama/milik sendiri), pratinjau data, dan form unggah dataset.
  - `notifikasi.html` — Daftar notifikasi dengan filter tab & tombol tandai semua dibaca.
  - `pengaturan.html` — Profil usaha, manajemen tim & undangan, akun pengguna, serta daftar sesi perangkat.
  - `masuk.html`, `daftar.html`, `lupa-password.html`, `onboarding.html` — Alur autentikasi dan onboarding usaha baru.
- **Assets**:
  - `assets/css/style.css` — Seluruh tema desain + helper `.empty-state` & `.empty-row td`.
  - `assets/js/tailwind-config.js` — Konfigurasi palet warna Tailwind CDN.
  - `assets/js/layout.js` — Sidebar, topbar, brand logo, toast, dan API global `window.UMKMUp`.
  - `assets/js/animations.js` — Lenis smooth scroll, sidebar exponential damping scroll, GSAP bar/meter, dan Motion One.

---

## Global Helper API (`assets/js/layout.js` & `assets/js/animations.js`)

Setelah memuat data dari backend, gunakan helper berikut untuk memperbarui shell & animasi dinamis:

```js
// 1. Perbarui info usaha di sidebar
window.UMKMUp.setBusinessInfo('Nama Usaha Anda', 'Kategori · Kota', 'Usaha Aktif');

// 2. Perbarui badge jumlah notifikasi di sidebar & titik merah topbar
window.UMKMUp.setNotifCount(3); // 0 otomatis menyembunyikan badge

// 3. Tampilkan notifikasi toast
window.UMKMUp.showToast('Data berhasil disimpan!');

// 4. Jalankan ulang animasi GSAP untuk grafik (.bars .pair-cols i) & progress (.meter i)
//    setelah DOM diisi data dari API
window.refreshUMKMAnimations();
```

---

## Peta Endpoint, `data-bind`, dan `CustomEvent` per Halaman

| Halaman | `data-endpoint` | `CustomEvent` yang Dipancarkan | Target `data-bind` Utama |
| :--- | :--- | :--- | :--- |
| `index.html` | `/api/dashboard` | `umkm:period-change`, `umkm:quick-catat` | `sales_amount`, `expense_amount`, `operating_surplus`, `platform_fee_amount`, `daily_series`, `top_products`, `attention_items`, `latest_insight`, `recent_transactions` |
| `catat-otomatis.html` | `/api/ai/messages` | `umkm:ai-message-submit` | `messages`, `pending_entries`, `today_entries` |
| `transaksi.html` | `/api/transactions` | `umkm:transaction-create`, `umkm:transaction-adjust` | `transactions` |
| `detail-transaksi.html` | `/api/transactions/:id` | – | `reference_no`, `total_amount`, `remaining_amount`, `items`, `payments`, `adjustments`, `audit_logs` |
| `piutang-utang.html` | `/api/receivables` | `umkm:direction-change`, `umkm:payment-submit` | `total_receivable`, `total_payable`, `total_due_soon`, `total_overdue`, `rows`, `payment_history` |
| `laporan.html` | `/api/laporan` | `umkm:report-range-change`, `umkm:report-export` | `monthly-bars`, `monthly-rows`, `gross-profit-badge`, `gross-profit-message`, `audit-*`, `expense-categories` |
| `produk.html` | `/api/produk`, `/api/produk/stock-settings` | `umkm:product-filter`, `umkm:product-select`, `umkm:product-submit`, `umkm:product-stock-settings` | `hpp-warning`, `products-rows`, `current-stock` |
| `stok.html` | `/api/stok`, `/api/stok/mutasi` | `umkm:stock-mutation-submit` | `kpi-tracked-count`, `kpi-low-count`, `kpi-neg-count`, `stock-levels`, `stock-history`, `stock-product-options` |
| `pelanggan-pemasok.html` | `/api/kontak` | `umkm:contact-filter`, `umkm:contact-select`, `umkm:contact-submit` | `contacts-rows`, `contact-name`, `contact-total`, `contact-balance`, `contact-transactions` |
| `sumber-data.html` | `/api/sumber-data`, `/api/impor` | `umkm:import-file-selected`, `umkm:import-duplicate-decision`, `umkm:import-download-errors`, `umkm:import-cancel`, `umkm:import-confirm` | `sources-rows`, `import-filename`, `import-status`, `mapping-rows`, `val-*`, `duplicate-rows` |
| `insight-bisnis.html` | `/api/insight`, `/api/insight/generate` | `umkm:insight-generate`, `umkm:insight-rate` | `insight-status`, `insight-summary`, `basis-*`, `insight-findings`, `insight-risks`, `insight-recommendations`, `completeness`, `external-sources`, `insight-history` |
| `konten-generator.html` | `/api/konten`, `/api/konten/generate` | `umkm:content-version-select`, `umkm:content-generate`, `umkm:content-regenerate`, `umkm:content-save`, `umkm:content-rate` | `content-product-options`, `product-price-note`, `content-hashtags`, `saved-contents` |
| `data-eksternal.html` | `/api/data-eksternal` | `umkm:external-filter`, `umkm:external-dataset-submit` | `ext-count`, `external-rows`, `preview-title`, `preview-meta`, `preview-rows` |
| `notifikasi.html` | `/api/notifikasi` | `umkm:notif-filter`, `umkm:notif-mark-all-read` | `unread-count`, `notifications` |
| `pengaturan.html` | `/api/pengaturan`, `/api/pengaturan/usaha`, `/api/pengaturan/tim`, `/api/pengaturan/akun` | `umkm:settings-save`, `umkm:team-invite`, `umkm:logout-all-sessions`, `umkm:logout` | `business-status`, `team-count`, `team-rows`, `email-verified`, `sessions` |
| `masuk.html` | `/api/auth/login` | `umkm:login-submit`, `umkm:resend-verification` | `auth-alert`, `auth-verify-alert` |
| `daftar.html` | `/api/auth/register` | `umkm:register-submit` | `register-alert` |
| `lupa-password.html` | `/api/auth/forgot-password`, `/api/auth/reset-password` | `umkm:forgot-password-request`, `umkm:forgot-password-resend`, `umkm:reset-password-submit` | – |
| `onboarding.html` | `/api/onboarding` | `umkm:onboarding-submit` | `onboarding-step1-summary` |

---

## Contoh Pola Integrasi Backend

Anda dapat membuat satu file skrip adapter terpisah (misal `assets/js/app.js`) atau mengaitkannya dari bundle framework backend Anda:

```js
window.addEventListener('umkm:login-submit', async (e) => {
  const { email, password } = e.detail;
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  if (res.ok) {
    window.location.href = 'index.html';
  } else {
    const err = await res.json();
    const alertEl = document.querySelector('[data-bind="auth-alert"]');
    alertEl.textContent = err.message || 'Gagal masuk.';
    alertEl.style.display = 'block';
  }
});
```
