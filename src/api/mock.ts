/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN Mock API Backend - localStorage backed in-memory database
 * Phase 1 & 2 Complete Implementation:
 * Multi-tenant Auth, Cashier POS, Orders, Void/Refund, Menu, Settings,
 * Stok Bahan, Resep Komposisi, Computed Stok Menu, StokLog, and Public QR Customer Order.
 */

import {
  Bahan,
  CartItem,
  ChecklistKategori,
  ChecklistLog,
  ChecklistTugas,
  JadwalMinggu,
  KategoriBahan,
  KategoriMenu,
  KategoriOperasional,
  KategoriPengeluaran,
  Komposisi,
  LaporanKeuanganData,
  MenuItem,
  Order,
  Pembayaran,
  Pengaturan,
  Pengeluaran,
  RekapPenjualanData,
  Shift,
  StokLog,
  StokOperasional,
  Tenant,
  TugasMasak,
  User,
  UserRole,
  VoidRefundLog,
} from '../types';

const STORAGE_KEY_PREFIX = 'ngasiran_db_';

// Initial Mock Seed Data
const DEFAULT_TENANT: Tenant = {
  id: 'tenant-demo-01',
  code: 'NGASIR-KOP1',
  name: 'Warung Kopi Gunung',
  owner_email: 'owner@ngasiran.id',
  spreadsheet_id: '1AbCdEfGhIjKlMnOpQrStUvWxYz-demo-sheet',
  created_at: new Date().toISOString(),
};

export const DEMO_USERS: User[] = [
  {
    id: 'user-01',
    tenant_id: 'tenant-demo-01',
    name: 'Imam Al Qordlowi (Owner)',
    email: 'owner@ngasiran.id',
    role: 'owner',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'user-02',
    tenant_id: 'tenant-demo-01',
    name: 'Wahyu Candra Triawan (Admin)',
    email: 'admin@ngasiran.id',
    role: 'admin',
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'user-03',
    tenant_id: 'tenant-demo-01',
    name: 'Imut Rizman (Staff)',
    email: 'staff@ngasiran.id',
    role: 'staff',
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
  },
  {
    id: 'user-04',
    tenant_id: 'tenant-demo-01',
    name: 'Rian Pratama (Barista)',
    email: 'rian.barista@ngasiran.id',
    role: 'staff',
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
  },
];

// Phase 4: Shift Master Seed
const DEFAULT_SHIFTS: Shift[] = [
  { id: 'sh-1', nama: 'Shift Pagi (Opening)', jam_mulai: '07:00', jam_selesai: '15:00' },
  { id: 'sh-2', nama: 'Shift Middle (Rush Hour)', jam_mulai: '11:00', jam_selesai: '19:00' },
  { id: 'sh-3', nama: 'Shift Sore / Malam (Closing)', jam_mulai: '15:00', jam_selesai: '23:00' },
];

