/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Stok Screen (Phase 2) - Manajemen Stok Bahan, Komposisi Resep Menu, dan Audit Log
 */

import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Layers,
  Plus,
  RefreshCw,
  Search,
  AlertTriangle,
  History,
  TrendingDown,
  TrendingUp,
  Settings2,
  CheckCircle2,
  Trash2,
  Edit,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Bahan,
  KategoriBahan,
  KategoriMenu,
  Komposisi,
  MenuItem,
  StokLog,
  StokOperasional,
  KategoriOperasional,
} from '../types';
import { formatDateTime, formatRupiah } from '../lib/currency';
import { Button } from '../components/common/Button';
import { Chip } from '../components/common/Chip';
import { CategoryScroll } from '../components/common/CategoryScroll';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';

const PendingStockList: React.FC<{ items: { id?: string; nama?: string; satuan?: string }[]; onRemove: (index: number) => void; disabled: boolean }> = ({ items, onRemove, disabled }) => (
  <div className="rounded-[10px] border-2 border-[#121212] bg-[#FFF8E7] p-3">
    <p className="font-display text-xs font-bold uppercase">Daftar ({items.length})</p>
    <ul className="mt-2 space-y-2">
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0 break-words">{item.nama} · {item.satuan}</span>
          <button type="button" disabled={disabled} onClick={() => onRemove(index)} aria-label={`Hapus ${item.nama} dari daftar`} className="shrink-0 rounded p-2 hover:bg-white"><Trash2 size={16} /></button>
        </li>
      ))}
    </ul>
  </div>
);

