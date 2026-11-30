/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * QR Customer Page - Public Self-Service Table Ordering
 * Route: /order?t=<tenant_code>&meja=<n>
 * No login required, rate-limited, automatically tagged "Dari QR - Meja X" as BELUM DIBAYAR.
 */

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Utensils,
  ShoppingBag,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronUp,
  Trash2,
  Edit3,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { apiRequest } from '../api/client';
import { CartItem, KategoriMenu, MenuItem, Order } from '../types';
import { formatRupiah, generateReceiptNumber } from '../lib/currency';
import { Button } from '../components/common/Button';
import { Chip } from '../components/common/Chip';
import { CategoryScroll } from '../components/common/CategoryScroll';
import { Stepper } from '../components/common/Stepper';

export const QrCustomer: React.FC = () => {
  const [searchParams] = useSearchParams();
  const tenantCode = searchParams.get('t') || 'NGASIR-KOP1';
  const tableParam = searchParams.get('meja') || '01';

  const [cafeName, setCafeName] = useState<string>('Kopi & Cerita Kemang');
  const [categories, setCategories] = useState<KategoriMenu[]>([]);
  const [menuList, setMenuList] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedOrder, setSubmittedOrder] = useState<Order | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Editing note in cart
  const [editingNoteMenuId, setEditingNoteMenuId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState<string>('');

  useEffect(() => {
    async function loadPublicMenu() {
      setIsLoading(true);
      try {
        const res = await apiRequest('qr_get_menu', { tenant_code: tenantCode });
        if (res.ok && res.data) {
          setCafeName(res.data.tenant?.name || 'Cafe & Resto');
          setCategories(res.data.categories || []);
          setMenuList(res.data.menu || []);
        }
      } catch (err) {
        console.error('Failed to load QR menu', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadPublicMenu();
  }, [tenantCode]);

  const filteredMenu = menuList.filter((item) => {
    const matchesCat =
      selectedCategory === 'all' || item.kategori_id === selectedCategory;
    const matchesSearch =
      item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.deskripsi && item.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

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
      setCart((prev) => prev.filter((i) => i.menu.id !== menuId));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.menu.id === menuId ? { ...i, qty } : i))
      );
    }
  };

  const handleSaveNote = (menuId: string) => {
    setCart((prev) =>
      prev.map((i) => (i.menu.id === menuId ? { ...i, catatan: noteText } : i))
    );
    setEditingNoteMenuId(null);
  };

  const subtotal = cart.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);
  const totalItemCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // Submit Order from Table
  const handleSubmitOrder = async () => {
    if (cart.length === 0) return;

    // Rate-limiting check: 30 seconds cooldown per client
    const lastOrderTime = Number(localStorage.getItem('qr_last_order_ts') || '0');
    const now = Date.now();
    if (now - lastOrderTime < 25000) {
      const waitSec = Math.ceil((25000 - (now - lastOrderTime)) / 1000);
      setErrorMessage(
        `Mohon tunggu ${waitSec} detik lagi sebelum mengirim pesanan tambahan.`
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const newOrder: Order = {
      id: `ord-qr-${Date.now()}`,
      nomor_struk: generateReceiptNumber(),
      tipe: 'dine_in',
      nomor_meja: tableParam,
      nama_pelanggan: customerName || `Pelanggan Meja ${tableParam}`,
      status: 'belum_dibayar',
      items: cart.map((c) => ({
        id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        order_id: '',
        menu_id: c.menu.id,
        menu_nama: c.menu.nama,
        harga: c.menu.harga,
        qty: c.qty,
        subtotal: c.menu.harga * c.qty,
        catatan: c.catatan,
      })),
      subtotal,
      pajak_nominal: 0,
      diskon_nominal: 0,
      total: subtotal,
      waktu_pesan: new Date().toISOString(),
      kasir_nama: `QR Meja ${tableParam}`,
      sumber: 'qr_customer',
    };

    try {
      const res = await apiRequest('qr_create_order', {
        tenant_code: tenantCode,
        order: newOrder,
      });

      if (res.ok && res.data?.order) {
        localStorage.setItem('qr_last_order_ts', String(Date.now()));
        localStorage.setItem('ngasiran_last_order_event', String(Date.now()));
        setSubmittedOrder(res.data.order);
        setCart([]);
        setIsCartDrawerOpen(false);
        try {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        } catch {}
      } else {
        setErrorMessage(res.error || 'Gagal mengirim pesanan');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error koneksi');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8E7] text-[#121212] flex flex-col antialiased selection:bg-[#FFEA00] pb-24">
      {/* Public Header */}
      <header className="sticky top-0 z-40 bg-[#FFF8E7] border-b-[2.5px] border-[#121212] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center justify-center font-display font-black text-lg">
            <img src="/logo-192.png" alt="" className="w-full h-full object-cover rounded-[inherit]" />
          </div>
          <div>
            <h1 className="font-display font-black text-sm uppercase tracking-tight text-[#121212] truncate max-w-[200px]">
              {cafeName}
            </h1>
            <p className="text-[10px] font-bold text-neutral-500 uppercase">
              Buku Menu Digital
            </p>
          </div>
        </div>

        {/* Table Badge */}
        <div className="bg-[#2563EB] text-white px-3 py-1 rounded-full border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] font-display font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
          <Utensils size={13} strokeWidth={2.5} />
          <span>MEJA {tableParam}</span>
        </div>
      </header>

      {/* SUCCESS CONFIRMATION VIEW */}
      {submittedOrder ? (
        <div className="max-w-lg mx-auto w-full p-4 flex flex-col items-center text-center my-auto">
          <div className="bg-white rounded-[10px] border-[2px] border-[#121212] shadow-[1px_2px_0_#121212] p-6 w-full space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#A3E635] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] mx-auto flex items-center justify-center">
              <CheckCircle2 size={36} strokeWidth={2.5} className="text-[#121212]" />
            </div>

            <div>
              <span className="font-mono-code font-black text-xs uppercase bg-[#121212] text-[#FFEA00] px-2.5 py-0.5 rounded">
                #{submittedOrder.nomor_struk}
              </span>
              <h2 className="font-display font-black text-xl uppercase tracking-tight text-[#121212] mt-2">
                Pesanan Terkirim Ke Bar & Dapur!
              </h2>
              <p className="text-xs text-neutral-600 mt-1">
                Silakan tetap duduk santai di <strong>Meja {tableParam}</strong>. Tim barista & dapur sedang menyiapkan pesanan Anda.
              </p>
            </div>

            {/* Item summary */}
            <div className="bg-[#FFF8E7] p-3 rounded-[10px] border border-[#121212] text-left text-xs space-y-1.5">
              <p className="font-extrabold uppercase text-[10px] text-neutral-500">
                Ringkasan Pesanan Meja {tableParam}:
              </p>
              {submittedOrder.items.map((i, idx) => (
                <div key={idx} className="flex justify-between font-bold">
                  <span>{i.qty}x {i.menu_nama}</span>
                  <span>{formatRupiah(i.subtotal)}</span>
                </div>
              ))}
              <div className="border-t border-[#121212] pt-1.5 flex justify-between font-display font-black text-sm">
                <span>TOTAL</span>
                <span>{formatRupiah(submittedOrder.total)}</span>
              </div>
            </div>

            <p className="text-[11px] text-neutral-500 bg-neutral-100 p-2 rounded">
              💡 Pembayaran dapat dilakukan langsung di kasir atau saat pesanan diantarkan ke meja Anda.
            </p>

            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setSubmittedOrder(null)}
              className="font-black"
            >
              + Pesan Menu Tambahan
            </Button>
          </div>
        </div>
      ) : (
        /* MAIN MENU SELECTION VIEW */
        <main className="w-full mx-auto p-3 sm:p-6 lg:px-8 flex flex-col gap-3.5">
          {/* Customer Name Input Strip */}
          <div className="bg-white rounded-[12px] border-[2px] border-[#121212] p-3 shadow-[1px_1px_0_#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label className="text-[10px] font-black uppercase text-neutral-600 block">
                Nama Pemesan (Untuk panggilan meja):
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Contoh: Kak Sarah / Mas Dimas"
                className="w-full sm:w-64 h-9 px-2 text-xs font-bold bg-[#FFF8E7] rounded border border-[#121212] outline-none focus:bg-[#FEF9C3]"
              />
            </div>

            <div className="text-right hidden sm:block">
              <span className="text-[10px] font-bold text-neutral-500">
                Pesan mandiri tanpa perlu antre di kasir!
              </span>
            </div>
          </div>

          {/* Search Bar */}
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
              placeholder="Cari kopi, pastry, makanan..."
              className="w-full h-11 pl-10 pr-4 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
            />
          </div>

          {/* Categories Horizontal Chips with Mouse Drag, Wheel & Arrow support for PC */}
          <CategoryScroll>
            <Chip
              label="Semua Menu"
              count={menuList.length}
              active={selectedCategory === 'all'}
              activeColor="yellow"
              onClick={() => setSelectedCategory('all')}
            />
            {categories.map((cat) => {
              const count = menuList.filter((m) => m.kategori_id === cat.id).length;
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

          {/* Menu Cards Grid */}
          <div className="product-grid">
            {filteredMenu.map((menu) => {
              const inCart = cart.find((c) => c.menu.id === menu.id);
              const isNegative = typeof menu.stok === 'number' && menu.stok < 0;
              const isZero = typeof menu.stok === 'number' && menu.stok === 0;

              return (
                <button
                  type="button"
                  key={menu.id}
                  onClick={() => handleAddToCart(menu)}
                  className={`product-card text-left bg-white rounded-[10px] border-[2px] border-[#121212] p-3 shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] flex flex-col justify-between min-h-[155px] cursor-pointer transition-all select-none ${
                    inCart ? 'bg-[#FFFDE8] ring-2 ring-[#FFEA00]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="w-11 h-11 rounded bg-[#FFF8E7] border border-[#121212] flex items-center justify-center text-2xl shadow-[1px_1px_0_#121212]">
                      {menu.gambar || '☕'}
                    </div>

                    {inCart && (
                      <span className="font-mono-code font-black text-xs bg-[#FFEA00] text-[#121212] border border-[#121212] px-1.5 py-0.5 rounded">
                        {inCart.qty}x
                      </span>
                    )}
                  </div>

                  <div className="my-1.5">
                    <h3 className="font-display font-bold text-xs text-[#121212] leading-tight line-clamp-2">
                      {menu.nama}
                    </h3>
                    {menu.deskripsi && (
                      <p className="text-[10px] text-neutral-500 line-clamp-1 mt-0.5">
                        {menu.deskripsi}
                      </p>
                    )}
                  </div>

                  <div className="pt-1.5 border-t border-neutral-100 flex items-center justify-between">
                    <span className="font-display font-black text-xs text-[#121212] bg-[#FFEA00] px-1.5 py-0.5 rounded border border-[#121212] tabular-nums">
                      {formatRupiah(menu.harga)}
                    </span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">
                      + Tambah
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sticky Bottom Cart Bar */}
          {cart.length > 0 && (
            <div className="fixed bottom-0 left-0 right-0 z-50 p-3 bg-gradient-to-t from-[#FFF8E7] via-[#FFF8E7] to-transparent">
              <div className="max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => setIsCartDrawerOpen(true)}
                  className="w-full h-14 bg-[#FFEA00] hover:bg-[#FDD800] rounded-[12px] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] flex items-center justify-between px-4 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded bg-[#121212] text-[#FFEA00] flex items-center justify-center font-display font-black text-xs">
                      {totalItemCount}
                    </span>
                    <div className="text-left">
                      <p className="font-display font-black text-xs uppercase tracking-wide text-[#121212]">
                        Pesanan Meja {tableParam}
                      </p>
                      <p className="text-[10px] font-bold text-neutral-800">
                        Ketuk untuk kirim ke kasir
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 font-display font-black text-base text-[#121212]">
                    <span>{formatRupiah(subtotal)}</span>
                    <ChevronUp size={20} strokeWidth={2.5} />
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Expanded Drawer for Customer Cart */}
          {isCartDrawerOpen && (
            <div className="fixed inset-0 z-50 bg-black/60 flex flex-col justify-end">
              <div
                className="fixed inset-0"
                onClick={() => setIsCartDrawerOpen(false)}
              />
              <div className="relative z-10 max-h-[85vh] bg-[#FFF8E7] rounded-t-[16px] border-t-[3px] border-[#121212] p-4 flex flex-col">
                <div className="w-12 h-1.5 bg-[#121212] rounded-full mx-auto mb-3" />

                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <h3 className="font-display font-black text-sm uppercase tracking-wide">
                    Keranjang Pesanan Meja {tableParam}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs font-bold text-neutral-500 hover:text-[#BA1A1A] underline"
                  >
                    Kosongkan
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto py-3 space-y-2.5 max-h-[45vh]">
                  {cart.map((item) => (
                    <div
                      key={item.menu.id}
                      className="p-2.5 bg-white rounded-[10px] border border-[#121212] shadow-[1px_1px_0_#121212] flex flex-col gap-1"
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-display font-bold text-xs">{item.menu.nama}</span>
                        <span className="font-mono-code font-bold text-xs">
                          {formatRupiah(item.menu.harga * item.qty)}
                        </span>
                      </div>

                      {editingNoteMenuId === item.menu.id ? (
                        <div className="flex gap-1 mt-1">
                          <input
                            type="text"
                            value={noteText}
                            onChange={(e) => setNoteText(e.target.value)}
                            placeholder="Catatan khusus (cth: less sugar)"
                            className="flex-1 h-7 px-2 text-xs bg-[#FEF9C3] rounded border border-black"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveNote(item.menu.id)}
                            className="px-2 h-7 bg-black text-white text-[10px] font-bold rounded"
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteMenuId(item.menu.id);
                            setNoteText(item.catatan || '');
                          }}
                          className="text-[11px] text-neutral-500 italic text-left flex items-center gap-1"
                        >
                          <Edit3 size={11} />
                          <span>{item.catatan ? `↳ ${item.catatan}` : '+ Tambah catatan'}</span>
                        </button>
                      )}

                      <div className="flex items-center justify-between pt-1 border-t border-neutral-100">
                        <Stepper
                          size="sm"
                          value={item.qty}
                          min={1}
                          onChange={(qty) => handleUpdateQty(item.menu.id, qty)}
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.menu.id, 0)}
                          className="text-neutral-400 hover:text-[#BA1A1A] p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {errorMessage && (
                  <div className="p-2 mb-2 bg-red-50 border border-[#BA1A1A] rounded text-xs font-bold text-[#BA1A1A]">
                    ⚠️ {errorMessage}
                  </div>
                )}

                <div className="border-t border-[#121212] pt-3 flex items-baseline justify-between mb-3">
                  <span className="font-display font-black text-sm uppercase">Total Pembayaran:</span>
                  <span className="font-display font-black text-xl tabular-nums">
                    {formatRupiah(subtotal)}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setIsCartDrawerOpen(false)}
                    className="flex-1"
                  >
                    Tambah Menu Lain
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleSubmitOrder}
                    className="flex-2 font-black"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Mengirim...' : 'Kirim Ke Dapur / Kasir'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
};
