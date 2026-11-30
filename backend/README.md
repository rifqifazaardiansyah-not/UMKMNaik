# UMKMNaik Backend API

Express.js API backend untuk UMKMNaik yang terhubung dengan Supabase PostgreSQL database.

## 🚀 Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy `.env.example` ke `.env` dan isi dengan credentials Supabase kamu:

```bash
cp .env.example .env
```

Edit `.env`:

```env
SUPABASE_URL=https://wqatinfojrghcaogtkaq.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_KEY=your-service-role-key-here
```

**Cara mendapatkan keys:**
1. Buka Supabase Dashboard: https://supabase.com/dashboard
2. Pilih project `wqatinfojrghcaogtkaq`
3. Settings → API
4. Copy **anon public** key dan **service_role** key

### 3. Run Development Server

```bash
npm run dev
```

Server akan berjalan di `http://localhost:3000`

### 4. Test API

Health check:
```bash
curl http://localhost:3000/health
```

---

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user baru
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout

### Dashboard
- `GET /api/dashboard?business_id={uuid}&period={hari|7hari|bulan}` - Dashboard summary

### Transactions
- `GET /api/transactions?business_id={uuid}` - List transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Transaction detail

### Products
- `GET /api/produk?business_id={uuid}` - List products
- `POST /api/produk` - Create/Update product

### Stock
- `GET /api/stok?business_id={uuid}` - Stock levels
- `POST /api/stok/mutasi` - Record stock movement

### Contacts
- `GET /api/kontak?business_id={uuid}` - List contacts

### Receivables
- `GET /api/receivables?business_id={uuid}&direction={receivable|payable}` - Piutang/Utang

### Data Sources
- `GET /api/sumber-data?business_id={uuid}` - List data sources

---

## 🔧 Project Structure

```
backend/
├── config/
│   └── supabase.js          # Supabase client config
├── middleware/
│   └── auth.js              # Authentication middleware
├── routes/
│   ├── auth.js              # Auth endpoints
│   ├── dashboard.js         # Dashboard endpoints
│   ├── transactions.js      # Transaction CRUD
│   ├── products.js          # Product CRUD
│   ├── stock.js             # Stock management
│   ├── contacts.js          # Contact management
│   ├── receivables.js       # Piutang/Utang
│   ├── insights.js          # AI Insights (TODO)
│   ├── content.js           # AI Content (TODO)
│   ├── import.js            # Import/Export (TODO)
│   ├── data-sources.js      # Data sources
│   ├── external-data.js     # External data (TODO)
│   ├── notifications.js     # Notifications (TODO)
│   └── settings.js          # Settings (TODO)
├── server.js                # Main server file
├── package.json
└── .env
```

---

## 🔐 Security Notes

1. **RLS harus diaktifkan** di Supabase untuk production
2. **Service role key** hanya untuk backend, JANGAN expose ke frontend
3. **Anon key** safe untuk frontend, sudah dilindungi RLS
4. Implement proper JWT authentication untuk production

---

## 📝 TODO

- [ ] Implement AI Insights endpoints
- [ ] Implement AI Content Generator endpoints
- [ ] Implement Import/Export Excel/CSV
- [ ] Implement Notifications
- [ ] Implement Settings management
- [ ] Add proper JWT authentication
- [ ] Add input validation (express-validator)
- [ ] Add rate limiting
- [ ] Add API documentation (Swagger)
- [ ] Add unit tests
- [ ] Setup RLS policies di Supabase

---

## 🐛 Troubleshooting

### Error: "Failed to fetch ..."

Check:
1. Supabase credentials benar di `.env`
2. Database schema sudah di-import
3. Table ada di Supabase Dashboard

### CORS Error

Tambahkan frontend URL ke `FRONTEND_URL` di `.env`

---

## 📖 Resources

- [Supabase Docs](https://supabase.com/docs)
- [Express.js Docs](https://expressjs.com/)
- [Supabase-JS SDK](https://supabase.com/docs/reference/javascript/introduction)
