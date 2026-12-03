<div align="center">
  <img src="docs/preview/logo.webp" width="110" alt="Logo NGASIRAN" />
  <h1>NGASIRAN</h1>
  <p><strong>Usaha kuliner lebih rapi, kasir lebih cepat.</strong></p>
  <p>Point of Sale & Business Management untuk warung kopi, kafe, dan restoran.</p>
  <a href="https://ngasiran.my.id"><img src="https://img.shields.io/badge/LIVE_WEBSITE-FFEA00?style=for-the-badge&logo=googlechrome&logoColor=black" alt="Live website" /></a>
  <a href="https://ngasiran.my.id/?demo=true"><img src="https://img.shields.io/badge/TRY_DEMO-2458D3?style=for-the-badge&logoColor=white" alt="Try demo" /></a>
  <br/><br/>
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=white" alt="React_19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-0891B2?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind_CSS_4" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Google_Apps_Script-4285F4?style=flat-square&logo=google&logoColor=white" alt="Google_Apps_Script" />
</div>

<br/>

[![Preview kasir NGASIRAN](docs/preview/cashier.webp)](https://ngasiran.my.id)

<p align="center"><em>Satu meja kasir untuk mengelola operasional usaha kuliner.</em></p>

---

## Tentang NGASIRAN

NGASIRAN adalah aplikasi POS berbasis web dengan dukungan multi-tenant, pengelolaan transaksi, inventaris, resep, laporan keuangan, dan operasional tim. Tersedia mode demo tanpa backend untuk eksplorasi fitur.

## Fitur unggulan

| Modul | Kemampuan |
| --- | --- |
| Point of Sale | Dine-in, take-away, pencarian produk, pajak, pembayaran dan cetak struk |
| Pesanan | Pesanan aktif, riwayat, filter tanggal, void dan refund |
| Inventaris | Stok bahan, nota pembelian, mutasi dan satuan |
| Menu & resep | Komposisi bahan, stok menu otomatis dan HPP per porsi |
| Analitik | Rekap penjualan, pengeluaran dan laba/rugi |
| QR ordering | QR meja dan pemesanan mandiri pelanggan |
| Operasional | Staff, shift, tugas masak dan checklist harian |
| Asisten | Pertanyaan terkait stok, penjualan dan aktivitas tim |
| Menu unggulan | Simulasi PROMETHEE II, preset dan skenario tersimpan di browser, serta ekspor Excel |

## Application preview

| Landing page | Login & demo |
| --- | --- |
| ![Landing page](docs/preview/landing.webp) | ![Login & demo](docs/preview/login.webp) |

| Riwayat pesanan | Stok bahan |
| --- | --- |
| ![Riwayat pesanan](docs/preview/orders.webp) | ![Stok bahan](docs/preview/inventory.webp) |

| Menu & resep | Rekap & laporan |
| --- | --- |
| ![Menu & resep](docs/preview/recipes.webp) | ![Rekap & laporan](docs/preview/analytics.webp) |

| Asisten NGASIRAN | QR customer ordering |
| --- | --- |
| ![Asisten NGASIRAN](docs/preview/assistant.webp) | ![QR customer ordering](docs/preview/customer-order.webp) |

## Arsitektur

```mermaid
flowchart LR
    U["Kasir / Pelanggan"] --> F["React + TypeScript"]
    F --> A["Google Apps Script"]
    A --> S[("Google Sheets")]
    F --> M["LocalStorage - Mock Mode"]
    F --> P["Printer BLE ESC/POS"]

    style U fill:#FFEA00,stroke:#111,color:#111
    style F fill:#2458D3,stroke:#111,color:#fff
    style A fill:#FFEA00,stroke:#111,color:#111
    style S fill:#22C55E,stroke:#111,color:#111
    style M fill:#FFF8E1,stroke:#111,color:#111
    style P fill:#FFF8E1,stroke:#111,color:#111
```

## Jalankan lokal

```bash
git clone https://github.com/mencrangg/NGASIRAN.git
cd NGASIRAN
npm install
npm run dev
```

Aplikasi tersedia di `http://localhost:3000`.

```bash
npm run lint
npm run build
npm run preview
```

## Mode demo

Tanpa konfigurasi environment, aplikasi otomatis memakai mock mode dan menyimpan data di LocalStorage browser.

- Aktifkan dengan `?demo=true` atau `?mock=true`.
- Kembali ke backend live dengan `?live=true`.
- Bersihkan LocalStorage untuk mereset data demo.

## Backend Google Apps Script

1. Buat project Google Apps Script baru.
2. Salin seluruh file dari [`apps-script/`](./apps-script/).
3. Jalankan `initialSetupMaster` dari `Setup.gs` sekali untuk membuat database master.
4. Deploy sebagai **Web app**, dengan **Execute as: Me** dan **Who has access: Anyone**.
5. Buat `.env.local` di root project:

```env
VITE_API_URL="https://script.google.com/macros/s/WEB_APP_ID/exec"
VITE_USE_MOCK="false"
```

6. Jalankan ulang frontend.

Setelah mengubah file `.gs`, deploy **New version** melalui **Deploy → Manage deployments → Edit → New version → Deploy**. Frontend dan backend harus sama-sama diperbarui sebelum fitur backend baru digunakan.

## Struktur project

```text
apps-script/     Backend Google Apps Script
src/api/         Klien API dan mock database
src/components/  Komponen UI
src/context/     Autentikasi dan notifikasi pesanan
src/pages/       Halaman aplikasi
src/types/       Model TypeScript
docs/preview/    Screenshot aplikasi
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

## Catatan teknis & keamanan

- Jangan commit `.env.local`, token, atau API key. Jangan simpan rahasia dalam variabel `VITE_`.
- Web Bluetooth memerlukan browser Chromium yang mendukung dan mengaktifkan Web Bluetooth. Gunakan cetak browser sebagai fallback.
- Google Sheets sesuai untuk penggunaan kecil hingga menengah. Pertimbangkan database terkelola saat volume transaksi dan concurrency bertambah.

---

<div align="center">
  <strong>NGASIRAN</strong><br/>
  <a href="https://ngasiran.my.id">ngasiran.my.id</a>
</div>
