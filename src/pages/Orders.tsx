/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Order List & Management Screen - Aktif / Riwayat, Void, Refund with PIN
 */

import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  Search,
  Calendar,
  CheckCircle,
  AlertOctagon,
  Printer,
  CreditCard,
  Ban,
  RotateCcw,
  Eye,
  RefreshCw,
} from 'lucide-react';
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

type DateFilter = 'all' | 'today' | 'week' | 'month';

export const Orders: React.FC = () => {
  const { user } = useAuth();
  const { activeAlert } = useOrderNotification();
  const [activeTab, setActiveTab] = useState<'aktif' | 'riwayat'>('aktif');
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [settings, setSettings] = useState<Pengaturan>({
    nama_usaha: 'Kopi & Cerita Kemang',
    alamat: 'Jl. Kemang Raya No. 42B',
    telepon: '0812-3456-7890',
    pajak_persen: 10,
    pajak_aktif: true,
    header_struk: '',
    footer_struk: '',
    ukuran_kertas: '58mm',
    pin_configured: true,
  });

  // Selected Order for Detail Drawer / Actions
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState<boolean>(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState<boolean>(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState<boolean>(false);

  // PinPad Modal for Void / Refund
  const [isPinPadOpen, setIsPinPadOpen] = useState<boolean>(false);
  const [pinActionType, setPinActionType] = useState<'void' | 'refund'>('void');

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const [orderRes, settingsRes] = await Promise.all([
        apiRequest('get_orders'),
        apiRequest('get_pengaturan'),
      ]);

      if (orderRes.ok && orderRes.data?.orders) {
        setOrders(orderRes.data.orders);
      }
      if (settingsRes.ok && settingsRes.data?.settings) {
        setSettings(settingsRes.data.settings);
      }
    } catch (err) {
      console.error('Failed to fetch orders', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Auto-refresh order list whenever a new incoming order alert is triggered
  useEffect(() => {
    if (activeAlert) {
      fetchOrders();
    }
  }, [activeAlert]);

  // Date filter helper
  const matchesDateFilter = (order: Order): boolean => {
    if (dateFilter === 'all') return true;
    const t = new Date(order.waktu_pesan).getTime();
    if (isNaN(t)) return true;
    const now = new Date();
    if (dateFilter === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      return t >= start;
    }
    if (dateFilter === 'week') {
      const day = now.getDay() || 7; // 1=Mon..7=Sun
      const mon = new Date(now); mon.setDate(now.getDate() - day + 1); mon.setHours(0,0,0,0);
      return t >= mon.getTime();
    }
    if (dateFilter === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      return t >= start;
    }
    return true;
  };

  // Filter orders by tab, date & search — sorted newest first
  const filteredOrders = orders
    .filter((order) => {
      const isAktif = order.status === 'belum_dibayar';
      const matchesTab = activeTab === 'aktif' ? isAktif : !isAktif;
      const matchesSearch =
        order.nomor_struk.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (order.nomor_meja && order.nomor_meja.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (order.nama_pelanggan && order.nama_pelanggan.toLowerCase().includes(searchQuery.toLowerCase())) ||
        order.items.some((i) => i.menu_nama.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesTab && matchesSearch && matchesDateFilter(order);
    })
    .sort((a, b) => new Date(b.waktu_pesan).getTime() - new Date(a.waktu_pesan).getTime());

  const activeCount = orders.filter((o) => o.status === 'belum_dibayar').length;
  const historyCount = orders.filter((o) => o.status !== 'belum_dibayar').length;

  const handleOpenDetail = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailOpen(true);
  };

  const handlePayOrder = (order: Order) => {
    setSelectedOrder(order);
    setIsPaymentOpen(true);
  };

  const handleConfirmPayment = async (pembayaran: Pembayaran) => {
    if (!selectedOrder) return;
    try {
      const res = await apiRequest('pay_order', {
        order_id: selectedOrder.id,
        pembayaran,
      });

      if (res.ok) {
        const updatedOrder: Order = res.data?.order || {
          ...selectedOrder,
          status: 'selesai',
          pembayaran,
          diskon_nominal: pembayaran.diskon_nominal,
          pajak_nominal: pembayaran.pajak_nominal,
          total: pembayaran.total_bayar,
        };
        setIsPaymentOpen(false);
        setIsDetailOpen(false);
        setSelectedOrder(updatedOrder);
        setIsReceiptOpen(true);
        await fetchOrders();
      } else {
        throw new Error(res.error || 'Gagal memproses pembayaran pesanan.');
      }
    } catch (err) {
      console.error('Payment error', err);
      throw err;
    }
  };

  const handleStartVoid = (order: Order) => {
    setSelectedOrder(order);
    setPinActionType('void');
    setIsPinPadOpen(true);
  };

  const handleStartRefund = (order: Order) => {
    setSelectedOrder(order);
    setPinActionType('refund');
    setIsPinPadOpen(true);
  };

  const handlePinSuccess = async (pin: string, reason: string) => {
    if (!selectedOrder) return;

    const res = await apiRequest('void_refund_order', {
      order_id: selectedOrder.id,
      tipe: pinActionType,
      alasan: reason,
      pin,
      user_name: user?.name || 'Petugas',
    });

    if (res.ok) {
      setIsDetailOpen(false);
      fetchOrders();
    } else {
      throw new Error(res.error || 'Gagal memproses pembatalan');
    }
  };

  const handleReprintReceipt = (order: Order) => {
    setSelectedOrder(order);
    setIsReceiptOpen(true);
  };

  return (
    <div className="flex-1 max-w-5xl mx-auto w-full p-3 sm:p-4 lg:p-6 flex flex-col gap-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#111111] flex items-center gap-2">
            <ClipboardList size={26} strokeWidth={2.5} />
            <span>Daftar Pesanan</span>
          </h2>
          <p className="text-xs font-medium text-neutral-600 mt-0.5">
            Kelola pesanan aktif, pembayaran, void meja, dan riwayat transaksi.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          className="h-10 px-3 bg-white hover:bg-neutral-50 rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center gap-1.5 text-xs font-bold font-display uppercase tracking-wider cursor-pointer"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Tabs & Search Filter Strip */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Segmented Tab Controls */}
        <div className="flex bg-white p-1 rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('aktif')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-[6px] text-xs font-display font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === 'aktif'
                ? 'bg-[#FFE600] text-[#111111] border-[1.5px] border-[#111111] shadow-[2px_2px_0_#111111]'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <span>Pesanan Aktif</span>
            <span className="font-mono-code text-[11px] bg-[#111111] text-white px-1.5 py-0.2 rounded-full">
              {activeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('riwayat')}
            className={`flex-1 sm:flex-none px-4 py-2 rounded-[6px] text-xs font-display font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeTab === 'riwayat'
                ? 'bg-[#2563EB] text-white border-[1.5px] border-[#111111] shadow-[2px_2px_0_#111111]'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <span>Riwayat Selesai</span>
            <span className="font-mono-code text-[11px] bg-neutral-200 text-[#111111] px-1.5 py-0.2 rounded-full">
              {historyCount}
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="flex-1 relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
            strokeWidth={2.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor struk, nomor meja, nama..."
            className="w-full h-11 pl-10 pr-4 bg-white text-[#111111] text-xs sm:text-sm font-bold rounded-[6px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] outline-none focus:bg-[#FEF9C3]"
          />
        </div>
      </div>

      {/* Date Filter Chips */}
      <div className="flex gap-2 flex-wrap">
        {([
          { key: 'all', label: 'Semua' },
          { key: 'today', label: 'Hari Ini' },
          { key: 'week', label: 'Minggu Ini' },
          { key: 'month', label: 'Bulan Ini' },
        ] as { key: DateFilter; label: string }[]).map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setDateFilter(key)}
            className={`h-8 px-3 rounded-full border-[1.5px] border-[#111111] text-[11px] font-display font-black uppercase tracking-wider cursor-pointer transition-all ${
              dateFilter === key
                ? 'bg-[#111111] text-white shadow-[2px_2px_0_#FFE600]'
                : 'bg-white text-[#111111] hover:bg-neutral-100'
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-[11px] font-bold text-neutral-500 self-center">
          {filteredOrders.length} pesanan
        </span>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111]">
            <p className="font-display font-black text-base uppercase text-neutral-700">
              {activeTab === 'aktif' ? 'Tidak Ada Pesanan Belum Dibayar' : 'Belum Ada Riwayat Pesanan'}
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              {activeTab === 'aktif'
                ? 'Semua pesanan telah lunas atau belum ada pesanan baru.'
                : 'Transaksi yang telah selesai atau dibatalkan akan muncul di sini.'}
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isUnpaid = order.status === 'belum_dibayar';
            const isPaid = order.status === 'selesai';
            const isCancelled = order.status === 'dibatalkan';

            return (
              <div
                key={order.id}
                className="bg-white rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] hover:shadow-[4px_4px_0_#111111] p-4 flex flex-col gap-3 transition-all"
              >
                {/* Top Row: Struk No, Order Type Badge, Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code font-black text-sm text-[#111111]">
                      {order.nomor_struk}
                    </span>
                    <Badge variant={order.tipe === 'dine_in' ? 'cobalt' : 'white'} size="sm">
                      {order.tipe === 'dine_in' ? `MEJA ${order.nomor_meja || '-'}` : 'TAKE AWAY'}
                    </Badge>
                    {order.sumber === 'qr_customer' && (
                      <span className="font-display font-black text-[10px] uppercase bg-[#FFE600] text-[#111111] px-2 py-0.5 rounded border-[1.5px] border-[#111111] shadow-[1.5px_1.5px_0_#111111] flex items-center gap-1">
                        📱 DARI QR - MEJA {order.nomor_meja || '-'}
                      </span>
                    )}
                    {order.nama_pelanggan && (
                      <span className="text-xs font-bold text-neutral-600 truncate max-w-[140px]">
                        ({order.nama_pelanggan})
                      </span>
                    )}
                  </div>

                  {/* Status Badges */}
                  <div>
                    {isUnpaid && (
                      <Badge variant="yellow" size="sm">
                        ⏳ BELUM DIBAYAR
                      </Badge>
                    )}
                    {isPaid && (
                      <Badge variant="lime" size="sm">
                        ✓ SELESAI ({order.pembayaran?.metode.toUpperCase() || 'LUNAS'})
                      </Badge>
                    )}
                    {isCancelled && (
                      <Badge variant="coral" size="sm">
                        ✕ DIBATALKAN ({order.void_refund?.tipe.toUpperCase() || 'VOID'})
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Middle Row: Item Summary & Time */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="text-xs font-medium text-neutral-800 line-clamp-1">
                      {order.items.map((i) => `${i.qty}x ${i.menu_nama}`).join(', ')}
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Waktu pesan: {formatDateTime(order.waktu_pesan)} • Kasir: {order.kasir_nama}
                    </p>
                  </div>

                  <div className="text-right sm:self-center">
                    <span className="font-display font-black text-lg text-[#111111] tabular-nums">
                      {formatRupiah(order.total)}
                    </span>
                  </div>
                </div>

                {/* Bottom Row: Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-neutral-100">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenDetail(order)}
                    leftIcon={<Eye size={14} />}
                  >
                    Rincian
                  </Button>

                  {/* Action for Unpaid: Void or Pay */}
                  {isUnpaid && (
                    <>
                      <Button
                        type="button"
                        variant="coral"
                        size="sm"
                        onClick={() => handleStartVoid(order)}
                        leftIcon={<Ban size={14} />}
                      >
                        Void
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handlePayOrder(order)}
                        leftIcon={<CreditCard size={14} />}
                        className="font-black"
                      >
                        Bayar Sekarang
                      </Button>
                    </>
                  )}

                  {/* Action for Paid: Reprint or Refund */}
                  {isPaid && (
                    <>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleReprintReceipt(order)}
                        leftIcon={<Printer size={14} />}
                      >
                        Cetak Struk
                      </Button>
                      <Button
                        type="button"
                        variant="coral"
                        size="sm"
                        onClick={() => handleStartRefund(order)}
                        leftIcon={<RotateCcw size={14} />}
                      >
                        Refund
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <Modal
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          title={`Rincian #${selectedOrder.nomor_struk}`}
          subtitle={`${selectedOrder.tipe === 'dine_in' ? `Dine In - Meja ${selectedOrder.nomor_meja || '-'}` : 'Take Away'} • ${formatDateTime(selectedOrder.waktu_pesan)}`}
          maxWidth="md"
        >
          <div className="space-y-4">
            {/* Status Info */}
            <div className="p-3 bg-neutral-100 rounded-[6px] border border-[#111111] flex items-center justify-between">
              <span className="font-display text-xs font-bold uppercase">Status Pesanan:</span>
              <span className="font-display font-extrabold text-xs uppercase">
                {selectedOrder.status.replace('_', ' ')}
              </span>
            </div>

            {/* Void / Refund Log if any */}
            {selectedOrder.void_refund && (
              <div className="p-3 bg-[#FFF1F2] border-[2px] border-[#FF5C8A] rounded-[6px] text-xs">
                <p className="font-bold text-[#FF5C8A] uppercase">
                  Catatan Pembatalan ({selectedOrder.void_refund.tipe.toUpperCase()}):
                </p>
                <p className="font-semibold text-neutral-800 mt-0.5">
                  Alasan: "{selectedOrder.void_refund.alasan}"
                </p>
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  Oleh: {selectedOrder.void_refund.petugas_nama} • Waktu: {formatDateTime(selectedOrder.void_refund.waktu)}
                </p>
              </div>
            )}

            {/* Items Table */}
            <div className="border-[2px] border-[#111111] rounded-[6px] overflow-hidden">
              <div className="bg-[#FFE600] px-3 py-2 border-b-[2px] border-[#111111] font-display font-black text-xs uppercase">
                Item Yang Dipesan
              </div>
              <div className="divide-y divide-neutral-200">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="p-2.5 bg-white flex justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#111111]">{item.menu_nama}</p>
                      <p className="text-neutral-500 text-[11px]">
                        {item.qty} x {formatRupiah(item.harga)}
                      </p>
                      {item.catatan && (
                        <p className="text-[11px] text-neutral-500 italic">↳ {item.catatan}</p>
                      )}
                    </div>
                    <span className="font-bold font-mono-code text-sm">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Calculations */}
            <div className="bg-[#FFFDF5] p-3 rounded-[6px] border-[2px] border-[#111111] space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold">{formatRupiah(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.diskon_nominal > 0 && (
                <div className="flex justify-between text-[#FF5C8A]">
                  <span>Diskon</span>
                  <span>-{formatRupiah(selectedOrder.diskon_nominal)}</span>
                </div>
              )}
              {selectedOrder.pajak_nominal > 0 && (
                <div className="flex justify-between">
                  <span>Pajak Restoran</span>
                  <span>{formatRupiah(selectedOrder.pajak_nominal)}</span>
                </div>
              )}
              <div className="border-t border-[#111111] pt-1 flex justify-between font-display font-black text-sm">
                <span>TOTAL</span>
                <span>{formatRupiah(selectedOrder.total)}</span>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Supervisor PIN Verification Modal for Void or Refund */}
      <PinPadModal
        isOpen={isPinPadOpen}
        onClose={() => setIsPinPadOpen(false)}
        actionType={pinActionType}
        title={pinActionType === 'void' ? 'Otorisasi Void Pesanan' : 'Otorisasi Refund Pesanan'}
        subtitle={`Pesanan #${selectedOrder?.nomor_struk} • Total ${formatRupiah(selectedOrder?.total || 0)}`}
        orderTotal={selectedOrder?.total || 0}
        onSuccess={handlePinSuccess}
      />

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        order={selectedOrder}
        settings={settings}
        onConfirmPayment={handleConfirmPayment}
      />

      {/* Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        order={selectedOrder}
        settings={settings}
      />
    </div>
  );
};