export const Stok: React.FC = () => {
  const { user, canManageSettings } = useAuth();
  const [activeTab, setActiveTab] = useState<'bahan' | 'operasional' | 'menu_komposisi' | 'log'>('bahan');
  const [bahanList, setBahanList] = useState<Bahan[]>([]);
  const [kategoriBahanList, setKategoriBahanList] = useState<KategoriBahan[]>([]);
  const [satuanList, setSatuanList] = useState<string[]>(['gram', 'ml', 'pcs', 'lembar', 'porsi', 'shot']);
  const [menuList, setMenuList] = useState<MenuItem[]>([]);
  const [kategoriMenuList, setKategoriMenuList] = useState<KategoriMenu[]>([]);
  const [selectedMenuCategory, setSelectedMenuCategory] = useState('all');
  const [komposisiList, setKomposisiList] = useState<Komposisi[]>([]);
  const [stokLogs, setStokLogs] = useState<StokLog[]>([]);
  const [operasionalList, setOperasionalList] = useState<StokOperasional[]>([]);
  const [kategoriOperasionalList, setKategoriOperasionalList] = useState<KategoriOperasional[]>([]);
  const [operasionalLogs, setOperasionalLogs] = useState<StokLog[]>([]);
  const [selectedOperasionalCategory, setSelectedOperasionalCategory] = useState('all');
  const [isOperasionalModalOpen, setIsOperasionalModalOpen] = useState(false);
  const [editingOperasional, setEditingOperasional] = useState<Partial<StokOperasional> | null>(null);
  const [pendingOperasional, setPendingOperasional] = useState<Partial<StokOperasional>[]>([]);
  const [isOperasionalAdjustOpen, setIsOperasionalAdjustOpen] = useState(false);
  const [operasionalAdjustTarget, setOperasionalAdjustTarget] = useState<StokOperasional | null>(null);
  const [operasionalAdjustAmount, setOperasionalAdjustAmount] = useState('');
  const [operasionalAdjustDirection, setOperasionalAdjustDirection] = useState<'masuk' | 'keluar'>('masuk');
  const [operasionalAdjustNote, setOperasionalAdjustNote] = useState('');
  const [isOperasionalCategoryModalOpen, setIsOperasionalCategoryModalOpen] = useState(false);
  const [newOperasionalCategoryName, setNewOperasionalCategoryName] = useState('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBahanCategory, setSelectedBahanCategory] = useState<string>('all');

  // Modals state
  const [isBahanModalOpen, setIsBahanModalOpen] = useState<boolean>(false);
  const [editingBahan, setEditingBahan] = useState<Partial<Bahan> | null>(null);
  const [pendingBahan, setPendingBahan] = useState<Partial<Bahan>[]>([]);

  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);
  const [adjustTargetBahan, setAdjustTargetBahan] = useState<Bahan | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<string>('');
  const [adjustDirection, setAdjustDirection] = useState<'masuk' | 'keluar'>('keluar');
  const [adjustReason, setAdjustReason] = useState('Opname');
  const [adjustNote, setAdjustNote] = useState<string>('');
  const [adjustError, setAdjustError] = useState<string>('');

  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [purchaseSupplier, setPurchaseSupplier] = useState('');
  const [purchaseNoteNumber, setPurchaseNoteNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [purchaseNote, setPurchaseNote] = useState('');
  const [purchaseItems, setPurchaseItems] = useState([{ bahan_id: '', jumlah: '', harga_total: '' }]);
  const [logPeriod, setLogPeriod] = useState<'today' | 'week' | 'month'>('today');
  const [logFrom, setLogFrom] = useState('');
  const [logTo, setLogTo] = useState('');
  const [rangeLogs, setRangeLogs] = useState<StokLog[]>([]);
  const [isLoadingRangeLogs, setIsLoadingRangeLogs] = useState(false);
  const [rangeLogError, setRangeLogError] = useState('');
  const [logItem, setLogItem] = useState<{ id: string; nama: string; sumber: 'bahan' | 'operasional' } | null>(null);
  const [itemLogs, setItemLogs] = useState<StokLog[]>([]);
  const [isLoadingItemLogs, setIsLoadingItemLogs] = useState(false);
  const [itemLogError, setItemLogError] = useState('');

  const [isKomposisiModalOpen, setIsKomposisiModalOpen] = useState<boolean>(false);
  const [selectedMenuForRecipe, setSelectedMenuForRecipe] = useState<MenuItem | null>(null);
  const [recipeItems, setRecipeItems] = useState<{ bahan_id: string; jumlah: number; satuan: string }[]>([]);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState<boolean>(false);
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [isSatuanModalOpen, setIsSatuanModalOpen] = useState(false);
  const [newSatuanName, setNewSatuanName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [stokRes, menuRes, operasionalRes] = await Promise.all([
        apiRequest('get_stok_bahan'),
        apiRequest('get_menu'),
        apiRequest('get_stok_operasional'),
      ]);

      if (stokRes.ok && stokRes.data) {
        setBahanList([...(stokRes.data.bahan || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setKategoriBahanList([...(stokRes.data.categories || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setSatuanList([...(stokRes.data.satuan || ['gram', 'ml', 'pcs', 'lembar', 'porsi', 'shot'])].sort((a, b) => a.localeCompare(b, 'id')));
        setKomposisiList(stokRes.data.komposisi || []);
        setStokLogs(stokRes.data.logs || []);
      }

      if (menuRes.ok && menuRes.data?.menu) {
        setMenuList([...(menuRes.data.menu || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        const categories: KategoriMenu[] = [...(menuRes.data.categories || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
        setKategoriMenuList(categories);
        setSelectedMenuCategory((current) => current === 'all' || categories.some((category) => category.id === current) ? current : 'all');
      }

      if (operasionalRes.ok && operasionalRes.data) {
        setOperasionalList([...(operasionalRes.data.items || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setKategoriOperasionalList([...(operasionalRes.data.categories || [])].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        setOperasionalLogs(operasionalRes.data.logs || []);
      }
    } catch (err) {
      console.error('Failed to load stock data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab !== 'log' || !logItem) return;
    let cancelled = false;
    setIsLoadingItemLogs(true);
    setItemLogError('');
    const action = logItem.sumber === 'bahan' ? 'get_stok_bahan' : 'get_stok_operasional';
    const payload = logItem.sumber === 'bahan' ? { log_bahan_id: logItem.id } : {};
    apiRequest(action, payload).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setItemLogError(result.error || 'Gagal memuat riwayat mutasi.');
        setItemLogs([]);
      } else if (logItem.sumber === 'bahan' && result.data?.log_bahan_id !== logItem.id) {
        setItemLogError('Riwayat lengkap membutuhkan pembaruan deployment Google Apps Script.');
        setItemLogs([]);
      } else {
        setItemLogs((result.data?.logs || []).filter((log: StokLog) => log.bahan_id === logItem.id).map((log: StokLog) => ({ ...log, sumber: logItem.sumber })));
      }
    }).catch(() => {
      if (!cancelled) setItemLogError('Gagal memuat riwayat mutasi.');
    }).finally(() => {
      if (!cancelled) setIsLoadingItemLogs(false);
    });
    return () => { cancelled = true; };
  }, [activeTab, logItem]);

  useEffect(() => {
    if (activeTab !== 'log' || logItem || (!logFrom && !logTo) || (logFrom && logTo && logFrom > logTo)) return;
    let cancelled = false;
    setRangeLogs([]);
    setRangeLogError('');
    setIsLoadingRangeLogs(true);
    apiRequest('get_stok_bahan', { log_from: logFrom, log_to: logTo }).then((result) => {
      if (cancelled) return;
      if (!result.ok) setRangeLogError(result.error || 'Gagal memuat riwayat mutasi.');
      else if (!result.data?.log_range_applied) setRangeLogError('Filter tanggal membutuhkan pembaruan deployment Google Apps Script.');
      else setRangeLogs(result.data.logs || []);
    }).catch(() => {
      if (!cancelled) setRangeLogError('Gagal memuat riwayat mutasi.');
    }).finally(() => {
      if (!cancelled) setIsLoadingRangeLogs(false);
    });
    return () => { cancelled = true; };
  }, [activeTab, logItem, logFrom, logTo]);

  const openItemLogs = (id: string, nama: string, sumber: 'bahan' | 'operasional') => {
    setSearchQuery('');
    setLogPeriod('today');
    setLogFrom('');
    setLogTo('');
    setItemLogs([]);
    setLogItem({ id, nama, sumber });
    setActiveTab('log');
  };

  // Filter Bahan
  const filteredBahan = bahanList.filter((b) => {
    const matchesCat = selectedBahanCategory === 'all' || b.kategori_id === selectedBahanCategory;
    const matchesSearch = b.nama.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Filter Menu
  const filteredMenu = menuList.filter((m) =>
    (selectedMenuCategory === 'all' || m.kategori_id === selectedMenuCategory) &&
    m.nama.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  // Open add / edit Bahan
  const handleOpenAddBahan = () => {
    setPendingBahan([]);
    setEditingBahan({
      id: '',
      nama: '',
      kategori_id: kategoriBahanList[0]?.id || 'kb-1',
      satuan: 'gram',
      stok_saat_ini: 1000,
      batas_minimum: 200,
      harga_beli: 0,
      isi_kemasan: 0,
    });
    setIsBahanModalOpen(true);
  };

  const handleOpenEditBahan = (bahan: Bahan) => {
    setPendingBahan([]);
    setEditingBahan({ ...bahan });
    setIsBahanModalOpen(true);
  };

  const handleQueueBahan = () => {
    if (!editingBahan?.nama?.trim() || !editingBahan.satuan?.trim()) return alert('Nama bahan dan satuan wajib diisi.');
    setPendingBahan((items) => [...items, { ...editingBahan, id: `b-${Date.now()}-${Math.random().toString(36).slice(2)}`, nama: editingBahan.nama!.trim() }]);
    setEditingBahan({ ...editingBahan, nama: '' });
  };

  const handleSaveBahan = async () => {
    if ((!pendingBahan.length || editingBahan?.nama?.trim()) && (!editingBahan?.nama?.trim() || !editingBahan.satuan?.trim())) return alert('Nama bahan dan satuan wajib diisi.');
    const isEditing = Boolean(editingBahan?.id);
    const current = editingBahan?.nama?.trim() ? { ...editingBahan, id: editingBahan.id || `b-${Date.now()}-${Math.random().toString(36).slice(2)}`, nama: editingBahan.nama.trim() } : null;
    const queue = [...pendingBahan, ...(current ? [current] : [])];
    setIsSubmitting(true);
    if (!isEditing) {
      setPendingBahan(queue);
      setEditingBahan((item) => item ? { ...item, nama: '' } : item);
    }
    try {
      for (let index = 0; index < queue.length; index++) {
        const bahan = queue[index];
        const res = await apiRequest('save_bahan', { bahan });
        if (!res.ok || !res.data?.bahan) throw new Error(res.error || 'Gagal menyimpan bahan');
        const saved = { ...bahan, ...res.data.bahan, kategori_nama: kategoriBahanList.find((category) => category.id === bahan.kategori_id)?.nama || '' } as Bahan;
        setBahanList((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        if (!isEditing) setPendingBahan(queue.slice(index + 1));
      }
      setIsBahanModalOpen(false);
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan bahan. Bahan yang belum tersimpan tetap dalam daftar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBahan = async (id: string, name: string) => {
    if (confirm(`Yakin ingin menghapus bahan "${name}"? Pastikan tidak digunakan di resep menu.`)) {
      try {
        await apiRequest('delete_bahan', { id });
        fetchData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const openPurchase = () => {
    setPurchaseSupplier(''); setPurchaseNoteNumber(''); setPurchaseDate(new Date().toISOString().slice(0, 10));
    setPurchaseNote(''); setPurchaseItems([{ bahan_id: bahanList[0]?.id || '', jumlah: '', harga_total: '' }]);
    setIsPurchaseModalOpen(true);
  };

  const handleSavePurchase = async () => {
    const items = purchaseItems.map(item => ({ ...item, jumlah: Number(item.jumlah), harga_total: Number(item.harga_total) }));
    if (!purchaseSupplier.trim() || !items.length || items.some(item => !item.bahan_id || item.jumlah <= 0 || item.harga_total < 0)) {
      return alert('Supplier, bahan, jumlah, dan harga total wajib diisi.');
    }
    setIsSubmitting(true);
    try {
      const res = await apiRequest('save_nota_pembelian', { nota: { supplier: purchaseSupplier.trim(), nomor_nota: purchaseNoteNumber.trim(), tanggal: new Date(`${purchaseDate}T00:00:00`).toISOString(), catatan: purchaseNote.trim(), items } });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan nota pembelian.');
      const savedRows: { bahan_id: string; stok_akhir: number; harga_rata_rata: number }[] = res.data?.items || [];
      const savedItems = new Map(savedRows.map(item => [item.bahan_id, item]));
      setBahanList((items) => items.map((item) => {
        const saved = savedItems.get(item.id);
        return saved ? { ...item, stok_saat_ini: saved.stok_akhir, harga_rata_rata: saved.harga_rata_rata } : item;
      }));
      setIsPurchaseModalOpen(false);
    } catch (err: any) { alert(err.message || 'Gagal menyimpan nota pembelian.'); }
    finally { setIsSubmitting(false); }
  };

  const handleOpenAdjust = (bahan: Bahan, direction: 'masuk' | 'keluar') => {
    setAdjustTargetBahan(bahan); setAdjustDirection(direction); setAdjustAmount(''); setAdjustReason(direction === 'masuk' ? 'Tambah Manual' : 'Opname'); setAdjustNote(''); setAdjustError(''); setIsAdjustModalOpen(true);
  };

  const handleSaveAdjust = async () => {
    const num = Number(adjustAmount);
    const requiresNote = adjustDirection === 'keluar';
    if (!num || num <= 0 || (requiresNote && (!adjustReason.trim() || !adjustNote.trim()))) return setAdjustError(requiresNote ? 'Jumlah, alasan, dan catatan wajib diisi.' : 'Jumlah wajib diisi.');
    setIsSubmitting(true); setAdjustError('');
    try {
      const res = await apiRequest('adjust_stok_bahan', {
        bahan_id: adjustTargetBahan?.id,
        perubahan: adjustDirection === 'masuk' ? num : -num,
        tipe: adjustDirection === 'masuk' ? 'masuk' : 'penyesuaian',
        alasan: adjustReason.trim(),
        keterangan: adjustNote.trim() || 'Penambahan stok manual',
        petugas_nama: user?.name || 'Petugas',
      });
      if (res.ok) {
        setBahanList((items) => items.map((item) => item.id === adjustTargetBahan?.id ? { ...item, stok_saat_ini: res.data?.stok_akhir ?? item.stok_saat_ini } : item));
        setIsAdjustModalOpen(false);
      } else setAdjustError(res.error || 'Gagal menyimpan mutasi');
    } catch (err: any) { setAdjustError(err.message || 'Error simpan mutasi'); }
    finally { setIsSubmitting(false); }
  };

  const filteredOperasional = operasionalList.filter((item) => (selectedOperasionalCategory === 'all' || item.kategori_id === selectedOperasionalCategory) && item.nama.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleOpenOperasional = (item?: StokOperasional) => {
    setPendingOperasional([]);
    setEditingOperasional(item ? { ...item } : { id: '', nama: '', kategori_id: kategoriOperasionalList[0]?.id || '', satuan: 'pcs', stok_saat_ini: 0, batas_minimum: 0 });
    setIsOperasionalModalOpen(true);
  };

  const handleQueueOperasional = () => {
    if (!editingOperasional?.nama?.trim() || !editingOperasional.satuan?.trim()) return alert('Nama barang dan satuan wajib diisi.');
    setPendingOperasional((items) => [...items, { ...editingOperasional, id: `op-${Date.now()}-${Math.random().toString(36).slice(2)}`, nama: editingOperasional.nama!.trim() }]);
    setEditingOperasional({ ...editingOperasional, nama: '' });
  };

  const handleSaveOperasional = async () => {
    if ((!pendingOperasional.length || editingOperasional?.nama?.trim()) && (!editingOperasional?.nama?.trim() || !editingOperasional.satuan?.trim())) return alert('Nama barang dan satuan wajib diisi.');
    const isEditing = Boolean(editingOperasional?.id);
    const current = editingOperasional?.nama?.trim() ? { ...editingOperasional, id: editingOperasional.id || `op-${Date.now()}-${Math.random().toString(36).slice(2)}`, nama: editingOperasional.nama.trim() } : null;
    const queue = [...pendingOperasional, ...(current ? [current] : [])];
    setIsSubmitting(true);
    if (!isEditing) {
      setPendingOperasional(queue);
      setEditingOperasional((item) => item ? { ...item, nama: '' } : item);
    }
    try {
      for (let index = 0; index < queue.length; index++) {
        const res = await apiRequest('save_stok_operasional', { item: queue[index] });
        if (!res.ok || !res.data?.item) throw new Error(res.error || 'Gagal menyimpan barang operasional.');
        const categoryName = kategoriOperasionalList.find((category) => category.id === res.data.item.kategori_id)?.nama || '';
        const saved = { ...res.data.item, kategori_nama: categoryName } as StokOperasional;
        setOperasionalList((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
        if (!isEditing) setPendingOperasional(queue.slice(index + 1));
      }
      setIsOperasionalModalOpen(false);
    } catch (error: any) { alert(error.message || 'Gagal menyimpan barang operasional.'); }
    finally { setIsSubmitting(false); }
  };

  const handleDeleteOperasional = async (item: StokOperasional) => {
    if (!confirm(`Hapus barang operasional "${item.nama}"?`)) return;
    const res = await apiRequest('delete_stok_operasional', { id: item.id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus barang operasional.');
    setOperasionalList((items) => items.filter((current) => current.id !== item.id));
  };

  const handleSaveOperasionalAdjust = async () => {
    const amount = Number(operasionalAdjustAmount);
    if (!amount || amount <= 0 || !operasionalAdjustNote.trim() || !operasionalAdjustTarget) return alert('Jumlah dan catatan wajib diisi.');
    setIsSubmitting(true);
    try {
      const delta = operasionalAdjustDirection === 'masuk' ? amount : -amount;
      const res = await apiRequest('adjust_stok_operasional', { item_id: operasionalAdjustTarget.id, perubahan: delta, keterangan: operasionalAdjustNote.trim() });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan mutasi.');
      setOperasionalList((items) => items.map((item) => item.id === operasionalAdjustTarget.id ? { ...item, stok_saat_ini: res.data?.stok_akhir ?? item.stok_saat_ini } : item));
      setOperasionalLogs((logs) => [{ id: `local-${Date.now()}`, bahan_id: operasionalAdjustTarget.id, bahan_nama: operasionalAdjustTarget.nama, perubahan: delta, stok_akhir: res.data?.stok_akhir ?? operasionalAdjustTarget.stok_saat_ini + delta, tipe: delta > 0 ? 'masuk' : 'penyesuaian', keterangan: operasionalAdjustNote.trim(), waktu: res.data?.waktu || new Date().toISOString(), petugas_nama: user?.name || 'Petugas', sumber: 'operasional' }, ...logs]);
      setIsOperasionalAdjustOpen(false);
    } catch (error: any) { alert(error.message || 'Gagal menyimpan mutasi.'); }
    finally { setIsSubmitting(false); }
  };

  const handleSaveOperasionalCategory = async () => {
    const nama = newOperasionalCategoryName.trim();
    if (!nama) return;
    const res = await apiRequest('save_kategori_operasional', { nama });
    if (!res.ok || !res.data?.category) return alert(res.error || 'Gagal menyimpan kategori.');
    const category = res.data.category as KategoriOperasional;
    setKategoriOperasionalList((items) => [...items, category].sort((a, b) => a.nama.localeCompare(b.nama, 'id')));
    setEditingOperasional((item) => item ? { ...item, kategori_id: category.id } : item);
    setNewOperasionalCategoryName('');
    setIsOperasionalCategoryModalOpen(false);
  };

  const handleDeleteOperasionalCategory = async (category: KategoriOperasional) => {
    if (!confirm(`Hapus kategori "${category.nama}"?`)) return;
    const res = await apiRequest('delete_kategori_operasional', { id: category.id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus kategori.');
    setKategoriOperasionalList((items) => items.filter((item) => item.id !== category.id));
  };

  // Open Recipe Composition modal
  const handleOpenRecipe = (menu: MenuItem) => {
    setSelectedMenuForRecipe(menu);
    const existing = komposisiList.filter((k) => k.menu_id === menu.id);
    setRecipeItems(
      existing.length > 0
        ? existing.map((k) => ({ bahan_id: k.bahan_id, jumlah: k.jumlah, satuan: k.satuan }))
        : [{ bahan_id: bahanList[0]?.id || '', jumlah: 10, satuan: bahanList[0]?.satuan || 'gram' }]
    );
    setIsKomposisiModalOpen(true);
  };

  const handleAddRecipeIngredient = () => {
    const defaultBahan = bahanList[0];
    setRecipeItems([
      ...recipeItems,
      { bahan_id: defaultBahan?.id || '', jumlah: 1, satuan: defaultBahan?.satuan || 'pcs' },
    ]);
  };

  const handleRemoveRecipeIngredient = (index: number) => {
    setRecipeItems(recipeItems.filter((_, idx) => idx !== index));
  };

  const handleSaveRecipe = async () => {
    if (!selectedMenuForRecipe) return;

    // Filter out invalid items
    const validItems = recipeItems.filter((item) => item.bahan_id && item.jumlah > 0);

    setIsSubmitting(true);
    try {
      const res = await apiRequest('save_komposisi', {
        menu_id: selectedMenuForRecipe.id,
        items: validItems,
      });

      if (res.ok) {
        const saved = res.data?.items || validItems;
        setKomposisiList((items) => [
          ...items.filter((item) => item.menu_id !== selectedMenuForRecipe.id),
          ...saved.map((item: { bahan_id: string; jumlah: number; satuan: string }, index: number) => {
            const bahan = bahanList.find((candidate) => candidate.id === item.bahan_id);
            return { id: `c-${selectedMenuForRecipe.id}-${index}`, menu_id: selectedMenuForRecipe.id, bahan_id: item.bahan_id, bahan_nama: bahan?.nama || '', jumlah: item.jumlah, satuan: item.satuan };
          }),
        ]);
        setIsKomposisiModalOpen(false);
      } else {
        alert(res.error || 'Gagal menyimpan resep komposisi');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveNewCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      const res = await apiRequest('save_kategori_bahan', { nama: newCategoryName.trim() });
      if (res.ok) {
        const createdCatId = res.data?.category?.id;
        setNewCategoryName('');
        setIsCategoryModalOpen(false);
        await fetchData();
        if (createdCatId && editingBahan) setEditingBahan((prev) => (prev ? { ...prev, kategori_id: createdCatId } : null));
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteBahanCategory = async (id: string, nama: string) => {
    if (!confirm(`Hapus kategori "${nama}"? Kategori yang masih dipakai bahan tidak dapat dihapus.`)) return;
    const res = await apiRequest('delete_kategori_bahan', { id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus kategori.');
    fetchData();
  };

  const handleDeleteSatuan = async (nama: string) => {
    if (!confirm(`Hapus satuan "${nama}"? Satuan yang masih dipakai bahan atau resep tidak dapat dihapus.`)) return;
    const res = await apiRequest('delete_satuan_bahan', { nama });
    if (!res.ok) return alert(res.error || 'Gagal menghapus satuan.');
    fetchData();
  };

  const handleSaveNewSatuan = async () => {
    const nama = newSatuanName.trim().toLowerCase();
    if (!nama) return;
    try {
      const res = await apiRequest('save_satuan_bahan', { nama });
      if (!res.ok) return alert(res.error || 'Gagal menyimpan satuan.');
      setNewSatuanName(''); setIsSatuanModalOpen(false);
      await fetchData();
      setEditingBahan((prev) => (prev ? { ...prev, satuan: nama } : null));
    } catch (err) { console.error(err); }
  };

  return (
    <div className="flex-1 w-full p-3 sm:p-4 lg:px-8 lg:py-6 flex flex-col gap-4">
      {/* Header */}
      <div className="page-sticky-header flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFF8E7] py-2">
        <div>
          <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#121212] flex items-center gap-2">
            <Boxes size={26} strokeWidth={2.5} />
            <span>Stok & resep</span>
          </h2>
          <p className="text-xs font-medium text-neutral-600 mt-0.5">
            Kelola inventaris bahan baku, formula resep, stok menu otomatis, dan riwayat mutasi.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={fetchData}
            className="h-10 px-3 bg-white hover:bg-neutral-50 rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center gap-1.5 text-xs font-bold font-display uppercase tracking-wider cursor-pointer"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>Muat Ulang</span>
          </button>

          {canManageSettings && (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openPurchase}
              leftIcon={<Plus size={16} strokeWidth={3} />}
              className="font-black"
            >
              Catat Pembelian
            </Button>
          )}
        </div>
      </div>

      {/* Segmented Sub-View Navigation Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="stock-tabs flex bg-white p-1 rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('bahan')}
            className={`px-3 sm:px-4 py-2 rounded-[10px] text-xs font-display font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'bahan'
                ? 'bg-[#FFEA00] text-[#121212] border-[1.5px] border-[#121212] shadow-[1px_1px_0_#121212]'
                : 'text-neutral-600 hover:text-[#121212]'
            }`}
          >
            <Boxes size={15} />
            <span>Stok Bahan Baku ({bahanList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('operasional')}
            className={`px-3 sm:px-4 py-2 rounded-[10px] text-xs font-display font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'operasional'
                ? 'bg-[#FF5C8A] text-[#121212] border-[1.5px] border-[#121212] shadow-[1px_1px_0_#121212]'
                : 'text-neutral-600 hover:text-[#121212]'
            }`}
          >
            <Boxes size={15} />
            <span>Stok Operasional ({operasionalList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('menu_komposisi')}
            className={`px-3 sm:px-4 py-2 rounded-[10px] text-xs font-display font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'menu_komposisi'
                ? 'bg-[#2563EB] text-white border-[1.5px] border-[#121212] shadow-[1px_1px_0_#121212]'
                : 'text-neutral-600 hover:text-[#121212]'
            }`}
          >
            <Layers size={15} />
            <span>Stok Menu & Resep ({menuList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => { setLogItem(null); setLogPeriod('today'); setLogFrom(''); setLogTo(''); setActiveTab('log'); }}
            className={`px-3 sm:px-4 py-2 rounded-[10px] text-xs font-display font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'log'
                ? 'bg-[#A3E635] text-[#121212] border-[1.5px] border-[#121212] shadow-[1px_1px_0_#121212]'
                : 'text-neutral-600 hover:text-[#121212]'
            }`}
          >
            <History size={15} />
            <span>Audit Mutasi Log</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative min-w-[240px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
            strokeWidth={2.5}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari bahan / menu..."
            className="w-full h-10 pl-9 pr-3 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
          />
        </div>
      </div>

      {/* TAB 1: STOK BAHAN BAKU */}
      {activeTab === 'bahan' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 rounded-[12px] border-[2px] border-[#121212] bg-[#FFF8E7] p-3 shadow-[1px_1px_0_#121212] sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-display text-xs font-black uppercase">Bahan baku resep</p><p className="mt-1 text-[11px]">Bahan yang dipakai untuk komposisi menu, perhitungan HPP, dan stok menu otomatis.</p></div>
            {canManageSettings && <div className="flex gap-2"><Button type="button" variant="secondary" size="sm" onClick={() => setIsCategoryModalOpen(true)}>+ Kategori</Button><Button type="button" variant="primary" size="sm" onClick={handleOpenAddBahan} leftIcon={<Plus size={14} />}>Tambah Bahan</Button></div>}
          </div>
          <CategoryScroll>
            <Chip
              label="Semua Kategori"
              count={bahanList.length}
              active={selectedBahanCategory === 'all'}
              activeColor="yellow"
              onClick={() => setSelectedBahanCategory('all')}
            />
            {kategoriBahanList.map((cat) => {
              const count = bahanList.filter((b) => b.kategori_id === cat.id).length;
              return (
                <Chip
                  key={cat.id}
                  label={cat.nama}
                  count={count}
                  active={selectedBahanCategory === cat.id}
                  activeColor="cobalt"
                  onClick={() => setSelectedBahanCategory(cat.id)}
                />
              );
            })}
          </CategoryScroll>


          {/* Bahan Grid Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredBahan.map((bahan) => (
              <article key={bahan.id} className="inventory-card flex flex-col gap-3 rounded-[12px] border-[2px] border-[#121212] bg-white p-4 shadow-[1px_1px_0_#121212]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="rounded border border-[#121212] bg-[#FFF8E7] px-1.5 py-0.5 text-[9px] font-black uppercase">{bahan.kategori_nama || 'Tanpa Kategori'}</span>
                    <h3 className="mt-2 font-display text-sm font-black break-words">{bahan.nama}</h3>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {canManageSettings && <button type="button" onClick={() => handleOpenEditBahan(bahan)} aria-label={`Ubah ${bahan.nama}`} className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-white"><Edit size={13} /></button>}
                    <button type="button" onClick={() => openItemLogs(bahan.id, bahan.nama, 'bahan')} aria-label={`Audit mutasi ${bahan.nama}`} title="Audit mutasi" className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-white"><History size={13} /></button>
                    {canManageSettings && <button type="button" onClick={() => handleDeleteBahan(bahan.id, bahan.nama)} aria-label={`Hapus ${bahan.nama}`} className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-[#FFF1F2] text-[#BA1A1A]"><Trash2 size={13} /></button>}
                  </div>
                </div>
                <div className="flex items-end justify-between rounded-[10px] border border-[#121212] bg-[#FFF8E7] p-2">
                  <span className="text-[10px] font-bold uppercase text-neutral-500">Sisa stok</span>
                  <span className={`font-display text-lg font-black ${bahan.stok_saat_ini <= bahan.batas_minimum ? 'text-[#BA1A1A]' : ''}`}>{bahan.stok_saat_ini} <small className="text-xs">{bahan.satuan}</small></span>
                </div>
                <p className="text-[10px] text-neutral-500">Minimum: {bahan.batas_minimum} {bahan.satuan}</p>
                {(bahan.harga_beli ?? 0) > 0 && (bahan.isi_kemasan ?? 0) > 0 && <p className="text-[10px] text-neutral-500">Harga beli: {formatRupiah(bahan.harga_beli!)} / {bahan.isi_kemasan} {bahan.satuan} · {formatRupiah(bahan.harga_beli! / bahan.isi_kemasan!)}/{bahan.satuan}</p>}
                <div className="grid grid-cols-2 gap-2 border-t pt-2">
                  <Button type="button" variant="primary" size="sm" onClick={() => handleOpenAdjust(bahan, 'masuk')}>Tambah Manual</Button>
                  <Button type="button" variant="coral" size="sm" onClick={() => handleOpenAdjust(bahan, 'keluar')}>Kurangi Manual</Button>
                </div>
              </article>
            ))}
            {!filteredBahan.length && <div className="col-span-full rounded-[12px] border-[2px] border-[#121212] bg-white p-10 text-center text-xs font-bold">Belum ada bahan baku.</div>}
          </div>
        </div>
      )}

      {/* TAB: STOK OPERASIONAL */}
      {activeTab === 'operasional' && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 rounded-[12px] border-[2px] border-[#121212] bg-[#FFF1F2] p-3 shadow-[1px_1px_0_#121212] sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-display text-xs font-black uppercase">Barang operasional</p><p className="mt-1 text-[11px]">Perlengkapan, kebersihan, baterai, kemasan, dan barang lain. Tidak memengaruhi resep, HPP, atau stok menu.</p></div>
            {canManageSettings && <div className="flex gap-2"><Button type="button" variant="secondary" size="sm" onClick={() => setIsOperasionalCategoryModalOpen(true)}>+ Kategori</Button><Button type="button" variant="primary" size="sm" onClick={() => handleOpenOperasional()} leftIcon={<Plus size={14} />}>Tambah Barang</Button></div>}
          </div>
          <CategoryScroll><Chip label="Semua" count={operasionalList.length} active={selectedOperasionalCategory === 'all'} activeColor="coral" onClick={() => setSelectedOperasionalCategory('all')} />{kategoriOperasionalList.map((category) => <Chip key={category.id} label={category.nama} count={operasionalList.filter((item) => item.kategori_id === category.id).length} active={selectedOperasionalCategory === category.id} activeColor="cobalt" onClick={() => setSelectedOperasionalCategory(category.id)} />)}</CategoryScroll>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredOperasional.map((item) => { const low = item.stok_saat_ini <= item.batas_minimum; return <article key={item.id} className="inventory-card flex flex-col gap-3 rounded-[12px] border-[2px] border-[#121212] bg-white p-4 shadow-[1px_1px_0_#121212]"><div className="flex items-start justify-between gap-2"><div><span className="rounded border border-[#121212] bg-[#FFF8E7] px-1.5 py-0.5 text-[9px] font-black uppercase">{item.kategori_nama || 'Tanpa Kategori'}</span><h3 className="mt-2 font-display text-sm font-black">{item.nama}</h3></div><div className="flex shrink-0 gap-1">{canManageSettings && <button type="button" onClick={() => handleOpenOperasional(item)} aria-label={`Ubah ${item.nama}`} className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-white"><Edit size={13} /></button>}<button type="button" onClick={() => openItemLogs(item.id, item.nama, 'operasional')} aria-label={`Audit mutasi ${item.nama}`} title="Audit mutasi" className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-white"><History size={13} /></button>{canManageSettings && <button type="button" onClick={() => handleDeleteOperasional(item)} aria-label={`Hapus ${item.nama}`} className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-[#FFF1F2] text-[#BA1A1A]"><Trash2 size={13} /></button>}</div></div><div className="flex items-end justify-between rounded-[10px] border border-[#121212] bg-[#FFF8E7] p-2"><span className="text-[10px] font-bold uppercase text-neutral-500">Sisa stok</span><span className={`font-display text-lg font-black ${low ? 'text-[#BA1A1A]' : ''}`}>{item.stok_saat_ini} <small className="text-xs">{item.satuan}</small></span></div><p className="text-[10px] text-neutral-500">Minimum: {item.batas_minimum} {item.satuan}</p><div className="grid grid-cols-2 gap-2 border-t pt-2"><Button type="button" variant="primary" size="sm" onClick={() => { setOperasionalAdjustTarget(item); setOperasionalAdjustDirection('masuk'); setOperasionalAdjustAmount(''); setOperasionalAdjustNote(''); setIsOperasionalAdjustOpen(true); }}>Barang Masuk</Button><Button type="button" variant="coral" size="sm" onClick={() => { setOperasionalAdjustTarget(item); setOperasionalAdjustDirection('keluar'); setOperasionalAdjustAmount(''); setOperasionalAdjustNote(''); setIsOperasionalAdjustOpen(true); }}>Barang Keluar</Button></div></article>; })}
            {!filteredOperasional.length && <div className="col-span-full rounded-[12px] border-[2px] border-[#121212] bg-white p-10 text-center text-xs font-bold">Belum ada barang operasional.</div>}
          </div>
        </div>
      )}

      {/* TAB 2: STOK MENU & KOMPOSISI RESEP */}
      {activeTab === 'menu_komposisi' && (
        <div className="space-y-3">
          <div className="p-3.5 bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[12px] shadow-[1px_1px_0_#121212] flex items-start gap-2.5 text-xs">
            <Layers className="text-[#2563EB] shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-display font-black uppercase text-[#121212]">
                Perhitungan Stok Menu Otomatis Berdasarkan Resep
              </p>
              <p className="text-neutral-700 mt-0.5">
                Stok menu dihitung dari sisa <strong>Stok Bahan Baku</strong>. Jika satu bahan digunakan di beberapa menu, sisa bahan akan ditampilkan pada tiap menu secara independen. Setiap kali pesanan disimpan di Kasir, bahan baku akan berkurang otomatis.
              </p>
            </div>
          </div>

          <CategoryScroll>
            <Chip label="Semua Kategori" count={menuList.length} active={selectedMenuCategory === 'all'} activeColor="yellow" onClick={() => setSelectedMenuCategory('all')} />
            {kategoriMenuList.map((category) => (
              <Chip key={category.id} label={category.nama} count={menuList.filter((menu) => menu.kategori_id === category.id).length} active={selectedMenuCategory === category.id} activeColor="cobalt" onClick={() => setSelectedMenuCategory(category.id)} />
            ))}
          </CategoryScroll>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredMenu.map((menu) => {
              const comps = komposisiList.filter((k) => k.menu_id === menu.id);
              const isNegative = typeof menu.stok === 'number' && menu.stok < 0;
              const isZero = typeof menu.stok === 'number' && menu.stok === 0;
              const isLow = typeof menu.stok === 'number' && menu.stok > 0 && menu.stok <= 10;

              return (
                <div
                  key={menu.id}
                  className="bg-white rounded-[12px] border-[2px] border-[#121212] p-4 shadow-[1px_1px_0_#121212] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{menu.gambar || '☕'}</span>
                        <div>
                          <h3 className="font-display font-black text-sm text-[#121212]">
                            {menu.nama}
                          </h3>
                          <p className="text-[11px] font-mono-code font-bold text-[#2563EB]">
                            {formatRupiah(menu.harga)} • {menu.kategori_nama || 'Menu'}
                          </p>
                        </div>
                      </div>

                      {/* Computed Stock Pill */}
                      <div className="text-right">
                        <span
                          className={`font-display font-black text-xs px-2.5 py-1 rounded-[5px] border-[1.5px] border-[#121212] shadow-[1px_1px_0_#121212] inline-block uppercase tracking-wider ${
                            isNegative
                              ? 'bg-[#BA1A1A] text-white'
                              : isZero
                              ? 'bg-[#FF5C8A] text-[#121212]'
                              : isLow
                              ? 'bg-[#FF5C8A] text-[#121212]'
                              : 'bg-[#A3E635] text-[#121212]'
                          }`}
                        >
                          {isNegative ? `STOK ${menu.stok}` : `${menu.stok ?? 0} PORSI`}
                        </span>
                      </div>
                    </div>

                    {/* Ingredients list in this menu */}
                    <div className="mt-3 bg-[#FFF8E7] p-2.5 rounded-[10px] border border-neutral-300">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-600 mb-1">
                        Komposisi Resep ({comps.length} Bahan):
                      </p>
                      {comps.length === 0 ? (
                        <p className="text-xs text-neutral-500 italic">
                          Resep belum diatur (menggunakan kuota manual).
                        </p>
                      ) : (
                        <>
                          <div className="flex flex-wrap gap-1.5">
                            {comps.map((c, idx) => {
                              const b = bahanList.find(x => x.id === c.bahan_id);
                              const hps = b?.harga_rata_rata || ((b?.harga_beli ?? 0) > 0 && (b?.isi_kemasan ?? 0) > 0 ? b!.harga_beli! / b!.isi_kemasan! : 0);
                              const biaya = c.jumlah * hps;
                              return (
                                <span
                                  key={idx}
                                  className="text-[10px] font-bold bg-white text-[#121212] px-2 py-0.5 rounded border border-[#121212]"
                                  title={biaya > 0 ? `Biaya: ${formatRupiah(biaya)}` : ''}
                                >
                                  {c.bahan_nama || 'Bahan'}: {c.jumlah} {c.satuan}
                                  {biaya > 0 && <span className="text-[#2563EB] ml-1">({formatRupiah(biaya)})</span>}
                                </span>
                              );
                            })}
                          </div>
                          {(() => {
                            const hpp = comps.reduce((sum, c) => {
                              const b = bahanList.find(x => x.id === c.bahan_id);
                              const hps = b?.harga_rata_rata || ((b?.harga_beli ?? 0) > 0 && (b?.isi_kemasan ?? 0) > 0 ? b!.harga_beli! / b!.isi_kemasan! : 0);
                              return sum + c.jumlah * hps;
                            }, 0);
                            return hpp > 0 ? (
                              <div className="mt-1.5 flex justify-between items-center">
                                <span className="text-[10px] font-bold text-neutral-500 uppercase">HPP / Porsi:</span>
                                <span className="text-[11px] font-display font-black text-[#2563EB]">{formatRupiah(hpp)}</span>
                              </div>
                            ) : null;
                          })()}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-neutral-100 flex items-center justify-end">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleOpenRecipe(menu)}
                      leftIcon={<Settings2 size={13} />}
                    >
                      {comps.length > 0 ? 'Ubah Komposisi Resep' : '+ Pasang Komposisi Resep'}
                    </Button>
                  </div>
                </div>
              );
            })}
            {!filteredMenu.length && <div className="col-span-full rounded-[12px] border-[2px] border-[#121212] bg-white p-10 text-center text-xs font-bold">Menu tidak ditemukan.</div>}
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT MUTASI LOG */}
      {activeTab === 'log' && (() => {
        const now = new Date();
        const jakartaDateKey = (value: Date | string) => {
          const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value));
          const part = (type: string) => parts.find(item => item.type === type)?.value || '';
          return `${part('year')}-${part('month')}-${part('day')}`;
        };
        const todayKey = jakartaDateKey(now);
        const todayUtc = new Date(`${todayKey}T00:00:00Z`);
        const daysFromMonday = todayUtc.getUTCDay() || 7;
        todayUtc.setUTCDate(todayUtc.getUTCDate() - daysFromMonday + 1);
        const mondayKey = todayUtc.toISOString().slice(0, 10);
        const monthKey = `${todayKey.slice(0, 8)}01`;
        const bahanLogs = logFrom || logTo ? rangeLogs : stokLogs;
        const filteredLogs = (logItem ? itemLogs : [...bahanLogs.map((log) => ({ ...log, sumber: 'bahan' as const })), ...operasionalLogs]).slice().sort((a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime()).filter((log) => {
          const logKey = jakartaDateKey(log.waktu);
          const periodOk = logFrom || logTo
            ? (!logFrom || logKey >= logFrom) && (!logTo || logKey <= logTo)
            : (logPeriod === 'today' && logKey === todayKey) || (logPeriod === 'week' && logKey >= mondayKey && logKey <= todayKey) || (logPeriod === 'month' && logKey >= monthKey && logKey <= todayKey);
          const bahanName = log.bahan_nama || (log.sumber === 'operasional' ? operasionalList.find((item) => item.id === log.bahan_id)?.nama : bahanList.find((bahan) => bahan.id === log.bahan_id)?.nama) || '';
          const needle = searchQuery.trim().toLowerCase();
          const matchesSearch = !needle || bahanName.toLowerCase().includes(needle);
          return periodOk && matchesSearch;
        });
        const logsMasuk = filteredLogs.filter(log => log.perubahan > 0);
        const logsKeluar = filteredLogs.filter(log => log.perubahan < 0);
        const masuk = logsMasuk.reduce((sum, log) => sum + log.perubahan, 0);
        const keluar = logsKeluar.reduce((sum, log) => sum + Math.abs(log.perubahan), 0);
        const renderLog = (log: StokLog) => {
          const isPositive = log.perubahan > 0;
          const label = log.tipe === 'masuk' ? 'MASUK' : log.tipe === 'keluar_order' ? 'TERPAKAI RESEP' : log.tipe === 'void_refund' ? 'VOID / REFUND' : 'KELUAR MANUAL';
          const itemName = log.bahan_nama || (log.sumber === 'operasional' ? operasionalList.find((item) => item.id === log.bahan_id)?.nama : bahanList.find((bahan) => bahan.id === log.bahan_id)?.nama) || 'Barang';
          return <div key={log.id} className="p-3 bg-white border-b border-neutral-200 last:border-0 hover:bg-[#FFF8E7] flex items-start justify-between gap-3 text-xs"><div className="min-w-0"><p className="font-bold text-[#121212]">{itemName} <span className="ml-1 px-1.5 py-0.5 text-[9px] border border-[#121212] rounded bg-[#FFF8E7]">{log.sumber === 'operasional' ? 'OPERASIONAL' : 'BAHAN'}</span> <span className="ml-1 px-1.5 py-0.5 text-[9px] border border-[#121212] rounded bg-[#FFF8E7]">{label}</span></p><p className="text-neutral-600 text-[11px] mt-1 line-clamp-2">{log.keterangan}</p><p className="text-[10px] text-neutral-400 mt-1">{formatDateTime(log.waktu)} • {log.petugas_nama || 'Petugas'}{log.nomor_nota ? ` • ${log.nomor_nota}` : ''}</p>{(log.harga_total ?? 0) > 0 && <p className="text-[10px] font-bold text-[#2563EB] mt-1">{formatRupiah(log.harga_total!)} • {formatRupiah(log.harga_per_satuan || 0)}/satuan</p>}</div><div className="text-right shrink-0"><span className={`font-display font-black text-sm ${isPositive ? 'text-green-700' : 'text-[#BA1A1A]'}`}>{isPositive ? `+${log.perubahan}` : log.perubahan}</span><p className="text-[10px] text-neutral-500">Sisa {log.stok_akhir}</p></div></div>;
        };
        return <div className="space-y-3">
          {logItem && <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border-2 border-[#121212] bg-white p-3"><span className="text-sm font-bold">Riwayat {logItem.nama}</span><button type="button" onClick={() => setLogItem(null)} className="min-h-10 rounded border-2 border-[#121212] px-3 text-xs font-bold">Hapus Filter Barang</button></div>}
          {logItem && isLoadingItemLogs && <p role="status" className="text-sm font-bold">Memuat riwayat mutasi...</p>}
          {logItem && itemLogError && <p role="alert" className="text-sm font-bold text-[#BA1A1A]">{itemLogError}</p>}
          {!logItem && (logFrom || logTo) && isLoadingRangeLogs && <p role="status" className="text-sm font-bold">Memuat riwayat mutasi...</p>}
          {!logItem && (logFrom || logTo) && rangeLogError && <p role="alert" className="text-sm font-bold text-[#BA1A1A]">{rangeLogError}</p>}
          <div className="flex flex-wrap gap-2 items-center">
            {([['today', 'Hari Ini'], ['week', 'Minggu Ini'], ['month', 'Bulan Ini']] as const).map(([key, label]) => <button key={key} type="button" onClick={() => { setLogPeriod(key); setLogFrom(''); setLogTo(''); }} className={`px-3 py-1.5 rounded-full text-[10px] font-display font-black uppercase border border-[#121212] ${!logFrom && !logTo && logPeriod === key ? 'bg-[#121212] text-white' : 'bg-white'}`}>{label}</button>)}
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <label className="flex items-center gap-1 text-[10px] font-bold uppercase text-neutral-600">Dari <input type="date" value={logFrom} max={logTo || undefined} onChange={(e) => setLogFrom(e.target.value)} className="h-9 px-2 text-[10px] font-bold border border-[#121212] rounded-[5px] bg-white" /></label>
              <label className="flex items-center gap-1 text-[10px] font-bold uppercase text-neutral-600">Ke <input type="date" value={logTo} min={logFrom || undefined} onChange={(e) => setLogTo(e.target.value)} className="h-9 px-2 text-[10px] font-bold border border-[#121212] rounded-[5px] bg-white" /></label>
              {(logFrom || logTo) && <button type="button" onClick={() => { setLogFrom(''); setLogTo(''); }} className="h-9 px-2 text-[10px] font-bold border border-[#121212] rounded-[5px] bg-white">Reset</button>}
            </div>
            {logFrom && logTo && logFrom > logTo && <p role="alert" className="w-full text-xs font-bold text-[#BA1A1A]">Tanggal awal harus sebelum atau sama dengan tanggal akhir.</p>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2"><div className="p-3 bg-[#A3E635] border-2 border-[#121212] rounded-[10px]"><p className="text-[10px] font-bold uppercase">Stok Masuk</p><p className="font-display font-black text-lg">+{masuk}</p></div><div className="p-3 bg-[#FF5C8A] border-2 border-[#121212] rounded-[10px]"><p className="text-[10px] font-bold uppercase">Stok Keluar</p><p className="font-display font-black text-lg">-{keluar}</p></div><div className="p-3 bg-white border-2 border-[#121212] rounded-[10px] col-span-2 sm:col-span-1"><p className="text-[10px] font-bold uppercase">Mutasi Tampil</p><p className="font-display font-black text-lg">{filteredLogs.length}</p></div></div>
        <div className="grid lg:grid-cols-2 gap-4">
          <section className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] overflow-hidden">
            <header className="px-3.5 py-3 bg-[#A3E635] border-b-[2px] border-[#121212] flex items-center justify-between"><div className="flex items-center gap-2"><TrendingUp size={17} /><h3 className="font-display font-black text-xs uppercase">Riwayat Stok Masuk</h3></div><span className="text-[10px] font-black border border-[#121212] rounded bg-white px-1.5 py-0.5">{logsMasuk.length}</span></header>
            <div className="max-h-[520px] overflow-y-auto">{logsMasuk.length ? logsMasuk.map(renderLog) : <p className="p-8 text-center text-xs text-neutral-500">Tidak ada stok masuk pada filter ini.</p>}</div>
          </section>
          <section className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] overflow-hidden">
            <header className="px-3.5 py-3 bg-[#FF5C8A] border-b-[2px] border-[#121212] flex items-center justify-between"><div className="flex items-center gap-2"><TrendingDown size={17} /><h3 className="font-display font-black text-xs uppercase">Riwayat Stok Keluar</h3></div><span className="text-[10px] font-black border border-[#121212] rounded bg-white px-1.5 py-0.5">{logsKeluar.length}</span></header>
            <div className="max-h-[520px] overflow-y-auto">{logsKeluar.length ? logsKeluar.map(renderLog) : <p className="p-8 text-center text-xs text-neutral-500">Tidak ada stok keluar pada filter ini.</p>}</div>
          </section>
        </div>
        </div>;
      })()}

      <Modal isOpen={isOperasionalModalOpen} onClose={() => { if (!isSubmitting) setIsOperasionalModalOpen(false); }} title={editingOperasional?.id ? 'Ubah Barang Operasional' : 'Tambah Barang Operasional'} subtitle="Barang ini tidak dipakai dalam resep atau HPP." maxWidth="md"><div className="space-y-3">{!editingOperasional?.id && pendingOperasional.length > 0 && <PendingStockList items={pendingOperasional} disabled={isSubmitting} onRemove={(index) => setPendingOperasional((items) => items.filter((_, itemIndex) => itemIndex !== index))} />}<Input label="Nama Barang" required value={editingOperasional?.nama || ''} onChange={(event) => setEditingOperasional((item) => item ? { ...item, nama: event.target.value } : item)} placeholder="Contoh: Baterai remote AC" /><div className="grid grid-cols-2 gap-3"><div><div className="mb-1 flex items-center justify-between"><label className="font-display text-xs font-bold uppercase">Kategori</label><button type="button" onClick={() => setIsOperasionalCategoryModalOpen(true)} className="text-[10px] font-black text-[#2563EB]">+ Kategori</button></div><select value={editingOperasional?.kategori_id || ''} onChange={(event) => setEditingOperasional((item) => item ? { ...item, kategori_id: event.target.value } : item)} className="h-12 w-full rounded-[10px] border-[2px] border-[#121212] bg-white px-3 text-xs font-bold">{kategoriOperasionalList.map((category) => <option key={category.id} value={category.id}>{category.nama}</option>)}</select></div><Input label="Satuan" required value={editingOperasional?.satuan || ''} onChange={(event) => setEditingOperasional((item) => item ? { ...item, satuan: event.target.value } : item)} placeholder="pcs, botol, pack" /></div><div className="grid grid-cols-2 gap-3"><Input label="Stok Saat Ini" type="number" value={editingOperasional?.stok_saat_ini ?? 0} onChange={(event) => setEditingOperasional((item) => item ? { ...item, stok_saat_ini: Number(event.target.value) || 0 } : item)} /><Input label="Batas Minimum" type="number" value={editingOperasional?.batas_minimum ?? 0} onChange={(event) => setEditingOperasional((item) => item ? { ...item, batas_minimum: Number(event.target.value) || 0 } : item)} /></div>{!editingOperasional?.id && <Button type="button" variant="secondary" disabled={isSubmitting} onClick={handleQueueOperasional} leftIcon={<Plus size={16} />}>Tambahkan ke Daftar</Button>}<div className="flex gap-2 pt-2"><Button type="button" variant="secondary" disabled={isSubmitting} onClick={() => setIsOperasionalModalOpen(false)} className="flex-1">Batal</Button><Button type="button" variant="primary" disabled={isSubmitting} onClick={handleSaveOperasional} className="flex-1">{isSubmitting ? 'Menyimpan...' : pendingOperasional.length ? `Simpan ${pendingOperasional.length + (editingOperasional?.nama?.trim() ? 1 : 0)} Barang` : 'Simpan Barang'}</Button></div></div></Modal>

      <Modal isOpen={isOperasionalAdjustOpen} onClose={() => setIsOperasionalAdjustOpen(false)} title={operasionalAdjustDirection === 'masuk' ? 'Barang Operasional Masuk' : 'Barang Operasional Keluar'} subtitle={`${operasionalAdjustTarget?.nama || ''} • stok: ${operasionalAdjustTarget?.stok_saat_ini || 0} ${operasionalAdjustTarget?.satuan || ''}`} maxWidth="sm"><div className="space-y-3"><Input label={`Jumlah ${operasionalAdjustTarget?.satuan || ''}`} type="number" required value={operasionalAdjustAmount} onChange={(event) => setOperasionalAdjustAmount(event.target.value)} /><Input label="Catatan" required value={operasionalAdjustNote} onChange={(event) => setOperasionalAdjustNote(event.target.value)} placeholder={operasionalAdjustDirection === 'masuk' ? 'Contoh: Pembelian toko hardware' : 'Contoh: Dipakai untuk penggantian remote'} /><div className="flex gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setIsOperasionalAdjustOpen(false)} className="flex-1">Batal</Button><Button type="button" variant={operasionalAdjustDirection === 'masuk' ? 'primary' : 'coral'} disabled={isSubmitting} onClick={handleSaveOperasionalAdjust} className="flex-1">{isSubmitting ? 'Menyimpan...' : 'Simpan Mutasi'}</Button></div></div></Modal>

      <Modal isOpen={isOperasionalCategoryModalOpen} onClose={() => setIsOperasionalCategoryModalOpen(false)} title="Kategori Barang Operasional" maxWidth="sm"><div className="space-y-3"><div className="max-h-40 space-y-1 overflow-y-auto">{kategoriOperasionalList.map((category) => <div key={category.id} className="flex items-center justify-between rounded border border-[#121212] bg-[#FFF8E7] p-2"><span className="text-xs font-bold">{category.nama}</span><button type="button" onClick={() => handleDeleteOperasionalCategory(category)} className="grid h-7 w-7 place-items-center rounded border border-[#121212] bg-[#FFF1F2] text-[#BA1A1A]"><Trash2 size={13} /></button></div>)}</div><Input label="Kategori Baru" value={newOperasionalCategoryName} onChange={(event) => setNewOperasionalCategoryName(event.target.value)} placeholder="Contoh: Kebersihan" /><div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => setIsOperasionalCategoryModalOpen(false)} className="flex-1">Batal</Button><Button type="button" variant="primary" onClick={handleSaveOperasionalCategory} className="flex-1">Simpan Kategori</Button></div></div></Modal>

      {/* MODAL: Tambah / Edit Bahan */}
      <Modal
        isOpen={isBahanModalOpen}
        onClose={() => { if (!isSubmitting) setIsBahanModalOpen(false); }}
        title={editingBahan?.id ? 'Ubah Bahan Baku' : 'Tambah Bahan Baku Baru'}
        subtitle="Bahan baku akan digunakan untuk menghitung porsi menu secara otomatis."
        maxWidth="md"
      >
        <div className="flex flex-col gap-3.5">
          {!editingBahan?.id && pendingBahan.length > 0 && <PendingStockList items={pendingBahan} disabled={isSubmitting} onRemove={(index) => setPendingBahan((items) => items.filter((_, itemIndex) => itemIndex !== index))} />}
          <Input
            label="Nama Bahan"
            required
            value={editingBahan?.nama || ''}
            onChange={(e) => setEditingBahan({ ...editingBahan, nama: e.target.value })}
            placeholder="Contoh: Biji Kopi Arabika Gayo"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212]">
                  Kategori
                </label>
                {canManageSettings && (
                  <button
                    type="button"
                    onClick={() => setIsCategoryModalOpen(true)}
                    className="text-[10px] font-black uppercase text-[#2563EB] hover:underline cursor-pointer flex items-center gap-0.5"
                  >
                    <Plus size={12} />
                    <span>Kategori Baru</span>
                  </button>
                )}
              </div>
              <select
                value={editingBahan?.kategori_id || ''}
                onChange={(e) => setEditingBahan({ ...editingBahan, kategori_id: e.target.value })}
                className="w-full h-12 px-3 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none"
              >
                {kategoriBahanList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212]">Satuan</label>
                {canManageSettings && <button type="button" onClick={() => setIsSatuanModalOpen(true)} className="text-[10px] font-black uppercase text-[#2563EB] hover:underline cursor-pointer flex items-center gap-0.5"><Plus size={12} /><span>Satuan Baru</span></button>}
              </div>
              <select value={editingBahan?.satuan || 'gram'} onChange={(e) => setEditingBahan({ ...editingBahan, satuan: e.target.value })} className="w-full h-12 px-3 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none">
                {satuanList.map((satuan) => <option key={satuan} value={satuan}>{satuan}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Stok Saat Ini"
              type="number"
              value={editingBahan?.stok_saat_ini ?? 1000}
              onChange={(e) =>
                setEditingBahan({ ...editingBahan, stok_saat_ini: Number(e.target.value) || 0 })
              }
            />

            <Input
              label="Batas Minimum Peringatan"
              type="number"
              value={editingBahan?.batas_minimum ?? 200}
              onChange={(e) =>
                setEditingBahan({ ...editingBahan, batas_minimum: Number(e.target.value) || 0 })
              }
            />
          </div>

          <div className="p-3 bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[10px] shadow-[1px_1px_0_#121212] space-y-3">
            <p className="text-[10px] font-display font-black uppercase tracking-wider">Harga Beli & Isi Kemasan <span className="font-normal normal-case text-neutral-500">(untuk kalkulasi HPP otomatis)</span></p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">Harga Beli / Kemasan</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-500">Rp</span>
                  <input
                    type="number" min={0}
                    value={editingBahan?.harga_beli ?? 0}
                    onChange={(e) => setEditingBahan({ ...editingBahan, harga_beli: Number(e.target.value) || 0 })}
                    className="w-full h-12 pl-9 pr-3 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
                    placeholder="Contoh: 15000"
                  />
                </div>
              </div>
              <div>
                <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">Isi Kemasan ({editingBahan?.satuan || 'satuan'})</label>
                <input
                  type="number" min={0}
                  value={editingBahan?.isi_kemasan ?? 0}
                  onChange={(e) => setEditingBahan({ ...editingBahan, isi_kemasan: Number(e.target.value) || 0 })}
                  className="w-full h-12 px-3 bg-white text-[#121212] text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
                  placeholder="Contoh: 1000"
                />
              </div>
            </div>
            {(editingBahan?.harga_beli ?? 0) > 0 && (editingBahan?.isi_kemasan ?? 0) > 0 && (
              <p className="text-[10px] font-black text-[#2563EB]">
                = {formatRupiah(editingBahan!.harga_beli! / editingBahan!.isi_kemasan!)} per {editingBahan?.satuan}
              </p>
            )}
          </div>

          {!editingBahan?.id && <Button type="button" variant="secondary" disabled={isSubmitting} onClick={handleQueueBahan} leftIcon={<Plus size={16} />}>Tambahkan ke Daftar</Button>}
          <div className="flex gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsBahanModalOpen(false)}
              className="flex-1"
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSaveBahan}
              className="flex-1 font-black"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Menyimpan...' : pendingBahan.length ? `Simpan ${pendingBahan.length + (editingBahan?.nama?.trim() ? 1 : 0)} Bahan` : 'Simpan Bahan'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Nota Pembelian */}
      <Modal isOpen={isPurchaseModalOpen} onClose={() => setIsPurchaseModalOpen(false)} title="Catat Nota Pembelian" subtitle="Satu nota dapat memuat beberapa bahan. Harga rata-rata stok diperbarui otomatis." maxWidth="lg">
        <div className="space-y-3.5">
          <div className="grid sm:grid-cols-3 gap-3">
            <Input label="Supplier" required value={purchaseSupplier} onChange={(e) => setPurchaseSupplier(e.target.value)} placeholder="Nama supplier" />
            <Input label="Nomor Nota" value={purchaseNoteNumber} onChange={(e) => setPurchaseNoteNumber(e.target.value)} placeholder="Opsional" />
            <div><label className="font-display text-xs font-bold uppercase tracking-wider block mb-1">Tanggal Nota</label><input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="w-full h-12 px-3 bg-white text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none" /></div>
          </div>
          <div className="space-y-2 max-h-[40vh] overflow-y-auto">
            {purchaseItems.map((item, index) => {
              const bahan = bahanList.find(b => b.id === item.bahan_id);
              return <div key={index} className="grid grid-cols-[minmax(0,1fr)_82px_36px] sm:grid-cols-[minmax(0,1fr)_120px_160px_36px] gap-2 items-end p-3 bg-[#FFF8E7] rounded-[10px] border-[2px] border-[#121212]">
                <div className="col-span-3 sm:col-span-1"><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Bahan</label><select value={item.bahan_id} onChange={(e) => setPurchaseItems(items => items.map((x, i) => i === index ? { ...x, bahan_id: e.target.value } : x))} className="w-full h-10 px-2.5 bg-white text-xs font-bold rounded-[5px] border-[2px] border-[#121212] outline-none"><option value="">Pilih bahan</option>{bahanList.map(b => <option key={b.id} value={b.id}>{b.nama}</option>)}</select></div>
                <div><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Jumlah</label><input type="number" value={item.jumlah} onChange={(e) => setPurchaseItems(items => items.map((x, i) => i === index ? { ...x, jumlah: e.target.value } : x))} className="w-full h-10 px-2.5 bg-white text-xs font-bold rounded-[5px] border-[2px] border-[#121212] outline-none" placeholder="0" /></div>
                <div className="hidden sm:block"><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Harga Total</label><div className="relative"><span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-neutral-500">Rp</span><input type="number" min="0" value={item.harga_total} onChange={(e) => setPurchaseItems(items => items.map((x, i) => i === index ? { ...x, harga_total: e.target.value } : x))} className="w-full h-10 pl-8 pr-2 bg-white text-xs font-bold rounded-[5px] border-[2px] border-[#121212] outline-none" placeholder="0" /></div></div>
                <button type="button" disabled={purchaseItems.length === 1} onClick={() => setPurchaseItems(items => items.filter((_, i) => i !== index))} title="Hapus baris" className="w-9 h-10 rounded-[5px] border-[2px] border-[#121212] bg-[#FFF1F2] hover:bg-[#FF5C8A] text-[#BA1A1A] hover:text-[#121212] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"><Trash2 size={15} /></button>
                <div className="sm:hidden col-span-2"><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Harga Total</label><div className="relative"><span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-neutral-500">Rp</span><input type="number" min="0" value={item.harga_total} onChange={(e) => setPurchaseItems(items => items.map((x, i) => i === index ? { ...x, harga_total: e.target.value } : x))} className="w-full h-10 pl-8 pr-2 bg-white text-xs font-bold rounded-[5px] border-[2px] border-[#121212] outline-none" placeholder="0" /></div></div>
              </div>;
            })}
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={() => setPurchaseItems(items => [...items, { bahan_id: bahanList[0]?.id || '', jumlah: '', harga_total: '' }])} leftIcon={<Plus size={14} />}>Tambah Baris Bahan</Button>
          <div className="rounded-[10px] border-[2px] border-[#121212] overflow-hidden shadow-[1px_1px_0_#121212]">
            <div className="px-3 py-2 bg-[#121212] text-white flex items-center justify-between"><span className="font-display text-[10px] font-black uppercase tracking-wider">Catatan Nota</span><span className="text-[10px] text-neutral-300">Opsional • {purchaseNote.length}/300</span></div>
            <div className="p-3 bg-[#FFF8E7]"><textarea rows={3} maxLength={300} value={purchaseNote} onChange={(e) => setPurchaseNote(e.target.value)} placeholder="Contoh: Barang diterima lengkap, kondisi baik. Simpan nomor PO atau informasi khusus pembelian di sini." className="w-full resize-none px-3 py-2.5 bg-white text-xs leading-relaxed rounded-[5px] border-[2px] border-[#121212] outline-none focus:bg-[#FEF9C3]" /><p className="mt-1.5 text-[10px] text-neutral-500">Catatan tampil pada riwayat pembelian untuk memudahkan audit.</p></div>
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-3 border-t-[2px] border-[#121212] pt-3"><div className="bg-[#FFEA00] border border-[#121212] rounded-[5px] px-3 py-2"><p className="text-[9px] font-bold uppercase">Total Pembelian</p><p className="text-sm font-display font-black">{formatRupiah(purchaseItems.reduce((sum, item) => sum + (Number(item.harga_total) || 0), 0))}</p></div><div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => setIsPurchaseModalOpen(false)}>Batal</Button><Button type="button" variant="primary" disabled={isSubmitting} onClick={handleSavePurchase} className="font-black">{isSubmitting ? 'Menyimpan...' : 'Simpan Nota'}</Button></div></div>
        </div>
      </Modal>

      {/* MODAL: Mutasi Stok Manual */}
      <Modal
        isOpen={isAdjustModalOpen}
        onClose={() => setIsAdjustModalOpen(false)}
        title={adjustDirection === 'masuk' ? 'Tambah Stok Manual' : 'Kurangi Stok Manual'}
        subtitle={`${adjustTargetBahan?.nama} • Stok saat ini: ${adjustTargetBahan?.stok_saat_ini} ${adjustTargetBahan?.satuan}`}
        maxWidth="md"
      >
        <div className="flex flex-col gap-3.5">
          {adjustDirection === 'keluar' && <div className="bg-[#FFF1F2] border border-[#FF5C8A] rounded-[10px] p-2.5 text-xs font-bold">Pengurangan manual wajib memiliki alasan dan catatan audit.</div>}
          {adjustDirection === 'masuk' && <div className="bg-[#F7FEE7] border border-[#65A30D] rounded-[10px] p-2.5 text-xs font-bold">Gunakan Catat Pembelian untuk barang dari supplier/nota. Ini hanya koreksi stok internal.</div>}
          <Input label={`Jumlah ${adjustDirection === 'masuk' ? 'Penambahan' : 'Pengurangan'} (${adjustTargetBahan?.satuan})`} type="number" required value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="Contoh: 100" />
          {adjustDirection === 'keluar' && <><div><label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">Alasan</label><select value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} className="w-full h-11 px-3 bg-white text-xs font-bold rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none"><option>Opname</option><option>Rusak</option><option>Tumpah</option><option>Kadaluwarsa</option><option>Konsumsi Internal</option><option>Lainnya</option></select></div><Input label="Catatan Pengurangan" required value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} placeholder="Contoh: Kemasan rusak saat diterima" /></>}
          {adjustDirection === 'masuk' && <Input label="Catatan Tambahan (Opsional)" value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} placeholder="Contoh: Koreksi stok gudang" />}
          {adjustError && <p className="text-xs font-bold text-[#BA1A1A]">⚠️ {adjustError}</p>}
          <div className="flex gap-2.5 pt-2"><Button type="button" variant="secondary" onClick={() => setIsAdjustModalOpen(false)} className="flex-1">Batal</Button><Button type="button" variant={adjustDirection === 'masuk' ? 'primary' : 'coral'} onClick={handleSaveAdjust} className="flex-1 font-black" disabled={isSubmitting}>{isSubmitting ? 'Memproses...' : adjustDirection === 'masuk' ? 'Simpan Penambahan' : 'Simpan Pengurangan'}</Button></div>
        </div>
      </Modal>

      {/* MODAL: Pengaturan Komposisi Resep Menu */}
      <Modal
        isOpen={isKomposisiModalOpen}
        onClose={() => setIsKomposisiModalOpen(false)}
        title="Formula Resep Komposisi"
        subtitle={`Atur takaran bahan untuk 1 porsi "${selectedMenuForRecipe?.nama}"`}
        maxWidth="lg"
      >
        <div className="flex flex-col gap-3.5">
          <p className="text-xs text-neutral-600">
            Setiap kali pesanan <strong>{selectedMenuForRecipe?.nama}</strong> disimpan di kasir, stok bahan di bawah akan dipotong sesuai jumlah takaran per porsinya.
          </p>

          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {recipeItems.map((item, index) => {
              const selectedBahan = bahanList.find((b) => b.id === item.bahan_id);
              const hps = selectedBahan?.harga_rata_rata || ((selectedBahan?.harga_beli ?? 0) > 0 && (selectedBahan?.isi_kemasan ?? 0) > 0 ? selectedBahan!.harga_beli! / selectedBahan!.isi_kemasan! : 0);
              const biaya = item.jumlah * hps;
              return (
                <div key={index} className="grid grid-cols-[minmax(0,1fr)_86px_38px] sm:grid-cols-[minmax(0,1fr)_126px_112px_38px] gap-2 items-end p-3 bg-white rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]">
                  <div className="col-span-3 sm:col-span-1"><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Bahan Baku</label><select value={item.bahan_id} onChange={(e) => { const bahanId = e.target.value; const b = bahanList.find(x => x.id === bahanId); setRecipeItems(items => items.map((current, i) => i === index ? { ...current, bahan_id: bahanId, satuan: b?.satuan || 'gram' } : current)); }} className="w-full h-10 px-2.5 bg-[#FFF8E7] text-xs font-bold rounded-[5px] border-[2px] border-[#121212] outline-none"><option value="">Pilih bahan</option>{bahanList.map(b => <option key={b.id} value={b.id}>{b.nama} • stok {b.stok_saat_ini} {b.satuan}</option>)}</select></div>
                  <div><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Takaran</label><div className="relative"><input type="number" step="any" value={item.jumlah} onChange={(e) => setRecipeItems(items => items.map((current, i) => i === index ? { ...current, jumlah: parseFloat(e.target.value) || 0 } : current))} className="w-full h-10 px-2 pr-7 bg-[#FFF8E7] text-xs font-black rounded-[5px] border-[2px] border-[#121212] outline-none" /><span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-neutral-500">{selectedBahan?.satuan || item.satuan}</span></div></div>
                  <div className="hidden sm:block"><label className="text-[10px] font-display font-black uppercase text-neutral-600 block mb-1">Biaya Resep</label><div className="h-10 px-2 flex items-center justify-end bg-[#EFF6FF] border-[2px] border-[#121212] rounded-[5px] text-[11px] font-black text-[#2563EB]">{biaya > 0 ? formatRupiah(biaya) : '—'}</div></div>
                  <button type="button" onClick={() => handleRemoveRecipeIngredient(index)} title="Hapus bahan" className="w-9 h-10 rounded-[5px] border-[2px] border-[#121212] bg-[#FFF1F2] hover:bg-[#FF5C8A] text-[#BA1A1A] hover:text-[#121212] flex items-center justify-center cursor-pointer" aria-label="Hapus bahan dari resep"><Trash2 size={15} /></button>
                  <div className="sm:hidden col-span-2"><p className="text-[10px] font-black text-[#2563EB] text-right">Biaya: {biaya > 0 ? formatRupiah(biaya) : '—'}</p></div>
                </div>
              );
            })}
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddRecipeIngredient}
            leftIcon={<Plus size={14} />}
          >
            + Tambah Bahan Ke Resep
          </Button>

          {/* Total HPP resep */}
          {(() => {
            const total = recipeItems.reduce((sum, item) => {
              const b = bahanList.find(x => x.id === item.bahan_id);
              const hps = b?.harga_rata_rata || ((b?.harga_beli ?? 0) > 0 && (b?.isi_kemasan ?? 0) > 0 ? b!.harga_beli! / b!.isi_kemasan! : 0);
              return sum + item.jumlah * hps;
            }, 0);
            return total > 0 ? (
              <div className="bg-[#FFEA00] border-[2px] border-[#121212] rounded-[10px] px-3 py-2 flex justify-between items-center shadow-[1px_1px_0_#121212]">
                <span className="text-xs font-display font-black uppercase">HPP Otomatis / Porsi</span>
                <span className="font-display font-black text-sm text-[#2563EB]">{formatRupiah(total)}</span>
              </div>
            ) : null;
          })()}

          <div className="flex gap-2.5 pt-2 border-t border-neutral-200">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsKomposisiModalOpen(false)}
              className="flex-1"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSaveRecipe}
              className="flex-1 font-black"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Resep Komposisi'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Tambah Kategori Bahan */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title="Tambah Kategori Bahan"
        maxWidth="sm"
      >
        <div className="flex flex-col gap-3">
          <div className="space-y-1 max-h-32 overflow-y-auto">{kategoriBahanList.map(category => <div key={category.id} className="flex justify-between items-center border border-[#121212] rounded-[5px] px-2 py-1.5 bg-[#FFF8E7]"><span className="text-xs font-bold">{category.nama}</span><button type="button" onClick={() => handleDeleteBahanCategory(category.id, category.nama)} className="w-7 h-7 border border-[#121212] rounded bg-[#FFF1F2] text-[#BA1A1A] hover:bg-[#FF5C8A] hover:text-[#121212]"><Trash2 size={13} className="mx-auto" /></button></div>)}</div>
          <Input
            label="Nama Kategori Baru"
            required
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Contoh: Saus & Topping"
          />
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsCategoryModalOpen(false)}
              className="flex-1"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSaveNewCategory}
              className="flex-1 font-black"
            >
              Simpan
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Tambah Satuan Bahan */}
      <Modal isOpen={isSatuanModalOpen} onClose={() => setIsSatuanModalOpen(false)} title="Tambah Satuan Bahan" maxWidth="sm">
        <div className="flex flex-col gap-3">
          <div className="space-y-1 max-h-32 overflow-y-auto">{satuanList.map(satuan => <div key={satuan} className="flex justify-between items-center border border-[#121212] rounded-[5px] px-2 py-1.5 bg-[#FFF8E7]"><span className="text-xs font-bold">{satuan}</span><button type="button" onClick={() => handleDeleteSatuan(satuan)} className="w-7 h-7 border border-[#121212] rounded bg-[#FFF1F2] text-[#BA1A1A] hover:bg-[#FF5C8A] hover:text-[#121212]"><Trash2 size={13} className="mx-auto" /></button></div>)}</div>
          <Input label="Nama Satuan Baru" required value={newSatuanName} onChange={(e) => setNewSatuanName(e.target.value)} placeholder="Contoh: botol, kilogram, bungkus" />
          <p className="text-[10px] text-neutral-500">Gunakan bentuk tunggal, misalnya <b>botol</b>, <b>kg</b>, atau <b>pack</b>.</p>
          <div className="flex gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setIsSatuanModalOpen(false)} className="flex-1">Batal</Button><Button type="button" variant="primary" onClick={handleSaveNewSatuan} className="flex-1 font-black">Simpan Satuan</Button></div>
        </div>
      </Modal>
    </div>
  );
};