// Phase 4: Jadwal Mingguan Seed
const DEFAULT_JADWAL_MINGGU: JadwalMinggu[] = [
  { id: 'jdw-1', hari: 'Senin', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-2', hari: 'Senin', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-02', user_name: 'Siti Rahma' },
  { id: 'jdw-3', hari: 'Selasa', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-4', hari: 'Selasa', shift_id: 'sh-2', shift_nama: 'Shift Middle (Rush Hour)', user_id: 'user-04', user_name: 'Rian Pratama' },
  { id: 'jdw-5', hari: 'Selasa', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-02', user_name: 'Siti Rahma' },
  { id: 'jdw-6', hari: 'Rabu', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-02', user_name: 'Siti Rahma' },
  { id: 'jdw-7', hari: 'Rabu', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-8', hari: 'Kamis', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-9', hari: 'Kamis', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-04', user_name: 'Rian Pratama' },
  { id: 'jdw-10', hari: 'Jumat', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-04', user_name: 'Rian Pratama' },
  { id: 'jdw-11', hari: 'Jumat', shift_id: 'sh-2', shift_nama: 'Shift Middle (Rush Hour)', user_id: 'user-02', user_name: 'Siti Rahma' },
  { id: 'jdw-12', hari: 'Jumat', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-13', hari: 'Sabtu', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-14', hari: 'Sabtu', shift_id: 'sh-2', shift_nama: 'Shift Middle (Rush Hour)', user_id: 'user-02', user_name: 'Siti Rahma' },
  { id: 'jdw-15', hari: 'Sabtu', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-04', user_name: 'Rian Pratama' },
  { id: 'jdw-16', hari: 'Minggu', shift_id: 'sh-1', shift_nama: 'Shift Pagi (Opening)', user_id: 'user-02', user_name: 'Siti Rahma' },
  { id: 'jdw-17', hari: 'Minggu', shift_id: 'sh-2', shift_nama: 'Shift Middle (Rush Hour)', user_id: 'user-03', user_name: 'Dimas Kasir' },
  { id: 'jdw-18', hari: 'Minggu', shift_id: 'sh-3', shift_nama: 'Shift Sore / Malam (Closing)', user_id: 'user-04', user_name: 'Rian Pratama' },
];

// Phase 4: Tugas Masak / Prep Harian Seed
const DEFAULT_TUGAS_MASAK: TugasMasak[] = [
  { id: 'tm-1', hari: 'Senin', user_id: 'user-03', user_name: 'Dimas Kasir', catatan: 'Seduh Cold Brew 10L & Rebus Sirup Gula Aren Organik 5 Botol', waktu_target: '08:00' },
  { id: 'tm-2', hari: 'Selasa', user_id: 'user-04', user_name: 'Rian Pratama', catatan: 'Panggang Croissant Butter Batch 1 (25 pcs) & Iris Daging Smoked Beef', waktu_target: '07:30' },
  { id: 'tm-3', hari: 'Rabu', user_id: 'user-02', user_name: 'Siti Rahma', catatan: 'Restock Saus Butterscotch & Whip Sea Salt Cream', waktu_target: '10:00' },
  { id: 'tm-4', hari: 'Kamis', user_id: 'user-03', user_name: 'Dimas Kasir', catatan: 'Dial-in Kalibrasi Mesin & Tes Profil Biji Kopi Gayo Winey', waktu_target: '07:15' },
  { id: 'tm-5', hari: 'Jumat', user_id: 'user-04', user_name: 'Rian Pratama', catatan: 'Pastry Weekend Batch: 40 Croissant & Brioche Toast', waktu_target: '07:30' },
  { id: 'tm-6', hari: 'Sabtu', user_id: 'user-03', user_name: 'Dimas Kasir', catatan: 'Prep Saus Pasta Aglio Olio (Bawang Putih Cincang & Chili Flakes) 2kg', waktu_target: '09:00' },
  { id: 'tm-7', hari: 'Minggu', user_id: 'user-04', user_name: 'Rian Pratama', catatan: 'Blanching Sayuran Segar & Cek Stok Sirup Buah', waktu_target: '08:30' },
];

// Phase 4: Checklist Kategori Seed
const DEFAULT_CHECKLIST_KATEGORI: ChecklistKategori[] = [
  { id: 'chk-cat-1', nama: 'Opening (Buka Kafe)' },
  { id: 'chk-cat-2', nama: 'Closing (Tutup Kafe)' },
  { id: 'chk-cat-3', nama: 'Sanitasi & Kebersihan Bar' },
];

// Phase 4: Checklist Tugas Seed
const DEFAULT_CHECKLIST_TUGAS: ChecklistTugas[] = [
  // Opening
  { id: 'chk-t-1', kategori_id: 'chk-cat-1', judul: 'Cek kebersihan mesin espresso & cuci portafilter' },
  { id: 'chk-t-2', kategori_id: 'chk-cat-1', judul: 'Kalibrasi grinder (dial-in rasio 1:2 dalam 27-30 detik)' },
  { id: 'chk-t-3', kategori_id: 'chk-cat-1', judul: 'Cek suhu chiller susu & kulkas bahan baku (< 4°C)' },
  { id: 'chk-t-4', kategori_id: 'chk-cat-1', judul: 'Siapkan laci kasir & modal kembalian uang pecahan kecil' },
  { id: 'chk-t-5', kategori_id: 'chk-cat-1', judul: 'Nyalakan lampu kafe, AC (23°C), & koneksi sound speaker' },
  // Closing
  { id: 'chk-t-6', kategori_id: 'chk-cat-2', judul: 'Chemical backflush mesin espresso dengan bubuk cafiza' },
  { id: 'chk-t-7', kategori_id: 'chk-cat-2', judul: 'Rendam & bersihkan steam wand hingga bebas kerak susu' },
  { id: 'chk-t-8', kategori_id: 'chk-cat-2', judul: 'Kosongkan knockbox ampas kopi & buang sampah ke luar' },
  { id: 'chk-t-9', kategori_id: 'chk-cat-2', judul: 'Simpan semua botol susu, saus, & sirup ke chiller tertutup' },
  { id: 'chk-t-10', kategori_id: 'chk-cat-2', judul: 'Cetak rekap kasir harian & hitung fisik uang tunai laci' },
  { id: 'chk-t-11', kategori_id: 'chk-cat-2', judul: 'Matikan AC, audio, mesin dispenser, & kunci pintu outlet' },
  // Sanitasi
  { id: 'chk-t-12', kategori_id: 'chk-cat-3', judul: 'Lap & semprot meja dine-in dengan disinfektan food-grade' },
  { id: 'chk-t-13', kategori_id: 'chk-cat-3', judul: 'Cuci & jemur semua lap microfiber bar dan dapur' },
];

// Phase 4: Initial Logs for Today
const todayStr = new Date().toISOString().split('T')[0];
const DEFAULT_CHECKLIST_LOGS: ChecklistLog[] = [
  {
    id: 'chk-log-1',
    tugas_id: 'chk-t-1',
    tanggal: todayStr,
    selesai: true,
    petugas_nama: 'Dimas Kasir',
    waktu_selesai: '07:12',
  },
  {
    id: 'chk-log-2',
    tugas_id: 'chk-t-2',
    tanggal: todayStr,
    selesai: true,
    petugas_nama: 'Dimas Kasir',
    waktu_selesai: '07:25',
  },
  {
    id: 'chk-log-3',
    tugas_id: 'chk-t-3',
    tanggal: todayStr,
    selesai: true,
    petugas_nama: 'Dimas Kasir',
    waktu_selesai: '07:30',
  },
  {
    id: 'chk-log-4',
    tugas_id: 'chk-t-4',
    tanggal: todayStr,
    selesai: true,
    petugas_nama: 'Dimas Kasir',
    waktu_selesai: '07:35',
  },
];

const DEFAULT_PENGATURAN: Pengaturan = {
  nama_usaha: 'Warung Kopi Gunung',
  alamat: 'Jl. Kemang Raya No. 42B, Jakarta Selatan',
  telepon: '0812-3456-7890',
  pajak_persen: 10,
  pajak_aktif: true,
  header_struk: 'Selamat Menikmati Racikan Spesial Kami',
  footer_struk: 'Instagram: @kopicerita.id • WiFi: ceritakopi42',
  ukuran_kertas: '58mm',
  ukuran_font_nama: 'sedang',
  ukuran_font_isi: 'sedang',
  pin_configured: true,
  jumlah_meja: 12,
};

const DEFAULT_CATEGORIES: KategoriMenu[] = [
  { id: 'cat-1', nama: 'Signature Coffee', urutan: 1 },
  { id: 'cat-2', nama: 'Manual Brew', urutan: 2 },
  { id: 'cat-3', nama: 'Non-Coffee', urutan: 3 },
  { id: 'cat-4', nama: 'Camilan & Toast', urutan: 4 },
  { id: 'cat-5', nama: 'Makanan Berat', urutan: 5 },
];

const DEFAULT_KATEGORI_BAHAN: KategoriBahan[] = [
  { id: 'kb-1', nama: 'Kopi & Minuman' },
  { id: 'kb-2', nama: 'Susu & Dairy' },
  { id: 'kb-3', nama: 'Sirup & Pemanis' },
  { id: 'kb-4', nama: 'Bakery & Dapur' },
  { id: 'kb-5', nama: 'Packaging & Cup' },
];

const DEFAULT_KATEGORI_OPERASIONAL: KategoriOperasional[] = [
  { id: 'kop-1', nama: 'Kebersihan' },
  { id: 'kop-2', nama: 'Perlengkapan' },
  { id: 'kop-3', nama: 'Kemasan Non-Resep' },
];

const DEFAULT_STOK_OPERASIONAL: StokOperasional[] = [
  { id: 'op-1', kategori_id: 'kop-1', kategori_nama: 'Kebersihan', nama: 'Tisu Dapur', satuan: 'pack', stok_saat_ini: 8, batas_minimum: 3 },
  { id: 'op-2', kategori_id: 'kop-2', kategori_nama: 'Perlengkapan', nama: 'Baterai Remote AC', satuan: 'pcs', stok_saat_ini: 4, batas_minimum: 2 },
  { id: 'op-3', kategori_id: 'kop-3', kategori_nama: 'Kemasan Non-Resep', nama: 'Kantong Plastik Take Away', satuan: 'pack', stok_saat_ini: 12, batas_minimum: 4 },
];

const DEFAULT_STOK_OPERASIONAL_LOGS: StokLog[] = [
  { id: 'oplog-1', bahan_id: 'op-1', bahan_nama: 'Tisu Dapur', perubahan: 4, stok_akhir: 8, tipe: 'masuk', keterangan: 'Pembelian kebutuhan kebersihan', waktu: new Date(Date.now() - 86400000).toISOString(), petugas_nama: 'Admin', sumber: 'operasional' },
];

const DEFAULT_BAHAN: Bahan[] = [
  {
    id: 'b-1',
    kategori_id: 'kb-1',
    kategori_nama: 'Kopi & Minuman',
    nama: 'Biji Kopi Espresso Blend',
    satuan: 'gram',
    stok_saat_ini: 2500, // ~138 porsi (18g/porsi)
    batas_minimum: 500,
  },
  {
    id: 'b-2',
    kategori_id: 'kb-2',
    kategori_nama: 'Susu & Dairy',
    nama: 'Susu Fresh Milk Creamy',
    satuan: 'ml',
    stok_saat_ini: 4200, // ~35 porsi (120ml/porsi)
    batas_minimum: 1500,
  },
  {
    id: 'b-3',
    kategori_id: 'kb-3',
    kategori_nama: 'Sirup & Pemanis',
    nama: 'Gula Aren Organik Cair',
    satuan: 'ml',
    stok_saat_ini: 2000, // ~80 porsi (25ml/porsi)
    batas_minimum: 500,
  },
  {
    id: 'b-4',
    kategori_id: 'kb-3',
    kategori_nama: 'Sirup & Pemanis',
    nama: 'Saus Butterscotch Karamel',
    satuan: 'ml',
    stok_saat_ini: 450, // ~18 porsi (25ml/porsi)
    batas_minimum: 200,
  },
  {
    id: 'b-5',
    kategori_id: 'kb-1',
    kategori_nama: 'Kopi & Minuman',
    nama: 'Bubuk Uji Matcha Ceremonial',
    satuan: 'gram',
    stok_saat_ini: 300, // ~25 porsi (12g/porsi)
    batas_minimum: 100,
  },
  {
    id: 'b-6',
    kategori_id: 'kb-2',
    kategori_nama: 'Susu & Dairy',
    nama: 'Susu Oat Milk Barista',
    satuan: 'ml',
    stok_saat_ini: 3600, // ~24 porsi (150ml/porsi)
    batas_minimum: 1000,
  },
  {
    id: 'b-7',
    kategori_id: 'kb-4',
    kategori_nama: 'Bakery & Dapur',
    nama: 'Adonan Croissant Butter',
    satuan: 'pcs',
    stok_saat_ini: 6, // Low stock sticker! (batas 10)
    batas_minimum: 10,
  },
  {
    id: 'b-8',
    kategori_id: 'kb-4',
    kategori_nama: 'Bakery & Dapur',
    nama: 'Selai Srikaya Homemade',
    satuan: 'gram',
    stok_saat_ini: 800,
    batas_minimum: 200,
  },
  {
    id: 'b-9',
    kategori_id: 'kb-4',
    kategori_nama: 'Bakery & Dapur',
    nama: 'Roti Brioche Tebal',
    satuan: 'lembar',
    stok_saat_ini: 28, // 14 porsi (2 lbr/porsi)
    batas_minimum: 10,
  },
  {
    id: 'b-10',
    kategori_id: 'kb-4',
    kategori_nama: 'Bakery & Dapur',
    nama: 'Beras Pulen Organik',
    satuan: 'gram',
    stok_saat_ini: 4000,
    batas_minimum: 1000,
  },
  {
    id: 'b-11',
    kategori_id: 'kb-4',
    kategori_nama: 'Bakery & Dapur',
    nama: 'Pasta Spaghetti La Fonte',
    satuan: 'gram',
    stok_saat_ini: 1800, // 15 porsi (120g/porsi)
    batas_minimum: 500,
  },
  {
    id: 'b-12',
    kategori_id: 'kb-4',
    kategori_nama: 'Bakery & Dapur',
    nama: 'Daging Sapi Asap (Smoked Beef)',
    satuan: 'gram',
    stok_saat_ini: -100, // Negative stock warning example (-2 porsi)!
    batas_minimum: 300,
  },
  {
    id: 'b-13',
    kategori_id: 'kb-5',
    kategori_nama: 'Packaging & Cup',
    nama: 'Cup Plastik 16oz + Lid',
    satuan: 'pcs',
    stok_saat_ini: 150,
    batas_minimum: 50,
  },
];

const DEFAULT_KOMPOSISI: Komposisi[] = [
  // Es Kopi Susu Gula Aren (menu-1)
  { id: 'c-1-1', menu_id: 'menu-1', bahan_id: 'b-1', bahan_nama: 'Biji Kopi Espresso Blend', jumlah: 18, satuan: 'gram' },
  { id: 'c-1-2', menu_id: 'menu-1', bahan_id: 'b-2', bahan_nama: 'Susu Fresh Milk Creamy', jumlah: 120, satuan: 'ml' },
  { id: 'c-1-3', menu_id: 'menu-1', bahan_id: 'b-3', bahan_nama: 'Gula Aren Organik Cair', jumlah: 25, satuan: 'ml' },
  { id: 'c-1-4', menu_id: 'menu-1', bahan_id: 'b-13', bahan_nama: 'Cup Plastik 16oz + Lid', jumlah: 1, satuan: 'pcs' },

  // Butterscotch Latte (menu-2)
  { id: 'c-2-1', menu_id: 'menu-2', bahan_id: 'b-1', bahan_nama: 'Biji Kopi Espresso Blend', jumlah: 18, satuan: 'gram' },
  { id: 'c-2-2', menu_id: 'menu-2', bahan_id: 'b-2', bahan_nama: 'Susu Fresh Milk Creamy', jumlah: 140, satuan: 'ml' },
  { id: 'c-2-3', menu_id: 'menu-2', bahan_id: 'b-4', bahan_nama: 'Saus Butterscotch Karamel', jumlah: 25, satuan: 'ml' },
  { id: 'c-2-4', menu_id: 'menu-2', bahan_id: 'b-13', bahan_nama: 'Cup Plastik 16oz + Lid', jumlah: 1, satuan: 'pcs' },

  // Matcha Oat Latte (menu-6)
  { id: 'c-6-1', menu_id: 'menu-6', bahan_id: 'b-5', bahan_nama: 'Bubuk Uji Matcha Ceremonial', jumlah: 12, satuan: 'gram' },
  { id: 'c-6-2', menu_id: 'menu-6', bahan_id: 'b-6', bahan_nama: 'Susu Oat Milk Barista', jumlah: 150, satuan: 'ml' },
  { id: 'c-6-3', menu_id: 'menu-6', bahan_id: 'b-13', bahan_nama: 'Cup Plastik 16oz + Lid', jumlah: 1, satuan: 'pcs' },

  // Croissant Butter Gurih (menu-8)
  { id: 'c-8-1', menu_id: 'menu-8', bahan_id: 'b-7', bahan_nama: 'Adonan Croissant Butter', jumlah: 1, satuan: 'pcs' },

  // Roti Panggang Srikaya (menu-9)
  { id: 'c-9-1', menu_id: 'menu-9', bahan_id: 'b-9', bahan_nama: 'Roti Brioche Tebal', jumlah: 2, satuan: 'lembar' },
  { id: 'c-9-2', menu_id: 'menu-9', bahan_id: 'b-8', bahan_nama: 'Selai Srikaya Homemade', jumlah: 40, satuan: 'gram' },

  // Spaghetti Aglio Olio Smoked Beef (menu-11)
  { id: 'c-11-1', menu_id: 'menu-11', bahan_id: 'b-11', bahan_nama: 'Pasta Spaghetti La Fonte', jumlah: 120, satuan: 'gram' },
  { id: 'c-11-2', menu_id: 'menu-11', bahan_id: 'b-12', bahan_nama: 'Daging Sapi Asap (Smoked Beef)', jumlah: 50, satuan: 'gram' },
];

const DEFAULT_STOK_LOGS: StokLog[] = [
  {
    id: 'log-1',
    bahan_id: 'b-1',
    bahan_nama: 'Biji Kopi Espresso Blend',
    perubahan: 3000,
    stok_akhir: 3000,
    tipe: 'masuk',
    keterangan: 'Penerimaan supplier Roastery Nusantara',
    waktu: new Date(Date.now() - 86400000 * 2).toISOString(),
    petugas_nama: 'Budi Santoso',
  },
  {
    id: 'log-2',
    bahan_id: 'b-2',
    bahan_nama: 'Susu Fresh Milk Creamy',
    perubahan: 10000,
    stok_akhir: 10000,
    tipe: 'masuk',
    keterangan: 'Penerimaan fresh milk 10 pack',
    waktu: new Date(Date.now() - 86400000).toISOString(),
    petugas_nama: 'Siti Rahma',
  },
  {
    id: 'log-3',
    bahan_id: 'b-7',
    bahan_nama: 'Adonan Croissant Butter',
    perubahan: -4,
    stok_akhir: 6,
    tipe: 'keluar_order',
    keterangan: 'Pesanan Kasir #STR-261108-1001 (4x)',
    waktu: new Date(Date.now() - 3600000 * 3).toISOString(),
    petugas_nama: 'Dimas Kasir',
  },
];

const DEFAULT_MENU_ITEMS: MenuItem[] = [
  {
    id: 'menu-1',
    kategori_id: 'cat-1',
    kategori_nama: 'Signature Coffee',
    nama: 'Es Kopi Susu Gula Aren',
    harga: 22000,
    deskripsi: 'Espresso blend 100% arabika nusantara dengan susu creamy dan gula aren organik',
    gambar: '☕',
    tersedia: true,
  },
  {
    id: 'menu-2',
    kategori_id: 'cat-1',
    kategori_nama: 'Signature Coffee',
    nama: 'Butterscotch Latte',
    harga: 28000,
    deskripsi: 'Latte dengan saus butterscotch gurih karamel dan sea salt foam',
    gambar: '🧈',
    tersedia: true,
  },
  {
    id: 'menu-3',
    kategori_id: 'cat-1',
    kategori_nama: 'Signature Coffee',
    nama: 'Cold Brew Coconut',
    harga: 26000,
    deskripsi: 'Cold brew 16 jam dicampur air kelapa murni segar menyegarkan',
    gambar: '🥥',
    tersedia: true,
    stok: 12,
  },
  {
    id: 'menu-4',
    kategori_id: 'cat-2',
    kategori_nama: 'Manual Brew',
    nama: 'V60 Gayo Winey',
    harga: 32000,
    deskripsi: 'Notes anggur merah, kismis, dan body manis medium',
    gambar: '🧪',
    tersedia: true,
    stok: 15,
  },
  {
    id: 'menu-5',
    kategori_id: 'cat-2',
    kategori_nama: 'Manual Brew',
    nama: 'Japanese Drip Ijen',
    harga: 30000,
    deskripsi: 'Seduhan dingin pour over es batu dengan rasa buah asam segar',
    gambar: '🧊',
    tersedia: true,
    stok: 18,
  },
  {
    id: 'menu-6',
    kategori_id: 'cat-3',
    kategori_nama: 'Non-Coffee',
    nama: 'Matcha Oat Latte',
    harga: 30000,
    deskripsi: 'Uji matcha Jepang ceremonial grade dengan susu gandum creamy',
    gambar: '🍵',
    tersedia: true,
  },
  {
    id: 'menu-7',
    kategori_id: 'cat-3',
    kategori_nama: 'Non-Coffee',
    nama: 'Earl Grey Artisan Tea',
    harga: 22000,
    deskripsi: 'Teh hitam bergamot aromatik dengan lemon slice segar',
    gambar: '🫖',
    tersedia: true,
    stok: 40,
  },
  {
    id: 'menu-8',
    kategori_id: 'cat-4',
    kategori_nama: 'Camilan & Toast',
    nama: 'Croissant Butter Gurih',
    harga: 24000,
    deskripsi: 'Flaky pastry dengan mentega Prancis bakar wangi',
    gambar: '🥐',
    tersedia: true,
  },
  {
    id: 'menu-9',
    kategori_id: 'cat-4',
    kategori_nama: 'Camilan & Toast',
    nama: 'Roti Panggang Srikaya',
    harga: 20000,
    deskripsi: 'Roti brioche tebal dengan selai srikaya homemade pontianak',
    gambar: '🍞',
    tersedia: true,
  },
  {
    id: 'menu-10',
    kategori_id: 'cat-5',
    kategori_nama: 'Makanan Berat',
    nama: 'Nasi Goreng Kampung Spesial',
    harga: 35000,
    deskripsi: 'Nasi goreng bumbu terasi bakar dengan telur mata sapi dan acar',
    gambar: '🍳',
    tersedia: true,
    stok: 20,
  },
  {
    id: 'menu-11',
    kategori_id: 'cat-5',
    kategori_nama: 'Makanan Berat',
    nama: 'Spaghetti Aglio Olio Smoked Beef',
    harga: 38000,
    deskripsi: 'Pasta al dente ditumis bawang putih, cabai kering, dan potongan daging sapi asap',
    gambar: '🍝',
    tersedia: true,
  },
];

const EXTRA_DEMO_MENU: MenuItem[] = [
  { id: 'demo-extra-1', kategori_id: 'cat-1', nama: 'Kopi Susu Pandan', harga: 23000, gambar: '☕', tersedia: true, stok: 25 },
  { id: 'demo-extra-2', kategori_id: 'cat-1', nama: 'Cappuccino', harga: 24000, gambar: '☕', tersedia: true, stok: 25 },
  { id: 'demo-extra-3', kategori_id: 'cat-3', nama: 'Cokelat Panas', harga: 21000, gambar: '🍫', tersedia: true, stok: 25 },
  { id: 'demo-extra-4', kategori_id: 'cat-3', nama: 'Es Teh Lemon', harga: 18000, gambar: '🍋', tersedia: true, stok: 25 },
  { id: 'demo-extra-5', kategori_id: 'cat-4', nama: 'Pisang Goreng', harga: 19000, gambar: '🍌', tersedia: true, stok: 25 },
  { id: 'demo-extra-6', kategori_id: 'cat-4', nama: 'Kentang Goreng', harga: 22000, gambar: '🍟', tersedia: true, stok: 25 },
  { id: 'demo-extra-7', kategori_id: 'cat-5', nama: 'Mie Goreng Telur', harga: 26000, gambar: '🍜', tersedia: true, stok: 25 },
  { id: 'demo-extra-8', kategori_id: 'cat-5', nama: 'Nasi Ayam Goreng', harga: 32000, gambar: '🍗', tersedia: true, stok: 25 },
];

const DEFAULT_ORDERS: Order[] = [
  {
    id: 'ord-101',
    nomor_struk: 'STR-261108-1001',
    tipe: 'dine_in',
    nomor_meja: '04',
    nama_pelanggan: 'Mas Alvin',
    status: 'selesai',
    waktu_pesan: new Date(Date.now() - 3600000 * 2).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'kasir',
    items: [
      {
        id: 'item-101-1',
        order_id: 'ord-101',
        menu_id: 'menu-1',
        menu_nama: 'Es Kopi Susu Gula Aren',
        harga: 22000,
        qty: 2,
        subtotal: 44000,
        catatan: 'Less sugar, less ice',
      },
      {
        id: 'item-101-2',
        order_id: 'ord-101',
        menu_id: 'menu-8',
        menu_nama: 'Croissant Butter Gurih',
        harga: 24000,
        qty: 1,
        subtotal: 24000,
        catatan: 'Hangatkan',
      },
    ],
    subtotal: 68000,
    pajak_nominal: 6800,
    diskon_nominal: 0,
    total: 74800,
    pembayaran: {
      id: 'pay-101',
      order_id: 'ord-101',
      metode: 'qris',
      subtotal: 68000,
      pajak_persen: 10,
      pajak_nominal: 6800,
      diskon_nominal: 0,
      total_bayar: 74800,
      uang_diterima: 74800,
      kembalian: 0,
      waktu_bayar: new Date(Date.now() - 3600000 * 2 + 60000).toISOString(),
      kasir_nama: 'Dimas Kasir',
    },
  },
  {
    id: 'ord-102',
    nomor_struk: 'STR-261108-1002',
    tipe: 'take_away',
    nomor_meja: '',
    nama_pelanggan: 'Mbak Sarah',
    status: 'belum_dibayar',
    waktu_pesan: new Date(Date.now() - 1800000).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'kasir',
    items: [
      {
        id: 'item-102-1',
        order_id: 'ord-102',
        menu_id: 'menu-6',
        menu_nama: 'Matcha Oat Latte',
        harga: 30000,
        qty: 1,
        subtotal: 30000,
        catatan: 'Extra oat milk',
      },
      {
        id: 'item-102-2',
        order_id: 'ord-102',
        menu_id: 'menu-9',
        menu_nama: 'Roti Panggang Srikaya',
        harga: 20000,
        qty: 1,
        subtotal: 20000,
      },
    ],
    subtotal: 50000,
    pajak_nominal: 5000,
    diskon_nominal: 0,
    total: 55000,
  },
  {
    id: 'ord-103',
    nomor_struk: 'STR-261107-1003',
    tipe: 'dine_in',
    nomor_meja: '02',
    nama_pelanggan: 'Pak Hendra',
    status: 'selesai',
    waktu_pesan: new Date(Date.now() - 86400000 + 3600000 * 2).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'kasir',
    items: [
      { id: 'it-103-1', order_id: 'ord-103', menu_id: 'menu-4', menu_nama: 'V60 Gayo Winey', harga: 32000, qty: 1, subtotal: 32000 },
      { id: 'it-103-2', order_id: 'ord-103', menu_id: 'menu-10', menu_nama: 'Nasi Goreng Kampung Spesial', harga: 35000, qty: 1, subtotal: 35000 },
      { id: 'it-103-3', order_id: 'ord-103', menu_id: 'menu-1', menu_nama: 'Es Kopi Susu Gula Aren', harga: 22000, qty: 1, subtotal: 22000 },
    ],
    subtotal: 89000,
    pajak_nominal: 8900,
    diskon_nominal: 0,
    total: 97900,
    pembayaran: {
      id: 'pay-103',
      order_id: 'ord-103',
      metode: 'tunai',
      subtotal: 89000,
      pajak_persen: 10,
      pajak_nominal: 8900,
      diskon_nominal: 0,
      total_bayar: 97900,
      uang_diterima: 100000,
      kembalian: 2100,
      waktu_bayar: new Date(Date.now() - 86400000 + 3600000 * 2).toISOString(),
      kasir_nama: 'Dimas Kasir',
    },
  },
  {
    id: 'ord-104',
    nomor_struk: 'STR-261107-1004',
    tipe: 'dine_in',
    nomor_meja: '06',
    nama_pelanggan: 'Devi & Rian',
    status: 'selesai',
    waktu_pesan: new Date(Date.now() - 86400000 + 3600000 * 5).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'kasir',
    items: [
      { id: 'it-104-1', order_id: 'ord-104', menu_id: 'menu-2', menu_nama: 'Butterscotch Latte', harga: 28000, qty: 1, subtotal: 28000 },
      { id: 'it-104-2', order_id: 'ord-104', menu_id: 'menu-9', menu_nama: 'Roti Panggang Srikaya', harga: 20000, qty: 1, subtotal: 20000 },
    ],
    subtotal: 48000,
    pajak_nominal: 4800,
    diskon_nominal: 0,
    total: 52800,
    pembayaran: {
      id: 'pay-104',
      order_id: 'ord-104',
      metode: 'qris',
      subtotal: 48000,
      pajak_persen: 10,
      pajak_nominal: 4800,
      diskon_nominal: 0,
      total_bayar: 52800,
      uang_diterima: 52800,
      kembalian: 0,
      waktu_bayar: new Date(Date.now() - 86400000 + 3600000 * 5).toISOString(),
      kasir_nama: 'Dimas Kasir',
    },
  },
  {
    id: 'ord-105',
    nomor_struk: 'STR-261106-1005',
    tipe: 'dine_in',
    nomor_meja: '01',
    nama_pelanggan: 'Kak Maya',
    status: 'selesai',
    waktu_pesan: new Date(Date.now() - 86400000 * 2 + 3600000 * 3).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'qr_customer',
    items: [
      { id: 'it-105-1', order_id: 'ord-105', menu_id: 'menu-6', menu_nama: 'Matcha Oat Latte', harga: 30000, qty: 1, subtotal: 30000 },
      { id: 'it-105-2', order_id: 'ord-105', menu_id: 'menu-8', menu_nama: 'Croissant Butter Gurih', harga: 24000, qty: 1, subtotal: 24000 },
    ],
    subtotal: 54000,
    pajak_nominal: 5400,
    diskon_nominal: 0,
    total: 59400,
    pembayaran: {
      id: 'pay-105',
      order_id: 'ord-105',
      metode: 'qris',
      subtotal: 54000,
      pajak_persen: 10,
      pajak_nominal: 5400,
      diskon_nominal: 0,
      total_bayar: 59400,
      uang_diterima: 59400,
      kembalian: 0,
      waktu_bayar: new Date(Date.now() - 86400000 * 2 + 3600000 * 3).toISOString(),
      kasir_nama: 'Dimas Kasir',
    },
  },
  {
    id: 'ord-106',
    nomor_struk: 'STR-261105-1006',
    tipe: 'dine_in',
    nomor_meja: '05',
    nama_pelanggan: 'Rombongan Kantor',
    status: 'selesai',
    waktu_pesan: new Date(Date.now() - 86400000 * 3 + 3600000 * 4).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'kasir',
    items: [
      { id: 'it-106-1', order_id: 'ord-106', menu_id: 'menu-1', menu_nama: 'Es Kopi Susu Gula Aren', harga: 22000, qty: 3, subtotal: 66000 },
      { id: 'it-106-2', order_id: 'ord-106', menu_id: 'menu-11', menu_nama: 'Spaghetti Aglio Olio Smoked Beef', harga: 38000, qty: 2, subtotal: 76000 },
    ],
    subtotal: 142000,
    pajak_nominal: 14200,
    diskon_nominal: 10000,
    total: 146200,
    pembayaran: {
      id: 'pay-106',
      order_id: 'ord-106',
      metode: 'transfer',
      subtotal: 142000,
      pajak_persen: 10,
      pajak_nominal: 14200,
      diskon_nominal: 10000,
      total_bayar: 146200,
      uang_diterima: 146200,
      kembalian: 0,
      waktu_bayar: new Date(Date.now() - 86400000 * 3 + 3600000 * 4).toISOString(),
      kasir_nama: 'Dimas Kasir',
    },
  },
  {
    id: 'ord-107',
    nomor_struk: 'STR-261104-1007',
    tipe: 'dine_in',
    nomor_meja: '03',
    nama_pelanggan: 'Mas Dani',
    status: 'dibatalkan',
    waktu_pesan: new Date(Date.now() - 86400000 * 4).toISOString(),
    kasir_nama: 'Dimas Kasir',
    sumber: 'kasir',
    items: [
      { id: 'it-107-1', order_id: 'ord-107', menu_id: 'menu-2', menu_nama: 'Butterscotch Latte', harga: 28000, qty: 1, subtotal: 28000 },
    ],
    subtotal: 28000,
    pajak_nominal: 2800,
    diskon_nominal: 0,
    total: 30800,
    void_refund: {
      id: 'vr-107',
      order_id: 'ord-107',
      tipe: 'refund',
      alasan: 'Pesanan salah input varian syrup',
      nominal: 30800,
      petugas_nama: 'Budi Santoso',
      waktu: new Date(Date.now() - 86400000 * 4 + 600000).toISOString(),
    },
  },
];

const DEFAULT_KATEGORI_PENGELUARAN: KategoriPengeluaran[] = [
  { id: 'kp-1', nama: 'Bahan Baku & Logistik' },
  { id: 'kp-2', nama: 'Gaji & Upah Staff' },
  { id: 'kp-3', nama: 'Utilitas (Listrik, Air, WiFi)' },
  { id: 'kp-4', nama: 'Sewa & Kebersihan' },
  { id: 'kp-5', nama: 'Operasional & Perlengkapan' },
];

const DEFAULT_PENGELUARAN: Pengeluaran[] = [
  {
    id: 'exp-1',
    kategori_id: 'kp-1',
    kategori_nama: 'Bahan Baku & Logistik',
    keterangan: 'Belanja Biji Kopi Arabika 5kg & Susu Segar 2 Karton',
    nominal: 1450000,
    tanggal: new Date(Date.now() - 86400000 * 2).toISOString(),
    petugas_nama: 'Budi Santoso',
  },
  {
    id: 'exp-2',
    kategori_id: 'kp-5',
    kategori_nama: 'Operasional & Perlengkapan',
    keterangan: 'Pembelian Cup Plastik 16oz (500 pcs) & Sedotan Steril',
    nominal: 380000,
    tanggal: new Date(Date.now() - 86400000 * 3).toISOString(),
    petugas_nama: 'Siti Rahma',
  },
  {
    id: 'exp-3',
    kategori_id: 'kp-3',
    kategori_nama: 'Utilitas (Listrik, Air, WiFi)',
    keterangan: 'Token Listrik PLN Daya 5500VA',
    nominal: 500000,
    tanggal: new Date(Date.now() - 86400000 * 4).toISOString(),
    petugas_nama: 'Budi Santoso',
  },
  {
    id: 'exp-4',
    kategori_id: 'kp-3',
    kategori_nama: 'Utilitas (Listrik, Air, WiFi)',
    keterangan: 'Paket Internet Fiber Dedicated Cafe 100 Mbps',
    nominal: 350000,
    tanggal: new Date(Date.now() - 86400000 * 5).toISOString(),
    petugas_nama: 'Budi Santoso',
  },
  {
    id: 'exp-5',
    kategori_id: 'kp-2',
    kategori_nama: 'Gaji & Upah Staff',
    keterangan: 'Upah Lembur Barista Event Weekend',
    nominal: 300000,
    tanggal: new Date(Date.now() - 86400000).toISOString(),
    petugas_nama: 'Siti Rahma',
  },
];

class MockDatabase {
  private get<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(STORAGE_KEY_PREFIX + key);
      return data ? JSON.parse(data) : defaultValue;
    } catch {
      return defaultValue;
    }
  }

  private set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }

  public getValue<T>(key: string, defaultValue: T): T {
    return this.get(key, defaultValue);
  }

  public setValue<T>(key: string, value: T): void {
    this.set(key, value);
  }

  public getTenant(): Tenant {
    const tenant = this.get<Tenant>('tenant', DEFAULT_TENANT);
    if (tenant.id === DEFAULT_TENANT.id && tenant.name === 'Kopi Muwanis') {
      tenant.name = DEFAULT_TENANT.name;
      this.set('tenant', tenant);
    }
    return tenant;
  }

  public getPengaturan(): Pengaturan {
    const settings = this.get<Pengaturan>('pengaturan', DEFAULT_PENGATURAN);
    if (settings.nama_usaha === 'Kopi Muwanis') {
      settings.nama_usaha = DEFAULT_PENGATURAN.nama_usaha;
      this.set('pengaturan', settings);
    }
    return settings;
  }

  public savePengaturan(settings: Pengaturan): void {
    this.set('pengaturan', settings);
  }

  public getCategories(): KategoriMenu[] {
    return this.get<KategoriMenu[]>('categories', DEFAULT_CATEGORIES);
  }

  public saveCategories(cats: KategoriMenu[]): void {
    this.set('categories', cats);
  }

  public getMenuItems(): MenuItem[] {
    const items = this.get<MenuItem[]>('menu_items', [...DEFAULT_MENU_ITEMS, ...EXTRA_DEMO_MENU]);
    if (!this.get<boolean>('extra_demo_menu_added', false)) {
      const categoryIds = new Set(this.getCategories().map((category) => category.id));
      const missing = EXTRA_DEMO_MENU.filter((item) => categoryIds.has(item.kategori_id) && !items.some((existing) => existing.id === item.id));
      items.push(...missing);
      this.set('menu_items', items);
      this.set('extra_demo_menu_added', true);
    }
    return items;
  }

  public saveMenuItems(items: MenuItem[]): void {
    this.set('menu_items', items);
  }

  public getBahanCategories(): KategoriBahan[] {
    return this.get<KategoriBahan[]>('kategori_bahan', DEFAULT_KATEGORI_BAHAN);
  }

  public saveBahanCategories(cats: KategoriBahan[]): void {
    this.set('kategori_bahan', cats);
  }

  public getBahan(): Bahan[] {
    return this.get<Bahan[]>('bahan', DEFAULT_BAHAN);
  }

  public saveBahan(items: Bahan[]): void {
    this.set('bahan', items);
  }

  public getStokOperasional(): StokOperasional[] {
    return this.get<StokOperasional[]>('stok_operasional', DEFAULT_STOK_OPERASIONAL);
  }

  public saveStokOperasional(items: StokOperasional[]): void {
    this.set('stok_operasional', items);
  }

  public getKategoriOperasional(): KategoriOperasional[] {
    return this.get<KategoriOperasional[]>('kategori_operasional', DEFAULT_KATEGORI_OPERASIONAL);
  }

  public saveKategoriOperasional(categories: KategoriOperasional[]): void {
    this.set('kategori_operasional', categories);
  }

  public getStokOperasionalLogs(): StokLog[] {
    return this.get<StokLog[]>('stok_operasional_logs', DEFAULT_STOK_OPERASIONAL_LOGS);
  }

  public saveStokOperasionalLogs(logs: StokLog[]): void {
    this.set('stok_operasional_logs', logs);
  }

  public getKomposisi(): Komposisi[] {
    return this.get<Komposisi[]>('komposisi', DEFAULT_KOMPOSISI);
  }

  public saveKomposisi(komposisi: Komposisi[]): void {
    this.set('komposisi', komposisi);
  }

  public getStokLogs(): StokLog[] {
    return this.get<StokLog[]>('stok_logs', DEFAULT_STOK_LOGS);
  }

  public saveStokLogs(logs: StokLog[]): void {
    this.set('stok_logs', logs);
  }

  public getOrders(): Order[] {
    return this.get<Order[]>('orders', DEFAULT_ORDERS);
  }

  public saveOrders(orders: Order[]): void {
    this.set('orders', orders);
  }

  public getVoidLogs(): VoidRefundLog[] {
    return this.get<VoidRefundLog[]>('void_logs', []);
  }

  public saveVoidLogs(logs: VoidRefundLog[]): void {
    this.set('void_logs', logs);
  }

  public getPengeluaranCategories(): KategoriPengeluaran[] {
    return this.get<KategoriPengeluaran[]>('kategori_pengeluaran', DEFAULT_KATEGORI_PENGELUARAN);
  }

  public savePengeluaranCategories(cats: KategoriPengeluaran[]): void {
    this.set('kategori_pengeluaran', cats);
  }

  public getPengeluaran(): Pengeluaran[] {
    return this.get<Pengeluaran[]>('pengeluaran', DEFAULT_PENGELUARAN);
  }

  public savePengeluaran(items: Pengeluaran[]): void {
    this.set('pengeluaran', items);
  }

  public getPin(): string {
    return this.get<string>('tenant_pin', '123456');
  }

  public setPin(pin: string): void {
    this.set('tenant_pin', pin);
  }

  public getPinLockout(): { failedCount: number; lockedUntil: number } {
    return this.get('pin_lockout', { failedCount: 0, lockedUntil: 0 });
  }

  public setPinLockout(data: { failedCount: number; lockedUntil: number }): void {
    this.set('pin_lockout', data);
  }

  // Phase 4: Staff & Users
  public getUsers(): User[] {
    return this.get<User[]>('users', DEMO_USERS);
  }

  public saveUsers(users: User[]): void {
    this.set('users', users);
  }

  // Phase 4: Shifts
  public getShifts(): Shift[] {
    return this.get<Shift[]>('shifts', DEFAULT_SHIFTS);
  }

  public saveShifts(shifts: Shift[]): void {
    this.set('shifts', shifts);
  }

  // Phase 4: Jadwal Mingguan
  public getJadwal(): JadwalMinggu[] {
    return this.get<JadwalMinggu[]>('jadwal_minggu', DEFAULT_JADWAL_MINGGU);
  }

  public saveJadwal(jadwal: JadwalMinggu[]): void {
    this.set('jadwal_minggu', jadwal);
  }

  // Phase 4: Tugas Masak
  public getTugasMasak(): TugasMasak[] {
    return this.get<TugasMasak[]>('tugas_masak', DEFAULT_TUGAS_MASAK);
  }

  public saveTugasMasak(tugas: TugasMasak[]): void {
    this.set('tugas_masak', tugas);
  }

  // Phase 4: Checklist
  public getChecklistKategori(): ChecklistKategori[] {
    return this.get<ChecklistKategori[]>('checklist_kategori', DEFAULT_CHECKLIST_KATEGORI);
  }

  public saveChecklistKategori(cats: ChecklistKategori[]): void {
    this.set('checklist_kategori', cats);
  }

  public getChecklistTugas(): ChecklistTugas[] {
    return this.get<ChecklistTugas[]>('checklist_tugas', DEFAULT_CHECKLIST_TUGAS);
  }

  public saveChecklistTugas(tugas: ChecklistTugas[]): void {
    this.set('checklist_tugas', tugas);
  }

  public getChecklistLogs(): ChecklistLog[] {
    return this.get<ChecklistLog[]>('checklist_logs', DEFAULT_CHECKLIST_LOGS);
  }

  public saveChecklistLogs(logs: ChecklistLog[]): void {
    this.set('checklist_logs', logs);
  }

  /**
   * Computes menu stock from ingredient stock based on composition.
   * If shared ingredients are used across menus, each menu calculates
   * against the current remaining stock without reserving (per specification).
   */
  public computeAllMenuStock(): MenuItem[] {
    const menus = this.getMenuItems();
    const bahanList = this.getBahan();
    const komposisiList = this.getKomposisi();

    const bahanMap = new Map<string, Bahan>();
    for (const b of bahanList) {
      bahanMap.set(b.id, b);
    }

    return menus.map((menu) => {
      const comps = komposisiList.filter((c) => c.menu_id === menu.id);
      if (comps.length === 0) {
        // Fallback to manual stock if no recipe
        return {
          ...menu,
          stok: typeof menu.stok === 'number' ? menu.stok : 25,
        };
      }

      // Compute portions based on limiting ingredient
      let minPortions = Infinity;
      for (const comp of comps) {
        const bahan = bahanMap.get(comp.bahan_id);
        if (!bahan || comp.jumlah <= 0) continue;
        // Allows negative stock if ingredient is negative
        const availablePortions = Math.floor(bahan.stok_saat_ini / comp.jumlah);
        if (availablePortions < minPortions) {
          minPortions = availablePortions;
        }
      }

      const calculatedStok = minPortions === Infinity ? 0 : minPortions;
      return {
        ...menu,
        stok: calculatedStok,
      };
    });
  }
}

const db = new MockDatabase();

/**
 * Handle Mock Actions matching Google Apps Script endpoints
 */
export async function handleMockAction(
  action: string,
  token?: string,
  payload?: any
): Promise<{ ok: boolean; data?: any; error?: string }> {
  await new Promise((r) => setTimeout(r, 60));

  switch (action) {
    // -------------------------------------------------------------
    // AUTH ACTIONS
    // -------------------------------------------------------------
    case 'auth_login': {
      const { email } = payload || {};
      const user = DEMO_USERS.find((u) => u.email.toLowerCase() === (email || '').toLowerCase()) || DEMO_USERS[0];
      const tenant = db.getTenant();
      const mockToken = `mock-token-${user.id}-${Date.now()}`;
      return {
        ok: true,
        data: {
          token: mockToken,
          user,
          tenant,
        },
      };
    }

    case 'auth_register_owner': {
      const { name, email, tenant_name } = payload || {};
      const newTenant: Tenant = {
        id: `tenant-${Date.now()}`,
        code: `TEN-${Math.floor(1000 + Math.random() * 9000)}`,
        name: tenant_name || 'Cafe Saya',
        owner_email: email,
        spreadsheet_id: `sheet-${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      const newUser: User = {
        id: `user-${Date.now()}`,
        tenant_id: newTenant.id,
        name: name || 'Pemilik Usaha',
        email,
        role: 'owner',
        is_active: true,
        created_at: new Date().toISOString(),
      };
      db.saveUsers([...db.getUsers(), newUser]);
      return {
        ok: true,
        data: {
          token: `mock-token-${newUser.id}`,
          user: newUser,
          tenant: newTenant,
        },
      };
    }

    case 'auth_verify_session': {
      if (!token) return { ok: false, error: 'Sesi tidak valid' };
      const user = db.getUsers().find((candidate) => token === `mock-token-${candidate.id}` || token.startsWith(`mock-token-${candidate.id}-`));
      if (!user || !user.is_active) return { ok: false, error: 'Sesi tidak valid' };
      return {
        ok: true,
        data: {
          user,
          tenant: db.getTenant(),
        },
      };
    }

    // -------------------------------------------------------------
    // SETTINGS & PIN ACTIONS
    // -------------------------------------------------------------
    case 'get_pengaturan': {
      return {
        ok: true,
        data: {
          settings: db.getPengaturan(),
        },
      };
    }

    case 'update_pengaturan': {
      if (!payload?.settings) {
        return { ok: false, error: 'Data pengaturan kosong' };
      }
      db.savePengaturan(payload.settings);
      return { ok: true, data: { settings: payload.settings } };
    }

    case 'verify_pin': {
      const { pin } = payload || {};
      const lockout = db.getPinLockout();
      const now = Date.now();

      if (lockout.lockedUntil > now) {
        const remainingSeconds = Math.ceil((lockout.lockedUntil - now) / 1000);
        return {
          ok: false,
          error: `PIN terkunci karena salah 5x. Tunggu ${remainingSeconds} detik lagi.`,
        };
      }

      const storedPin = db.getPin();
      if (pin === storedPin) {
        db.setPinLockout({ failedCount: 0, lockedUntil: 0 });
        return { ok: true, data: { verified: true } };
      } else {
        const newCount = lockout.failedCount + 1;
        if (newCount >= 5) {
          db.setPinLockout({ failedCount: newCount, lockedUntil: now + 60000 });
          return {
            ok: false,
            error: 'PIN salah 5 kali! Akses terkunci selama 60 detik.',
          };
        } else {
          db.setPinLockout({ failedCount: newCount, lockedUntil: 0 });
          return {
            ok: false,
            error: `PIN salah (${newCount}/5 percobaan). Hubungi Owner jika lupa.`,
          };
        }
      }
    }

    case 'change_pin': {
      const { current_password, new_pin } = payload || {};
      if (!new_pin || new_pin.length < 4 || new_pin.length > 6) {
        return { ok: false, error: 'PIN harus 4 sampai 6 digit angka.' };
      }
      if (!current_password) {
        return { ok: false, error: 'Password akun diperlukan untuk mengganti PIN.' };
      }
      db.setPin(new_pin);
      return { ok: true, data: { message: 'PIN berhasil diperbarui.' } };
    }

    // -------------------------------------------------------------
    // MENU & CATEGORIES (WITH COMPUTED STOCK)
    // -------------------------------------------------------------
    case 'get_menu': {
      const computedMenu = db.computeAllMenuStock();
      return {
        ok: true,
        data: {
          categories: db.getCategories().sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
          menu: computedMenu.sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
        },
      };
    }

    case 'save_menu_item': {
      const item: MenuItem = payload?.item;
      if (!item || !item.nama || !item.harga) {
        return { ok: false, error: 'Nama dan harga menu wajib diisi.' };
      }

      const items = db.getMenuItems();
      const categories = db.getCategories();
      const category = categories.find((c) => c.id === item.kategori_id);
      if (category) {
        item.kategori_nama = category.nama;
      }

      let updatedList: MenuItem[];
      if (item.id && items.some((existing) => existing.id === item.id)) {
        updatedList = items.map((i) => (i.id === item.id ? item : i));
      } else {
        item.id = item.id || `menu-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
        updatedList = [item, ...items];
      }

      db.saveMenuItems(updatedList);
      return { ok: true, data: { item } };
    }

    case 'delete_menu_item': {
      const { id } = payload || {};
      const items = db.getMenuItems().filter((i) => i.id !== id);
      db.saveMenuItems(items);
      return { ok: true, data: { id } };
    }

    case 'save_kategori_menu':
    case 'save_category': {
      const { nama } = payload || {};
      if (!nama || !nama.trim()) {
        return { ok: false, error: 'Nama kategori menu wajib diisi.' };
      }
      const cats = db.getCategories();
      const newCat: KategoriMenu = {
        id: `cat-${Date.now()}`,
        nama: nama.trim(),
        urutan: cats.length + 1,
      };
      db.saveCategories([...cats, newCat]);
      return { ok: true, data: { category: newCat, categories: db.getCategories() } };
    }

    case 'delete_kategori_menu': {
      const { id } = payload || {};
      if (db.getMenuItems().some((item) => item.kategori_id === id)) return { ok: false, error: 'Kategori masih dipakai menu.' };
      db.saveCategories(db.getCategories().filter((category) => category.id !== id));
      return { ok: true, data: { id } };
    }

    // -------------------------------------------------------------
    // PHASE 2: STOK BAHAN & KOMPOSISI
    // -------------------------------------------------------------
    case 'get_stok_bahan': {
      const bahan = db.getBahan();
      const categories = db.getBahanCategories();
      const logs = db.getStokLogs().filter((log) => {
        if (payload?.log_bahan_id && log.bahan_id !== payload.log_bahan_id) return false;
        if (!payload?.log_from && !payload?.log_to) return true;
        const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(log.waktu));
        const part = (type: string) => parts.find((entry) => entry.type === type)?.value || '';
        const date = `${part('year')}-${part('month')}-${part('day')}`;
        return (!payload?.log_from || date >= payload.log_from) && (!payload?.log_to || date <= payload.log_to);
      });
      const komposisi = db.getKomposisi();
      const satuan = db.getValue<string[]>('bahan_satuan', ['gram', 'ml', 'pcs', 'lembar', 'porsi', 'shot']);

      return {
        ok: true,
        data: {
          bahan: bahan.sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
          categories: categories.sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
          satuan: satuan.sort((a, b) => a.localeCompare(b, 'id')),
          komposisi,
          logs: logs.sort((a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()),
          log_bahan_id: payload?.log_bahan_id || '',
          log_range_applied: Boolean(payload?.log_from || payload?.log_to),
        },
      };
    }

    case 'get_stok_operasional': {
      const items = db.getStokOperasional();
      const categories = db.getKategoriOperasional();
      const categoryNames = new Map(categories.map((category) => [category.id, category.nama]));
      return { ok: true, data: { items: items.map((item) => ({ ...item, kategori_nama: categoryNames.get(item.kategori_id) || '' })).sort((a, b) => a.nama.localeCompare(b.nama, 'id')), categories: [...categories].sort((a, b) => a.nama.localeCompare(b.nama, 'id')), logs: [...db.getStokOperasionalLogs()].sort((a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()) } };
    }

    case 'save_stok_operasional': {
      const item: StokOperasional = payload?.item;
      if (!item?.nama?.trim() || !item.satuan?.trim()) return { ok: false, error: 'Nama dan satuan barang wajib diisi.' };
      const items = db.getStokOperasional();
      const saved = { ...item, id: item.id || `op-${Date.now()}` };
      db.saveStokOperasional(items.some((current) => current.id === saved.id) ? items.map((current) => current.id === saved.id ? saved : current) : [...items, saved]);
      return { ok: true, data: { item: saved } };
    }

    case 'delete_stok_operasional': {
      const id = payload?.id;
      db.saveStokOperasional(db.getStokOperasional().filter((item) => item.id !== id));
      return { ok: true, data: { id } };
    }

    case 'adjust_stok_operasional': {
      const id = payload?.item_id, delta = Number(payload?.perubahan), note = String(payload?.keterangan || '').trim();
      if (!id || !delta || !note) return { ok: false, error: 'Jumlah dan catatan wajib diisi.' };
      const items = db.getStokOperasional();
      const item = items.find((current) => current.id === id);
      if (!item) return { ok: false, error: 'Barang operasional tidak ditemukan.' };
      item.stok_saat_ini += delta;
      const log: StokLog = { id: `oplog-${Date.now()}`, bahan_id: id, bahan_nama: item.nama, perubahan: delta, stok_akhir: item.stok_saat_ini, tipe: delta > 0 ? 'masuk' : 'penyesuaian', keterangan: note, waktu: new Date().toISOString(), petugas_nama: 'Petugas', sumber: 'operasional' };
      db.saveStokOperasional(items);
      db.saveStokOperasionalLogs([log, ...db.getStokOperasionalLogs()]);
      return { ok: true, data: { item_id: id, stok_akhir: item.stok_saat_ini, waktu: log.waktu } };
    }

    case 'save_kategori_operasional': {
      const nama = String(payload?.nama || '').trim();
      if (!nama) return { ok: false, error: 'Nama kategori wajib diisi.' };
      const category: KategoriOperasional = { id: `kop-${Date.now()}`, nama };
      db.saveKategoriOperasional([...db.getKategoriOperasional(), category]);
      return { ok: true, data: { category } };
    }

    case 'delete_kategori_operasional': {
      const id = payload?.id;
      if (db.getStokOperasional().some((item) => item.kategori_id === id)) return { ok: false, error: 'Kategori masih dipakai barang operasional.' };
      db.saveKategoriOperasional(db.getKategoriOperasional().filter((category) => category.id !== id));
      return { ok: true, data: { id } };
    }

    case 'save_bahan': {
      const bahanItem: Bahan = payload?.bahan;
      if (!bahanItem || !bahanItem.nama || !bahanItem.satuan) {
        return { ok: false, error: 'Nama bahan dan satuan wajib diisi.' };
      }

      const bahanList = db.getBahan();
      const categories = db.getBahanCategories();
      const cat = categories.find((c) => c.id === bahanItem.kategori_id);
      if (cat) bahanItem.kategori_nama = cat.nama;

      let updatedBahan: Bahan[];
      if (bahanItem.id && bahanList.some((b) => b.id === bahanItem.id)) {
        updatedBahan = bahanList.map((b) => (b.id === bahanItem.id ? bahanItem : b));
      } else {
        bahanItem.id = bahanItem.id || `b-${Date.now()}`;
        updatedBahan = [...bahanList, bahanItem];
      }

      db.saveBahan(updatedBahan);
      return { ok: true, data: { bahan: bahanItem } };
    }

    case 'delete_bahan': {
      const { id } = payload || {};
      const bahanList = db.getBahan().filter((b) => b.id !== id);
      db.saveBahan(bahanList);
      return { ok: true, data: { id } };
    }

    case 'save_satuan_bahan': {
      const nama = String(payload?.nama || '').trim().toLowerCase();
      if (!nama) return { ok: false, error: 'Nama satuan wajib diisi.' };
      const satuan = db.getValue<string[]>('bahan_satuan', ['gram', 'ml', 'pcs', 'lembar', 'porsi', 'shot']);
      if (!satuan.includes(nama)) db.setValue('bahan_satuan', [...satuan, nama]);
      return { ok: true, data: { satuan: nama } };
    }

    case 'adjust_stok_bahan': {
      const { bahan_id, perubahan, tipe, alasan, keterangan, petugas_nama } = payload || {};
      const delta = Number(perubahan);
      if (isNaN(delta) || delta === 0) {
        return { ok: false, error: 'Jumlah penyesuaian tidak valid.' };
      }
      if (delta < 0 && (!alasan?.trim() || !keterangan?.trim())) {
        return { ok: false, error: 'Alasan dan catatan wajib diisi untuk pengurangan manual.' };
      }

      const bahanList = db.getBahan();
      const target = bahanList.find((b) => b.id === bahan_id);
      if (!target) {
        return { ok: false, error: 'Bahan tidak ditemukan.' };
      }

      target.stok_saat_ini += delta;
      db.saveBahan(bahanList);

      const log: StokLog = {
        id: `log-${Date.now()}`,
        bahan_id,
        bahan_nama: target.nama,
        perubahan: delta,
        stok_akhir: target.stok_saat_ini,
        tipe: tipe || (delta > 0 ? 'masuk' : 'penyesuaian'),
        keterangan: delta < 0 ? `${alasan}: ${keterangan}` : (keterangan || 'Penambahan stok manual'),
        waktu: new Date().toISOString(),
        petugas_nama: petugas_nama || 'Supervisor',
      };

      const logs = db.getStokLogs();
      db.saveStokLogs([log, ...logs]);

      return { ok: true, data: { bahan: target, log } };
    }

    case 'save_nota_pembelian': {
      const nota = payload?.nota;
      if (!nota?.supplier || !Array.isArray(nota.items) || !nota.items.length) {
        return { ok: false, error: 'Supplier dan minimal satu barang wajib diisi.' };
      }
      const bahanList = db.getBahan();
      const logs = db.getStokLogs();
      const nomorNota = nota.nomor_nota || `NOTA-${Date.now()}`;
      const waktu = nota.tanggal || new Date().toISOString();
      const newLogs: StokLog[] = [];
      for (const item of nota.items) {
        const jumlah = Number(item.jumlah);
        const harga_total = Number(item.harga_total);
        const bahan = bahanList.find((b) => b.id === item.bahan_id);
        if (!bahan || jumlah <= 0 || harga_total < 0) return { ok: false, error: 'Isi nota tidak valid.' };
        const stokLama = bahan.stok_saat_ini;
        const hargaPerSatuan = harga_total / jumlah;
        bahan.stok_saat_ini += jumlah;
        bahan.harga_beli = harga_total;
        bahan.isi_kemasan = jumlah;
        bahan.harga_rata_rata = ((Math.max(stokLama, 0) * (bahan.harga_rata_rata || 0)) + harga_total) / (Math.max(stokLama, 0) + jumlah);
        newLogs.push({ id: `log-${Date.now()}-${item.bahan_id}`, bahan_id: bahan.id, bahan_nama: bahan.nama, perubahan: jumlah, stok_akhir: bahan.stok_saat_ini, tipe: 'masuk', keterangan: nota.catatan || 'Pembelian bahan', waktu, petugas_nama: 'Petugas', nomor_nota: nomorNota, supplier: nota.supplier, harga_total, harga_per_satuan: hargaPerSatuan, referensi: nomorNota });
      }
      db.saveBahan(bahanList);
      db.saveStokLogs([...newLogs, ...logs]);
      return { ok: true, data: { nomor_nota: nomorNota, items: bahanList.filter((bahan) => nota.items.some((item: { bahan_id: string }) => item.bahan_id === bahan.id)).map((bahan) => ({ bahan_id: bahan.id, stok_akhir: bahan.stok_saat_ini, harga_rata_rata: bahan.harga_rata_rata || 0 })) } };
    }

    case 'delete_kategori_bahan': {
      const { id } = payload || {};
      if (db.getBahan().some((bahan) => bahan.kategori_id === id)) return { ok: false, error: 'Kategori masih dipakai bahan.' };
      db.saveBahanCategories(db.getBahanCategories().filter((category) => category.id !== id));
      return { ok: true, data: { id } };
    }

    case 'delete_satuan_bahan': {
      const { nama } = payload || {};
      const defaults = ['gram', 'ml', 'pcs', 'lembar', 'porsi', 'shot'];
      if (defaults.includes(nama)) return { ok: false, error: 'Satuan bawaan tidak dapat dihapus.' };
      if (db.getBahan().some((bahan) => bahan.satuan === nama) || db.getKomposisi().some((item) => item.satuan === nama)) return { ok: false, error: 'Satuan masih dipakai bahan atau resep.' };
      const satuan = db.getValue<string[]>('bahan_satuan', defaults).filter((item) => item !== nama);
      db.setValue('bahan_satuan', satuan);
      return { ok: true, data: { nama } };
    }

    case 'save_kategori_bahan': {
      const { nama } = payload || {};
      if (!nama || !nama.trim()) {
        return { ok: false, error: 'Nama kategori bahan wajib diisi.' };
      }
      const cats = db.getBahanCategories();
      const newCat: KategoriBahan = {
        id: `kb-${Date.now()}`,
        nama: nama.trim(),
      };
      db.saveBahanCategories([...cats, newCat]);
      return { ok: true, data: { category: newCat } };
    }

    case 'get_komposisi': {
      return {
        ok: true,
        data: {
          komposisi: db.getKomposisi(),
        },
      };
    }

    case 'save_komposisi': {
      const { menu_id, items } = payload || {};
      if (!menu_id || !Array.isArray(items)) {
        return { ok: false, error: 'Data resep komposisi tidak valid.' };
      }

      const allKomposisi = db.getKomposisi();
      const bahanList = db.getBahan();
      const bahanMap = new Map<string, Bahan>();
      for (const b of bahanList) bahanMap.set(b.id, b);

      // Remove existing for this menu_id
      const remaining = allKomposisi.filter((k) => k.menu_id !== menu_id);

      const newComps: Komposisi[] = items.map((item: any, idx: number) => {
        const bahan = bahanMap.get(item.bahan_id);
        return {
          id: `c-${menu_id}-${Date.now()}-${idx}`,
          menu_id,
          bahan_id: item.bahan_id,
          bahan_nama: bahan?.nama || '',
          jumlah: Number(item.jumlah) || 0,
          satuan: item.satuan || bahan?.satuan || 'pcs',
        };
      });

      const updated = [...remaining, ...newComps];
      db.saveKomposisi(updated);

      return { ok: true, data: { menu_id, komposisi: newComps } };
    }

    // -------------------------------------------------------------
    // ORDERS & STOK DEDUCTION / RESTORE
    // -------------------------------------------------------------
    case 'get_orders': {
      let orders = db.getOrders().sort((a, b) => new Date(b.waktu_pesan).getTime() - new Date(a.waktu_pesan).getTime());
      if (payload?.before_id) {
        const index = orders.findIndex((order) => order.id === payload.before_id);
        orders = index < 0 ? [] : orders.slice(index + 1);
      }
      if (payload?.from) orders = orders.filter((order) => new Date(order.waktu_pesan).getTime() >= new Date(payload.from).getTime());
      if (payload?.to) orders = orders.filter((order) => new Date(order.waktu_pesan).getTime() < new Date(payload.to).getTime());
      if (payload?.status === 'aktif') orders = orders.filter((order) => order.status === 'belum_dibayar');
      if (payload?.status === 'riwayat') orders = orders.filter((order) => order.status !== 'belum_dibayar');
      if (payload?.before) orders = orders.filter((order) => new Date(order.waktu_pesan).getTime() < new Date(payload.before).getTime());
      const limit = payload?.limit ? Math.max(1, Math.min(Number(payload.limit), 200)) : orders.length;
      const page = orders.slice(0, limit);
      return {
        ok: true,
        data: {
          orders: page,
          next_id: page.length === limit && page.length ? page[page.length - 1].id : '',
          date_filter_applied: Boolean(payload?.from && payload?.to),
        },
      };
    }

    case 'create_order': {
      const { order } = payload || {};
      if (!order || !order.items || order.items.length === 0) {
        return { ok: false, error: 'Keranjang belanja tidak boleh kosong.' };
      }

      const orders = db.getOrders();
      const newOrder: Order = {
        ...order,
        id: order.id || `ord-${Date.now()}`,
        waktu_pesan: order.waktu_pesan || new Date().toISOString(),
      };

      // Deduct ingredient stock according to Komposisi recipe
      const bahanList = db.getBahan();
      const komposisiList = db.getKomposisi();
      const logs = db.getStokLogs();
      const newLogs: StokLog[] = [];

      for (const item of newOrder.items) {
        const comps = komposisiList.filter((c) => c.menu_id === item.menu_id);
        if (comps.length > 0) {
          for (const comp of comps) {
            const bahan = bahanList.find((b) => b.id === comp.bahan_id);
            if (bahan) {
              const amountDeducted = comp.jumlah * item.qty;
              bahan.stok_saat_ini -= amountDeducted;
              newLogs.push({
                id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                bahan_id: bahan.id,
                bahan_nama: bahan.nama,
                perubahan: -amountDeducted,
                stok_akhir: bahan.stok_saat_ini,
                tipe: 'keluar_order',
                keterangan: `Pesanan #${newOrder.nomor_struk} (${item.qty}x ${item.menu_nama})`,
                waktu: new Date().toISOString(),
                petugas_nama: newOrder.kasir_nama || 'Kasir',
              });
            }
          }
        }
      }

      db.saveBahan(bahanList);
      if (newLogs.length > 0) {
        db.saveStokLogs([...newLogs, ...logs]);
      }

      db.saveOrders([newOrder, ...orders]);
      return { ok: true, data: { order: newOrder } };
    }

    case 'update_order': {
      const { order } = payload || {};
      const orders = db.getOrders();
      const index = orders.findIndex((item) => item.id === order?.id);
      if (index === -1 || orders[index].status !== 'belum_dibayar') return { ok: false, error: 'Pesanan aktif tidak ditemukan.' };
      const before = orders[index];
      const previousQty: Record<string, number> = {};
      const nextQty: Record<string, number> = {};
      before.items.forEach((item) => { previousQty[item.menu_id] = (previousQty[item.menu_id] || 0) + item.qty; });
      order.items.forEach((item: any) => { nextQty[item.menu_id] = (nextQty[item.menu_id] || 0) + Number(item.qty || 0); });
      const bahan = db.getBahan();
      const komposisi = db.getKomposisi();
      const logs = db.getStokLogs();
      const now = new Date().toISOString();
      const changes: StokLog[] = [];
      const ids = new Set([...Object.keys(previousQty), ...Object.keys(nextQty)]);
      ids.forEach((menuId) => {
        const delta = (nextQty[menuId] || 0) - (previousQty[menuId] || 0);
        if (!delta) return;
        komposisi.filter((item) => item.menu_id === menuId).forEach((recipe) => {
          const target = bahan.find((item) => item.id === recipe.bahan_id);
          if (!target) return;
          const perubahan = -(recipe.jumlah * delta);
          target.stok_saat_ini += perubahan;
          changes.push({ id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, bahan_id: target.id, bahan_nama: target.nama, perubahan, stok_akhir: target.stok_saat_ini, tipe: 'keluar_order', keterangan: `Perubahan pesanan #${before.nomor_struk}`, waktu: now, petugas_nama: order.kasir_nama || 'Kasir' });
        });
      });
      const updated: Order = { ...before, ...order, id: before.id, nomor_struk: before.nomor_struk, waktu_pesan: before.waktu_pesan, status: 'belum_dibayar' };
      orders[index] = updated;
      db.saveOrders(orders); db.saveBahan(bahan); if (changes.length) db.saveStokLogs([...changes, ...logs]);
      return { ok: true, data: { order: updated } };
    }

    case 'pay_order': {
      const { order_id, pembayaran } = payload || {};
      const orders = db.getOrders();
      const index = orders.findIndex((o) => o.id === order_id);
      if (index === -1) {
        return { ok: false, error: 'Pesanan tidak ditemukan.' };
      }

      const updatedOrder: Order = {
        ...orders[index],
        status: 'selesai',
        pembayaran,
      };

      orders[index] = updatedOrder;
      db.saveOrders(orders);
      return { ok: true, data: { order: updatedOrder } };
    }

    case 'void_refund_order': {
      const { order_id, tipe, alasan, pin } = payload || {};
      // Verify PIN
      const storedPin = db.getPin();
      if (pin !== storedPin) {
        return { ok: false, error: 'PIN Supervisor tidak sesuai.' };
      }

      const orders = db.getOrders();
      const target = orders.find((o) => o.id === order_id);
      if (!target) {
        return { ok: false, error: 'Pesanan tidak ditemukan.' };
      }

      if (target.status === 'dibatalkan') {
        return { ok: false, error: 'Pesanan ini sudah pernah dibatalkan sebelumnya.' };
      }

      const log: VoidRefundLog = {
        id: `vr-${Date.now()}`,
        order_id,
        tipe,
        alasan: alasan || 'Permintaan pelanggan',
        nominal: target.total,
        petugas_nama: payload?.user_name || 'Petugas',
        waktu: new Date().toISOString(),
      };

      // Restore ingredient stock according to recipe
      const bahanList = db.getBahan();
      const komposisiList = db.getKomposisi();
      const logs = db.getStokLogs();
      const newLogs: StokLog[] = [];

      for (const item of target.items) {
        const comps = komposisiList.filter((c) => c.menu_id === item.menu_id);
        if (comps.length > 0) {
          for (const comp of comps) {
            const bahan = bahanList.find((b) => b.id === comp.bahan_id);
            if (bahan) {
              const amountRestored = comp.jumlah * item.qty;
              bahan.stok_saat_ini += amountRestored;
              newLogs.push({
                id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                bahan_id: bahan.id,
                bahan_nama: bahan.nama,
                perubahan: +amountRestored,
                stok_akhir: bahan.stok_saat_ini,
                tipe: 'void_refund',
                keterangan: `${tipe.toUpperCase()} #${target.nomor_struk} (${item.qty}x ${item.menu_nama})`,
                waktu: new Date().toISOString(),
                petugas_nama: payload?.user_name || 'Supervisor',
              });
            }
          }
        }
      }

      db.saveBahan(bahanList);
      if (newLogs.length > 0) {
        db.saveStokLogs([...newLogs, ...logs]);
      }

      target.status = 'dibatalkan';
      target.void_refund = log;

      db.saveOrders(orders);
      const voidLogs = db.getVoidLogs();
      db.saveVoidLogs([log, ...voidLogs]);

      return { ok: true, data: { order: target, log } };
    }

    // -------------------------------------------------------------
    // PHASE 2: PUBLIC QR CUSTOMER ENDPOINTS (NO TOKEN NEEDED)
    // -------------------------------------------------------------
    case 'qr_get_menu': {
      const { tenant_code } = payload || {};
      const tenant = db.getTenant();
      const settings = db.getPengaturan();

      // In mock mode or real, verify tenant code
      const computedMenu = db.computeAllMenuStock();

      return {
        ok: true,
        data: {
          tenant: {
            name: settings.nama_usaha || tenant.name,
            code: tenant.code,
            alamat: settings.alamat,
            telepon: settings.telepon,
            pajak_persen: settings.pajak_aktif ? settings.pajak_persen : 0,
            pajak_aktif: settings.pajak_aktif,
          },
          categories: db.getCategories(),
          menu: computedMenu.filter((m) => m.tersedia),
        },
      };
    }

    case 'qr_create_order': {
      const { tenant_code, order } = payload || {};
      if (!order || !order.items || order.items.length === 0) {
        return { ok: false, error: 'Keranjang belanja kosong.' };
      }

      const orders = db.getOrders();
      const newOrder: Order = {
        ...order,
        id: `ord-qr-${Date.now()}`,
        status: 'belum_dibayar',
        sumber: 'qr_customer',
        kasir_nama: `QR Meja ${order.nomor_meja || '-'}`,
        waktu_pesan: new Date().toISOString(),
      };

      // Deduct ingredient stock according to recipe
      const bahanList = db.getBahan();
      const komposisiList = db.getKomposisi();
      const logs = db.getStokLogs();
      const newLogs: StokLog[] = [];

      for (const item of newOrder.items) {
        const comps = komposisiList.filter((c) => c.menu_id === item.menu_id);
        if (comps.length > 0) {
          for (const comp of comps) {
            const bahan = bahanList.find((b) => b.id === comp.bahan_id);
            if (bahan) {
              const amountDeducted = comp.jumlah * item.qty;
              bahan.stok_saat_ini -= amountDeducted;
              newLogs.push({
                id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                bahan_id: bahan.id,
                bahan_nama: bahan.nama,
                perubahan: -amountDeducted,
                stok_akhir: bahan.stok_saat_ini,
                tipe: 'keluar_order',
                keterangan: `QR Meja ${newOrder.nomor_meja} (${item.qty}x ${item.menu_nama})`,
                waktu: new Date().toISOString(),
                petugas_nama: `QR Meja ${newOrder.nomor_meja}`,
              });
            }
          }
        }
      }

      db.saveBahan(bahanList);
      if (newLogs.length > 0) {
        db.saveStokLogs([...newLogs, ...logs]);
      }

      db.saveOrders([newOrder, ...orders]);
      return { ok: true, data: { order: newOrder } };
    }

    // -------------------------------------------------------------
    // PHASE 3: REKAP PENJUALAN (ALL ROLES)
    // -------------------------------------------------------------
    case 'get_rekap_penjualan': {
      const { period = '7days' } = payload || {};
      const orders = db.getOrders();
      const voidLogs = db.getVoidLogs();
      const menuItems = db.getMenuItems();

      // Compute date cutoff
      const now = new Date();
      let cutoff = new Date();
      if (period === 'today') {
        cutoff.setHours(0, 0, 0, 0);
      } else if (period === '7days') {
        cutoff.setDate(now.getDate() - 7);
      } else if (period === '30days') {
        cutoff.setDate(now.getDate() - 30);
      } else if (period === 'month') {
        cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      // Filter orders in period
      const filteredOrders = orders.filter((o) => {
        const d = new Date(o.waktu_pesan);
        return d >= cutoff;
      });

      const completedOrders = filteredOrders.filter((o) => o.status === 'selesai');
      const totalOmzet = completedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
      const totalTransaksi = completedOrders.length;
      const avgOrder = totalTransaksi > 0 ? Math.round(totalOmzet / totalTransaksi) : 0;

      // Best sellers
      const itemMap: { [menuId: string]: { nama: string; qty: number; revenue: number; gambar?: string } } = {};
      for (const ord of completedOrders) {
        for (const item of ord.items) {
          if (!itemMap[item.menu_id]) {
            const m = menuItems.find((x) => x.id === item.menu_id);
            itemMap[item.menu_id] = {
              nama: item.menu_nama,
              qty: 0,
              revenue: 0,
              gambar: m?.gambar || '☕',
            };
          }
          itemMap[item.menu_id].qty += item.qty;
          itemMap[item.menu_id].revenue += item.subtotal;
        }
      }

      const bestSellers = Object.keys(itemMap)
        .map((menuId) => ({
          menu_id: menuId,
          menu_nama: itemMap[menuId].nama,
          gambar: itemMap[menuId].gambar,
          total_qty: itemMap[menuId].qty,
          total_revenue: itemMap[menuId].revenue,
        }))
        .sort((a, b) => b.total_qty - a.total_qty)
        .slice(0, 6);

      // Payment Breakdown
      const methods: { [k: string]: { count: number; total: number } } = {
        tunai: { count: 0, total: 0 },
        qris: { count: 0, total: 0 },
        transfer: { count: 0, total: 0 },
      };

      for (const ord of completedOrders) {
        const m = ord.pembayaran?.metode || 'tunai';
        if (!methods[m]) methods[m] = { count: 0, total: 0 };
        methods[m].count += 1;
        methods[m].total += ord.total;
      }

      const paymentBreakdown = [
        {
          metode: 'tunai' as const,
          label: 'Tunai (Cash)',
          count: methods.tunai.count,
          total_nominal: methods.tunai.total,
          percentage: totalOmzet > 0 ? Math.round((methods.tunai.total / totalOmzet) * 100) : 0,
        },
        {
          metode: 'qris' as const,
          label: 'QRIS',
          count: methods.qris.count,
          total_nominal: methods.qris.total,
          percentage: totalOmzet > 0 ? Math.round((methods.qris.total / totalOmzet) * 100) : 0,
        },
        {
          metode: 'transfer' as const,
          label: 'Transfer Bank',
          count: methods.transfer.count,
          total_nominal: methods.transfer.total,
          percentage: totalOmzet > 0 ? Math.round((methods.transfer.total / totalOmzet) * 100) : 0,
        },
      ];

      // Void & Refund summary
      const periodVoidLogs = voidLogs.filter((v) => new Date(v.waktu) >= cutoff);
      const voidItems = periodVoidLogs.filter((v) => v.tipe === 'void');
      const refundItems = periodVoidLogs.filter((v) => v.tipe === 'refund');

      // Hourly Distribution (08:00 to 22:00)
      const hourly: { [hour: number]: { count: number; omzet: number } } = {};
      for (let h = 8; h <= 22; h++) {
        hourly[h] = { count: 0, omzet: 0 };
      }
      for (const ord of completedOrders) {
        const h = new Date(ord.waktu_pesan).getHours();
        if (hourly[h]) {
          hourly[h].count += 1;
          hourly[h].omzet += ord.total;
        }
      }

      const hourlyDistribution = Object.keys(hourly).map((h) => {
        const hourNum = parseInt(h, 10);
        return {
          hour: hourNum,
          label: `${String(hourNum).padStart(2, '0')}:00`,
          order_count: hourly[hourNum].count,
          total_omzet: hourly[hourNum].omzet,
        };
      });

      // Daily Trends for past 7 days
      const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      const dailyTrends = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const ymd = d.toISOString().split('T')[0];
        const dayLabel = dayNames[d.getDay()];

        const dayOrders = orders.filter((o) => {
          return o.status === 'selesai' && o.waktu_pesan.startsWith(ymd);
        });

        const dayTotal = dayOrders.reduce((sum, o) => sum + o.total, 0);
        dailyTrends.push({
          date: ymd,
          dayLabel,
          total_omzet: dayTotal,
          order_count: dayOrders.length,
        });
      }

      const rekapData: RekapPenjualanData = {
        periode: period,
        total_omzet: totalOmzet,
        total_transaksi: totalTransaksi,
        rata_rata_transaksi: avgOrder,
        best_sellers: bestSellers,
        metode_pembayaran: paymentBreakdown,
        void_count: voidItems.length,
        void_nominal: voidItems.reduce((sum, v) => sum + v.nominal, 0),
        refund_count: refundItems.length,
        refund_nominal: refundItems.reduce((sum, v) => sum + v.nominal, 0),
        hourly_distribution: hourlyDistribution,
        daily_trends: dailyTrends,
      };

      return { ok: true, data: rekapData };
    }

    // -------------------------------------------------------------
    // PHASE 3: LAPORAN KEUANGAN (OWNER & ADMIN ONLY)
    // -------------------------------------------------------------
    case 'get_laporan_keuangan': {
      // Role checking
      const userId = token ? token.split('-')[2] : '';
      const user = DEMO_USERS.find((u) => u.id === userId) || DEMO_USERS[0];
      if (user.role === 'staff') {
        return {
          ok: false,
          error: 'Akses ditolak: Laporan Keuangan hanya dapat diakses oleh Owner dan Admin.',
        };
      }

      const { period = 'month' } = payload || {};
      const orders = db.getOrders();
      const voidLogs = db.getVoidLogs();
      const expenses = db.getPengeluaran();
      const expCats = db.getPengeluaranCategories();

      const now = new Date();
      let cutoff = new Date();
      if (period === 'today') {
        cutoff.setHours(0, 0, 0, 0);
      } else if (period === '7days') {
        cutoff.setDate(now.getDate() - 7);
      } else if (period === '30days') {
        cutoff.setDate(now.getDate() - 30);
      } else if (period === 'month') {
        cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
      }

      // Sales in period
      const completedOrders = orders.filter((o) => o.status === 'selesai' && new Date(o.waktu_pesan) >= cutoff);
      const grossSales = completedOrders.reduce((sum, o) => sum + o.total, 0);

      // Refunds in period
      const periodRefunds = voidLogs.filter((v) => v.tipe === 'refund' && new Date(v.waktu) >= cutoff);
      const totalRefund = periodRefunds.reduce((sum, v) => sum + v.nominal, 0);

      const netSales = grossSales - totalRefund;

      // Expenses in period
      const periodExpenses = expenses.filter((e) => new Date(e.tanggal) >= cutoff);
      const totalExpenses = periodExpenses.reduce((sum, e) => sum + e.nominal, 0);

      const netProfit = netSales - totalExpenses;
      const profitMargin = netSales > 0 ? Math.round((netProfit / netSales) * 100) : 0;

      // Expense per category
      const catMap: { [catId: string]: number } = {};
      for (const e of periodExpenses) {
        catMap[e.kategori_id] = (catMap[e.kategori_id] || 0) + e.nominal;
      }

      const expenseByCategory = expCats.map((cat) => {
        const total = catMap[cat.id] || 0;
        return {
          kategori_nama: cat.nama,
          total,
          percentage: totalExpenses > 0 ? Math.round((total / totalExpenses) * 100) : 0,
        };
      }).filter((c) => c.total > 0);

      const reportData: LaporanKeuanganData = {
        periode: period,
        pendapatan_kotor: grossSales,
        total_refund: totalRefund,
        pendapatan_bersih: netSales,
        total_pengeluaran: totalExpenses,
        laba_bersih: netProfit,
        profit_margin_persen: profitMargin,
        pengeluaran_list: periodExpenses.sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()),
        pengeluaran_per_kategori: expenseByCategory,
      };

      return {
        ok: true,
        data: {
          report: reportData,
          categories: expCats,
        },
      };
    }

    case 'save_pengeluaran': {
      const userId = token ? token.split('-')[2] : '';
      const user = DEMO_USERS.find((u) => u.id === userId) || DEMO_USERS[0];
      if (user.role === 'staff') {
        return { ok: false, error: 'Akses ditolak: Hanya Owner dan Admin yang dapat mencatat pengeluaran.' };
      }

      const expenseItem: Pengeluaran = payload?.pengeluaran;
      if (!expenseItem || !expenseItem.keterangan || !expenseItem.nominal) {
        return { ok: false, error: 'Keterangan dan nominal pengeluaran wajib diisi.' };
      }

      const expenses = db.getPengeluaran();
      const categories = db.getPengeluaranCategories();
      const cat = categories.find((c) => c.id === expenseItem.kategori_id);
      if (cat) expenseItem.kategori_nama = cat.nama;

      let updatedList: Pengeluaran[];
      if (expenseItem.id) {
        updatedList = expenses.map((e) => (e.id === expenseItem.id ? expenseItem : e));
      } else {
        expenseItem.id = `exp-${Date.now()}`;
        expenseItem.tanggal = expenseItem.tanggal || new Date().toISOString();
        expenseItem.petugas_nama = user.name;
        updatedList = [expenseItem, ...expenses];
      }

      db.savePengeluaran(updatedList);
      return { ok: true, data: { pengeluaran: expenseItem } };
    }

    case 'delete_pengeluaran': {
      const userId = token ? token.split('-')[2] : '';
      const user = DEMO_USERS.find((u) => u.id === userId) || DEMO_USERS[0];
      if (user.role === 'staff') {
        return { ok: false, error: 'Akses ditolak.' };
      }

      const { id } = payload || {};
      const expenses = db.getPengeluaran().filter((e) => e.id !== id);
      db.savePengeluaran(expenses);
      return { ok: true, data: { id } };
    }

    case 'delete_kategori_pengeluaran': {
      const { id } = payload || {};
      if (db.getPengeluaran().some((expense) => expense.kategori_id === id)) return { ok: false, error: 'Kategori masih dipakai pengeluaran.' };
      db.savePengeluaranCategories(db.getPengeluaranCategories().filter((category) => category.id !== id));
      return { ok: true, data: { id } };
    }

    case 'save_kategori_pengeluaran': {
      const { nama } = payload || {};
      if (!nama || !nama.trim()) {
        return { ok: false, error: 'Nama kategori pengeluaran wajib diisi.' };
      }
      const cats = db.getPengeluaranCategories();
      const newCat: KategoriPengeluaran = {
        id: `kp-${Date.now()}`,
        nama: nama.trim(),
      };
      db.savePengeluaranCategories([...cats, newCat]);
      return { ok: true, data: { category: newCat } };
    }

    // -------------------------------------------------------------
    // PHASE 4: KELOLA STAFF & PENGGUNA
    // -------------------------------------------------------------
    case 'get_staff_list': {
      const users = db.getUsers();
      return { ok: true, data: { users } };
    }

    case 'save_staff': {
      const userId = token ? token.split('-')[2] : '';
      const currentUser = db.getUsers().find((u) => u.id === userId) || db.getUsers()[0];
      if (currentUser.role === 'staff') {
        return { ok: false, error: 'Akses ditolak: Hanya Owner dan Admin yang dapat mengelola staff.' };
      }

      const staffData: Partial<User> = payload?.staff;
      if (!staffData || !staffData.name || !staffData.email) {
        return { ok: false, error: 'Nama dan email/username staff wajib diisi.' };
      }

      // Only owner can assign admin role
      if (staffData.role === 'admin' && currentUser.role !== 'owner') {
        return { ok: false, error: 'Hanya Owner yang dapat mengangkat staff menjadi Admin.' };
      }

      const users = db.getUsers();
      let updatedUser: User;
      let newUsers: User[];

      if (staffData.id) {
        // Edit existing
        const target = users.find((u) => u.id === staffData.id);
        if (!target) return { ok: false, error: 'Staff tidak ditemukan.' };
        if (target.role === 'owner' && currentUser.role !== 'owner') {
          return { ok: false, error: 'Tidak dapat mengubah data akun Owner.' };
        }

        updatedUser = {
          ...target,
          name: staffData.name.trim(),
          email: staffData.email.trim().toLowerCase(),
          role: staffData.role || target.role,
          is_active: staffData.is_active !== undefined ? staffData.is_active : target.is_active,
          ...(staffData.password ? { password: staffData.password.trim() } : {}),
        };
        newUsers = users.map((u) => (u.id === updatedUser.id ? updatedUser : u));
      } else {
        // Create new
        const exists = users.some((u) => u.email.toLowerCase() === staffData.email!.trim().toLowerCase());
        if (exists) {
          return { ok: false, error: 'Email atau username ini sudah terdaftar.' };
        }

        updatedUser = {
          id: `user-${Date.now()}`,
          tenant_id: currentUser.tenant_id,
          name: staffData.name.trim(),
          email: staffData.email.trim().toLowerCase(),
          role: staffData.role || 'staff',
          is_active: true,
          created_at: new Date().toISOString(),
          password: staffData.password?.trim() || 'password123',
        };
        newUsers = [...users, updatedUser];
      }

      db.saveUsers(newUsers);
      return { ok: true, data: { user: updatedUser } };
    }

    case 'toggle_staff_status': {
      const userId = token ? token.split('-')[2] : '';
      const currentUser = db.getUsers().find((u) => u.id === userId) || db.getUsers()[0];
      if (currentUser.role === 'staff') {
        return { ok: false, error: 'Akses ditolak.' };
      }

      const { id } = payload || {};
      const users = db.getUsers();
      const target = users.find((u) => u.id === id);
      if (!target) return { ok: false, error: 'Staff tidak ditemukan.' };
      if (target.role === 'owner') {
        return { ok: false, error: 'Akun Owner tidak dapat dinonaktifkan.' };
      }
      if (target.id === currentUser.id) {
        return { ok: false, error: 'Anda tidak dapat menonaktifkan akun Anda sendiri.' };
      }

      const updatedUsers = users.map((u) => (u.id === id ? { ...u, is_active: !u.is_active } : u));
      db.saveUsers(updatedUsers);
      return { ok: true, data: { user: updatedUsers.find((u) => u.id === id) } };
    }

    case 'delete_staff': {
      const userId = token ? token.split('-')[2] : '';
      const currentUser = db.getUsers().find((u) => u.id === userId) || db.getUsers()[0];
      if (currentUser.role !== 'owner') {
        return { ok: false, error: 'Akses ditolak: Hanya Owner yang dapat menghapus staff permanen.' };
      }

      const { id } = payload || {};
      const users = db.getUsers();
      const target = users.find((u) => u.id === id);
      if (!target) return { ok: false, error: 'Staff tidak ditemukan.' };
      if (target.role === 'owner') return { ok: false, error: 'Tidak dapat menghapus Owner.' };
      if (target.id === currentUser.id) return { ok: false, error: 'Tidak dapat menghapus diri sendiri.' };

      const remainingUsers = users.filter((u) => u.id !== id);
      db.saveUsers(remainingUsers);
      return { ok: true, data: { id } };
    }

    // -------------------------------------------------------------
    // PHASE 4: JADWAL SHIFT & TUGAS MASAK
    // -------------------------------------------------------------
    case 'get_jadwal_data': {
      const shifts = db.getShifts();
      const jadwal = db.getJadwal();
      const tugasMasak = db.getTugasMasak();
      const allowedRoles = db.getValue<UserRole[]>('jadwal_roles', ['staff']);
      const staff = db.getUsers().filter((u) => u.is_active && allowedRoles.includes(u.role));

      return {
        ok: true,
        data: {
          shifts,
          jadwal,
          tugas_masak: tugasMasak,
          staff,
          allowed_roles: allowedRoles,
        },
      };
    }

    case 'save_jadwal_roles': {
      const userId = token ? token.split('-')[2] : '';
      const currentUser = db.getUsers().find((u) => u.id === userId) || db.getUsers()[0];
      if (currentUser.role !== 'owner') {
        return { ok: false, error: 'Hanya Owner yang dapat mengatur role jadwal.' };
      }
      const roles = (payload?.roles || []).filter((role: UserRole) => role === 'staff' || role === 'admin');
      if (!roles.length) return { ok: false, error: 'Pilih minimal satu role untuk jadwal.' };
      db.setValue('jadwal_roles', roles);
      return { ok: true, data: { allowed_roles: roles } };
    }

    case 'save_shift': {
      const shiftItem: Shift = payload?.shift;
      if (!shiftItem || !shiftItem.nama || !shiftItem.jam_mulai || !shiftItem.jam_selesai) {
        return { ok: false, error: 'Nama shift dan jam operasional wajib diisi.' };
      }
      const shifts = db.getShifts();
      let updatedShifts: Shift[];
      if (shiftItem.id) {
        updatedShifts = shifts.map((s) => (s.id === shiftItem.id ? shiftItem : s));
      } else {
        shiftItem.id = `sh-${Date.now()}`;
        updatedShifts = [...shifts, shiftItem];
      }
      db.saveShifts(updatedShifts);
      return { ok: true, data: { shift: shiftItem } };
    }

    case 'delete_shift': {
      const { id } = payload || {};
      if (db.getJadwal().some((item) => item.shift_id === id)) return { ok: false, error: 'Shift masih digunakan pada jadwal.' };
      const shifts = db.getShifts().filter((s) => s.id !== id);
      db.saveShifts(shifts);
      return { ok: true, data: { id } };
    }

    case 'save_jadwal_item': {
      const item: Partial<JadwalMinggu> = payload?.jadwal;
      if (!item || !item.hari || !item.shift_id || !item.user_id) {
        return { ok: false, error: 'Hari, shift, dan petugas staff wajib dipilih.' };
      }

      const shifts = db.getShifts();
      const staffList = db.getUsers();
      const shift = shifts.find((s) => s.id === item.shift_id);
      const user = staffList.find((u) => u.id === item.user_id);

      const resolvedItem: JadwalMinggu = {
        id: item.id || `jdw-${Date.now()}`,
        hari: item.hari as any,
        tanggal: item.tanggal,
        shift_id: item.shift_id,
        shift_nama: shift?.nama || 'Shift',
        user_id: item.user_id,
        user_name: user?.name || item.user_name || 'Staff',
      };

      const jadwal = db.getJadwal();
      let updatedList: JadwalMinggu[];
      if (item.id) {
        updatedList = jadwal.map((j) => (j.id === item.id ? resolvedItem : j));
      } else {
        updatedList = [...jadwal, resolvedItem];
      }
      db.saveJadwal(updatedList);
      return { ok: true, data: { jadwal: resolvedItem } };
    }

    case 'delete_jadwal_item': {
      const { id } = payload || {};
      const jadwal = db.getJadwal().filter((j) => j.id !== id);
      db.saveJadwal(jadwal);
      return { ok: true, data: { id } };
    }

    case 'save_tugas_masak': {
      const tugas: Partial<TugasMasak> = payload?.tugas;
      if (!tugas || !tugas.hari || !tugas.user_id || !tugas.catatan) {
        return { ok: false, error: 'Hari, penanggung jawab, dan catatan tugas masak wajib diisi.' };
      }

      const staffList = db.getUsers();
      const user = staffList.find((u) => u.id === tugas.user_id);

      const resolvedTugas: TugasMasak = {
        id: tugas.id || `tm-${Date.now()}`,
        hari: tugas.hari as any,
        tanggal: tugas.tanggal,
        user_id: tugas.user_id,
        user_name: user?.name || tugas.user_name || 'Staff',
        catatan: tugas.catatan.trim(),
        waktu_target: tugas.waktu_target || 'Sebelum operasional',
      };

      const list = db.getTugasMasak();
      let updated: TugasMasak[];
      if (tugas.id) {
        updated = list.map((t) => (t.id === tugas.id ? resolvedTugas : t));
      } else {
        updated = [...list, resolvedTugas];
      }
      db.saveTugasMasak(updated);
      return { ok: true, data: { tugas: resolvedTugas } };
    }

    case 'delete_tugas_masak': {
      const { id } = payload || {};
      const list = db.getTugasMasak().filter((t) => t.id !== id);
      db.saveTugasMasak(list);
      return { ok: true, data: { id } };
    }

    // -------------------------------------------------------------
    // PHASE 4: CHECKLIST OPERASIONAL HARIAN
    // -------------------------------------------------------------
    case 'get_checklist_data': {
      const { tanggal = new Date().toISOString().split('T')[0] } = payload || {};
      const categories = db.getChecklistKategori();
      const tasks = db.getChecklistTugas();
      const allLogs = db.getChecklistLogs();
      const dayLogs = allLogs.filter((l) => l.tanggal === tanggal);

      return {
        ok: true,
        data: {
          categories,
          tasks,
          logs: dayLogs,
          tanggal,
        },
      };
    }

    case 'toggle_checklist_task': {
      const { tugas_id, tanggal = new Date().toISOString().split('T')[0] } = payload || {};
      const today = new Date().toISOString().split('T')[0];
      if (!tugas_id) return { ok: false, error: 'ID tugas tidak valid.' };
      if (tanggal !== today) return { ok: false, error: 'Checklist hanya dapat diubah pada hari ini.' };

      const userId = token ? token.split('-')[2] : '';
      const user = db.getUsers().find((u) => u.id === userId) || db.getUsers()[0];

      const allLogs = db.getChecklistLogs();
      const existingIndex = allLogs.findIndex((l) => l.tugas_id === tugas_id && l.tanggal === tanggal);

      let updatedLogs: ChecklistLog[];
      let updatedItem: ChecklistLog;

      if (existingIndex >= 0) {
        const existing = allLogs[existingIndex];
        updatedItem = {
          ...existing,
          selesai: !existing.selesai,
          petugas_nama: user.name,
          waktu_selesai: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        };
        updatedLogs = allLogs.map((l, idx) => (idx === existingIndex ? updatedItem : l));
      } else {
        updatedItem = {
          id: `chk-log-${Date.now()}`,
          tugas_id,
          tanggal,
          selesai: true,
          petugas_nama: user.name,
          waktu_selesai: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        };
        updatedLogs = [...allLogs, updatedItem];
      }

      db.saveChecklistLogs(updatedLogs);
      return { ok: true, data: { log: updatedItem } };
    }

    case 'save_checklist_task': {
      const taskItem: Partial<ChecklistTugas> = payload?.task;
      if (!taskItem || !taskItem.judul || !taskItem.kategori_id) {
        return { ok: false, error: 'Judul tugas dan kategori wajib diisi.' };
      }

      const tasks = db.getChecklistTugas();
      let updatedTasks: ChecklistTugas[];
      let resolvedTask: ChecklistTugas;

      if (taskItem.id) {
        resolvedTask = {
          id: taskItem.id,
          kategori_id: taskItem.kategori_id,
          judul: taskItem.judul.trim(),
        };
        updatedTasks = tasks.map((t) => (t.id === taskItem.id ? resolvedTask : t));
      } else {
        resolvedTask = {
          id: `chk-t-${Date.now()}`,
          kategori_id: taskItem.kategori_id,
          judul: taskItem.judul.trim(),
        };
        updatedTasks = [...tasks, resolvedTask];
      }

      db.saveChecklistTugas(updatedTasks);
      return { ok: true, data: { task: resolvedTask } };
    }

    case 'delete_checklist_task': {
      const { id } = payload || {};
      const tasks = db.getChecklistTugas().filter((t) => t.id !== id);
      db.saveChecklistTugas(tasks);
      return { ok: true, data: { id } };
    }

    case 'save_checklist_kategori': {
      const { nama } = payload || {};
      if (!nama || !nama.trim()) {
        return { ok: false, error: 'Nama kategori checklist wajib diisi.' };
      }
      const cats = db.getChecklistKategori();
      const newCat: ChecklistKategori = {
        id: `chk-cat-${Date.now()}`,
        nama: nama.trim(),
      };
      db.saveChecklistKategori([...cats, newCat]);
      return { ok: true, data: { category: newCat, categories: db.getChecklistKategori() } };
    }

    case 'delete_checklist_kategori': {
      const { id } = payload || {};
      if (db.getChecklistTugas().some((task) => task.kategori_id === id)) return { ok: false, error: 'Kategori masih memiliki butir tugas.' };
      const cats = db.getChecklistKategori().filter((c) => c.id !== id);
      db.saveChecklistKategori(cats);
      return { ok: true, data: { id } };
    }

    case 'reset_checklist_today': {
      const { tanggal = new Date().toISOString().split('T')[0] } = payload || {};
      if (tanggal !== new Date().toISOString().split('T')[0]) return { ok: false, error: 'Hanya checklist hari ini yang dapat direset.' };
      const allLogs = db.getChecklistLogs();
      const filtered = allLogs.filter((l) => l.tanggal !== tanggal);
      db.saveChecklistLogs(filtered);
      return { ok: true, data: { tanggal } };
    }

    // -------------------------------------------------------------
    // PHASE 5: CHATBOT (MOCK MODE CANNED ANSWERS)
    // -------------------------------------------------------------
    case 'chat': {
      const { message } = payload || {};
      const q = String(message || '').toLowerCase();
      const user = token && db.getUsers().find((candidate) => token === `mock-token-${candidate.id}` || token.startsWith(`mock-token-${candidate.id}-`));
      if (!user || !user.is_active || (user.role !== 'owner' && user.role !== 'admin')) {
        return { ok: false, error: 'Akses ditolak: Chatbot hanya untuk Owner dan Admin.' };
      }

      // Financial query for Owner/Admin
      if (q.includes('omzet') || q.includes('penjualan') || q.includes('laba') || q.includes('untung')) {
        const orders = db.getOrders().filter((o) => o.status === 'selesai');
        const total = orders.reduce((acc, o) => acc + (o.pembayaran?.total_bayar || o.total), 0);
        const aov = orders.length > 0 ? Math.round(total / orders.length) : 0;
        return {
          ok: true,
          data: {
            reply: `📊 **Rekap Penjualan Hari Ini (Mock Mode)**:\n\n• **Total Omzet**: Rp ${total.toLocaleString('id-ID')}\n• **Transaksi Lunas**: ${orders.length} struk\n• **Rata-Rata Transaksi (AOV)**: Rp ${aov.toLocaleString('id-ID')}\n• **Status**: Data aktual dari simulasi kasir.`,
            tools_used: ['get_rekap_penjualan'],
          },
        };
      }

      // Stock Query
      if (q.includes('stok') && (q.includes('bahan') || q.includes('menipis') || q.includes('habis') || q.includes('gudang'))) {
        const bahan = db.getBahan();
        const low = bahan.filter((b) => b.stok_saat_ini <= b.batas_minimum);
        return {
          ok: true,
          data: {
            reply: low.length > 0
              ? `⚠️ **Peringatan Stok Bahan Baku (Mock Mode)**:\n\n` +
                low.map((b) => `• **${b.nama}**: Sisa **${b.stok_saat_ini} ${b.satuan}** (Batas min: ${b.batas_minimum} ${b.satuan}) — *${b.stok_saat_ini <= 0 ? 'HABIS' : 'MENIPIS'}*`).join('\n') +
                `\n\n💡 *Disarankan segera melakukan restock bahan baku ke supplier.*`
              : '✅ Seluruh stok bahan baku di gudang kafe saat ini berada dalam kondisi aman.',
            tools_used: ['get_stok_bahan'],
          },
        };
      }

      // Menu / Sisa Porsi Query
      if (q.includes('menu') || q.includes('porsi') || q.includes('terlaris') || q.includes('resep')) {
        const menu = db.computeAllMenuStock();
        return {
          ok: true,
          data: {
            reply: `☕ **Ketersediaan Porsi Menu (Mock Mode)**:\n\n` +
              menu.slice(0, 6).map((m) => `• **${m.nama}**: Sisa **${m.stok ?? 0} porsi** (Rp ${m.harga.toLocaleString('id-ID')}) — ${m.tersedia ? 'Tersedia' : 'Nonaktif'}`).join('\n') +
              `\n\n*Porsi dihitung otomatis dari sisa stok bahan baku pembatas.*`,
            tools_used: ['get_stok_menu'],
          },
        };
      }

      // Recent Orders Query
      if (q.includes('order') || q.includes('pesanan') || q.includes('struk') || q.includes('transaksi')) {
        const orders = db.getOrders().slice(0, 5);
        return {
          ok: true,
          data: {
            reply: `📋 **5 Pesanan Transaksi Terbaru (Mock Mode)**:\n\n` +
              orders.map((o) => `• **Struk #${o.nomor_struk}** (${o.tipe.toUpperCase()} - Meja ${o.nomor_meja || '-'}): Rp ${o.total.toLocaleString('id-ID')} • *Status: ${o.status.toUpperCase()}*`).join('\n'),
            tools_used: ['get_order_terbaru'],
          },
        };
      }

      // General fallback
      return {
        ok: true,
        data: {
          reply: `Halo! Saya adalah **NGASIRAN AI Assistant** (Mode Demo Mock) 🤖.\n\nSaya dapat membantu Anda mengecek:\n• *"Berapa omzet kasir hari ini?"*\n• *"Stok bahan apa saja yang menipis?"*\n• *"Berapa sisa porsi menu yang bisa dibuat?"*\n• *"Tampilkan pesanan transaksi terbaru."*\n\nSilakan tanyakan hal seputar operasional kafe Anda!`,
          tools_used: [],
        },
      };
    }

    default:
      return { ok: false, error: `Action '${action}' tidak dikenali di mock API.` };
  }
}
