import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Routes
import authRoutes from './routes/auth.js';
import businessRoutes from './routes/businesses.js';
import dashboardRoutes from './routes/dashboard.js';
import transactionRoutes from './routes/transactions.js';
import productRoutes from './routes/products.js';
import stockRoutes from './routes/stock.js';
import contactRoutes from './routes/contacts.js';
import receivablesRoutes from './routes/receivables.js';
import insightRoutes from './routes/insights.js';
import contentRoutes from './routes/content.js';
import contentGenerationRoutes from './routes/content-generations.js';
import importRoutes from './routes/import.js';
import dataSourceRoutes from './routes/data-sources.js';
import externalDataRoutes from './routes/external-data.js';
import externalDatasetRoutes from './routes/external-datasets.js';
import notificationRoutes from './routes/notifications.js';
import settingsRoutes from './routes/settings.js';
import aiChatRoutes from './routes/ai-chat.js';
import expenseCategoryRoutes from './routes/expense-categories.js';
import productCategoryRoutes from './routes/product-categories.js';
import reportRoutes from './routes/reports.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5500',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (for favicon, etc)
app.use(express.static('public'));

// Serve frontend static assets (CSS, JS, images)
app.use('/assets', express.static(path.join(__dirname, '../FrontEnd/assets')));

// Root welcome page - redirect to dashboard
app.get('/api', (req, res) => {
  res.json({ 
    message: '🚀 Welcome to UMKMNaik API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth/*',
      dashboard: '/api/dashboard',
      transactions: '/api/transactions',
      products: '/api/produk',
      stock: '/api/stok',
      contacts: '/api/kontak',
      receivables: '/api/receivables'
    },
    docs: 'See README.md for full API documentation'
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'UMKMNaik API is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/businesses', businessRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/products', productRoutes); // Alias for /api/produk
app.use('/api/produk', productRoutes);
app.use('/api/stok', stockRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/kontak', contactRoutes);
app.use('/api/receivables', receivablesRoutes);
app.use('/api/insights', insightRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/content-generations', contentGenerationRoutes);
app.use('/api/konten', contentGenerationRoutes);
app.use('/api/import', importRoutes);
app.use('/api/sumber-data', dataSourceRoutes);
app.use('/api/external-data', externalDataRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/ai', aiChatRoutes);
app.use('/api/expense-categories', expenseCategoryRoutes);
app.use('/api/product-categories', productCategoryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/insights', insightRoutes);
app.use('/api/external-datasets', externalDatasetRoutes);
app.use('/api/receivables', receivablesRoutes);
app.use('/api/insight', insightRoutes);
app.use('/api/konten', contentRoutes);
app.use('/api/impor', importRoutes);
app.use('/api/sumber-data', dataSourceRoutes);
app.use('/api/data-eksternal', externalDataRoutes);
app.use('/api/notifikasi', notificationRoutes);
app.use('/api/pengaturan', settingsRoutes);
app.use('/api/ai', aiChatRoutes);

// Serve HTML pages with clean URLs (no .html extension)
const frontendDir = path.join(__dirname, '../FrontEnd');

// Helper function to serve HTML files
const serveHTML = (filename) => (req, res) => {
  res.sendFile(path.join(frontendDir, filename));
};

// Route definitions (clean URLs without .html)
app.get('/', serveHTML('index.html'));
app.get('/dashboard', serveHTML('index.html'));
app.get('/masuk', serveHTML('masuk.html'));
app.get('/daftar', serveHTML('daftar.html'));
app.get('/onboarding', serveHTML('onboarding.html'));
app.get('/lupa-password', serveHTML('lupa-password.html'));
app.get('/transaksi', serveHTML('transaksi.html'));
app.get('/produk', serveHTML('produk.html'));
app.get('/stok', serveHTML('stok.html'));
app.get('/pelanggan-pemasok', serveHTML('pelanggan-pemasok.html'));
app.get('/kontak', serveHTML('pelanggan-pemasok.html')); // alias
app.get('/piutang-utang', serveHTML('piutang-utang.html'));
app.get('/piutang', serveHTML('piutang-utang.html')); // alias
app.get('/laporan', serveHTML('laporan.html'));
app.get('/insight-bisnis', serveHTML('insight-bisnis.html'));
app.get('/insight', serveHTML('insight-bisnis.html')); // alias
app.get('/konten-generator', serveHTML('konten-generator.html'));
app.get('/konten', serveHTML('konten-generator.html')); // alias
app.get('/sumber-data', serveHTML('sumber-data.html'));
app.get('/data-eksternal', serveHTML('data-eksternal.html'));
app.get('/notifikasi', serveHTML('notifikasi.html'));
app.get('/pengaturan', serveHTML('pengaturan.html'));
app.get('/catat-otomatis', serveHTML('catat-otomatis.html'));
app.get('/catat', serveHTML('catat-otomatis.html')); // alias
app.get('/detail-transaksi', serveHTML('detail-transaksi.html'));

// 404 handler (must be after all routes)
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.listen(PORT, () => {
  console.log(`🚀 UMKMNaik API running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`✅ Try: http://localhost:${PORT}/health`);
});
