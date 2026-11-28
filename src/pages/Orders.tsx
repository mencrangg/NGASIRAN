import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ban, ClipboardList, Eye, Printer, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useOrderNotification } from '../context/OrderNotificationContext';
import { Order, Pembayaran, Pengaturan } from '../types';
import { formatDateTime, formatRupiah } from '../lib/currency';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { PinPadModal } from '../components/common/PinPadModal';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

type DateFilter = 'today' | 'week' | 'month';

function dateRange(filter: DateFilter, selectedDate: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (type: string) => parts.find((value) => value.type === type)?.value || '';
  const today = `${part('year')}-${part('month')}-${part('day')}`;
  const start = new Date(`${selectedDate || today}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  if (!selectedDate && filter === 'week') start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() || 7) - 1));
  if (!selectedDate && filter === 'month') start.setUTCDate(1);
  const toJakartaStart = (date: Date) => new Date(`${date.toISOString().slice(0, 10)}T00:00:00+07:00`).toISOString();
  return { from: toJakartaStart(start), to: toJakartaStart(end) };
}

const emptySettings: Pengaturan = {
  nama_usaha: '', alamat: '', telepon: '', pajak_persen: 10, pajak_aktif: true,
  header_struk: '', footer_struk: '', ukuran_kertas: '58mm', ukuran_font_nama: 'sedang', ukuran_font_isi: 'sedang', pin_configured: true,
};

export const Orders: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeAlert } = useOrderNotification();
  const [activeTab, setActiveTab] = useState<'aktif' | 'riwayat'>('aktif');
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('today');
  const [selectedDate, setSelectedDate] = useState('');
  const [nextId, setNextId] = useState('');
  const [loadError, setLoadError] = useState('');
  const requestVersion = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [isPinPadOpen, setIsPinPadOpen] = useState(false);
  const [pinActionType, setPinActionType] = useState<'void' | 'refund'>('void');
  const [settings, setSettings] = useState<Pengaturan>(emptySettings);

  const fetchOrders = useCallback(async (cursor = '') => {
    const version = ++requestVersion.current;
    setIsLoading(true);
    setLoadError('');
    try {
      const [orderRes, settingsRes] = await Promise.all([apiRequest('get_orders', { limit: 50, status: activeTab, ...dateRange(dateFilter, selectedDate), before_id: cursor }), apiRequest('get_pengaturan')]);
      if (version !== requestVersion.current) return;
      if (!orderRes.ok) throw new Error(orderRes.error || 'Gagal memuat pesanan.');
      if (!orderRes.data?.date_filter_applied) throw new Error('Perbarui deployment Google Apps Script agar filter tanggal dapat digunakan.');
      setOrders((previous) => cursor ? [...previous, ...orderRes.data.orders.filter((order: Order) => !previous.some((existing) => existing.id === order.id))] : orderRes.data.orders);
      setNextId(orderRes.data.next_id || '');
      if (settingsRes.ok && settingsRes.data?.settings) setSettings(settingsRes.data.settings);
    } catch (error: any) {
      if (version === requestVersion.current) setLoadError(error.message || 'Gagal memuat pesanan.');
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, [activeTab, dateFilter, selectedDate]);

  useEffect(() => { setOrders([]); setNextId(''); void fetchOrders(); return () => { requestVersion.current++; }; }, [fetchOrders]);
  useEffect(() => { if (activeAlert) void fetchOrders(); }, [activeAlert, fetchOrders]);

  const filteredOrders = orders.filter((order) => {
    const matchesTab = activeTab === 'aktif' ? order.status === 'belum_dibayar' : order.status !== 'belum_dibayar';
    const needle = searchQuery.toLowerCase();
    const matchesSearch = order.nomor_struk.toLowerCase().includes(needle)
      || (order.nomor_meja || '').toLowerCase().includes(needle)
      || (order.nama_pelanggan || '').toLowerCase().includes(needle)
      || order.items.some((item) => item.menu_nama.toLowerCase().includes(needle));
    return matchesTab && matchesSearch;
  }).sort((a, b) => new Date(b.waktu_pesan).getTime() - new Date(a.waktu_pesan).getTime());

  const handleOpenOrder = (order: Order) => navigate(`/?editOrder=${encodeURIComponent(order.id)}`);
  const handleOpenDetail = (order: Order) => { setSelectedOrder(order); setIsDetailOpen(true); };
  const handleReprintReceipt = (order: Order) => { setSelectedOrder(order); setIsReceiptOpen(true); };
  const handleStartPin = (order: Order, type: 'void' | 'refund') => { setSelectedOrder(order); setPinActionType(type); setIsPinPadOpen(true); };

  const handleConfirmPayment = async (pembayaran: Pembayaran) => {
    if (!selectedOrder) return;
    const res = await apiRequest('pay_order', { order_id: selectedOrder.id, pembayaran });
    if (!res.ok) throw new Error(res.error || 'Gagal memproses pembayaran.');
    setSelectedOrder(res.data?.order || { ...selectedOrder, status: 'selesai', pembayaran });
    setIsPaymentOpen(false);
    setIsDetailOpen(false);
    setIsReceiptOpen(true);
    void fetchOrders();
  };

  const handlePinSuccess = async (pin: string, reason: string) => {
    if (!selectedOrder) return;
    const res = await apiRequest('void_refund_order', { order_id: selectedOrder.id, tipe: pinActionType, alasan: reason, pin, user_name: user?.name || 'Petugas' });
    if (!res.ok) throw new Error(res.error || 'Gagal memproses pembatalan.');
    setIsDetailOpen(false);
    void fetchOrders();
  };

  const filters: { key: DateFilter; label: string }[] = [
    { key: 'today', label: 'Hari Ini' }, { key: 'week', label: 'Minggu Ini' }, { key: 'month', label: 'Bulan Ini' },
  ];

  return (
    <div className="flex-1 w-full p-3 sm:p-4 lg:px-8 lg:py-6 space-y-4">
      <header className="page-sticky-header rounded-[12px] bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight flex items-center gap-2"><ClipboardList size={25} />Daftar Pesanan</h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-neutral-600">Kelola pesanan aktif atau lihat riwayat transaksi terbaru.</p>
          </div>
          <button type="button" onClick={() => void fetchOrders()} className="h-10 shrink-0 px-3 bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[10px] flex items-center justify-center gap-1.5 text-[11px] font-display font-black uppercase hover:bg-[#FFEA00]">
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />Muat Ulang
          </button>
        </div>
      </header>

      <section className="rounded-[12px] bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-3 sm:p-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
          <div className="grid grid-cols-2 rounded-[10px] border-[2px] border-[#121212] p-1 bg-[#FFF8E7]">
            <button type="button" onClick={() => { setActiveTab('aktif'); setSelectedDate(''); setDateFilter('today'); }} className={`min-h-10 px-3 rounded-[4px] text-[11px] font-display font-black uppercase ${activeTab === 'aktif' ? 'bg-[#FFEA00] border border-[#121212] shadow-[1px_1px_0_#121212]' : 'text-neutral-500'}`}>Aktif</button>
            <button type="button" onClick={() => { setActiveTab('riwayat'); setSelectedDate(''); setDateFilter('today'); }} className={`min-h-10 px-3 rounded-[4px] text-[11px] font-display font-black uppercase ${activeTab === 'riwayat' ? 'bg-[#2563EB] border border-[#121212] shadow-[1px_1px_0_#121212] text-white' : 'text-neutral-500'}`}>Riwayat</button>
          </div>
          <div className="relative">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari nomor struk, meja, pelanggan..." className="w-full h-11 pl-9 pr-3 bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[10px] text-xs font-bold outline-none focus:bg-[#FEF9C3]" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-3">
          {filters.map((filter) => <button key={filter.key} type="button" onClick={() => { setSelectedDate(''); setDateFilter(filter.key); }} className={`h-8 px-3 rounded-full border border-[#121212] text-[10px] font-display font-black uppercase ${!selectedDate && dateFilter === filter.key ? 'bg-[#121212] text-white shadow-[1px_1px_0_#FFEA00]' : 'bg-white hover:bg-neutral-100'}`}>{filter.label}</button>)}
          {activeTab === 'riwayat' && <label className="flex items-center gap-2 text-xs font-bold">Tanggal <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className="h-9 rounded-[6px] border border-[#121212] bg-white px-2" /></label>}
          <span className="ml-auto text-[11px] font-bold text-neutral-500">{filteredOrders.length} pesanan dimuat</span>
        </div>
      </section>

      <section className="orders-grid">
        {loadError && <p role="alert" className="rounded-[10px] border-2 border-[#BA1A1A] bg-white p-3 text-sm font-bold text-[#BA1A1A]">{loadError}</p>}
        {isLoading && <p role="status" className="text-sm font-bold">Memuat pesanan...</p>}
        {!isLoading && !loadError && !filteredOrders.length && <div className="rounded-[12px] p-10 text-center bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]"><p className="font-display font-black uppercase">Tidak ada pesanan</p><p className="mt-1 text-xs text-neutral-500">Coba ubah filter atau kata pencarian.</p></div>}
        {filteredOrders.map((order) => {
          const unpaid = order.status === 'belum_dibayar';
          const paid = order.status === 'selesai';
          return (
            <article key={order.id} className="order-ticket rounded-[12px] bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2px] border-[#121212] bg-[#FFF8E7] px-3.5 py-2.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="font-mono-code font-black text-xs sm:text-sm">{order.nomor_struk}</span>
                  <Badge variant={order.tipe === 'dine_in' ? 'cobalt' : 'white'} size="sm">{order.tipe === 'dine_in' ? `MEJA ${order.nomor_meja || '-'}` : 'TAKE AWAY'}</Badge>
                  {order.nama_pelanggan && <span className="max-w-36 truncate text-[11px] font-bold text-neutral-600">{order.nama_pelanggan}</span>}
                </div>
                {unpaid ? <Badge variant="yellow" size="sm">BELUM DIBAYAR</Badge> : paid ? <Badge variant="lime" size="sm">SELESAI</Badge> : <Badge variant="coral" size="sm">DIBATALKAN</Badge>}
              </div>
              <div className="grid gap-3 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-relaxed line-clamp-2">{order.items.map((item) => `${item.qty}x ${item.menu_nama}`).join(', ')}</p>
                  <p className="mt-1.5 text-[11px] text-neutral-500">{formatDateTime(order.waktu_pesan)} <span className="px-1">•</span> {order.kasir_nama}</p>
                </div>
                <p className="font-display font-black text-xl sm:text-right">{formatRupiah(order.total)}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 bg-[#FFF8E7] px-3.5 py-2.5">
                <Button type="button" variant="ghost" size="sm" onClick={() => handleOpenDetail(order)} leftIcon={<Eye size={14} />}>Rincian</Button>
                {unpaid && <>
                  <Button type="button" variant="coral" size="sm" onClick={() => handleStartPin(order, 'void')} leftIcon={<Ban size={14} />}>Void</Button>
                  <Button type="button" variant="primary" size="sm" onClick={() => handleOpenOrder(order)} className="font-black">Buka Orderan</Button>
                </>}
                {paid && <>
                  <Button type="button" variant="secondary" size="sm" onClick={() => handleReprintReceipt(order)} leftIcon={<Printer size={14} />}>Cetak Struk</Button>
                  <Button type="button" variant="coral" size="sm" onClick={() => handleStartPin(order, 'refund')} leftIcon={<RotateCcw size={14} />}>Refund</Button>
                </>}
              </div>
            </article>
          );
        })}
        {nextId && !loadError && <Button type="button" variant="secondary" disabled={isLoading} onClick={() => void fetchOrders(nextId)}>Muat Lebih Banyak</Button>}
      </section>

      {selectedOrder && <Modal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} title={`Rincian #${selectedOrder.nomor_struk}`} subtitle={formatDateTime(selectedOrder.waktu_pesan)} maxWidth="md"><div className="space-y-3"><div className="border-[2px] border-[#121212] rounded-[10px] overflow-hidden"><div className="bg-[#FFEA00] px-3 py-2 border-b-[2px] border-[#121212] font-display font-black text-xs uppercase">Item Pesanan</div>{selectedOrder.items.map((item) => <div key={item.id} className="p-3 flex justify-between text-xs border-b last:border-0"><div><p className="font-bold">{item.menu_nama}</p><p className="text-neutral-500">{item.qty} x {formatRupiah(item.harga)}</p>{item.catatan && <p className="text-neutral-500 italic">↳ {item.catatan}</p>}</div><b>{formatRupiah(item.subtotal)}</b></div>)}</div><div className="p-3 bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[10px] text-xs space-y-1"><div className="flex justify-between"><span>Subtotal</span><b>{formatRupiah(selectedOrder.subtotal)}</b></div>{selectedOrder.pajak_nominal > 0 && <div className="flex justify-between"><span>Pajak</span><b>{formatRupiah(selectedOrder.pajak_nominal)}</b></div>}{selectedOrder.diskon_nominal > 0 && <div className="flex justify-between"><span>Diskon</span><b>-{formatRupiah(selectedOrder.diskon_nominal)}</b></div>}<div className="border-t border-[#121212] pt-1 flex justify-between font-display font-black"><span>Total</span><span>{formatRupiah(selectedOrder.total)}</span></div></div></div></Modal>}
      <PinPadModal isOpen={isPinPadOpen} onClose={() => setIsPinPadOpen(false)} actionType={pinActionType} title={pinActionType === 'void' ? 'Otorisasi Void Pesanan' : 'Otorisasi Refund Pesanan'} subtitle={`Pesanan #${selectedOrder?.nomor_struk} • ${formatRupiah(selectedOrder?.total || 0)}`} orderTotal={selectedOrder?.total || 0} onSuccess={handlePinSuccess} />
      <PaymentModal isOpen={isPaymentOpen} onClose={() => setIsPaymentOpen(false)} order={selectedOrder} settings={settings} onConfirmPayment={handleConfirmPayment} />
      <ReceiptModal isOpen={isReceiptOpen} onClose={() => setIsReceiptOpen(false)} order={selectedOrder} settings={settings} />
    </div>
  );
};
