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
   - `Chatbot.gs`

> **Konfigurasi AI Chatbot (Groq)**: Buka **Project Settings** (ikon gerigi) > **Script Properties**, lalu tambahkan properti:
> - `GROQ_API_KEY`: Kunci API Groq Anda (`gsk_...`)
> - `GROQ_MODEL`: *(Opsional)* Default: `openai/gpt-oss-120b` (atau model Groq lainnya seperti `llama-3.3-70b-versatile`). Kunci API 100% aman tersimpan di server dan tidak pernah terekspos ke browser pengguna.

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

> **Catatan Penting - Vercel**: Jika deploy ke Vercel, set environment variables di **Vercel Dashboard → Settings → Environment Variables**, bukan hanya di file `.env` lokal (file `.env` tidak ikut di-push ke GitHub).

> **Setelah update file `.gs`**: Selalu buat **New Version** di GAS (Deploy → Manage deployments → Edit → New version → Deploy) agar perubahan backend aktif.

---

## 🎭 Demo Mode (Mock Mode)

NGASIRAN hadir dengan **Mock Mode** penuh — semua data tersimpan di LocalStorage browser tanpa butuh koneksi ke Google Sheets sama sekali. Cocok untuk promosi, demo ke klien, atau testing offline.

### Cara Mengaktifkan Demo Mode

**Opsi A — URL Parameter (Rekomendasikan untuk promosi):**
```
https://your-app.vercel.app/?demo=true
```
Bagikan link ini ke calon pengguna → aplikasi otomatis masuk Mock Mode dengan akun demo siap pakai.

**Opsi B — Tombol di Halaman Login:**
Di halaman Login, klik tombol **"🎭 Coba Demo Instan (Mock Mode)"** di bawah form login.

**Kembali ke Mode Live:**
- Tambahkan `?live=true` ke URL, **atau**
- Klik tombol **"← Kembali ke Live"** di halaman Login (muncul saat dalam Mock Mode)

### Akun Demo Bawaan (Mock Mode)
| Role | Email | PIN / Password |
|:---|:---|:---|
| Owner | `owner@demo.com` | PIN: `1234` |
| Admin | `admin@demo.com` | PIN: `1234` |
| Staff Kasir | `kasir@demo.com` | PIN: `1234` |

> **Mock Mode 100% Offline** — tidak ada request ke GAS, tidak ada data yang dikirim ke server. Data demo sepenuhnya di-reset jika cache browser dibersihkan.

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
  - L1: 2px border, shadow 3px 3px 0 `#111111` (kartu, input)
  - L2: 2.5px border, shadow 4px 4px 0 `#111111` (tombol utama, popover)
  - L3: 3px border, shadow 6px 6px 0 `#111111` (modal, doket cart, keypad)
- **Kinetic Press**: Setiap tombol dan kartu memiliki interaksi tactile: `translate(2px, 2px)` dengan shadow mengecil saat ditekan.

---

## 📁 Struktur Folder

