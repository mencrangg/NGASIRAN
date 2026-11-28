/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN POS - Phase 3: Rekap Penjualan & Laporan Keuangan (Laba / Rugi)
 * Built with Neo-Brutalist Kinetic POS design system.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  CreditCard,
  Plus,
  Trash2,
  Download,
  Printer,
  Lock,
  AlertTriangle,
  RotateCcw,
  Clock,
  Award,
  Layers,
  Receipt,
  Calendar,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import {
  RekapPenjualanData,
  LaporanKeuanganData,
  KategoriPengeluaran,
  Pengeluaran,
  ApiResponse,
} from '../types';
import { formatRupiah } from '../lib/currency';
import { Button } from '../components/common/Button';
import { Chip } from '../components/common/Chip';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';

type PeriodType = 'today' | '7days' | '30days' | 'month';

export const Rekap: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'penjualan' | 'keuangan'>('penjualan');
  const [period, setPeriod] = useState<PeriodType>('today');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Data states
  const [rekapData, setRekapData] = useState<RekapPenjualanData | null>(null);
  const [laporanData, setLaporanData] = useState<LaporanKeuanganData | null>(null);
  const [expenseCategories, setExpenseCategories] = useState<KategoriPengeluaran[]>([]);

  // Modals
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form states for Expense
  const [expenseKeterangan, setExpenseKeterangan] = useState('');
  const [expenseNominal, setExpenseNominal] = useState('');
  const [expenseKategoriId, setExpenseKategoriId] = useState('');
  const [expenseTanggal, setExpenseTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [isSubmittingExpense, setIsSubmittingExpense] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3000);
  };

  // Load data whenever tab or period changes
  const fetchData = async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      if (activeTab === 'penjualan') {
        const res: ApiResponse<RekapPenjualanData> = await apiRequest('get_rekap_penjualan', { period });
        if (res.ok && res.data) {
          setRekapData(res.data);
        } else {
          setErrorMsg(res.error || 'Gagal memuat data rekap penjualan.');
        }
      } else {
        if (!isOwnerOrAdmin) {
          setIsLoading(false);
          return;
        }
        const res: ApiResponse<{ report: LaporanKeuanganData; categories: KategoriPengeluaran[] }> =
          await apiRequest('get_laporan_keuangan', { period });
        if (res.ok && res.data) {
          setLaporanData(res.data.report);
          setExpenseCategories(res.data.categories);
          if (res.data.categories.length > 0 && !expenseKategoriId) {
            setExpenseKategoriId(res.data.categories[0].id);
          }
        } else {
          setErrorMsg(res.error || 'Gagal memuat laporan keuangan.');
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab, period]);

  // Handle Save Expense
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNominal = parseInt(expenseNominal.replace(/\D/g, ''), 10);
    if (!expenseKeterangan.trim() || !cleanNominal || cleanNominal <= 0) {
      alert('Harap isi keterangan dan nominal pengeluaran yang valid.');
      return;
    }

    setIsSubmittingExpense(true);
    try {
      const payload: Partial<Pengeluaran> = {
        keterangan: expenseKeterangan.trim(),
        nominal: cleanNominal,
        kategori_id: expenseKategoriId,
        tanggal: new Date(expenseTanggal).toISOString(),
        petugas_nama: user?.name || 'Kasir',
      };

      const res = await apiRequest('save_pengeluaran', { pengeluaran: payload });
      if (res.ok) {
        setIsExpenseModalOpen(false);
        setExpenseKeterangan('');
        setExpenseNominal('');
        showToast('Pengeluaran berhasil dicatat!');
        fetchData();
      } else {
        alert(res.error || 'Gagal menyimpan pengeluaran.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan pengeluaran.');
    } finally {
      setIsSubmittingExpense(false);
    }
  };

  // Handle Delete Expense
  const handleDeleteExpense = async (id: string) => {
    try {
      const res = await apiRequest('delete_pengeluaran', { id });
      if (res.ok) {
        setDeleteConfirmId(null);
        showToast('Catatan pengeluaran dihapus.');
        fetchData();
      } else {
        alert(res.error || 'Gagal menghapus pengeluaran.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus pengeluaran.');
    }
  };

  // Handle Add Category
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      const res = await apiRequest('save_kategori_pengeluaran', { nama: newCategoryName.trim() });
      if (res.ok && res.data?.category) {
        const newCat = res.data.category;
        setExpenseCategories((prev) => [...prev, newCat]);
        setExpenseKategoriId(newCat.id);
        setNewCategoryName('');
        setIsCategoryModalOpen(false);
        showToast(`Kategori "${newCat.nama}" ditambahkan!`);
      } else {
        alert(res.error || 'Gagal menambahkan kategori.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menambahkan kategori.');
    }
  };

  const handleDeleteExpenseCategory = async (id: string, nama: string) => {
    if (!confirm(`Hapus kategori "${nama}"? Kategori yang masih dipakai pengeluaran tidak dapat dihapus.`)) return;
    const res = await apiRequest('delete_kategori_pengeluaran', { id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus kategori.');
    setExpenseCategories((current) => current.filter((category) => category.id !== id));
    if (expenseKategoriId === id) setExpenseKategoriId('');
    showToast(`Kategori "${nama}" dihapus.`);
  };

  // Export to CSV with UTF-8 BOM
  const handleExportCSV = () => {
    if (!laporanData) return;

    const separator = ';';
    let csv = '\uFEFF'; // UTF-8 BOM for Microsoft Excel compatibility

    csv += `LAPORAN KEUANGAN NGASIRAN POS\n`;
    csv += `Periode${separator}${period.toUpperCase()}\n`;
    csv += `Tanggal Cetak${separator}${new Date().toLocaleString('id-ID')}\n\n`;

    csv += `RINGKASAN LABA / RUGI\n`;
    csv += `Komponen${separator}Nominal\n`;
    csv += `Pendapatan Kotor${separator}${laporanData.pendapatan_kotor}\n`;
    csv += `Total Refund${separator}-${laporanData.total_refund}\n`;
    csv += `Pendapatan Bersih${separator}${laporanData.pendapatan_bersih}\n`;
    csv += `Total Pengeluaran${separator}-${laporanData.total_pengeluaran}\n`;
    csv += `Laba Bersih${separator}${laporanData.laba_bersih}\n`;
    csv += `Profit Margin (%) ${separator}${laporanData.profit_margin_persen}%\n\n`;

    csv += `RINCIAN PENGELUARAN\n`;
    csv += `Tanggal${separator}Kategori${separator}Keterangan${separator}Petugas${separator}Nominal\n`;

    laporanData.pengeluaran_list.forEach((p) => {
      const dateStr = new Date(p.tanggal).toLocaleDateString('id-ID');
      const safeKeterangan = `"${p.keterangan.replace(/"/g, '""')}"`;
      csv += `${dateStr}${separator}${p.kategori_nama || '-'}${separator}${safeKeterangan}${separator}${p.petugas_nama}${separator}${p.nominal}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Laporan_Keuangan_Ngasiran_${period}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('File CSV berhasil diunduh!');
  };

  // Print PDF / Paper
  const handlePrint = () => {
    window.print();
  };

  // Calculate highest daily omzet for bar scaling
  const maxDailyOmzet = useMemo(() => {
    if (!rekapData || !rekapData.daily_trends.length) return 1;
    return Math.max(...rekapData.daily_trends.map((d) => d.total_omzet), 1);
  }, [rekapData]);

  // Calculate highest hourly count for peak scaling
  const maxHourlyCount = useMemo(() => {
    if (!rekapData || !rekapData.hourly_distribution.length) return 1;
    return Math.max(...rekapData.hourly_distribution.map((h) => h.order_count), 1);
  }, [rekapData]);

  return (
    <div className="flex-1 w-full p-3 sm:p-6 lg:px-8 space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 bg-[#121212] text-white px-4 py-2.5 rounded-[10px] border-[2px] border-white shadow-[2px_2px_0_#FFEA00] font-display font-black text-xs uppercase flex items-center gap-2 animate-bounce">
          <Check size={16} className="text-[#A3E635]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Banner & Switcher */}
      <div className="page-sticky-header bg-white rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#FFEA00] text-[#121212] px-2.5 py-0.5 rounded-full border-[1.5px] border-[#121212] font-display font-black text-[10px] uppercase tracking-wider">
              Analitik & Keuangan
            </span>
            <span className="text-xs text-neutral-500 font-mono">Asia/Jakarta</span>
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#121212] mt-1">
            Rekap & Laporan
          </h1>
          <p className="text-xs text-neutral-600 mt-0.5">
            Pantau arus omzet kasir, menu terlaris, dan pembukuan laba bersih harian.
          </p>
        </div>

        {/* Tab Buttons (Neo-Brutalist Pill Toggle) */}
        <div className="flex bg-[#FFF8E7] p-1.5 rounded-[12px] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('penjualan')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-[10px] font-display font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'penjualan'
                ? 'bg-[#FFEA00] text-[#121212] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]'
                : 'text-neutral-600 hover:text-[#121212]'
            }`}
          >
            <TrendingUp size={16} />
            <span>Rekap Penjualan</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('keuangan')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-[10px] font-display font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'keuangan'
                ? 'bg-[#2563EB] text-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]'
                : 'text-neutral-600 hover:text-[#121212]'
            }`}
          >
            <DollarSign size={16} />
            <span>Laporan Keuangan</span>
            {!isOwnerOrAdmin && <Lock size={12} className="text-neutral-400" />}
          </button>
        </div>
      </div>

      {/* Period Selector Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-display font-black uppercase text-neutral-500 mr-1 flex items-center gap-1">
          <Calendar size={14} /> Periode:
        </span>
        <Chip
          label="Hari Ini"
          active={period === 'today'}
          onClick={() => setPeriod('today')}
          color="yellow"
        />
        <Chip
          label="7 Hari Terakhir"
          active={period === '7days'}
          onClick={() => setPeriod('7days')}
          color="cobalt"
        />
        <Chip
          label="30 Hari Terakhir"
          active={period === '30days'}
          onClick={() => setPeriod('30days')}
          color="cobalt"
        />
        <Chip
          label="Bulan Ini"
          active={period === 'month'}
          onClick={() => setPeriod('month')}
          color="yellow"
        />
      </div>

      {/* Loading & Error States */}
      {isLoading && (
        <div className="bg-white rounded-[10px] border-[2.5px] border-[#121212] p-12 text-center shadow-[1px_1px_0_#121212]">
          <div className="w-12 h-12 bg-[#FFEA00] rounded-[12px] border-[2px] border-[#121212] flex items-center justify-center font-display font-black text-xl mx-auto animate-spin">
            NG!
          </div>
          <p className="font-display font-bold text-xs uppercase tracking-wider text-[#121212] mt-3">
            Menghitung kalkulasi data penjualan...
          </p>
        </div>
      )}

      {errorMsg && !isLoading && (
        <div className="bg-[#FFF1F2] border-[2.5px] border-[#FF5C8A] rounded-[12px] p-4 text-[#BA1A1A] text-sm flex items-start gap-3 shadow-[1px_1px_0_#121212]">
          <AlertTriangle size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Gagal Memuat Data</p>
            <p className="text-xs">{errorMsg}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-2 text-xs"
              onClick={fetchData}
              leftIcon={<RotateCcw size={14} />}
            >
              Coba Lagi
            </Button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: REKAP PENJUALAN                                         */}
      {/* ============================================================== */}
      {activeTab === 'penjualan' && rekapData && !isLoading && (
        <div className="space-y-6">
          {/* Top KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Card 1: Total Omzet */}
            <div className="bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-xs uppercase tracking-wider text-[#121212]">
                  Total Omzet Penjualan
                </span>
                <span className="p-1.5 bg-white rounded-[10px] border-[1.5px] border-[#121212]">
                  <TrendingUp size={16} />
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[#121212] tracking-tight">
                  {formatRupiah(rekapData.total_omzet)}
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] font-bold text-neutral-800">
                  <span className="w-2 h-2 rounded-full bg-[#121212]"></span>
                  <span>Pesanan Lunas ({period.toUpperCase()})</span>
                </div>
              </div>
            </div>

            {/* Card 2: Total Transaksi */}
            <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-xs uppercase tracking-wider text-neutral-600">
                  Total Transaksi
                </span>
                <span className="p-1.5 bg-[#FFF8E7] rounded-[10px] border-[1.5px] border-[#121212]">
                  <ShoppingBag size={16} />
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[#121212]">
                  {rekapData.total_transaksi}{' '}
                  <span className="text-sm font-bold text-neutral-500 font-sans">Struk</span>
                </div>
                <div className="text-[11px] text-neutral-600 mt-1">
                  Pesanan berstatus Selesai
                </div>
              </div>
            </div>

            {/* Card 3: Rata-Rata Transaksi (AOV) */}
            <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-xs uppercase tracking-wider text-neutral-600">
                  Rata-Rata Transaksi (AOV)
                </span>
                <span className="p-1.5 bg-[#FFF8E7] rounded-[10px] border-[1.5px] border-[#121212]">
                  <CreditCard size={16} />
                </span>
              </div>
              <div className="mt-3">
                <div className="font-display font-black text-2xl sm:text-3xl tabular-nums text-[#121212]">
                  {formatRupiah(rekapData.rata_rata_transaksi)}
                </div>
                <div className="text-[11px] text-neutral-600 mt-1">
                  Rata-rata belanja per meja / tamu
                </div>
              </div>
            </div>
          </div>

          {/* Void & Refund Alert Banner */}
          {(rekapData.void_count > 0 || rekapData.refund_count > 0) && (
            <div className="bg-[#FFF8E7] rounded-[12px] border-[2px] border-[#121212] p-3.5 shadow-[1px_1px_0_#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#FF5C8A] border border-[#121212] flex items-center justify-center text-white shrink-0">
                  <AlertTriangle size={16} />
                </div>
                <div>
                  <span className="font-display font-bold uppercase text-[#121212]">
                    Catatan Pembatalan & Retur:
                  </span>
                  <div className="text-neutral-600 mt-0.5">
                    {rekapData.void_count} Void Pesanan ({formatRupiah(rekapData.void_nominal)}) &bull;{' '}
                    {rekapData.refund_count} Retur Pengembalian Dana ({formatRupiah(rekapData.refund_nominal)})
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-white rounded border border-[#121212] font-mono font-bold text-[11px]">
                  Total Pembatalan: {formatRupiah(rekapData.void_nominal + rekapData.refund_nominal)}
                </span>
              </div>
            </div>
          )}

          {/* Visualisasi Tren 7 Hari (Bar Chart) */}
          <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-6 shadow-[1px_1px_0_#121212] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-base uppercase tracking-tight text-[#121212] flex items-center gap-2">
                  <TrendingUp size={18} className="text-[#2563EB]" />
                  <span>Tren Penjualan 7 Hari Terakhir</span>
                </h3>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Visualisasi grafik perbandingan omzet harian
                </p>
              </div>
            </div>

            {/* Custom Neo-Brutalist CSS Bar Chart */}
            <div className="pt-6 pb-2">
              <div className="h-44 sm:h-52 flex items-end justify-between gap-2 border-b-[2.5px] border-[#121212] px-2">
                {rekapData.daily_trends.map((item, idx) => {
                  const heightPercent = Math.max(
                    Math.round((item.total_omzet / maxDailyOmzet) * 100),
                    item.total_omzet > 0 ? 8 : 2
                  );
                  const isHighest = item.total_omzet === maxDailyOmzet && item.total_omzet > 0;

                  return (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center h-full justify-end group relative"
                    >
                      {/* Tooltip on hover */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-10 bg-[#121212] text-white px-2 py-1 rounded text-[10px] font-mono whitespace-nowrap pointer-events-none z-10 border border-white">
                        {item.date}: {formatRupiah(item.total_omzet)} ({item.order_count} struk)
                      </div>

                      {/* Bar Value on top for high bars */}
                      <span className="text-[10px] font-display font-bold tabular-nums text-neutral-700 mb-1 hidden sm:block">
                        {item.total_omzet > 0 ? `${Math.round(item.total_omzet / 1000)}k` : '0'}
                      </span>

                      {/* Bar Fill */}
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full max-w-[42px] rounded-t-[4px] border-x-[2px] border-t-[2px] border-[#121212] transition-all duration-300 ${
                          isHighest
                            ? 'bg-[#FFEA00] shadow-[2px_0_0_#121212]'
                            : item.total_omzet > 0
                            ? 'bg-[#2563EB]'
                            : 'bg-neutral-200'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Day Labels Under Bar Chart */}
              <div className="flex items-center justify-between gap-2 px-2 pt-2">
                {rekapData.daily_trends.map((item, idx) => (
                  <div key={idx} className="flex-1 text-center">
                    <span className="font-display font-black text-xs uppercase text-[#121212] block">
                      {item.dayLabel}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-500 block">
                      {item.date.split('-').slice(1).join('/')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Grid: Jam Sibuk (Rush Hour) + Breakdown Metode Pembayaran */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Rush Hour / Jam Sibuk */}
            <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-black text-sm uppercase tracking-tight text-[#121212] flex items-center gap-2">
                    <Clock size={16} className="text-[#FFEA00]" />
                    <span>Jam Sibuk (Rush Hour 08:00 - 22:00)</span>
                  </h3>
                  <p className="text-[11px] text-neutral-600">
                    Sebaran frekuensi order berdasarkan jam operasional
                  </p>
                </div>
              </div>

              {/* Hourly mini bars */}
              <div className="space-y-2 pt-2 max-h-[280px] overflow-y-auto pr-1">
                {rekapData.hourly_distribution.map((h) => {
                  const percent = Math.max(
                    Math.round((h.order_count / maxHourlyCount) * 100),
                    h.order_count > 0 ? 6 : 0
                  );
                  const isRush = h.order_count === maxHourlyCount && h.order_count > 0;

                  return (
                    <div key={h.hour} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-mono font-bold text-neutral-600 text-[11px]">
                        {h.label}
                      </span>
                      <div className="flex-1 bg-[#FFF8E7] h-5 rounded-[4px] border-[1.5px] border-[#121212] overflow-hidden p-0.5 relative">
                        <div
                          style={{ width: `${percent}%` }}
                          className={`h-full rounded-[2px] transition-all duration-300 ${
                            isRush ? 'bg-[#FF5C8A]' : 'bg-[#A3E635]'
                          }`}
                        />
                      </div>
                      <div className="w-20 text-right font-display font-bold tabular-nums">
                        {h.order_count > 0 ? (
                          <span className={isRush ? 'text-[#FF5C8A] font-black' : 'text-[#121212]'}>
                            {h.order_count} order {isRush ? '🔥' : ''}
                          </span>
                        ) : (
                          <span className="text-neutral-400 font-normal">-</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metode Pembayaran */}
            <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] space-y-4 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-black text-sm uppercase tracking-tight text-[#121212] flex items-center gap-2">
                  <CreditCard size={16} className="text-[#2563EB]" />
                  <span>Breakdown Metode Pembayaran</span>
                </h3>
                <p className="text-[11px] text-neutral-600">
                  Pembagian transaksi antara Tunai, QRIS, dan Transfer Bank
                </p>

                <div className="space-y-3.5 mt-4">
                  {rekapData.metode_pembayaran.map((m) => {
                    const color =
                      m.metode === 'tunai'
                        ? 'bg-[#FFEA00]'
                        : m.metode === 'qris'
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#A3E635]';

                    return (
                      <div
                        key={m.metode}
                        className="bg-[#FFF8E7] p-3 rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-display font-bold text-[#121212] flex items-center gap-1.5">
                            <span
                              className={`w-3 h-3 rounded-full border border-[#121212] ${
                                m.metode === 'tunai'
                                  ? 'bg-[#FFEA00]'
                                  : m.metode === 'qris'
                                  ? 'bg-[#2563EB]'
                                  : 'bg-[#A3E635]'
                              }`}
                            />
                            {m.label}
                          </span>
                          <span className="font-display font-black text-sm tabular-nums text-[#121212]">
                            {m.percentage}%
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-white h-3 rounded-full border-[1.5px] border-[#121212] overflow-hidden p-[1px]">
                          <div
                            style={{ width: `${m.percentage}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${
                              m.metode === 'tunai'
                                ? 'bg-[#FFEA00]'
                                : m.metode === 'qris'
                                ? 'bg-[#2563EB]'
                                : 'bg-[#A3E635]'
                            }`}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-neutral-600 font-mono">
                          <span>{m.count} transaksi</span>
                          <span className="font-bold text-[#121212]">
                            {formatRupiah(m.total_nominal)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#FFF8E7] p-2.5 rounded-[10px] border border-[#121212] text-[11px] text-neutral-600">
                💡 <span className="font-bold">Tips POS:</span> Pastikan struk QRIS dan bukti transfer selalu diverifikasi sebelum menyerahkan produk ke pelanggan.
              </div>
            </div>
          </div>

          {/* Ranking Menu Terlaris (Best Sellers) */}
          <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-6 shadow-[1px_1px_0_#121212] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-black text-base uppercase tracking-tight text-[#121212] flex items-center gap-2">
                  <Award size={18} className="text-[#FFEA00]" />
                  <span>Menu Terlaris (Best Sellers)</span>
                </h3>
                <p className="text-xs text-neutral-600 mt-0.5">
                  Daftar menu dengan volume penjualan dan omzet tertinggi
                </p>
              </div>
            </div>

            {rekapData.best_sellers.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 bg-[#FFF8E7] rounded-[12px] border-[1.5px] border-[#121212]">
                Belum ada transaksi menu pada periode ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {rekapData.best_sellers.map((item, idx) => {
                  const medals = ['🥇 #1', '🥈 #2', '🥉 #3', '#4', '#5', '#6'];
                  const isTop3 = idx < 3;

                  return (
                    <div
                      key={item.menu_id}
                      className={`p-3.5 rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center gap-3 transition-transform hover:-translate-y-0.5 ${
                        idx === 0 ? 'bg-[#FFF8E7]' : 'bg-white'
                      }`}
                    >
                      {/* Rank sticker */}
                      <div
                        className={`w-9 h-9 rounded-[10px] border-[1.5px] border-[#121212] flex items-center justify-center font-display font-black text-xs shrink-0 ${
                          idx === 0
                            ? 'bg-[#FFEA00] text-[#121212]'
                            : idx === 1
                            ? 'bg-[#E2E8F0] text-[#121212]'
                            : idx === 2
                            ? 'bg-[#FED7AA] text-[#121212]'
                            : 'bg-white text-neutral-600'
                        }`}
                      >
                        {medals[idx]}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="font-display font-black text-xs text-[#121212] truncate">
                          {item.menu_nama}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-display font-extrabold text-xs text-[#2563EB] tabular-nums">
                            {formatRupiah(item.total_revenue)}
                          </span>
                          <span className="text-[10px] bg-neutral-100 text-neutral-700 font-bold px-1.5 py-0.5 rounded border border-[#121212]/30">
                            {item.total_qty} terjual
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: LAPORAN KEUANGAN (LABA / RUGI) (OWNER & ADMIN ONLY)    */}
      {/* ============================================================== */}
      {activeTab === 'keuangan' && !isLoading && (
        <>
          {/* RBAC Gate for Staff */}
          {!isOwnerOrAdmin ? (
            <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-8 text-center max-w-lg mx-auto shadow-[1px_2px_0_#121212] space-y-4">
              <div className="w-16 h-16 rounded-[12px] bg-[#FF5C8A] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center justify-center text-white mx-auto">
                <Lock size={32} />
              </div>
              <h2 className="font-display font-black text-xl uppercase tracking-tight text-[#121212]">
                Akses Dibatasi: Khusus Owner & Admin
              </h2>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Halaman Laporan Keuangan memuat data sensitif seperti struktur biaya operasional, gaji, margin profit, dan laba bersih usaha. Akun dengan peran <span className="font-bold uppercase text-[#121212]">Kasir / Staff</span> tidak diizinkan membuka modul ini.
              </p>
              <div className="pt-2">
                <Button
                  variant="primary"
                  onClick={() => setActiveTab('penjualan')}
                  className="font-black text-xs"
                >
                  Kembali Ke Rekap Penjualan
                </Button>
              </div>
            </div>
          ) : (
            laporanData && (
              <div className="space-y-6">
                {/* Action Bar (Export CSV, Print, Add Expense) */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFF8E7] p-3.5 rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-black text-xs uppercase text-[#121212]">
                      Aksi Laporan:
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleExportCSV}
                      leftIcon={<Download size={14} />}
                      className="text-xs"
                    >
                      Export CSV (Excel)
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handlePrint}
                      leftIcon={<Printer size={14} />}
                      className="text-xs"
                    >
                      Cetak / PDF
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setIsExpenseModalOpen(true)}
                      leftIcon={<Plus size={16} />}
                      className="font-black text-xs bg-[#FFEA00]"
                    >
                      + Catat Pengeluaran
                    </Button>
                  </div>
                </div>

                {/* Hero Financial Statement (Laba Bersih & Profit Margin) */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Big Hero: Net Profit */}
                  <div
                    className={`lg:col-span-1 rounded-[10px] border-[2px] border-[#121212] p-5 shadow-[1px_1px_0_#121212] flex flex-col justify-between ${
                      laporanData.laba_bersih >= 0 ? 'bg-[#A3E635]' : 'bg-[#FF5C8A] text-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display font-black text-xs uppercase tracking-wider text-[#121212]">
                          Laba Bersih Usaha (Net Profit)
                        </span>
                        <span className="px-2 py-0.5 rounded-full border border-[#121212] bg-white text-[#121212] font-display font-black text-[10px] uppercase">
                          Margin {laporanData.profit_margin_persen}%
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="font-display font-black text-3xl sm:text-4xl tabular-nums text-[#121212] tracking-tight">
                          {formatRupiah(laporanData.laba_bersih)}
                        </div>
                        <p className="text-xs text-neutral-800 mt-1 font-medium">
                          {laporanData.laba_bersih >= 0
                            ? 'Usaha menghasilkan keuntungan bersih positif.'
                            : 'Perhatian: Pengeluaran melebihi pendapatan kotor.'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t-[1.5px] border-[#121212]/30 text-[11px] font-mono text-[#121212]">
                      Rumus: Pendapatan Bersih - Total Pengeluaran
                    </div>
                  </div>

                  {/* Summary Breakdown Cards */}
                  <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Pendapatan Kotor & Bersih */}
                    <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 shadow-[1px_1px_0_#121212] flex flex-col justify-between">
                      <div>
                        <span className="font-display font-bold text-xs uppercase text-neutral-600">
                          Arus Pendapatan (Inflow)
                        </span>
                        <div className="space-y-2 mt-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-neutral-600">Pendapatan Kotor:</span>
                            <span className="font-display font-bold tabular-nums">
                              {formatRupiah(laporanData.pendapatan_kotor)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-[#BA1A1A]">
                            <span>Retur / Refund:</span>
                            <span className="font-display font-bold tabular-nums">
                              -{formatRupiah(laporanData.total_refund)}
                            </span>
                          </div>
                          <div className="pt-2 border-t-[2px] border-[#121212] flex items-center justify-between">
                            <span className="font-display font-black text-xs uppercase text-[#121212]">
                              Pendapatan Bersih:
                            </span>
                            <span className="font-display font-black text-base text-[#2563EB] tabular-nums">
                              {formatRupiah(laporanData.pendapatan_bersih)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-neutral-500 mt-2 block">
                        Akumulasi pembayaran struk selesai dikurangi retur
                      </span>
                    </div>

                    {/* Total Biaya & Pengeluaran */}
                    <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 shadow-[1px_1px_0_#121212] flex flex-col justify-between">
                      <div>
                        <span className="font-display font-bold text-xs uppercase text-neutral-600">
                          Total Beban / Pengeluaran (Outflow)
                        </span>
                        <div className="mt-2">
                          <div className="font-display font-black text-2xl text-[#BA1A1A] tabular-nums">
                            {formatRupiah(laporanData.total_pengeluaran)}
                          </div>
                          <div className="text-xs text-neutral-600 mt-1">
                            {laporanData.pengeluaran_list.length} transaksi pengeluaran tercatat
                          </div>
                        </div>
                      </div>

                      <div className="pt-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setIsExpenseModalOpen(true)}
                          className="w-full text-xs font-bold"
                          leftIcon={<Plus size={14} />}
                        >
                          Tambah Pengeluaran Baru
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pengeluaran per Kategori */}
                <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display font-black text-sm uppercase tracking-tight text-[#121212] flex items-center gap-2">
                        <Layers size={16} className="text-[#2563EB]" />
                        <span>Distribusi Biaya per Kategori</span>
                      </h3>
                      <p className="text-xs text-neutral-600">
                        Alokasi pengeluaran operasional kafe
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsCategoryModalOpen(true)}
                      className="text-xs font-bold text-[#2563EB]"
                    >
                      + Kelola Kategori
                    </Button>
                  </div>

                  {laporanData.pengeluaran_per_kategori.length === 0 ? (
                    <div className="p-4 text-center text-xs text-neutral-500 bg-[#FFF8E7] rounded-[10px] border border-dashed border-[#121212]">
                      Belum ada pos pengeluaran yang dicatat pada periode ini.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {laporanData.pengeluaran_per_kategori.map((c, idx) => (
                        <div
                          key={idx}
                          className="bg-[#FFF8E7] p-3 rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-display font-black text-[#121212]">
                              {c.kategori_nama}
                            </span>
                            <span className="font-mono font-bold text-neutral-700">
                              {c.percentage}%
                            </span>
                          </div>
                          <div className="w-full bg-white h-2 rounded-full border border-[#121212] overflow-hidden">
                            <div
                              style={{ width: `${c.percentage}%` }}
                              className="h-full bg-[#FFEA00]"
                            />
                          </div>
                          <div className="text-right font-display font-black text-xs text-[#121212] tabular-nums">
                            {formatRupiah(c.total)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Daftar Buku Pengeluaran (Tabel & Item Detail) */}
                <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-4 sm:p-5 shadow-[1px_1px_0_#121212] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display font-black text-sm uppercase tracking-tight text-[#121212] flex items-center gap-2">
                        <Receipt size={16} />
                        <span>Buku Catatan Pengeluaran ({laporanData.pengeluaran_list.length})</span>
                      </h3>
                      <p className="text-xs text-neutral-600">
                        Riwayat bukti kas keluar
                      </p>
                    </div>
                  </div>

                  {laporanData.pengeluaran_list.length === 0 ? (
                    <div className="p-8 text-center text-xs text-neutral-500 bg-[#FFF8E7] rounded-[12px] border-[1.5px] border-[#121212]">
                      Belum ada catatan pengeluaran. Klik tombol &ldquo;+ Catat Pengeluaran&rdquo; untuk menambahkan.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b-[2.5px] border-[#121212] bg-[#FFF8E7] font-display font-black uppercase text-neutral-700">
                            <th className="py-2.5 px-3">Tanggal</th>
                            <th className="py-2.5 px-3">Kategori</th>
                            <th className="py-2.5 px-3">Keterangan</th>
                            <th className="py-2.5 px-3">Petugas</th>
                            <th className="py-2.5 px-3 text-right">Nominal</th>
                            <th className="py-2.5 px-3 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y-[1.5px] divide-neutral-200">
                          {laporanData.pengeluaran_list.map((exp) => (
                            <tr key={exp.id} className="hover:bg-neutral-50">
                              <td className="py-2.5 px-3 font-mono text-neutral-600 whitespace-nowrap">
                                {new Date(exp.tanggal).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span className="bg-[#FFF8E7] px-2 py-0.5 rounded-full border border-[#121212] font-bold text-[10px] uppercase">
                                  {exp.kategori_nama || 'Umum'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-medium text-[#121212]">
                                {exp.keterangan}
                              </td>
                              <td className="py-2.5 px-3 text-neutral-600 whitespace-nowrap">
                                {exp.petugas_nama}
                              </td>
                              <td className="py-2.5 px-3 text-right font-display font-black text-sm tabular-nums text-[#BA1A1A] whitespace-nowrap">
                                -{formatRupiah(exp.nominal)}
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                {deleteConfirmId === exp.id ? (
                                  <div className="flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteExpense(exp.id)}
                                      className="px-2 py-1 bg-[#FF5C8A] text-white rounded text-[10px] font-bold border border-[#121212]"
                                    >
                                      Ya
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setDeleteConfirmId(null)}
                                      className="px-2 py-1 bg-neutral-200 text-[#121212] rounded text-[10px] font-bold border border-[#121212]"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setDeleteConfirmId(exp.id)}
                                    title="Hapus pengeluaran"
                                    className="p-1 text-neutral-400 hover:text-[#BA1A1A] rounded hover:bg-neutral-100"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </>
      )}

      {/* ============================================================== */}
      {/* MODAL: TAMBAH PENGELUARAN                                      */}
      {/* ============================================================== */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title="Catat Pengeluaran Kas (Beban)"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div>
            <label className="block text-xs font-display font-bold uppercase text-[#121212] mb-1">
              Tanggal Pengeluaran
            </label>
            <input
              type="date"
              value={expenseTanggal}
              onChange={(e) => setExpenseTanggal(e.target.value)}
              required
              className="w-full bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] rounded-[10px] px-3 py-2 text-xs font-mono focus:bg-[#FFF8E7] focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-display font-bold uppercase text-[#121212]">
                Kategori Beban
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsExpenseModalOpen(false);
                  setIsCategoryModalOpen(true);
                }}
                className="text-[11px] font-bold text-[#2563EB] hover:underline"
              >
                + Kategori Baru
              </button>
            </div>
            <select
              value={expenseKategoriId}
              onChange={(e) => setExpenseKategoriId(e.target.value)}
              className="w-full bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] rounded-[10px] px-3 py-2 text-xs font-bold text-[#121212] focus:bg-[#FFF8E7] focus:outline-none"
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nama}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Keterangan Pengeluaran"
            placeholder="Contoh: Beli Es Batu kristal 10 kantong"
            value={expenseKeterangan}
            onChange={(e) => setExpenseKeterangan(e.target.value)}
            required
          />

          <Input
            label="Nominal Pengeluaran (Rp)"
            placeholder="Contoh: 150000"
            type="number"
            value={expenseNominal}
            onChange={(e) => setExpenseNominal(e.target.value)}
            required
            hint="Masukkan angka nominal tanpa titik atau simbol."
          />

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsExpenseModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmittingExpense}
              className="font-black bg-[#FFEA00]"
            >
              {isSubmittingExpense ? 'Menyimpan...' : 'Simpan Pengeluaran'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL: TAMBAH KATEGORI PENGELUARAN                             */}
      {/* ============================================================== */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Tambah Kategori Pengeluaran"
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <div className="space-y-1 max-h-32 overflow-y-auto">{expenseCategories.map(category => <div key={category.id} className="flex items-center justify-between border border-[#121212] rounded-[5px] bg-[#FFF8E7] px-2 py-1.5"><span className="text-xs font-bold">{category.nama}</span><button type="button" onClick={() => handleDeleteExpenseCategory(category.id, category.nama)} className="w-7 h-7 border border-[#121212] rounded bg-[#FFF1F2] text-[#BA1A1A] hover:bg-[#FF5C8A] hover:text-[#121212]"><Trash2 size={13} className="mx-auto" /></button></div>)}</div>
          <Input
            label="Nama Kategori Beban"
            placeholder="Contoh: Promosi & Marketing, Servis Mesin Kopi"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            required
            autoFocus
          />

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCategoryModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="font-black bg-[#FFEA00]"
            >
              Tambah Kategori
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
