# NGASIRAN — Neo-Brutalist Multi-Tenant POS & Kasir

Aplikasi POS (Point of Sale) kasir multi-tenant modern untuk cafe dan restoran kecil dengan gaya visual **Neo-Brutalist Kinetic POS**, offline-first mock mode, dan backend Google Apps Script + Google Sheets.

---

## 🚀 Setup Phase 1: Deployment & Google Apps Script

Aplikasi NGASIRAN dirancang dengan arsitektur **Pure Client-Side SPA** (Vite + React + TypeScript + Tailwind CSS) yang dapat di-deploy secara instan ke **Vercel**, **Netlify**, atau hosting statis lainnya.

### Langkah 1: Buat Project Google Apps Script
1. Buka [Google Apps Script](https://script.google.com/) dan klik **"New project"** / **"Proyek baru"**.
2. Beri nama project: `NGASIRAN-BACKEND`.
3. Di dalam editor Apps Script, buat file script berikut (salin isinya dari folder `/apps-script/` di repo ini):
   - `Code.gs`
   - `Setup.gs`
   - `Auth.gs`
   - `Orders.gs`
   - `Menu.gs`
   - `Stock.gs`
   - `Finance.gs`
   - `StaffAndOps.gs`
   - `Settings.gs`

### Langkah 2: Jalankan Initial Database Setup
1. Pada dropdown fungsi di editor Apps Script, pilih fungsi `initialSetupMaster`.
2. Klik tombol **Run / Jalankan**.
3. Google akan meminta izin otorisasi (Review permissions -> Pilih akun Google -> Advanced -> Go to NGASIRAN (unsafe) -> Allow).
4. Cek log eksekusi. Google Apps Script akan secara otomatis membuat spreadsheet master `NGASIRAN_MASTER_DATABASE` di Google Drive Anda lengkap dengan sheet `Tenants`, `Users`, dan `Sessions`.

### Langkah 3: Deploy Sebagai Web App
1. Klik tombol **Deploy** (kanan atas) > **New deployment**.
2. Klik ikon gerigi (Select type) > pilih **Web app**.
3. Isi konfigurasi:
   - **Description**: `NGASIRAN Production v1`
   - **Execute as**: `Me` (`email-anda@gmail.com`)
   - **Who has access**: `Anyone` (Siapa saja, agar frontend dapat memanggil API tanpa login akun Google pribadi)
4. Klik **Deploy** dan salin **Web app URL** yang dihasilkan (format: `https://script.google.com/macros/s/.../exec`).

### Langkah 4: Hubungkan Frontend di Vercel / Local
Di panel Environment Variables Vercel atau file `.env` lokal:
```bash
# Ganti dengan Web app URL Apps Script Anda:
VITE_API_URL="https://script.google.com/macros/s/AKfycb.../exec"

# Ubah ke "false" untuk menggunakan backend Google Sheets asli:
VITE_USE_MOCK="false"
```

> **Catatan Mode Mock**: Secara default (`VITE_USE_MOCK="true"` atau jika URL belum diset), NGASIRAN berjalan 100% interaktif dalam browser menggunakan **Mock Mode (LocalStorage)** lengkap dengan demo login Owner, Admin, dan Staff.

---

## 🎨 Design System: "Neo-Brutalist Kinetic POS"

- **Warna Utama**:
  - *Daffodil Yellow* (`#FFE600`): Tombol aksi utama ("Simpan & Bayar"), tab navigasi aktif, badge harga.
  - *Cobalt Blue* (`#2563EB`): Tombol struktural, toggle dine in, filter kategori.
  - *Hot Coral* (`#FF5C8A`): Void, refund, hapus item, sticker stok menipis/habis.
  - *Lime* (`#A3E635` / `#BBF7D0`): Status transaksi selesai/lunas, uang pas.
  - *Ink* (`#111111`): Semua border hard, bayangan (shadow offset), dan teks.
  - *Canvas* (`#FFFDF5`): Latar belakang aplikasi.
- **Tipografi**: Space Grotesk (display, nomor struk, angka harga, tombol) dan Plus Jakarta Sans (body, rincian, deskripsi).
- **Hard Shadows (L0-L3)**:
  - L0: Flat canvas.
  - L1: 2px border, shadow 3px 3px 0 `#111111` (kartu, input).
  - L2: 2.5px border, shadow 4px 4px 0 `#111111` (tombol utama, popover).
  - L3: 3px border, shadow 6px 6px 0 `#111111` (modal, doket cart, keypad).
- **Kinetic Press**: Setiap tombol dan kartu memiliki interaksi tactile: `translate(2px, 2px)` dengan shadow mengecil saat ditekan.

---

## 📁 Struktur Folder

```
/
├── apps-script/             # Kode Google Apps Script (Code.gs, Setup.gs, Auth.gs, ...)
├── public/
│   └── manifest.json        # PWA Web App Manifest
├── src/
│   ├── api/
│   │   ├── client.ts        # Unified API Client (POST text/plain bypass CORS preflight)
│   │   └── mock.ts          # LocalStorage mock database & logic
│   ├── components/
│   │   ├── common/          # Button, Card, Chip, Badge, Input, Keypad, Stepper, Docket, Modal, PinPadModal
│   │   └── layout/          # Header, BottomNav, AppLayout
│   ├── context/
│   │   └── AuthContext.tsx  # Multi-tenant Auth state & role checking
│   ├── lib/
│   │   ├── bluetoothPrinter.ts # Web Bluetooth ESC/POS 58mm/80mm driver & fallback
│   │   └── currency.ts      # formatRupiah (id-ID) & date formatting
│   ├── pages/
│   │   ├── Kasir.tsx        # Menu grid, search, cart doket, Simpan & Simpan/Bayar
│   │   ├── PaymentModal.tsx # Checkout modal, cash keypad, change calc, QRIS, Transfer
│   │   ├── ReceiptModal.tsx # Struk kertas, Web Bluetooth ESC/POS print, PDF print
│   │   ├── Orders.tsx       # Tab Aktif & Riwayat, Void & Refund dengan PIN Supervisor
│   │   ├── MenuManagement.tsx # Tambah/edit menu, harga, status, icon emoji
│   │   ├── Settings.tsx     # Profil kafe, pajak PB1, format struk, bluetooth, PIN
│   │   ├── Lainnya.tsx      # Hub navigasi & roadmap fase
│   │   ├── StokPlaceholder.tsx   # Preview Fase 2
│   │   └── RekapPlaceholder.tsx  # Preview Fase 3
│   ├── types/
│   │   └── index.ts         # TypeScript models untuk semua 18 sheet tenant & master
│   ├── App.tsx              # Router & layout entry point
│   ├── index.css            # Tailwind CSS & Neo-Brutalist tokens
│   └── main.tsx
├── vercel.json              # Vercel SPA rewrite ke index.html
└── package.json
```

---

## 🔒 Hak Akses (Role-Based Access)

| Fitur / Halaman | Owner | Admin | Staff Kasir |
| :--- | :---: | :---: | :---: |
| Kasir POS & Transaksi | ✅ | ✅ | ✅ |
| Simpan & Simpan/Bayar | ✅ | ✅ | ✅ |
| Cetak Struk Bluetooth & Dapur | ✅ | ✅ | ✅ |
| Otorisasi Void / Refund | ✅ (Tahu PIN) | ✅ (Jika tahu PIN) | 🔒 Perlu PIN Supervisor |
| Kelola Menu (Tambah/Edit) | ✅ | ✅ | ❌ |
| Pengaturan Profil & Pajak | ✅ | ✅ | ❌ |
| Ubah PIN Supervisor | ✅ (Perlu Password) | ❌ | ❌ |
| Laporan Keuangan (Fase 3) | ✅ | ✅ | ❌ |
| Kelola Staff (Fase 4) | ✅ | ✅ | ❌ |

---

## 🛠️ Status Fase Pengerjaan

- [x] **Fase 1 (Selesai)**:
  - App Shell + Komponen Design System Neo-Brutalist Kinetic POS
  - Multi-tenant auth & Role switching demo di Mock Mode
  - Halaman Kasir (Menu grid, pencarian, filter kategori, doket pesanan, Dine In / Take Away, meja)
  - Alur Simpan (tiket dapur) & Simpan & Bayar (checkout tunai/qris/transfer)
  - Cetak struk printer Bluetooth thermal (Web Bluetooth + ESC/POS 58mm/80mm) & Fallback PDF/Sistem
  - Daftar Pesanan (Tab Aktif & Riwayat, rincian pesanan)
  - Otorisasi Void & Refund dengan verifikasi PIN Supervisor + input alasan + pengembalian stok
  - Kelola Menu (tambah, edit, emoji picker, harga, status ketersediaan)
  - Pengaturan Usaha (profil kafe, pajak persen + aktif/nonaktif, ukuran kertas, ubah PIN dengan password)
  - File teks backend Google Apps Script lengkap di `/apps-script/`
  - Konfigurasi `vercel.json` dan `manifest.json` PWA
- [x] **Fase 2 (Selesai)**:
  - Manajemen **Stok Bahan** terpisah (nama, kategori bahan, satuan `gram`/`ml`/`pcs`, stok saat ini, batas minimum).
  - Mutasi stok: Restock (masuk) & Opname (penyesuaian/kurang) manual dengan pencatatan log.
  - Formula **Resep Komposisi** per menu (takaran bahan per 1 porsi menu).
  - Perhitungan **Stok Menu Otomatis** dari sisa stok bahan via komposisi (bahan bersama dihitung independen tanpa alokasi ganda).
  - Penurunan stok bahan otomatis saat pesanan disimpan di Kasir / QR Customer, dan pengembalian stok saat Void / Refund.
  - Audit Trail mutasi inventaris (`StokLog` lengkap dengan perubahan, sisa, waktu, dan nama petugas).
  - Peringatan visual: sticker coral "STOK MENIPIS" saat $\le$ batas minimum, dan sticker merah "STOK -2" saat stok negatif (tidak pernah memblokir pemesanan kasir).
  - Halaman publik **QR Customer Self-Order** (`/order?t=<tenant_code>&meja=<n>`):
    - Tanpa login, prefilled nomor meja, input nama pemesan, keranjang mandiri.
    - Rate-limiting spam 25 detik per pelanggan.
    - Pesanan otomatis masuk ke antrean kasir bertag **"Dari QR - Meja X"** dengan status `BELUM DIBAYAR`.
  - Generator & Cetak **QR Meja** (`/qr-meja`):
    - Menghasilkan QR code offline beresolusi tinggi untuk setiap meja (1 s/d N meja).
    - Desain kartu tenda meja Neo-Brutalist siap cetak (`window.print()`).
    - Tombol salin link & tombol preview instan untuk uji coba di browser.
- [x] **Fase 3 (Selesai)**:
  - **Rekap Penjualan** (dapat diakses oleh semua peran: Owner, Admin, Kasir):
    - Filter periode cepat: Hari Ini (`today`), 7 Hari Terakhir (`7days`), 30 Hari Terakhir (`30days`), Bulan Ini (`month`).
    - Kartu KPI: Total Omzet, Total Transaksi Lunas, Rata-rata Transaksi per Struk (AOV).
    - Ringkasan Void & Retur (nominal dan jumlah transaksi batal).
    - Grafik Batang CSS Neo-Brutalist: Tren Penjualan 7 Hari Terakhir & Jam Sibuk (*Rush Hour* 08:00 - 22:00) dengan penanda peak hour.
    - Peringkat Menu Terlaris (*Best Sellers*) #1 sampai #6 lengkap dengan badge medali dan total omzet.
    - Breakdown Metode Pembayaran: Tunai, QRIS, dan Transfer Bank dengan persentase dan bar kemajuan.
  - **Laporan Keuangan (Laba / Rugi)** (Role-based: Khusus Owner & Admin, terkunci untuk Kasir):
    - Arus Pendapatan: Pendapatan Kotor, Retur / Refund, Pendapatan Bersih.
    - Arus Beban: Total Pengeluaran Operasional.
    - Kartu Hero Laba Bersih (*Net Profit*) & Persentase Profit Margin (warna hijau lime jika surplus, coral jika defisit).
    - Distribusi Pengeluaran per Kategori (Bahan Baku, Gaji, Sewa, Listrik/Air, Operasional, dll.).
    - Buku Catatan Kas Keluar (tabel transaksi pengeluaran, tanggal, kategori, keterangan, petugas).
    - Form modal "+ Catat Pengeluaran" dan "+ Kategori Baru".
    - **Export CSV** kompatibel Microsoft Excel (dengan UTF-8 BOM `\uFEFF`) & **Cetak / PDF** (`window.print()`).
  - File backend Google Apps Script: `/apps-script/Finance.gs` dan pembaruan `Code.gs`.
- [x] **Fase 4 (Selesai)**:
  - **Kelola Staff & Hak Akses** (`/staff`):
    - Manajemen user staff (Owner, Admin, Kasir/Staff) terhubung dengan database tenant.
    - Tambah staff baru (Nama, Email login, Role).
    - Status toggle aktif / nonaktif instan untuk menonaktifkan akun kasir yang tidak bertugas.
    - Proteksi keamanan RBAC (Staff tidak dapat membuka halaman kelola staff, hanya Owner yang dapat menaikkan hak akses menjadi Admin).
    - Hapus staff permanen (khusus Owner) dengan proteksi anti-hapus akun sendiri atau akun Owner.
  - **Jadwal Shift Mingguan & Tugas Masak** (`/jadwal`):
    - Kalender rotasi mingguan (Senin sampai Minggu).
    - Penugasan shift kasir/barista: Shift Pagi (Opening), Shift Middle (Rush Hour), dan Shift Sore / Malam (Closing).
    - Modal tambah penugasan shift per hari dan master kelola jam operasional shift.
    - Modul **Tugas Masak / Prep Dapur**: Instruksi batching (Cold Brew, sirup aren, baking croissant, marinasi pasta) dengan target jam selesai dan PIC staff penanggung jawab.
  - **Checklist Operasional Harian** (`/checklist`):
    - Daftar periksa harian: *Opening (Buka Kafe)*, *Closing (Tutup Kafe)*, dan *Sanitasi & Kebersihan Bar*.
    - Tombol centang kinetik interaktif Neo-Brutalist dengan feedback visual instan.
    - Bar progress dinamis (misal: "8 dari 13 Tugas Selesai (62%)").
    - Stempel audit digital: nama petugas yang menyelesaikan dan jam selesai tercatat otomatis.
    - Fitur tambah butir checklist kustom dan tombol reset checklist per tanggal.
  - File backend Google Apps Script: `/apps-script/StaffAndOps.gs` dan pembaruan `Code.gs`.
- [x] **Fase 5 (Selesai)**:
  - **AI Chatbot Assistant Groq dengan Real Tool Calling** (`/chatbot`):
    - Antarmuka percakapan modern bergaya Neo-Brutalist Kinetic POS dengan gelembung chat kuning/putih, avatar bot `NG! BOT`, dan stempel waktu.
    - Integrasi **Groq Cloud API** (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `mixtral-8x7b-32768`) dengan dukungan *Function / Tool Calling* standar OpenAI.
    - **6 Real-time Function Tools** yang terhubung langsung ke database dan API POS:
      1. `cek_stok_bahan(nama_bahan, hanya_menipis)`: Deteksi stok bahan baku gudang, peringatan menipis, atau stok minus.
      2. `cek_omzet_penjualan(periode)`: Menghitung total omzet, transaksi lunas, AOV, dan distribusi metode bayar (Tunai, QRIS, Transfer).
      3. `cek_menu_terlaris(periode, limit)`: Ranking Best Sellers berdasarkan volume porsi dan omzet.
      4. `cek_stok_menu_porsi(nama_menu)`: Kalkulasi sisa porsi menu yang dapat dibuat berdasarkan formula resep komposisi dan bahan pembatas.
      5. `cek_jadwal_shift(hari)`: Menampilkan staff yang bertugas shift kasir/barista dan instruksi tugas masak dapur.
      6. `cek_checklist_operasional(kategori)`: Audit real-time status checklist buka/tutup resto beserta nama petugas yang mencentang.
    - **Visual Tool Cards**: Tampilan transparan yang memvisualisasikan eksekusi tool di dalam chat stream, lengkap dengan ringkasan status dan tombol ekspansi data JSON.
    - **Smart Local AI Engine (Zero-Config Fallback)**: Berjalan 100% mulus tanpa perlu memasukkan API Key di awal menggunakan pengenal niat (*intent parser*) lokal yang memanggil tool yang sama.
    - **Pengaturan API & Model**: Modal konfigurasi untuk memasukkan Groq API Key pribadi (`gsk_...`), pemilihan model, dan uji koneksi satu klik.
    - **Perekam Suara (Speech-to-Text)**: Tombol mikrofon Web Speech API untuk berbicara langsung dengan asisten kasir.
    - **Akses Cepat 1-Klik**: Tombol kuning `AI Bot` di header navigasi atas untuk membuka asisten dari halaman mana pun.
