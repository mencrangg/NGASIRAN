/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN Data Models & Types
 */

export type UserRole = 'owner' | 'admin' | 'staff';

export interface User {
  id: string;
  tenant_id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  password?: string;
}

export interface Tenant {
  id: string;
  code: string; // Public QR code e.g. "TEN-CAFE01"
  name: string;
  owner_email: string;
  spreadsheet_id: string;
  created_at: string;
}

export interface Session {
  token: string;
  user_id: string;
  tenant_id: string;
  role: UserRole;
  expires_at: string;
}

export interface KategoriMenu {
  id: string;
  nama: string;
  urutan: number;
}

export interface MenuItem {
  id: string;
  kategori_id: string;
  kategori_nama?: string;
  nama: string;
  harga: number;
  deskripsi?: string;
  gambar?: string; // Emoji e.g. "☕" or URL
  tersedia: boolean;
  stok?: number; // Calculated or manual
}

export type OrderType = 'dine_in' | 'take_away';
export type OrderStatus = 'belum_dibayar' | 'selesai' | 'dibatalkan'; // 'belum_dibayar' (saved), 'selesai' (paid), 'dibatalkan' (void/refunded)

export interface OrderItem {
  id: string;
  order_id: string;
  menu_id: string;
  menu_nama: string;
  harga: number;
  qty: number;
  subtotal: number;
  catatan?: string;
}

export type PaymentMethod = 'tunai' | 'qris' | 'transfer';

export interface Pembayaran {
  id: string;
  order_id: string;
  metode: PaymentMethod;
  subtotal: number;
  pajak_persen: number;
  pajak_nominal: number;
  diskon_nominal: number;
  total_bayar: number;
  uang_diterima: number;
  kembalian: number;
  waktu_bayar: string;
  kasir_nama: string;
}

export interface Order {
  id: string;
  nomor_struk: string;
  tipe: OrderType;
  nomor_meja?: string;
  nama_pelanggan?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  pajak_nominal: number;
  diskon_nominal: number;
  total: number;
  waktu_pesan: string;
  kasir_nama: string;
  sumber: 'kasir' | 'qr_customer';
  pembayaran?: Pembayaran;
  void_refund?: VoidRefundLog;
}

export interface VoidRefundLog {
  id: string;
  order_id: string;
  tipe: 'void' | 'refund';
  alasan: string;
  nominal: number;
  petugas_nama: string;
  waktu: string;
}

export interface Pengaturan {
  nama_usaha: string;
  alamat: string;
  telepon: string;
  pajak_persen: number;
  pajak_aktif: boolean;
  header_struk: string;
  footer_struk: string;
  ukuran_kertas: '58mm' | '80mm';
  ukuran_font_nama?: 'kecil' | 'sedang' | 'besar';
  ukuran_font_isi?: 'kecil' | 'sedang' | 'besar';
  pin_configured: boolean;
  jumlah_meja?: number;
}

// Future phases data models defined so no refactoring needed
export interface Bahan {
  id: string;
  kategori_id: string;
  kategori_nama?: string;
  nama: string;
  satuan: string;
  stok_saat_ini: number;
  batas_minimum: number;
  /** Harga beli per kemasan (Rp) */
  harga_beli?: number;
  /** Isi kemasan dalam satuan (gram/ml/pcs) */
  isi_kemasan?: number;
  /** Harga rata-rata tertimbang per satuan setelah pembelian terakhir */
  harga_rata_rata?: number;
}

export interface KategoriBahan {
  id: string;
  nama: string;
}

export interface StokOperasional {
  id: string;
  kategori_id: string;
  kategori_nama?: string;
  nama: string;
  satuan: string;
  stok_saat_ini: number;
  batas_minimum: number;
}

export interface KategoriOperasional {
  id: string;
  nama: string;
}

export interface Komposisi {
  id: string;
  menu_id: string;
  bahan_id: string;
  bahan_nama?: string;
  jumlah: number;
  satuan: string;
}

export interface Pengeluaran {
  id: string;
  kategori_id: string;
  kategori_nama?: string;
  keterangan: string;
  nominal: number;
  tanggal: string;
  petugas_nama: string;
}

export interface KategoriPengeluaran {
  id: string;
  nama: string;
}

export interface BestSellerItem {
  menu_id: string;
  menu_nama: string;
  gambar?: string;
  total_qty: number;
  total_revenue: number;
}

export interface PaymentBreakdown {
  metode: 'tunai' | 'qris' | 'transfer';
  label: string;
  count: number;
  total_nominal: number;
  percentage: number;
}

export interface HourlySales {
  hour: number;
  label: string; // e.g. "09:00"
  order_count: number;
  total_omzet: number;
}

export interface DailySalesTrend {
  date: string; // YYYY-MM-DD
  dayLabel: string; // Sen, Sel, etc.
  total_omzet: number;
  order_count: number;
}

export interface RekapPenjualanData {
  periode: string;
  total_omzet: number;
  total_transaksi: number;
  rata_rata_transaksi: number;
  best_sellers: BestSellerItem[];
  metode_pembayaran: PaymentBreakdown[];
  void_count: number;
  void_nominal: number;
  refund_count: number;
  refund_nominal: number;
  hourly_distribution: HourlySales[];
  daily_trends: DailySalesTrend[];
}

export interface LaporanKeuanganData {
  periode: string;
  pendapatan_kotor: number;
  total_refund: number;
  pendapatan_bersih: number;
  total_pengeluaran: number;
  laba_bersih: number;
  profit_margin_persen: number;
  pengeluaran_list: Pengeluaran[];
  pengeluaran_per_kategori: { kategori_nama: string; total: number; percentage: number }[];
}

export interface Shift {
  id: string;
  nama: string;
  jam_mulai: string;
  jam_selesai: string;
}

export interface JadwalMinggu {
  id: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu';
  /** ISO date, enables one-off assignments in the displayed calendar week. */
  tanggal?: string;
  shift_id: string;
  shift_nama?: string;
  user_id: string;
  user_name: string;
}

export interface TugasMasak {
  id: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu';
  /** ISO date, enables one-off tasks in the displayed calendar week. */
  tanggal?: string;
  user_id: string;
  user_name?: string;
  catatan: string;
  /** Display-only operational target label; never used for attendance tracking. */
  waktu_target?: string;
}

export interface ChecklistKategori {
  id: string;
  nama: string;
}

export interface ChecklistTugas {
  id: string;
  kategori_id: string;
  judul: string;
}

export interface ChecklistLog {
  id: string;
  tugas_id: string;
  tanggal: string;
  selesai: boolean;
  petugas_nama: string;
  waktu_selesai: string;
}

export interface StokLog {
  id: string;
  bahan_id: string;
  sumber?: 'bahan' | 'operasional';
  bahan_nama?: string;
  perubahan: number;
  stok_akhir: number;
  tipe: 'masuk' | 'keluar_order' | 'penyesuaian' | 'void_refund';
  keterangan: string;
  waktu: string;
  petugas_nama?: string;
  nomor_nota?: string;
  supplier?: string;
  harga_total?: number;
  harga_per_satuan?: number;
  referensi?: string;
}

// API Communication contracts
export interface ApiResponse<T = any> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface ApiRequest<T = any> {
  action: string;
  token?: string;
  payload?: T;
}

// Cart Item in Cashier View
export interface CartItem {
  menu: MenuItem;
  qty: number;
  catatan: string;
}
