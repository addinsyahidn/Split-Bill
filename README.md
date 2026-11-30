# Split Bill (Kel. 12)

Dua folder terpisah, masing-masing punya `package.json` sendiri:

```
frontend/   React + Vite (tampilan)      -> deploy ke Vercel
backend/    Express + pg (API + database) -> deploy ke Vercel (project terpisah)
```

## 1. Database (Supabase)
1. Buat project di supabase.com.
2. SQL Editor -> jalankan isi `backend/schema.sql` (tabel `plays`, `feedback`, `contacts`, `templates`).
3. Project Settings -> Database -> salin Connection string (URI). Ganti `[YOUR-PASSWORD]` dengan password database.

## 2. Backend
```
cd backend
npm install
cp .env.example .env     # isi DATABASE_URL
npm run seed             # isi database dengan cerita dari seed/content.json (sekali)
npm run dev              # http://localhost:3000
```
Endpoint:
- `GET  /`            cek hidup
- `GET  /api/content` isi cerita (kontak + skenario) dari database
- `POST /api/plays`   simpan hasil satu permainan
- `POST /api/feedback` simpan rating + komentar
- `GET  /api/stats`   statistik gabungan

## 3. Frontend
```
cd frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:3000
npm run dev
```
Pakai `eslint.config.js` milikmu sendiri (tidak disertakan). Jika `VITE_API_URL` kosong, game tetap jalan tanpa database.

## 4. Deploy (Vercel, gratis)
1. Push ke GitHub (satu repo, dua folder).
2. Vercel -> Add New Project -> pilih repo -> **Root Directory: `backend`**. Environment Variables: `DATABASE_URL` (disarankan pakai Transaction pooler Supabase, port 6543) dan `CORS_ORIGIN` (isi nanti dengan alamat frontend). Deploy, catat alamatnya.
3. Add New Project lagi dari repo yang sama -> **Root Directory: `frontend`**. Environment Variable: `VITE_API_URL` = alamat backend. Deploy.
4. Kembali ke project backend, isi `CORS_ORIGIN` dengan alamat frontend, lalu redeploy.

## Cerita ada di database
20 kontak dan 43 skenario disimpan di tabel `contacts` dan `templates`; game mengambilnya lewat `GET /api/content` saat dibuka. Mengubah cerita **tidak perlu deploy ulang frontend**.

Cara mengubah:
- **Lewat file (disarankan):** edit `backend/seed/content.json`, lalu `cd backend && npm run seed`. Perintah ini menimpa isi tabel dan menolak data yang formatnya salah. Cerita baru tampil dalam sekitar semenit.
- **Lewat Supabase Table Editor:** edit kolom `data` (JSON) per baris. Kolom `active` = false menonaktifkan satu skenario tanpa menghapusnya.

Cadangan: jika `VITE_API_URL` kosong atau API mati, game memakai `frontend/src/data/content.json`. File itu salinan dari `backend/seed/content.json`; setelah mengedit seed, salin juga (`cp backend/seed/content.json frontend/src/data/content.json`) supaya cadangannya ikut baru. Saat database aktif, yang tampil selalu isi database.

Format:
- Kontak: `{id, name, type: "private"|"group", role: "friend"|"group"|"mama"|"dosen"|"senior", avatar, before: [...], members?, decor?, photo?}`
- Skenario: `{key, who, title, msgs: [...], choices: [[teks, integritas, relasi, umpan balik, [balasan], langkahLanjutan?]]}`, `langkahLanjutan` = `{"m": [pesan], "c": [pilihan]}`. Token `{a} {b} {x} {y} {mk} {nom}`; di grup awali pesan dengan `@a ` / `@b `. `who` harus sama dengan `role` minimal satu kontak.
- Foto asli: taruh di `frontend/public/avatars/`, isi `photo: "/avatars/nama.jpg"` pada kontak.
- Tanggal: kalender Senin-Jumat mulai 2 Nov 2026 (`frontend/src/lib/dates.js`).
