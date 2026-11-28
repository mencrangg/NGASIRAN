import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, ChevronUp, Search, ShoppingBag } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useOrderNotification } from '../context/OrderNotificationContext';
import { CartItem, KategoriMenu, MenuItem, Order, OrderType, Pembayaran, Pengaturan } from '../types';
import { formatRupiah, generateReceiptNumber } from '../lib/currency';
import { Chip } from '../components/common/Chip';
import { CategoryScroll } from '../components/common/CategoryScroll';
import { Docket } from '../components/common/Docket';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

const emptySettings: Pengaturan = {
  nama_usaha: '', alamat: '', telepon: '', pajak_persen: 10, pajak_aktif: true,
  header_struk: '', footer_struk: '', ukuran_kertas: '58mm', ukuran_font_nama: 'sedang', ukuran_font_isi: 'sedang', pin_configured: true,
};

export const Kasir: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { activeAlert } = useOrderNotification();
  const [categories, setCategories] = useState<KategoriMenu[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [tableNumber, setTableNumber] = useState('01');
  const [customerName, setCustomerName] = useState('');
  const [settings, setSettings] = useState<Pengaturan>(emptySettings);
  const [isMobileDocketOpen, setIsMobileDocketOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const [isKitchenTicket, setIsKitchenTicket] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    try {
      const [menuRes, settingsRes] = await Promise.all([apiRequest('get_menu'), apiRequest('get_pengaturan')]);
      if (menuRes.ok && menuRes.data) {
        setCategories([...(menuRes.data.categories || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setMenuItems([...(menuRes.data.menu || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
      }
      if (settingsRes.ok && settingsRes.data?.settings) setSettings(settingsRes.data.settings);
    } catch (error) {
      console.error('Failed to load cashier data', error);
    }
  };

  useEffect(() => { loadData(); }, []);
  useEffect(() => { if (activeAlert) loadData(); }, [activeAlert]);

  useEffect(() => {
    const editOrderId = searchParams.get('editOrder');
    if (!editOrderId || !menuItems.length || editingOrder?.id === editOrderId) return;

    apiRequest('get_orders', { limit: 200 }).then((res) => {
      const order = res.data?.orders?.find((item: Order) => item.id === editOrderId);
      if (!order || order.status !== 'belum_dibayar') return;
      setEditingOrder(order);
      setOrderType(order.tipe);
      setTableNumber(order.nomor_meja || '');
      setCustomerName(order.nama_pelanggan || '');
      setCart(order.items.map((item: any) => {
        const menu = menuItems.find((candidate) => candidate.id === item.menu_id);
        return menu ? { menu, qty: item.qty, catatan: item.catatan || '' } : null;
      }).filter(Boolean) as CartItem[]);
      setIsMobileDocketOpen(true);
    });
  }, [menuItems, searchParams, editingOrder?.id]);

  const addToCart = (menu: MenuItem) => setCart((items) => {
    const existing = items.find((item) => item.menu.id === menu.id);
    return existing
      ? items.map((item) => item.menu.id === menu.id ? { ...item, qty: item.qty + 1 } : item)
      : [...items, { menu, qty: 1, catatan: '' }];
  });

  const updateQty = (menuId: string, qty: number) => setCart((items) => qty <= 0
    ? items.filter((item) => item.menu.id !== menuId)
    : items.map((item) => item.menu.id === menuId ? { ...item, qty } : item));
  const updateNote = (menuId: string, catatan: string) => setCart((items) => items.map((item) => item.menu.id === menuId ? { ...item, catatan } : item));
  const removeItem = (menuId: string) => setCart((items) => items.filter((item) => item.menu.id !== menuId));

  const buildOrder = (): Order => {
    const subtotal = cart.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);
    const pajak_nominal = settings.pajak_aktif ? Math.round(subtotal * settings.pajak_persen / 100) : 0;
    return {
      id: editingOrder?.id || `ord-${Date.now()}`,
      nomor_struk: editingOrder?.nomor_struk || generateReceiptNumber(),
      tipe: orderType,
      nomor_meja: orderType === 'dine_in' ? tableNumber : '',
      nama_pelanggan: customerName,
      status: 'belum_dibayar',
      items: cart.map((item) => ({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        order_id: editingOrder?.id || '',
        menu_id: item.menu.id,
        menu_nama: item.menu.nama,
        harga: item.menu.harga,
        qty: item.qty,
        subtotal: item.menu.harga * item.qty,
        catatan: item.catatan,
      })),
      subtotal,
      pajak_nominal,
      diskon_nominal: 0,
      total: subtotal + pajak_nominal,
      waktu_pesan: editingOrder?.waktu_pesan || new Date().toISOString(),
      kasir_nama: editingOrder?.kasir_nama || user?.name || 'Kasir',
      sumber: editingOrder?.sumber || 'kasir',
    };
  };

  const resetEditor = () => {
    setCart([]);
    setEditingOrder(null);
    setSearchParams({});
    setIsMobileDocketOpen(false);
  };

  const saveOrder = async () => {
    if (!cart.length || isSaving) return;
    const order = buildOrder();
    const action = editingOrder ? 'update_order' : 'create_order';
    setIsSaving(true);
    try {
      const res = await apiRequest(action, { order });
      if (!res.ok || !res.data?.order) throw new Error(res.error || 'Gagal menyimpan pesanan.');
      setCurrentOrder(res.data.order);
      setIsKitchenTicket(true);
      setIsReceiptOpen(true);
      resetEditor();
      void loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : 'Gagal menyimpan pesanan.');
    } finally {
      setIsSaving(false);
    }
  };

  const saveAndPay = () => {
    if (!cart.length || isSaving) return;
    setCurrentOrder(buildOrder());
    setIsMobileDocketOpen(false);
    setIsPaymentOpen(true);
  };

  const confirmPayment = async (pembayaran: Pembayaran) => {
    if (!currentOrder || isSaving) return;
    setIsSaving(true);
    try {
      const action = editingOrder ? 'update_order' : 'create_order';
      const saveRes = await apiRequest(action, { order: currentOrder });
      if (!saveRes.ok || !saveRes.data?.order) throw new Error(saveRes.error || 'Gagal menyimpan pesanan.');
      const payRes = await apiRequest('pay_order', { order_id: saveRes.data.order.id, pembayaran });
      if (!payRes.ok || !payRes.data?.order) throw new Error(payRes.error || 'Gagal memproses pembayaran.');
      setCurrentOrder(payRes.data.order);
      setIsPaymentOpen(false);
      setIsKitchenTicket(false);
      setIsReceiptOpen(true);
      resetEditor();
      void loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : 'Gagal memproses pembayaran.');
    } finally {
      setIsSaving(false);
    }
  };

  const filteredMenu = menuItems.filter((item) => (
    (selectedCategory === 'all' || item.kategori_id === selectedCategory)
    && (item.nama.toLowerCase().includes(searchQuery.toLowerCase()) || (item.deskripsi || '').toLowerCase().includes(searchQuery.toLowerCase()))
  ));
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);
  const docketProps = {
    items: cart,
    orderType,
    tableNumber,
    customerName,
    onOrderTypeChange: setOrderType,
    onTableNumberChange: setTableNumber,
    onCustomerNameChange: setCustomerName,
    onUpdateQty: updateQty,
    onUpdateNote: updateNote,
    onRemoveItem: removeItem,
    onClearCart: () => setCart([]),
    onSaveOrder: saveOrder,
    onSaveAndPay: saveAndPay,
    taxPercent: settings.pajak_persen,
    isTaxActive: settings.pajak_aktif,
    isSaving,
    isEditingOrder: !!editingOrder,
  };

  return (
    <div className="kasir-workspace flex-1 w-full max-w-[1800px] mx-auto p-3 sm:p-4 lg:px-8 lg:py-6 lg:pb-20">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_26rem] 2xl:grid-cols-[minmax(0,1fr)_28rem]">
        <section className="min-w-0 space-y-4">
          {editingOrder && (
            <div className="flex items-center justify-between gap-3 bg-[#FFEA00] border-[2px] border-[#121212] rounded-[12px] px-3.5 py-3 shadow-[1px_1px_0_#121212]">
              <div className="min-w-0">
                <p className="font-display font-black text-xs uppercase truncate">Mengubah pesanan #{editingOrder.nomor_struk}</p>
                <p className="mt-0.5 text-[11px] font-medium">Atur item, lalu simpan sekali untuk memperbarui pesanan.</p>
              </div>
              <button type="button" onClick={resetEditor} className="shrink-0 text-[11px] font-black uppercase underline underline-offset-2">Batal</button>
            </div>
          )}

          <div className="catalog-toolbar sticky top-[4.75rem] z-20 rounded-[12px] bg-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-3 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="font-display font-black text-lg uppercase tracking-tight">Pilih Produk</h1>
                <p className="text-[11px] text-neutral-500 font-medium">{filteredMenu.length} menu tersedia</p>
              </div>
              <span className="hidden sm:inline-flex bg-[#121212] text-[#FFEA00] px-2.5 py-1 text-[10px] font-black uppercase rounded-full">{totalCount} item</span>
            </div>
            <div className="relative">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} aria-label="Cari produk" placeholder="Cari kopi, makanan, camilan..." className="w-full h-11 pl-10 pr-4 bg-[#FFF8E7] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] outline-none focus:bg-[#FEF9C3]" />
            </div>
            <CategoryScroll>
              <Chip label="Semua Menu" count={menuItems.length} active={selectedCategory === 'all'} activeColor="yellow" onClick={() => setSelectedCategory('all')} />
              {categories.map((category) => <Chip key={category.id} label={category.nama} count={menuItems.filter((item) => item.kategori_id === category.id).length} active={selectedCategory === category.id} activeColor="cobalt" onClick={() => setSelectedCategory(category.id)} />)}
            </CategoryScroll>
          </div>

          <div className="product-grid">
            {filteredMenu.map((menu) => {
              const inCart = cart.find((item) => item.menu.id === menu.id);
              const lowStock = typeof menu.stok === 'number' && menu.stok > 0 && menu.stok <= 10;
              return (
                <button key={menu.id} type="button" onClick={() => addToCart(menu)} className={`product-card group flex min-h-[178px] flex-col rounded-[12px] border-[2px] border-[#121212] p-3 text-left shadow-[1px_1px_0_#121212] transition-transform hover:-translate-x-px hover:-translate-y-px active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] ${inCart ? 'bg-[#FFF9C7] ring-2 ring-[#FFEA00]' : 'bg-white'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border border-[#121212] bg-[#FFF8E7] text-2xl">{menu.gambar || '☕'}</span>
                    <div className="flex flex-col items-end gap-1">
                      {inCart && <span className="min-w-6 rounded-full border border-[#121212] bg-[#FFEA00] px-1.5 py-0.5 text-center text-[10px] font-black">{inCart.qty}x</span>}
                      {lowStock && <span className="text-[9px] font-black uppercase text-[#BA1A1A]">Sisa {menu.stok}</span>}
                    </div>
                  </div>
                  <div className="flex-1 pt-3">
                    <p className="font-display font-black text-xs leading-tight sm:text-sm line-clamp-2">{menu.nama}</p>
                    {menu.deskripsi && <p className="mt-1 text-[10px] leading-snug text-neutral-500 line-clamp-2">{menu.deskripsi}</p>}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t border-[#121212] pt-2">
                    <span className="rounded-[6px] bg-[#FFEA00] px-2 py-1 font-display text-xs font-black text-[#121212]">{formatRupiah(menu.harga)}</span>
                    <span className="text-[10px] font-black uppercase group-hover:underline">Tambah</span>
                  </div>
                </button>
              );
            })}
            {!filteredMenu.length && <div className="col-span-full p-10 bg-white border-[2px] border-[#121212] rounded-[12px] text-center"><AlertTriangle className="mx-auto" /><p className="mt-2 text-xs font-bold">Menu tidak ditemukan.</p></div>}
          </div>
        </section>

        <aside className="kasir-docket-fixed hidden lg:block"><Docket {...docketProps} /></aside>
      </div>

      <div className="lg:hidden fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 px-3 pb-1">
        <button type="button" onClick={() => setIsMobileDocketOpen(true)} className="w-full bg-[#FFEA00] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] rounded-[12px] p-3 flex justify-between items-center">
          <span className="flex items-center gap-2"><span className="w-8 h-8 grid place-items-center bg-[#121212] text-[#FFEA00] font-black">{totalCount}</span><span className="text-left"><b className="block font-display text-xs uppercase">Lihat Doket</b><small className="text-[10px]">{orderType === 'dine_in' ? `Meja ${tableNumber || '-'}` : 'Take Away'}</small></span></span>
          <span className="flex items-center gap-2 font-display font-black">{formatRupiah(subtotal)}<ChevronUp size={20} /></span>
        </button>
      </div>
      {isMobileDocketOpen && <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex items-end"><button type="button" className="absolute inset-0" aria-label="Tutup" onClick={() => setIsMobileDocketOpen(false)} /><div className="relative w-full h-[88vh] bg-[#FFF8E7] rounded-t-[16px] border-t-[3px] border-[#121212] p-2"><Docket {...docketProps} /></div></div>}
      <PaymentModal isOpen={isPaymentOpen} onClose={() => setIsPaymentOpen(false)} order={currentOrder} settings={settings} onConfirmPayment={confirmPayment} isProcessing={isSaving} />
      <ReceiptModal isOpen={isReceiptOpen} onClose={() => setIsReceiptOpen(false)} order={currentOrder} settings={settings} isKitchenTicket={isKitchenTicket} />
    </div>
  );
};