```
/
├── apps-script/             # Kode Google Apps Script (Code.gs, Setup.gs, Auth.gs, Chatbot.gs, ...)
├── public/
│   └── manifest.json        # PWA Web App Manifest
├── src/
│   ├── api/
│   │   ├── client.ts        # Unified API Client — deteksi mock mode (URL param, localStorage, env)
│   │   └── mock.ts          # LocalStorage mock database & logic (Demo Mode lengkap)
│   ├── components/
│   │   ├── common/          # Button, Card, Chip, Badge, Input, Keypad, Stepper, Docket, Modal, PinPadModal
│   │   │   └── CategoryScroll.tsx  # Horizontal scroll dengan mouse drag, wheel, & arrow button (PC)
│   │   └── layout/          # Header, BottomNav, AppLayout
│   ├── context/
│   │   ├── AuthContext.tsx  # Multi-tenant Auth state & role checking
│   │   └── OrderNotificationContext.tsx # Polling pesanan baru, nada dering lonceng kasir & alert banner
│   ├── lib/
│   │   ├── notificationSound.ts # Web Audio API service bell chime & Web Notification API driver
│   │   ├── bluetoothPrinter.ts # Web Bluetooth ESC/POS 58mm/80mm driver & fallback
│   │   └── currency.ts      # formatRupiah (id-ID) & date formatting
│   ├── pages/
│   │   ├── Kasir.tsx        # Menu grid, search, cart doket, Simpan & Simpan/Bayar
│   │   ├── PaymentModal.tsx # Checkout modal, cash keypad, change calc, QRIS, Transfer
│   │   ├── ReceiptModal.tsx # Struk kertas, Web Bluetooth ESC/POS print, PDF print
│   │   ├── Orders.tsx       # Tab Aktif & Riwayat, Void & Refund dengan PIN Supervisor
│   │   ├── MenuManagement.tsx # Tambah/edit menu, harga, status, icon emoji, & tambah kategori baru
│   │   ├── StaffManagement.tsx # Kelola staff: tambah (nama, email, role, password), toggle aktif, hapus
│   │   ├── JadwalShift.tsx  # Jadwal rotasi mingguan, master jam kerja shift, & tugas masak prep dapur
│   │   ├── ChecklistOperasional.tsx # Checklist harian buka/tutup resto & tambah kategori checklist
│   │   ├── Settings.tsx     # Profil kafe, pajak PB1, format struk, bluetooth, bel suara, PIN
│   │   ├── Lainnya.tsx      # Hub navigasi & profil outlet
│   │   └── ...              # Stok, Rekap, Laporan, QrCustomer, QrMeja, Chatbot
│   ├── types/
│   │   └── index.ts         # TypeScript models untuk semua sheet tenant & master
│   ├── App.tsx              # Router, layout entry point, & notification provider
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
  - **Notifikasi Pesanan Masuk Real-Time ke Perangkat Kasir**:
    - **Nada Lonceng Kasir (Web Audio API)**: Suara bel layanan (*service chime ding*) yang disintesis native tanpa perlu file MP3 eksternal.
    - **Notifikasi Sistem / Browser (Web Notification API)**: Pop-up notifikasi native di layar HP, tablet, atau PC kasir saat pesanan masuk, lengkap dengan nama pemesan, nomor meja, dan nominal.
    - **Getar Haptic (Vibration API)**: HP atau tablet kasir bergetar otomatis saat menerima pesanan baru.
    - **Banner Alert Kinetik Melayang**: Banner kuning Neo-Brutalist di bagian atas layar POS dengan tombol cepat *[Buka Pesanan]* menuju tab Orders.
    - **Auto-Sync & Background Polling**: Pengecekan otomatis setiap 7 detik dan sinkronisasi instan antar-tab browser.
  - **Scroll Kategori Responsif** (`CategoryScroll`):
    - Chip kategori menu & checklist dapat digeser horizontal di semua perangkat.
    - PC/Desktop: drag dengan mouse, scroll dengan mouse wheel, dan tombol panah kiri/kanan.
    - Mobile: swipe touch gesture native.
  - **Manajemen Kategori & Master Terintegrasi**:
    - Tambah Kategori Menu baru langsung dari modal tambah menu.
    - Tambah Kategori Bahan Baku baru langsung dari halaman stok inventaris.
    - Master Jam Kerja Shift: atur jam operasional shift kustom (Pagi, Middle, Malam, dll.) dan hapus shift nonaktif.
    - Tambah Kategori Checklist baru langsung dari modal operasional.
  - **Navigasi & UX Responsif**:
    - Tombol *[Kembali]* konsisten di samping kiri judul pada seluruh sub-halaman *Lainnya*.
    - Bottom navigation bar fixed responsif di mobile/tablet/desktop dengan proteksi area aman (`safe-area-inset-bottom`).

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
  - Backend GAS: `Finance.gs` — JOIN data dari sheet `Orders`, `OrderItems`, dan `Pembayaran` secara otomatis.

- [x] **Fase 4 (Selesai)**:
  - **Kelola Staff & Hak Akses** (`/staff`):
    - Manajemen user staff (Owner, Admin, Kasir/Staff) terhubung dengan database tenant.
    - Tambah staff baru dengan **Nama, Email login, Role, dan Password** (field password dengan toggle show/hide).
    - Status toggle aktif / nonaktif instan untuk menonaktifkan akun kasir yang tidak bertugas.
    - Proteksi keamanan RBAC (Staff tidak dapat membuka halaman kelola staff, hanya Owner yang dapat menaikkan hak akses menjadi Admin).
    - Hapus staff permanen (khusus Owner) dengan proteksi anti-hapus akun sendiri atau akun Owner.
  - **Jadwal Shift Mingguan & Tugas Masak** (`/jadwal`):
    - Tabel kalender mingguan terpadu: nama staff di kolom kiri, lalu Senin–Minggu bertanggal aktual memanjang ke kanan, dengan navigasi minggu sebelumnya/berikutnya.
    - Penugasan shift kasir/barista menggunakan label tampilan (Pagi, Middle, Sore, dll.); tidak ada pencatatan jam hadir atau absensi.
    - Tambah/hapus jadwal langsung dari sel staff dan tanggal di tabel mingguan.
    - **Pengaturan Role Jadwal oleh Owner**: Owner memilih apakah jadwal hanya untuk Staff Kasir, atau untuk Staff Kasir dan Admin. Owner selalu dikecualikan dari daftar jadwal.
    - Modul **Tugas Masak**: Tabel mingguan dengan nama staff di kolom kiri, hari/tanggal di kanan, label target tampilan opsional, dan instruksi batching (Cold Brew, sirup aren, baking croissant, marinasi pasta).
  - **Checklist Operasional Harian** (`/checklist`):
    - Daftar periksa harian: *Opening (Buka Kafe)*, *Closing (Tutup Kafe)*, dan *Sanitasi & Kebersihan Bar*.
    - Tombol centang kinetik interaktif Neo-Brutalist dengan feedback visual instan.
    - Bar progress dinamis (misal: "8 dari 13 Tugas Selesai (62%)").
    - Stempel audit digital: nama petugas yang menyelesaikan dan jam selesai tercatat otomatis.
    - Fitur tambah butir checklist kustom dan tombol reset checklist per tanggal.
  - Backend GAS: `StaffAndOps.gs` — mapping kolom Users sheet yang benar, dukungan update password, dan penggunaan `getTenantSpreadsheet()`.

- [x] **Fase 5 (Selesai)**:
  - **Secure Server-Side AI Chatbot Assistant Groq dengan Real Tool Calling** (`/chatbot`):
    - Antarmuka percakapan modern bergaya Neo-Brutalist Kinetic POS dengan gelembung chat kuning/putih, avatar bot `NG! BOT`, dan stempel waktu.
    - **100% Keamanan Kunci API**: Kunci API Groq disimpan secara aman di backend Google Apps Script (`Script Properties`), tidak pernah disimpan di browser, localStorage, atau state frontend.
    - Integrasi **Groq Cloud API** via backend GAS (`UrlFetchApp`) dengan model default `openai/gpt-oss-120b` (dapat dikustomisasi via `GROQ_MODEL`).
    - **Proteksi Hak Akses (RBAC)**: Data keuangan dan omzet penjualan (`get_rekap_penjualan`) diblokir otomatis untuk peran Staff Kasir, hanya dapat diakses oleh Owner dan Admin.
    - **Read-Only Tool Calling**:
      1. `get_stok_bahan`: Cek sisa stok bahan baku gudang/dapur dan status menipis/habis.
      2. `get_stok_menu`: Cek ketersediaan porsi menu, harga, dan status aktif.
      3. `get_rekap_penjualan`: Cek omzet, transaksi lunas, dan AOV (khusus Owner & Admin).
      4. `get_order_terbaru`: Cek daftar transaksi pesanan terbaru di kasir/meja.
    - **Smart Local Engine (Offline Fallback)**: Berjalan 100% mulus di browser tanpa perlu server eksternal saat offline.
    - **Pilihan Mesin Fleksibel**: Pengguna dapat beralih antara "Asisten AI (Groq)" dan "Asisten Lokal" dalam satu klik via modal Konfigurasi.
    - **Perekam Suara (Speech-to-Text)**: Tombol mikrofon Web Speech API untuk berbicara langsung dengan asisten kasir.
    - **Akses Cepat 1-Klik**: Tombol kuning `AI Bot` di header navigasi atas untuk membuka asisten dari halaman mana pun.

---

## 🏗️ Arsitektur Backend (Google Apps Script)

```
NGASIRAN_MASTER_DATABASE (1 spreadsheet)
├── Tenants    — daftar cafe/restoran yang terdaftar
├── Users      — akun login semua user (semua tenant)
└── Sessions   — token autentikasi aktif

