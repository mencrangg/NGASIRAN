/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Kelola Menu (Menu Management) - Add, edit, delete menu items
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Plus, Edit2, Trash2, CheckCircle2, XCircle, ArrowLeft, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { KategoriMenu, MenuItem } from '../types';
import { formatRupiah, parseRupiahInput } from '../lib/currency';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';

const POPULAR_EMOJIS = [
  '☕', '🍵', '🧋', '🥤', '🧃', '🍹', '🍺', '🧊',
  '🍚', '🍛', '🍜', '🍝', '🍲', '🥘', '🍳', '🍱', '🍣',
  '🍗', '🍖', '🥩', '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯',
  '🐟', '🦐', '🦑', '🦀', '🍤', '🐓', '🥚', '🥗', '🥬', '🍄',
  '🥐', '🍞', '🥞', '🧇', '🍩', '🍪', '🍰', '🧁', '🍫', '🍮',
  '🍉', '🍓', '🍌', '🍊', '🥭', '🍋', '🍍', '🥑', '🌶️', '🧀',
];

export const MenuManagement: React.FC = () => {
  const navigate = useNavigate();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<KategoriMenu[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [priceInput, setPriceInput] = useState<string>('');
  const [pendingItems, setPendingItems] = useState<MenuItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Category modal states
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [isSavingCategory, setIsSavingCategory] = useState<boolean>(false);
  const [categoryError, setCategoryError] = useState<string>('');

  const fetchMenu = async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest('get_menu');
      if (res.ok && res.data) {
        setCategories([...(res.data.categories || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setMenuItems([...(res.data.menu || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
      }
    } catch (err) {
      console.error('Failed to load menu', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const filteredMenuItems = menuItems.filter((item) => {
    const needle = searchQuery.trim().toLowerCase();
    return (selectedCategory === 'all' || item.kategori_id === selectedCategory)
      && (!needle || item.nama.toLowerCase().includes(needle) || (item.deskripsi || '').toLowerCase().includes(needle));
  });

  const handleOpenAdd = () => {
    setPendingItems([]);
    setEditingItem({
      id: '',
      nama: '',
      harga: 20000,
      kategori_id: categories[0]?.id || 'cat-1',
      deskripsi: '',
      gambar: '☕',
      tersedia: true,
      stok: 25,
    });
    setPriceInput('20000');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: MenuItem) => {
    setPendingItems([]);
    setEditingItem({ ...item });
    setPriceInput(String(item.harga));
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const currentItem = (): MenuItem | null => {
    if (!editingItem?.nama?.trim()) {
      setErrorMsg('Nama menu wajib diisi.');
      return null;
    }

    const numericPrice = parseRupiahInput(priceInput);
    if (numericPrice <= 0) {
      setErrorMsg('Harga menu harus lebih dari 0.');
      return null;
    }

    return {
      id: editingItem.id || `menu-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
      nama: editingItem.nama.trim(),
      harga: numericPrice,
      kategori_id: editingItem.kategori_id || categories[0]?.id || 'cat-1',
      deskripsi: editingItem.deskripsi || '',
      gambar: editingItem.gambar || '☕',
      tersedia: editingItem.tersedia ?? true,
      stok: typeof editingItem.stok === 'number' ? editingItem.stok : 20,
    };
  };

  const handleQueueItem = () => {
    const item = currentItem();
    if (!item) return;
    setPendingItems((items) => [...items, item]);
    setEditingItem({ ...editingItem, nama: '', deskripsi: '' });
    setErrorMsg('');
  };

  const handleSave = async () => {
    const hasCurrentName = Boolean(editingItem?.nama?.trim());
    const item = hasCurrentName || pendingItems.length === 0 ? currentItem() : null;
    if ((hasCurrentName || pendingItems.length === 0) && !item) return;
    const itemsToSave = [...pendingItems, ...(item ? [item] : [])];
    const isEditing = Boolean(editingItem?.id);

    setIsSaving(true);
    setErrorMsg('');
    if (!isEditing) {
      setPendingItems(itemsToSave);
      setEditingItem((previous) => previous ? { ...previous, nama: '', deskripsi: '' } : previous);
    }

    try {
      for (let index = 0; index < itemsToSave.length; index++) {
        const itemToSave = itemsToSave[index];
        const res = await apiRequest('save_menu_item', { item: itemToSave });
        if (!res.ok || !res.data?.item) {
          if (!isEditing) {
            setPendingItems(itemsToSave.slice(index));
            setEditingItem((previous) => previous ? { ...previous, nama: '', deskripsi: '' } : previous);
          }
          setErrorMsg(res.error || 'Gagal menyimpan menu. Menu yang belum tersimpan tetap dalam daftar.');
          return;
        }
        const saved = {
          ...itemToSave,
          ...res.data.item,
          kategori_nama: categories.find((category) => category.id === itemToSave.kategori_id)?.nama || '',
        } as MenuItem;
        setMenuItems((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setPendingItems(itemsToSave.slice(index + 1));
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error simpan menu');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      setCategoryError('Nama kategori wajib diisi.');
      return;
    }
    setIsSavingCategory(true);
    setCategoryError('');
    try {
      const res = await apiRequest('save_kategori_menu', { nama: newCategoryName.trim() });
      if (res.ok) {
        const createdCatId = res.data?.category?.id;
        setNewCategoryName('');
        setIsCategoryModalOpen(false);
        await fetchMenu();
        if (createdCatId && editingItem) {
          setEditingItem((prev) => (prev ? { ...prev, kategori_id: createdCatId } : null));
        }
      } else {
        setCategoryError(res.error || 'Gagal menyimpan kategori');
      }
    } catch (err: any) {
      setCategoryError(err.message || 'Error simpan kategori');
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!confirm(`Hapus kategori "${name}"? Kategori yang masih dipakai menu tidak dapat dihapus.`)) return;
    const res = await apiRequest('delete_kategori_menu', { id });
    if (!res.ok) return setCategoryError(res.error || 'Gagal menghapus kategori.');
    await fetchMenu();
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus menu "${name}"?`)) {
      try {
        await apiRequest('delete_menu_item', { id });
        fetchMenu();
      } catch (err) {
        console.error('Delete menu failed', err);
      }
    }
  };

  return (
    <div className="flex-1 w-full p-3 sm:p-4 lg:px-8 lg:py-6 flex flex-col gap-4">
      {/* Header */}
      <div className="page-sticky-header flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFF8E7] py-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/lainnya')}
            className="w-10 h-10 bg-white hover:bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#121212] cursor-pointer transition-colors shrink-0"
            title="Kembali ke Lainnya"
          >
            <ArrowLeft size={20} strokeWidth={2.8} />
          </button>
          <div>
            <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#121212] flex items-center gap-2">
              <UtensilsCrossed size={26} strokeWidth={2.5} />
              <span>Kelola Daftar Menu</span>
            </h2>
            <p className="text-xs font-medium text-neutral-600 mt-0.5">
              Tambah, perbarui harga, foto/emoji, dan ketersediaan menu resto Anda.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setNewCategoryName('');
              setCategoryError('');
              setIsCategoryModalOpen(true);
            }}
            leftIcon={<Plus size={16} strokeWidth={2.5} />}
            className="font-bold text-xs"
          >
            + Kategori Menu
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleOpenAdd}
            leftIcon={<Plus size={18} strokeWidth={3} />}
            className="font-black"
          >
            Tambah Menu Baru
          </Button>
        </div>
      </div>

      <div className="rounded-[12px] border-[2px] border-[#121212] bg-white p-3 shadow-[1px_1px_0_#121212] space-y-3">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" /><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari menu..." className="h-10 w-full rounded-[10px] border-[2px] border-[#121212] bg-[#FFF8E7] pl-9 pr-3 text-xs font-bold outline-none focus:bg-[#FEF9C3]" /></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setSelectedCategory('all')} className={`rounded-full border border-[#121212] px-3 py-1.5 text-[10px] font-display font-black uppercase ${selectedCategory === 'all' ? 'bg-[#121212] text-white' : 'bg-white'}`}>Semua ({menuItems.length})</button>{categories.map((category) => <button key={category.id} type="button" onClick={() => setSelectedCategory(category.id)} className={`rounded-full border border-[#121212] px-3 py-1.5 text-[10px] font-display font-black uppercase ${selectedCategory === category.id ? 'bg-[#FFEA00] text-[#121212]' : 'bg-white'}`}>{category.nama} ({menuItems.filter((item) => item.kategori_id === category.id).length})</button>)}</div>
      </div>

      {/* Menu Items Table / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredMenuItems.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-[12px] border-[2px] border-[#121212] p-3.5 shadow-[1px_1px_0_#121212] flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-[10px] bg-[#FFF8E7] border-[1.5px] border-[#121212] flex items-center justify-center text-2xl shadow-[1px_1px_0_#121212] shrink-0">
                {item.gambar || '☕'}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase bg-neutral-100 text-neutral-700 px-1.5 py-0.5 rounded border border-neutral-300">
                    {item.kategori_nama || 'Menu'}
                  </span>
                  {item.tersedia ? (
                    <span className="text-[10px] font-extrabold text-[#121212] bg-[#A3E635] px-1.5 py-0.5 rounded border border-[#121212]">
                      Tersedia
                    </span>
                  ) : (
                    <span className="text-[10px] font-extrabold text-white bg-neutral-600 px-1.5 py-0.5 rounded border border-[#121212]">
                      Nonaktif
                    </span>
                  )}
                </div>

                <h3 className="font-display font-black text-sm text-[#121212] mt-1 truncate">
                  {item.nama}
                </h3>
                <p className="font-mono-code font-bold text-xs text-[#2563EB] mt-0.5">
                  {formatRupiah(item.harga)}
                </p>
                {item.deskripsi && (
                  <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                    {item.deskripsi}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
              <span className="text-[11px] font-bold text-neutral-600">
                Stok: {item.stok ?? 0}
              </span>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenEdit(item)}
                  leftIcon={<Edit2 size={13} />}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="coral"
                  size="sm"
                  onClick={() => handleDelete(item.id, item.nama)}
                  leftIcon={<Trash2 size={13} />}
                >
                  Hapus
                </Button>
              </div>
            </div>
          </div>
        ))}
        {!filteredMenuItems.length && <div className="col-span-full rounded-[12px] border-[2px] border-[#121212] bg-white p-10 text-center text-xs font-bold">Menu tidak ditemukan.</div>}
      </div>

      {/* Add / Edit Menu Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { if (!isSaving) setIsModalOpen(false); }}
        title={editingItem?.id ? 'Ubah Data Menu' : 'Tambah Menu Baru'}
        subtitle="Pastikan harga dan kategori sudah sesuai dengan operasional kasir."
        maxWidth="md"
      >
        <div className="flex flex-col gap-3.5">
          {!editingItem?.id && pendingItems.length > 0 && (
            <div className="rounded-[10px] border-2 border-[#121212] bg-[#FFF8E7] p-3">
              <p className="font-display text-xs font-bold uppercase">Daftar menu ({pendingItems.length})</p>
              <ul className="mt-2 space-y-2">
                {pendingItems.map((item, index) => (
                  <li key={index} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 break-words">{item.gambar} {item.nama} · {formatRupiah(item.harga)}</span>
                    <button type="button" disabled={isSaving} onClick={() => setPendingItems((items) => items.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Hapus ${item.nama} dari daftar`} className="shrink-0 rounded p-2 hover:bg-white"><Trash2 size={16} /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* Quick Emoji Picker */}
          <div>
            <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">
              Pilih Icon Emoji / Simbol
            </label>
            <div className="flex flex-wrap gap-1.5 bg-[#FFF8E7] p-2 rounded-[10px] border-[1.5px] border-[#121212]">
              {POPULAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setEditingItem({ ...editingItem, gambar: emoji })}
                  className={`w-9 h-9 text-lg rounded-[5px] border-[1.5px] flex items-center justify-center cursor-pointer transition-all ${
                    editingItem?.gambar === emoji
                      ? 'bg-[#FFEA00] border-[#121212] shadow-[1px_1px_0_#121212]'
                      : 'bg-white border-neutral-300 hover:border-black'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Nama Menu"
            required
            value={editingItem?.nama || ''}
            onChange={(e) => setEditingItem({ ...editingItem, nama: e.target.value })}
            placeholder="Contoh: Kopi Susu Aren Spesial"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Kategori <span className="text-[#FF5C8A]">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setNewCategoryName('');
                    setCategoryError('');
                    setIsCategoryModalOpen(true);
                  }}
                  className="text-[10px] font-black uppercase text-[#2563EB] hover:underline cursor-pointer flex items-center gap-0.5"
                >
                  <Plus size={12} />
                  <span>Kategori Baru</span>
                </button>
              </div>
              <select
                value={editingItem?.kategori_id || ''}
                onChange={(e) => setEditingItem({ ...editingItem, kategori_id: e.target.value })}
                className="w-full h-12 px-3 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Harga Jual (Rp)"
              required
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="Contoh: 25000"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Stok Tersedia"
              type="number"
              value={editingItem?.stok ?? 20}
              onChange={(e) =>
                setEditingItem({ ...editingItem, stok: parseInt(e.target.value, 10) || 0 })
              }
            />

            <div>
              <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">
                Status Ketersediaan
              </label>
              <button
                type="button"
                onClick={() =>
                  setEditingItem({ ...editingItem, tersedia: !editingItem?.tersedia })
                }
                className={`w-full h-12 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  editingItem?.tersedia
                    ? 'bg-[#A3E635] text-[#121212] shadow-[1px_1px_0_#121212]'
                    : 'bg-neutral-200 text-neutral-600'
                }`}
              >
                {editingItem?.tersedia ? (
                  <>
                    <CheckCircle2 size={16} strokeWidth={2.5} />
                    <span>Menu Aktif</span>
                  </>
                ) : (
                  <>
                    <XCircle size={16} strokeWidth={2.5} />
                    <span>Nonaktif / Habis</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <Input
            label="Deskripsi Menu (Opsional)"
            value={editingItem?.deskripsi || ''}
            onChange={(e) => setEditingItem({ ...editingItem, deskripsi: e.target.value })}
            placeholder="Deskripsi singkat rasa, komposisi, atau catatan porsi"
          />

          {errorMsg && (
            <p className="text-xs font-bold text-[#BA1A1A]">
              ⚠️ {errorMsg}
            </p>
          )}

          {!editingItem?.id && (
            <Button type="button" variant="secondary" onClick={handleQueueItem} disabled={isSaving} leftIcon={<Plus size={16} />}>
              Tambahkan ke Daftar
            </Button>
          )}

          <div className="flex gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
              className="flex-1"
              disabled={isSaving}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSave}
              className="flex-1 font-black"
              disabled={isSaving}
            >
              {isSaving ? 'Menyimpan...' : pendingItems.length ? `Simpan ${pendingItems.length + (editingItem?.nama?.trim() ? 1 : 0)} Menu` : 'Simpan Menu'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Tambah Kategori Menu Baru */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Tambah Kategori Menu Baru"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {categoryError && (
            <div className="p-2.5 bg-red-50 border-[1.5px] border-[#BA1A1A] rounded-[10px] text-xs font-bold text-[#BA1A1A]">
              {categoryError}
            </div>
          )}
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {categories.map((category) => <div key={category.id} className="flex items-center justify-between gap-2 border border-[#121212] bg-[#FFF8E7] rounded-[5px] px-2.5 py-2"><span className="text-xs font-bold">{category.nama}</span><button type="button" onClick={() => handleDeleteCategory(category.id, category.nama)} title="Hapus kategori" className="w-7 h-7 rounded border border-[#121212] bg-[#FFF1F2] text-[#BA1A1A] hover:bg-[#FF5C8A] hover:text-[#121212] flex items-center justify-center"><Trash2 size={13} /></button></div>)}
          </div>
          <Input
            label="Nama Kategori Baru"
            placeholder="Contoh: Signature Coffee, Non-Coffee, Snack"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            required
            autoFocus
          />
          <div className="flex gap-2 justify-end pt-2">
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
              disabled={isSavingCategory}
              className="font-black bg-[#FFEA00]"
            >
              {isSavingCategory ? 'Menyimpan...' : 'Simpan Kategori'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
