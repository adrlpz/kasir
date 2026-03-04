# Kasir Sembako - Point of Sale Application

Aplikasi kasir modern untuk toko sembako menggunakan React.js dan Supabase.

## 🚀 Fitur Utama

- ✅ **Manajemen Produk** - CRUD produk dengan barcode, kategori, satuan, harga beli/jual, grosir
- ✅ **Manajemen Supplier** - Kelola supplier dan distributor
- ✅ **Point of Sale (POS)** - Transaksi cepat dengan scanner barcode
- ✅ **Manajemen Hutang** - Catat dan kelola hutang pelanggan
- ✅ **Laporan Penjualan** - Dashboard dan laporan harian/mingguan/bulanan
- ✅ **Multi-payment** - Tunai, transfer, debit, kredit, hutang
- ✅ **Receipt Printing** - Cetak struk transaksi
- ✅ **Low Stock Alert** - Notifikasi stok menipis
- ✅ **Responsive Design** - Tampilan optimal di berbagai device

## 📋 Prasyarat

- Node.js (v18 atau lebih baru)
- npm atau yarn
- Akun Supabase (gratis di https://supabase.com)

## 🔧 Instalasi

### 1. Clone atau Download Project

```bash
cd kasir1
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Supabase

1. Buat akun di [Supabase](https://supabase.com)
2. Buat project baru
3. Pergi ke SQL Editor dan jalankan script dari file `supabase_schema.sql`
4. Dapatkan URL dan Anon Key dari Settings > API

db pass xCUgU%ej8GMn8qr

### 4. Konfigurasi Environment

Buat file `.env` di root folder:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Jalankan Development Server

```bash
npm run dev
```

Aplikasi akan terbuka di http://localhost:3000

## 📱 Cara Penggunaan

### Pertama Kali

1. Buka aplikasi di browser
2. Klik **Sign Up** untuk membuat akun pertama
3. Login dengan email dan password yang dibuat

### Manajemen Produk

1. Buka menu **Produk**
2. Klik **Tambah Produk**
3. Isi informasi produk (nama, barcode, harga, stok, dll)
4. Simpan

### Transaksi Penjualan (POS)

1. Buka menu **POS / Kasir**
2. Scan barcode atau cari produk manual
3. Produk akan masuk ke keranjang
4. Atur quantity jika perlu
5. Klik **Checkout**
6. Pilih metode pembayaran dan masukkan uang
7. Transaksi selesai!

### Manajemen Hutang

1. Buka menu **Hutang**
2. Klik **Tambah Hutang** untuk mencatat hutang baru
3. Klik **Bayar** untuk mencatat pembayaran hutang

### Laporan

1. Buka menu **Laporan**
2. Pilih periode (hari ini, kemarin, minggu ini, dll)
3. Lihat ringkasan dan detail transaksi
4. Export ke CSV jika perlu

## 🗄️ Struktur Database

- `products` - Data produk/barang
- `suppliers` - Data supplier
- `transactions` - Transaksi penjualan
- `transaction_details` - Detail item dalam transaksi
- `debts` - Hutang pelanggan
- `debt_payments` - Pembayaran hutang

## 🛠️ Tech Stack

- **Frontend:** React 18 + Vite
- **UI Framework:** React Bootstrap
- **Database:** Supabase (PostgreSQL)
- **State Management:** React Hooks
- **Routing:** React Router v6
- **Print:** react-to-print

## 📝 Scripts

```bash
# Development
npm run dev

# Build production
npm run build

# Preview production build
npm run preview
```

## 🔐 Authentication

Aplikasi menggunakan Supabase Auth dengan email/password. Semua halaman dilindungi dan hanya bisa diakses setelah login.

## 📄 License

MIT License

---

Dibuat dengan ❤️ untuk UMKM Indonesia