Per-Tenant Spreadsheet (1 spreadsheet per cafe)
├── Orders / OrderItems / Pembayaran
├── Menu / Categories
├── Stock / StokLog / Recipes
├── Expenses / ExpenseCategories
├── Users (Staff) / Shifts / ChecklistTemplates / ChecklistLog
└── VoidRefundLog / Settings
```

> **Helper Functions (`Setup.gs`)**: `getTenantSpreadsheet(idOrSession)` dan `getSheetDataAsObjects(sheet)` digunakan oleh semua modul GAS untuk mengakses spreadsheet tenant dengan aman.

---

## ⚡ Alur "Simpan (Belum Bayar)" → "Bayar Sekarang"

1. Kasir menekan **Simpan (Belum Bayar)** → pesanan tersimpan dengan status `BELUM_DIBAYAR` di sheet `Orders`.
2. Di halaman **Orders** tab Aktif → pilih pesanan → klik **Lanjut Bayar**.
3. Modal pembayaran muncul → kasir pilih metode & masukkan nominal.
4. Klik **Konfirmasi Bayar** → GAS `pay_order` action dipanggil.
5. Status pesanan berubah menjadi `LUNAS` → struk muncul → pesanan pindah ke tab Riwayat.

---

## 🤝 Kontribusi & Lisensi

Proyek ini dikembangkan sebagai showcase aplikasi kasir modern berbasis web. Silakan fork dan modifikasi sesuai kebutuhan usaha Anda.
