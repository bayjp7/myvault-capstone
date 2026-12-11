# MyVault — Multi-Category Wishlist & Review Hub

Aplikasi web **Full-Stack CRUD** untuk mencatat daftar **Wishlist** dan **Review Pribadi** dalam 3 kategori sekaligus (**Movie**, **Game**, dan **Cafe**). Dibuat untuk memenuhi Capstone Track Software Engineering (SE & Cloud).

## Tech Stack
- **Database:** MongoDB (lokal) + Mongoose ODM
- **Backend (REST API):** Node.js + Express.js
- **Frontend:** Vanilla HTML, CSS, dan JavaScript (`fetch` API & DOM manipulation)

## Fitur Utama
- **CRUD Penuh (Create, Read, Update, Delete)** pada entitas `Entry` di MongoDB.
- **Multi-Kategori Fleksibel:** Mendukung `Movie`, `Game`, dan `Cafe` dengan metadata dinamis (`meta.highlight` dan `meta.tags`).
- **Auto-Lookup Gambar & Info:** Pencarian judul otomatis untuk Movie (poster), Game (cover Steam/IMDb), dan Cafe (lokasi OpenStreetMap + foto cafe).
- **Dashboard Interaktif:** Sidebar navigasi, filter status pill, sorting kolom tabel, toggle status satu klik, rating bintang langsung di detail modal, dan lightbox preview gambar.
- **Statistik Otomatis:** Menampilkan total item, jumlah wishlist, jumlah item selesai, dan rata-rata rating pada menu `Overview`.

## Struktur Proyek
```text
myvault-wishlist-review/
├── public/                 # Frontend Vanilla HTML, CSS, JS
│   ├── images/cafes/       # Foto cafe lokal terverifikasi
│   ├── index.html
│   ├── style.css
│   └── app.js
├── src/
│   ├── config/db.js        # Koneksi MongoDB
│   ├── controllers/        # Logika CRUD, validasi & media lookup
│   ├── models/Entry.js     # Mongoose Schema
│   ├── routes/             # Routing REST API
│   ├── seed.js             # Script pengisi data contoh
│   └── server.js           # Entry point Express server
├── .env.example
├── .gitignore
└── package.json
```

## Cara Menjalankan Secara Lokal
1. Pastikan **MongoDB** sudah terinstall dan berjalan di `mongodb://localhost:27017`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env` (jika belum ada):
   ```bash
   cp .env.example .env
   ```
4. *(Opsional)* Isi contoh data awal (6 item Movie, Game, dan Cafe):
   ```bash
   npm run seed
   ```
5. Jalankan server:
   ```bash
   npm run dev
   ```
6. Buka browser di `http://localhost:3000`.

## Endpoint REST API
| Method | Endpoint | Deskripsi |
|---|---|---|
| `GET` | `/api/entries` | Ambil semua item (mendukung `?category=`, `?status=`, `?search=`) |
| `GET` | `/api/entries/:id` | Ambil detail 1 item |
| `POST` | `/api/entries` | Tambah item baru (otomatis mengisi cover jika kosong) |
| `PUT` | `/api/entries/:id` | Update data / status / rating / review item |
| `DELETE` | `/api/entries/:id` | Hapus item |
| `GET` | `/api/lookup` | Cari saran Movie, Game, atau Cafe beserta gambar (`?category=&q=`) |
