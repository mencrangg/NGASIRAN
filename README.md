# NGASIRAN

Aplikasi POS multi-tenant untuk kafe dan restoran kecil. Dibangun dengan React, TypeScript, Tailwind CSS, Google Apps Script, dan Google Sheets.

## Fitur

- Kasir: pencarian produk, kategori, dine-in/take-away, catatan item, pajak, pembayaran, cetak struk.
- Pesanan: daftar aktif dan riwayat, filter tanggal, buka ulang pesanan belum dibayar, void, refund.
- Stok bahan: bahan, satuan, kategori, nota pembelian, harga beli, isi kemasan, stok masuk/keluar, HPP resep.
- Menu & resep: kategori, harga, status, komposisi bahan, HPP per porsi.
- Operasional: staff, jadwal shift, tugas masak, checklist harian.
- Rekap: penjualan, pengeluaran, laporan laba/rugi.
- QR meja dan QR customer order.
- Mock mode berbasis LocalStorage untuk demo tanpa backend.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS 4
- Google Apps Script + Google Sheets
- Web Bluetooth ESC/POS untuk printer thermal yang mendukung BLE

## Jalankan Lokal

```bash
npm install
npm run dev
```

Aplikasi tersedia di `http://localhost:3000`.

Perintah lain:

```bash
npm run lint
npm run build
npm run preview
```

## Mode Demo

Tanpa konfigurasi environment, aplikasi otomatis memakai mock mode dan menyimpan data di LocalStorage browser.

- Aktifkan: tambah `?demo=true` atau `?mock=true` pada URL.
- Kembali ke backend live: tambah `?live=true`.
- Bersihkan LocalStorage browser untuk mereset data demo.

## Backend Google Apps Script

1. Buat project Google Apps Script baru.
2. Salin seluruh file dari [`apps-script/`](./apps-script/) ke project tersebut.
3. Jalankan `initialSetupMaster` dari `Setup.gs` sekali untuk membuat database master.
4. Deploy sebagai **Web app**.
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Buat `.env.local` di root project:

```env
VITE_API_URL="https://script.google.com/macros/s/WEB_APP_ID/exec"
VITE_USE_MOCK="false"
```

6. Jalankan ulang frontend.

Setelah mengubah file `.gs`, deploy **New version** melalui **Deploy → Manage deployments → Edit → New version → Deploy**. Kode frontend dan backend harus sama-sama sudah diperbarui sebelum fitur backend baru digunakan.

## Struktur Penting

```text
apps-script/     Backend Google Apps Script
src/api/         Klien API dan mock database
src/components/  Komponen UI
src/context/     Autentikasi dan notifikasi pesanan
src/pages/       Halaman aplikasi
src/types/       Model TypeScript
```

## Rute

| Rute | Fungsi |
| --- | --- |
| `/` | Kasir |
| `/orders` | Pesanan aktif dan riwayat |
| `/stok` | Stok bahan dan nota pembelian |
| `/menu` | Menu, kategori, dan resep |
| `/rekap` | Rekap penjualan dan keuangan |
| `/staff` | Manajemen staff |
| `/jadwal` | Jadwal shift dan tugas masak |
| `/checklist` | Checklist operasional |
| `/qr-meja` | Generator QR meja |
| `/order` | Halaman order pelanggan dari QR |
| `/settings` | Pengaturan usaha |

## Catatan

- Jangan commit `.env.local`, token, atau API key.
- Web Bluetooth hanya tersedia pada browser berbasis Chromium yang mengaktifkan Web Bluetooth. Gunakan cetak browser sebagai fallback.
- Google Sheets sesuai untuk penggunaan kecil hingga menengah. Gunakan database terkelola saat volume transaksi dan concurrency bertambah.
