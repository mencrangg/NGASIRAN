/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Kasir (POS Cashier Screen) - Neo-Brutalist Kinetic Experience
 * Features responsive split view for tablets/desktop and collapsible bottom drawer on mobile.
 */

import React, { useState, useEffect } from 'react';
import { Search, ShoppingBag, ChevronUp, Sparkles, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useOrderNotification } from '../context/OrderNotificationContext';
import {
  CartItem,
  KategoriMenu,
  MenuItem,
  Order,
  OrderType,
  Pembayaran,
  Pengaturan,
} from '../types';
import { formatRupiah, generateReceiptNumber } from '../lib/currency';
import { Chip } from '../components/common/Chip';
import { CategoryScroll } from '../components/common/CategoryScroll';
import { Docket } from '../components/common/Docket';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

export const Kasir: React.FC = () => {
  const { user } = useAuth();
  const { activeAlert } = useOrderNotification();
  const [categories, setCategories] = useState<KategoriMenu[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [tableNumber, setTableNumber] = useState<string>('01');
  const [customerName, setCustomerName] = useState<string>('');
  const [settings, setSettings] = useState<Pengaturan>({
    nama_usaha: 'Kopi & Cerita Kemang',
    alamat: 'Jl. Kemang Raya No. 42B',
    telepon: '0812-3456-7890',
    pajak_persen: 10,
    pajak_aktif: true,
    header_struk: 'Selamat Menikmati',
    footer_struk: 'Terima kasih atas kunjungannya',
    ukuran_kertas: '58mm',
    pin_configured: true,
  });

  // Modals & Drawers state
  const [isMobileDocketOpen, setIsMobileDocketOpen] = useState<boolean>(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState<boolean>(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState<boolean>(false);
  const [isKitchenTicket, setIsKitchenTicket] = useState<boolean>(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Load menu and settings
  const loadData = async () => {
    try {
      const [menuRes, settingsRes] = await Promise.all([
        apiRequest('get_menu'),
        apiRequest('get_pengaturan'),
      ]);

      if (menuRes.ok && menuRes.data) {
        setCategories(menuRes.data.categories || []);
        setMenuItems(menuRes.data.menu || []);
      }
      if (settingsRes.ok && settingsRes.data?.settings) {
        setSettings(settingsRes.data.settings);
      }
    } catch (err) {
      console.error('Failed to load menu data', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Refresh menu stock when new customer order arrives
  useEffect(() => {
    if (activeAlert) {
      loadData();
    }
  }, [activeAlert]);

  // Filter menu items by category and search
  const filteredMenu = menuItems.filter((item) => {
    const matchesCat =
      selectedCategory === 'all' || item.kategori_id === selectedCategory;
    const matchesSearch =
      item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.deskripsi && item.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  // Cart operations
  const handleAddToCart = (menu: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.menu.id === menu.id);
      if (existing) {
        return prev.map((i) =>
          i.menu.id === menu.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [...prev, { menu, qty: 1, catatan: '' }];
    });
  };

  const handleUpdateQty = (menuId: string, qty: number) => {
    if (qty <= 0) {
      handleRemoveItem(menuId);
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.menu.id === menuId ? { ...i, qty } : i))
    );
  };

  const handleUpdateNote = (menuId: string, note: string) => {
    setCart((prev) =>
      prev.map((i) => (i.menu.id === menuId ? { ...i, catatan: note } : i))
    );
  };

  const handleRemoveItem = (menuId: string) => {
    setCart((prev) => prev.filter((i) => i.menu.id !== menuId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Build current Order object from cart
  const buildOrderObject = (): Order => {
    const subtotal = cart.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);
    const taxNominal = settings.pajak_aktif
      ? Math.round((subtotal * settings.pajak_persen) / 100)
      : 0;

    return {
      id: `ord-${Date.now()}`,
      nomor_struk: generateReceiptNumber(),
      tipe: orderType,
      nomor_meja: orderType === 'dine_in' ? tableNumber : '',
      nama_pelanggan: customerName,
      status: 'belum_dibayar',
      items: cart.map((i) => ({
        id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        order_id: '',
        menu_id: i.menu.id,
        menu_nama: i.menu.nama,
        harga: i.menu.harga,
        qty: i.qty,
        subtotal: i.menu.harga * i.qty,
        catatan: i.catatan,
      })),
      subtotal,
      pajak_nominal: taxNominal,
      diskon_nominal: 0,
      total: subtotal + taxNominal,
      waktu_pesan: new Date().toISOString(),
      kasir_nama: user?.name || 'Kasir',
      sumber: 'kasir',
    };
  };

  // "Simpan" action -> BELUM DIBAYAR (for bar/kitchen ticket)
  const handleSaveOrder = async () => {
    if (cart.length === 0) return;
    setIsSaving(true);
    const orderData = buildOrderObject();

    try {
      const res = await apiRequest('create_order', { order: orderData });
      if (res.ok && res.data?.order) {
        setCurrentOrder(res.data.order);
        setIsKitchenTicket(true);
        setIsReceiptOpen(true);
        setCart([]);
        setIsMobileDocketOpen(false);
        // Refresh menu in background to reflect decreased stock
        loadData();
      }
    } catch (err) {
      console.error('Failed to save order', err);
    } finally {
      setIsSaving(false);
    }
  };

  // "Simpan & Bayar" action -> opens payment modal
  const handleSaveAndPay = () => {
    if (cart.length === 0) return;
    const orderData = buildOrderObject();
    setCurrentOrder(orderData);
    setIsMobileDocketOpen(false);
    setIsPaymentOpen(true);
  };

  // Confirm payment in payment modal
  const handleConfirmPayment = async (pembayaran: Pembayaran) => {
    if (!currentOrder) return;
    setIsSaving(true);

    try {
      // First create order
      const createRes = await apiRequest('create_order', {
        order: {
          ...currentOrder,
          pembayaran,
          diskon_nominal: pembayaran.diskon_nominal,
          pajak_nominal: pembayaran.pajak_nominal,
          total: pembayaran.total_bayar,
          status: 'selesai',
        },
      });

      if (createRes.ok && createRes.data?.order) {
        const finalOrder = createRes.data.order;
        setCurrentOrder(finalOrder);
        setIsPaymentOpen(false);
        setIsKitchenTicket(false);
        setIsReceiptOpen(true);
        setCart([]);
        loadData();
      }
    } catch (err) {
      console.error('Payment confirmation failed', err);
      throw err;
    } finally {
      setIsSaving(false);
    }
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full p-3 sm:p-4 lg:p-6 flex flex-col lg:flex-row gap-5">
      {/* LEFT COLUMN: Search, Categories, and Menu Grid */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        {/* Search Input Bar */}
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
            strokeWidth={2.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kopi, makanan, camilan..."
            className="w-full h-11 pl-10 pr-4 bg-white text-[#111111] text-xs sm:text-sm font-bold rounded-[6px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] outline-none focus:bg-[#FEF9C3] focus:shadow-[4px_4px_0_#111111]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400 hover:text-black"
            >
              Hapus
            </button>
          )}
        </div>

        {/* Category Horizontal Filter Chips with Mouse Drag, Wheel & Arrow support for PC */}
        <CategoryScroll>
          <Chip
            label="Semua Menu"
            count={menuItems.length}
            active={selectedCategory === 'all'}
            activeColor="yellow"
            onClick={() => setSelectedCategory('all')}
          />
          {categories.map((cat) => {
            const count = menuItems.filter((i) => i.kategori_id === cat.id).length;
            return (
              <Chip
                key={cat.id}
                label={cat.nama}
                count={count}
                active={selectedCategory === cat.id}
                activeColor="cobalt"
                onClick={() => setSelectedCategory(cat.id)}
              />
            );
          })}
        </CategoryScroll>

        {/* Menu Cards Grid: 2 cols on small mobile, 3 cols on tablet, 3-4 cols on desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filteredMenu.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-white rounded-[8px] border-[2px] border-[#111111] p-6 shadow-[3px_3px_0_#111111]">
              <p className="font-display font-black text-sm uppercase text-neutral-700">
                Menu Tidak Ditemukan
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Coba kata kunci lain atau pilih kategori Semua Menu.
              </p>
            </div>
          ) : (
            filteredMenu.map((menu) => {
              const inCart = cart.find((i) => i.menu.id === menu.id);
              const isLowStock = typeof menu.stok === 'number' && menu.stok > 0 && menu.stok <= 10;
              const isNegativeStock = typeof menu.stok === 'number' && menu.stok < 0;
              const isZeroStock = typeof menu.stok === 'number' && menu.stok === 0;

              return (
                <div
                  key={menu.id}
                  onClick={() => handleAddToCart(menu)}
                  className={`group relative bg-white rounded-[6px] border-[2px] border-[#111111] p-3 shadow-[3px_3px_0_#111111] hover:shadow-[5px_5px_0_#111111] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#111111] transition-all cursor-pointer flex flex-col justify-between min-h-[160px] select-none ${
                    inCart ? 'ring-2 ring-[#FFE600] bg-[#FFFDE8]' : ''
                  }`}
                >
                  {/* Top Row: Emoji / Icon & Cart Badge if selected */}
                  <div className="flex items-start justify-between gap-1">
                    <div className="w-12 h-12 rounded-[6px] bg-[#FFFDF5] border-[1.5px] border-[#111111] flex items-center justify-center text-2xl shadow-[1.5px_1.5px_0_#111111]">
                      {menu.gambar || '☕'}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {inCart && (
                        <span className="font-mono-code font-black text-xs bg-[#FFE600] text-[#111111] border-[1.5px] border-[#111111] px-1.5 py-0.5 rounded-[4px] shadow-[1px_1px_0_#111111]">
                          {inCart.qty}x
                        </span>
                      )}

                      {/* Stock Warning Stickers */}
                      {isNegativeStock && (
                        <span className="font-display font-extrabold text-[9px] bg-[#BA1A1A] text-white px-1.5 py-0.5 rounded border border-[#111111] uppercase tracking-wider">
                          STOK {menu.stok}
                        </span>
                      )}
                      {isZeroStock && (
                        <span className="font-display font-extrabold text-[9px] bg-[#FF5C8A] text-[#111111] px-1.5 py-0.5 rounded border border-[#111111] uppercase tracking-wider">
                          HABIS (0)
                        </span>
                      )}
                      {isLowStock && (
                        <span className="font-display font-extrabold text-[9px] bg-[#FF5C8A] text-[#111111] px-1.5 py-0.5 rounded border border-[#111111] uppercase tracking-wider">
                          SISA {menu.stok}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Middle: Title & Description */}
                  <div className="my-2">
                    <h3 className="font-display font-bold text-xs sm:text-sm text-[#111111] leading-tight line-clamp-2">
                      {menu.nama}
                    </h3>
                    {menu.deskripsi && (
                      <p className="text-[10px] text-neutral-500 line-clamp-1 mt-0.5">
                        {menu.deskripsi}
                      </p>
                    )}
                  </div>

                  {/* Bottom: Price Sticker Badge */}
                  <div className="pt-1.5 border-t border-neutral-100 flex items-center justify-between">
                    <span className="font-display font-black text-xs sm:text-sm text-[#111111] bg-[#FFE600] px-2 py-0.5 rounded-[4px] border-[1.5px] border-[#111111] shadow-[1.5px_1.5px_0_#111111] tabular-nums">
                      {formatRupiah(menu.harga)}
                    </span>
                    <span className="text-[10px] font-bold text-neutral-400 group-hover:text-[#111111] uppercase">
                      + Tambah
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Persistent Order Docket on Tablet/Desktop (>= 1024px) */}
      <div className="hidden lg:block w-96 shrink-0 h-[calc(100vh-6.5rem)] sticky top-20">
        <Docket
          items={cart}
          orderType={orderType}
          tableNumber={tableNumber}
          customerName={customerName}
          onOrderTypeChange={setOrderType}
          onTableNumberChange={setTableNumber}
          onCustomerNameChange={setCustomerName}
          onUpdateQty={handleUpdateQty}
          onUpdateNote={handleUpdateNote}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onSaveOrder={handleSaveOrder}
          onSaveAndPay={handleSaveAndPay}
          taxPercent={settings.pajak_persen}
          isTaxActive={settings.pajak_aktif}
          isSaving={isSaving}
        />
      </div>

      {/* MOBILE STICKY DOCKET STRIP (< 1024px) */}
      <div className="lg:hidden fixed bottom-16 left-0 right-0 z-30 px-3 pb-1 select-none">
        <div
          onClick={() => setIsMobileDocketOpen(true)}
          className="bg-[#FFE600] border-[2.5px] border-[#111111] shadow-[4px_4px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] rounded-[8px] p-3 flex items-center justify-between cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[5px] bg-[#111111] text-[#FFE600] flex items-center justify-center font-display font-black text-xs">
              {totalCartCount}
            </div>
            <div>
              <p className="font-display font-black text-xs uppercase tracking-wide text-[#111111]">
                Lihat Doket Pesanan
              </p>
              <p className="text-[10px] font-bold text-neutral-800">
                {orderType === 'dine_in' ? `Meja ${tableNumber || '-'}` : 'Take Away'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-display font-black text-base text-[#111111] tabular-nums">
              {formatRupiah(cartSubtotal)}
            </span>
            <ChevronUp size={20} strokeWidth={2.5} className="text-[#111111]" />
          </div>
        </div>
      </div>

      {/* MOBILE EXPANDED FULL-SCREEN DOCKET DRAWER */}
      {isMobileDocketOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex flex-col justify-end">
          <div
            className="fixed inset-0"
            onClick={() => setIsMobileDocketOpen(false)}
          />
          <div className="relative z-10 max-h-[92vh] flex flex-col bg-[#FFFDF5] rounded-t-[16px] border-t-[3px] border-[#111111] overflow-hidden">
            <div className="p-2 flex justify-center bg-white border-b border-neutral-200">
              <button
                type="button"
                onClick={() => setIsMobileDocketOpen(false)}
                className="w-12 h-1.5 bg-[#111111] rounded-full"
                aria-label="Tutup doket"
              />
            </div>
            <div className="flex-1 overflow-hidden p-2">
              <Docket
                items={cart}
                orderType={orderType}
                tableNumber={tableNumber}
                customerName={customerName}
                onOrderTypeChange={setOrderType}
                onTableNumberChange={setTableNumber}
                onCustomerNameChange={setCustomerName}
                onUpdateQty={handleUpdateQty}
                onUpdateNote={handleUpdateNote}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onSaveOrder={handleSaveOrder}
                onSaveAndPay={handleSaveAndPay}
                taxPercent={settings.pajak_persen}
                isTaxActive={settings.pajak_aktif}
                isSaving={isSaving}
              />
            </div>
          </div>
        </div>
      )}

      {/* Payment Checkout Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        order={currentOrder}
        settings={settings}
        onConfirmPayment={handleConfirmPayment}
        isProcessing={isSaving}
      />

      {/* Printable Receipt Modal */}
      <ReceiptModal
        isOpen={isReceiptOpen}
        onClose={() => setIsReceiptOpen(false)}
        order={currentOrder}
        settings={settings}
        isKitchenTicket={isKitchenTicket}
      />
    </div>
  );
};
