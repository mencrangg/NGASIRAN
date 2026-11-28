import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, ChefHat, ChevronLeft, ChevronRight, Coffee, Edit2, Plus, RotateCcw, Save, Settings, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { ApiResponse, JadwalMinggu, Shift, TugasMasak, User, UserRole } from '../types';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;
type DayName = (typeof DAYS)[number];
const dateKey = (value: Date) => { const y = value.getFullYear(); const m = String(value.getMonth() + 1).padStart(2, '0'); const d = String(value.getDate()).padStart(2, '0'); return `${y}-${m}-${d}`; };
const mondayOf = (value: Date) => { const date = new Date(value); const day = date.getDay() || 7; date.setDate(date.getDate() - day + 1); date.setHours(0, 0, 0, 0); return date; };
const dayName = (value: Date): DayName => DAYS[(value.getDay() + 6) % 7];
const formatDate = (value: Date) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(value);
const normalizeDate = (value?: string) => { if (!value) return ''; const match = String(value).match(/^\d{4}-\d{2}-\d{2}/); if (match) return match[0]; const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : dateKey(date); };

// pendingChanges key: `${userId}__${dateKey}`, value: shiftId or '' (remove)
type PendingKey = string;
type PendingMap = Record<PendingKey, string>;

export const JadwalShift: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<'shift' | 'masak'>('shift');
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [jadwal, setJadwal] = useState<JadwalMinggu[]>([]);
  const [tugasMasak, setTugasMasak] = useState<TugasMasak[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [allowedRoles, setAllowedRoles] = useState<UserRole[]>(['staff']);

  // Modal states
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isMasterShiftOpen, setIsMasterShiftOpen] = useState(false);
  const [isTugasModalOpen, setIsTugasModalOpen] = useState(false);

  // Master Shift form
  const [newShiftNama, setNewShiftNama] = useState('');
  const [newShiftMulai, setNewShiftMulai] = useState('07:00');
  const [newShiftSelesai, setNewShiftSelesai] = useState('15:00');
  const [savingShift, setSavingShift] = useState(false);

  // Tugas Masak form
  const [tugasTanggal, setTugasTanggal] = useState(dateKey(mondayOf(new Date())));
  const [tugasUserId, setTugasUserId] = useState('');
  const [catatan, setCatatan] = useState('');
  const [target, setTarget] = useState('Sebelum operasional');
  const [saving, setSaving] = useState(false);

  // Bulk edit mode (Jadwal Shift tab only)
  const [isEditMode, setIsEditMode] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<PendingMap>({});
  const [bulkSaving, setBulkSaving] = useState(false);

  const canManage = user?.role === 'owner' || user?.role === 'admin';
  const isOwner = user?.role === 'owner';

  const days = useMemo(() => DAYS.map((name, index) => { const date = new Date(weekStart); date.setDate(date.getDate() + index); return { name, date, key: dateKey(date) }; }), [weekStart]);
  const scheduledStaff = useMemo(() => staff.filter((item) => allowedRoles.includes(item.role)), [staff, allowedRoles]);
  const inDay = (item: { hari: string; tanggal?: string }, day: typeof days[number]) => { const stored = normalizeDate(item.tanggal); return stored ? stored === day.key : item.hari === day.name; };

  const showToast = (message: string) => { setToast(message); window.setTimeout(() => setToast((current) => current === message ? null : current), 3000); };

  const load = async () => {
    setIsLoading(true); setError(null);
    try {
      const res: ApiResponse<{ shifts: Shift[]; jadwal: JadwalMinggu[]; tugas_masak: TugasMasak[]; staff: User[]; allowed_roles?: UserRole[] }> = await apiRequest('get_jadwal_data');
      if (!res.ok || !res.data) throw new Error(res.error || 'Gagal memuat jadwal.');
      setShifts(res.data.shifts || []); setJadwal(res.data.jadwal || []); setTugasMasak(res.data.tugas_masak || []); setStaff(res.data.staff || []);
      const roles = res.data.allowed_roles || ['staff']; setAllowedRoles(roles);
      const eligible = (res.data.staff || []).filter((item) => roles.includes(item.role));
      if (!tugasUserId && eligible[0]) setTugasUserId(eligible[0].id);
    } catch (err: any) { setError(err.message || 'Terjadi kesalahan sistem.'); }
    finally { setIsLoading(false); }
  };
  useEffect(() => { load(); }, []);

  // --- Master Shift CRUD ---
  const saveNewShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShiftNama.trim()) return;
    setSavingShift(true);
    try {
      const res = await apiRequest('save_shift', { shift: { nama: newShiftNama.trim(), jam_mulai: newShiftMulai, jam_selesai: newShiftSelesai } });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan shift.');
      setNewShiftNama(''); setNewShiftMulai('07:00'); setNewShiftSelesai('15:00');
      showToast('Master shift ditambahkan.'); load();
    } catch (err: any) { alert(err.message); } finally { setSavingShift(false); }
  };
  const deleteShift = async (id: string) => {
    if (!confirm('Hapus master shift ini?')) return;
    const res = await apiRequest('delete_shift', { id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus shift.');
    showToast('Shift dihapus.'); load();
  };

  // --- Tugas Masak ---
  const openTugas = (day = days[0], selectedUserId = '') => { setTugasTanggal(day.key); if (selectedUserId) setTugasUserId(selectedUserId); setIsTugasModalOpen(true); };
  const saveTugas = async (event: React.FormEvent) => {
    event.preventDefault(); const selectedUser = scheduledStaff.find((item) => item.id === tugasUserId);
    if (!selectedUser || !tugasTanggal || !catatan.trim()) return alert('Pilih staff, tanggal, dan isi tugas masak.');
    setSaving(true);
    try {
      const date = new Date(`${tugasTanggal}T00:00:00`);
      const res = await apiRequest('save_tugas_masak', { tugas: { hari: dayName(date), tanggal: tugasTanggal, user_id: selectedUser.id, user_name: selectedUser.name, catatan: catatan.trim(), waktu_target: target.trim() } });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan tugas masak.');
      setIsTugasModalOpen(false); setCatatan(''); showToast('Tugas masak tersimpan.'); load();
    } catch (err: any) { alert(err.message || 'Gagal menyimpan tugas masak.'); } finally { setSaving(false); }
  };
  const deleteTugas = async (id: string) => { if (!confirm('Hapus data ini?')) return; const res = await apiRequest('delete_tugas_masak', { id }); if (!res.ok) return alert(res.error || 'Gagal menghapus.'); showToast('Data dihapus.'); load(); };

  // --- Bulk Edit Shift ---
  const enterEditMode = () => {
    // Pre-populate pending with existing jadwal for this week
    const pre: PendingMap = {};
    jadwal.forEach((item) => {
      const dk = normalizeDate(item.tanggal) || days.find(d => d.name === item.hari)?.key || '';
      if (dk && days.some(d => d.key === dk)) {
        const k: PendingKey = `${item.user_id}__${dk}`;
        if (!pre[k]) pre[k] = item.shift_id; // first shift wins
      }
    });
    setPendingChanges(pre);
    setIsEditMode(true);
  };

  const cancelEditMode = () => { setPendingChanges({}); setIsEditMode(false); };

  const setPendingCell = (staffId: string, dayKey: string, shiftId: string) => {
    setPendingChanges(prev => ({ ...prev, [`${staffId}__${dayKey}`]: shiftId }));
  };

  const saveAllShifts = async () => {
    setBulkSaving(true);
    try {
      // Figure out what to delete and what to add
      // Build a map of existing jadwal for this week: key → jadwal item(s)
      const existing: Record<PendingKey, JadwalMinggu[]> = {};
      jadwal.forEach((item) => {
        const dk = normalizeDate(item.tanggal) || days.find(d => d.name === item.hari)?.key || '';
        if (dk && days.some(d => d.key === dk)) {
          const k: PendingKey = `${item.user_id}__${dk}`;
          if (!existing[k]) existing[k] = [];
          existing[k].push(item);
        }
      });

      // Collect all keys from both existing and pending
      const allKeys = new Set([...Object.keys(existing), ...Object.keys(pendingChanges)]);
      const errors: string[] = [];

      for (const k of allKeys) {
        const [userId, dk] = k.split('__');
        const pendingShiftId = pendingChanges[k]; // undefined = not in pending (unchanged), '' = remove
        const existingItems = existing[k] || [];

        // If pending is undefined: nothing changed for this cell, skip
        if (pendingShiftId === undefined) continue;

        // Delete all existing entries for this cell first
        for (const ex of existingItems) {
          const delRes = await apiRequest('delete_jadwal_item', { id: ex.id });
          if (!delRes.ok) errors.push(`Gagal hapus jadwal ${ex.user_name} ${dk}`);
        }

        // If pending is '' or same as existing and we deleted: add new if shiftId provided
        if (pendingShiftId) {
          const staffItem = scheduledStaff.find(s => s.id === userId);
          const shiftItem = shifts.find(s => s.id === pendingShiftId);
          if (staffItem && shiftItem) {
            const date = new Date(`${dk}T00:00:00`);
            const addRes = await apiRequest('save_jadwal_item', {
              jadwal: {
                hari: dayName(date),
                tanggal: dk,
                shift_id: shiftItem.id,
                shift_nama: shiftItem.nama,
                user_id: staffItem.id,
                user_name: staffItem.name,
              }
            });
            if (!addRes.ok) errors.push(`Gagal simpan ${staffItem.name} ${dk}`);
          }
        }
      }

      if (errors.length) alert('Beberapa jadwal gagal disimpan:\n' + errors.join('\n'));
      else showToast('Semua jadwal shift tersimpan.');
      setPendingChanges({});
      setIsEditMode(false);
      load();
    } catch (err: any) { alert(err.message || 'Gagal menyimpan jadwal.'); }
    finally { setBulkSaving(false); }
  };

  // --- Roles ---
  const saveRoles = async () => { const res = await apiRequest('save_jadwal_roles', { roles: allowedRoles }); if (!res.ok) return alert(res.error || 'Gagal menyimpan pengaturan role.'); setIsRoleModalOpen(false); showToast('Role jadwal diperbarui.'); load(); };
  const shiftLabel = (item: JadwalMinggu) => item.shift_nama || shifts.find((shift) => shift.id === item.shift_id)?.nama || 'Shift';

  // Render a shift table cell
  const renderShiftCell = (staffItem: User, day: typeof days[number]) => {
    const entries = jadwal.filter(item => item.user_id === staffItem.id && inDay(item, day));
    const pendingKey: PendingKey = `${staffItem.id}__${day.key}`;
    const pendingShiftId = pendingChanges[pendingKey];

    if (isEditMode) {
      // In edit mode: show a select for each cell
      // Current value: pending if set, else first existing entry's shift_id, else ''
      const currentVal = pendingShiftId !== undefined
        ? pendingShiftId
        : (entries[0]?.shift_id || '');
      return (
        <select
          value={currentVal}
          onChange={e => setPendingCell(staffItem.id, day.key, e.target.value)}
          className="w-full border-2 border-[#121212] rounded-[5px] p-1.5 text-xs font-bold bg-white cursor-pointer"
        >
          <option value="">— Libur —</option>
          {shifts.map(s => <option key={s.id} value={s.id}>{s.nama}</option>)}
        </select>
      );
    }

    // View mode
    if (entries.length) {
      return (
        <div className="space-y-1.5">
          {entries.map(item => (
            <div key={item.id} className="bg-[#FFF8E7] border border-[#121212] rounded-[5px] px-1.5 py-1 shadow-[1px_1px_0_#121212]">
              <p className="text-xs font-display font-black leading-tight truncate" title={shiftLabel(item)}>{shiftLabel(item)}</p>
            </div>
          ))}
        </div>
      );
    }
    return <span className="block text-center text-neutral-300 text-xs">—</span>;
  };

  const renderTugasCell = (staffItem: User, day: typeof days[number]) => {
    const entries = tugasMasak.filter(item => item.user_id === staffItem.id && inDay(item, day));
    if (entries.length) {
      return (
        <div className="space-y-1.5">
          {entries.map(item => (
            <div key={item.id} className="bg-[#FFF8E7] border border-[#121212] rounded-[5px] px-1.5 py-1 shadow-[1px_1px_0_#121212]">
              <div className="flex items-start gap-1">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-tight line-clamp-2">{item.catatan}</p>
                  {item.waktu_target && <p className="text-[10px] font-mono text-[#2563EB] mt-1">{item.waktu_target}</p>}
                </div>
                {canManage && <button type="button" onClick={() => deleteTugas(item.id)} title="Hapus" className="text-neutral-400 hover:text-[#BA1A1A] cursor-pointer"><Trash2 size={12} /></button>}
              </div>
            </div>
          ))}
        </div>
      );
    }
    return canManage
      ? <button type="button" onClick={() => openTugas(day, staffItem.id)} className="w-full min-h-10 border border-dashed border-neutral-300 rounded-[5px] text-[10px] font-bold text-neutral-400 hover:text-[#2563EB] hover:border-[#2563EB] cursor-pointer">+ Tugas</button>
      : <span className="block text-center text-neutral-300 text-xs">—</span>;
  };

  return (
    <div className="flex-1 w-full p-3 sm:p-6 lg:px-8 space-y-5">
      {toast && <div className="fixed top-20 right-4 z-50 bg-[#121212] text-white px-4 py-2.5 rounded-[10px] border-[2px] border-white shadow-[2px_2px_0_#FFEA00] font-display font-black text-xs uppercase flex items-center gap-2"><Check size={16} className="text-[#A3E635]" />{toast}</div>}

      {/* Header */}
      <header className="page-sticky-header bg-white rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/lainnya')} className="w-10 h-10 bg-white hover:bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center justify-center cursor-pointer"><ArrowLeft size={20} /></button>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#FFEA00] px-2.5 py-0.5 rounded-full border border-[#121212] font-display font-black text-[10px] uppercase">Operasional Kafe</span>
              <span className="text-xs text-neutral-500 font-mono">Jadwal Mingguan</span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase mt-1">Jadwal Shift &amp; Tugas Masak</h1>
            <p className="text-xs text-neutral-600 mt-0.5">Tanggal aktual, nama staff di kiri, dan hari dalam satu tabel mingguan.</p>
          </div>
        </div>
        <div className="flex bg-[#FFF8E7] p-1.5 rounded-[12px] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] w-full sm:w-auto">
          <button type="button" onClick={() => { setTab('shift'); if (isEditMode) cancelEditMode(); }} className={`flex-1 px-4 py-2 rounded-[10px] font-display font-black text-xs uppercase flex justify-center gap-1.5 ${tab === 'shift' ? 'bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]' : 'text-neutral-600'}`}><Users size={16} />Jadwal Shift</button>
          <button type="button" onClick={() => { setTab('masak'); if (isEditMode) cancelEditMode(); }} className={`flex-1 px-4 py-2 rounded-[10px] font-display font-black text-xs uppercase flex justify-center gap-1.5 ${tab === 'masak' ? 'bg-[#2563EB] text-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]' : 'text-neutral-600'}`}><ChefHat size={16} />Tugas Masak</button>
        </div>
      </header>

      {/* Week nav */}
      <section className="bg-[#FFF8E7] rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-3 flex flex-col sm:flex-row justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays size={19} className="text-[#2563EB]" />
          <div>
            <p className="font-display font-black text-xs uppercase">Periode Jadwal</p>
            <p className="text-xs font-mono text-neutral-600">{formatDate(days[0].date)} — {formatDate(days[6].date)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart(prev => { const d = new Date(prev); d.setDate(d.getDate() - 7); return d; })} leftIcon={<ChevronLeft size={16} />}>Sebelumnya</Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart(mondayOf(new Date()))}>Minggu Ini</Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart(prev => { const d = new Date(prev); d.setDate(d.getDate() + 7); return d; })} rightIcon={<ChevronRight size={16} />}>Berikutnya</Button>
        </div>
      </section>

      {isLoading && <div className="bg-white rounded-[10px] border-[2px] border-[#121212] p-12 text-center"><RotateCcw className="mx-auto animate-spin" /><p className="text-xs mt-3">Memuat jadwal...</p></div>}
      {error && !isLoading && <div className="bg-red-50 border-2 border-red-700 p-4 text-xs font-bold flex justify-between"><span>{error}</span><Button size="sm" variant="secondary" onClick={load}>Coba Lagi</Button></div>}

      {!isLoading && !error && (
        <section className="space-y-3">
          {/* Table toolbar */}
          <div className="flex flex-col sm:flex-row justify-between gap-3">
            <div>
              <h2 className="font-display font-black text-base uppercase flex gap-2 items-center">
                {tab === 'shift' ? <Users size={19} /> : <ChefHat size={19} />}
                Tabel {tab === 'shift' ? 'Jadwal Shift' : 'Tugas Masak'} Mingguan
              </h2>
              <p className="text-xs text-neutral-600 mt-0.5">{tab === 'shift' ? 'Label shift hanya tampilan, bukan absensi atau jam kerja.' : 'Tugas masak per staff dan tanggal aktual.'}</p>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {isOwner && <Button type="button" variant="secondary" onClick={() => setIsRoleModalOpen(true)}>Atur Role Jadwal</Button>}
              {canManage && tab === 'shift' && (
                <Button type="button" variant="secondary" onClick={() => setIsMasterShiftOpen(true)} leftIcon={<Settings size={15} />}>Master Shift</Button>
              )}
              {canManage && tab === 'shift' && !isEditMode && (
                <Button type="button" onClick={enterEditMode} leftIcon={<Edit2 size={15} />} className="bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] font-display font-black text-xs uppercase px-4 py-2 rounded-[10px]">Edit Jadwal Shift</Button>
              )}
              {canManage && tab === 'shift' && isEditMode && (
                <>
                  <Button type="button" variant="secondary" onClick={cancelEditMode} leftIcon={<X size={15} />}>Batal</Button>
                  <Button type="button" onClick={saveAllShifts} disabled={bulkSaving} leftIcon={<Save size={15} />} className="bg-[#A3E635] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] font-display font-black text-xs uppercase px-4 py-2 rounded-[10px]">
                    {bulkSaving ? 'Menyimpan...' : 'Simpan Shift'}
                  </Button>
                </>
              )}
              {canManage && tab === 'masak' && (
                <Button type="button" onClick={() => openTugas()} leftIcon={<Plus size={16} />} className="bg-[#2563EB] text-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] font-display font-black text-xs uppercase px-4 py-2 rounded-[10px]">Tambah Tugas Masak</Button>
              )}
            </div>
          </div>

          {/* Edit mode banner */}
          {isEditMode && (
            <div className="bg-[#FFEA00] border-[2px] border-[#121212] rounded-[12px] px-4 py-2.5 flex items-center gap-2 text-xs font-display font-black uppercase shadow-[1px_1px_0_#121212]">
              <Edit2 size={14} />
              Mode Edit Aktif — Atur shift setiap sel lalu klik <span className="underline">Simpan Shift</span> untuk menyimpan semua sekaligus.
            </div>
          )}

          {/* Weekly table */}
          <div className="overflow-x-auto bg-white rounded-[10px] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212]">
            <table className="w-full min-w-[900px] border-collapse">
              <thead className={tab === 'shift' ? (isEditMode ? 'bg-[#FFEA00]' : 'bg-[#FFEA00]') : 'bg-[#2563EB] text-white'}>
                <tr>
                  <th className={`p-3 text-left text-sm font-display font-black uppercase sticky left-0 z-10 min-w-48 ${tab === 'shift' ? 'bg-[#FFEA00]' : 'bg-[#2563EB]'}`}>Nama Staff</th>
                  {days.map(day => (
                    <th key={day.key} className="p-3 text-center text-sm font-display font-black uppercase min-w-32 border-l border-[#121212]">
                      <span className="block">{day.name}</span>
                      <span className="block text-xs font-mono normal-case mt-0.5">{formatDate(day.date)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scheduledStaff.length ? scheduledStaff.map(staffItem => (
                  <tr key={staffItem.id} className={`border-b border-neutral-200 last:border-0 ${isEditMode ? 'bg-[#FFF8E7]' : ''}`}>
                    <td className={`p-3 text-left sticky left-0 border-r border-neutral-200 z-10 ${isEditMode ? 'bg-[#FFF8E7]' : 'bg-white'}`}>
                      <div className="flex gap-2 items-center">
                        <span className="w-8 h-8 rounded-full bg-[#2563EB] text-white border border-[#121212] flex items-center justify-center font-display font-black text-sm">{staffItem.name.charAt(0)}</span>
                        <div>
                          <p className="font-display font-black text-sm">{staffItem.name}</p>
                          <p className="text-xs uppercase text-neutral-500">{staffItem.role}</p>
                        </div>
                      </div>
                    </td>
                    {days.map(day => (
                      <td key={day.key} className="p-2 align-top border-l border-neutral-200">
                        {tab === 'shift' ? renderShiftCell(staffItem, day) : renderTugasCell(staffItem, day)}
                      </td>
                    ))}
                  </tr>
                )) : (
                  <tr><td colSpan={8} className="p-10 text-center text-xs text-neutral-500">Tidak ada staff sesuai role jadwal. Owner dapat mengatur role melalui tombol <b>Atur Role Jadwal</b>.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal: Master Shift */}
      <Modal isOpen={isMasterShiftOpen} onClose={() => setIsMasterShiftOpen(false)} title="Master Jam Shift">
        <div className="space-y-4">
          <p className="text-xs text-neutral-600">Kelola label shift kerja (Pagi, Middle, Malam, dll.). Jam hanya tampilan, bukan absensi.</p>
          {/* Existing shifts */}
          <div className="space-y-2">
            {shifts.map(s => (
              <div key={s.id} className="flex items-center justify-between bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[10px] px-3 py-2 shadow-[1px_1px_0_#121212]">
                <div>
                  <p className="font-display font-black text-xs">{s.nama}</p>
                  <p className="text-[10px] font-mono text-neutral-500">{s.jam_mulai} – {s.jam_selesai}</p>
                </div>
                <button type="button" onClick={() => deleteShift(s.id)} className="text-neutral-400 hover:text-[#BA1A1A] cursor-pointer"><Trash2 size={15} /></button>
              </div>
            ))}
            {shifts.length === 0 && <p className="text-xs text-neutral-400 text-center py-2">Belum ada master shift.</p>}
          </div>
          {/* Add new shift */}
          <form onSubmit={saveNewShift} className="border-t-2 border-dashed border-neutral-200 pt-4 space-y-3">
            <p className="font-display font-black text-xs uppercase">+ Tambah Shift Baru</p>
            <Input label="Nama Shift" value={newShiftNama} onChange={e => setNewShiftNama(e.target.value)} placeholder="Contoh: Shift Pagi" required />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-display font-bold uppercase mb-1">Jam Mulai</label>
                <input type="time" value={newShiftMulai} onChange={e => setNewShiftMulai(e.target.value)} className="w-full border-2 border-[#121212] rounded-[10px] p-2 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-xs font-display font-bold uppercase mb-1">Jam Selesai</label>
                <input type="time" value={newShiftSelesai} onChange={e => setNewShiftSelesai(e.target.value)} className="w-full border-2 border-[#121212] rounded-[10px] p-2 text-xs font-mono" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setIsMasterShiftOpen(false)}>Tutup</Button>
              <Button type="submit" disabled={savingShift} className="bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] font-display font-black text-xs uppercase px-4 py-2 rounded-[10px]">{savingShift ? 'Menyimpan...' : 'Tambah Shift'}</Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Modal: Tambah Tugas Masak */}
      <Modal isOpen={isTugasModalOpen} onClose={() => setIsTugasModalOpen(false)} title="Tambah Tugas Masak">
        <form onSubmit={saveTugas} className="space-y-4">
          <div>
            <label className="block text-xs font-display font-bold uppercase mb-1">Tanggal</label>
            <input type="date" value={tugasTanggal} min={days[0].key} max={days[6].key} onChange={e => setTugasTanggal(e.target.value)} required className="w-full border-2 border-[#121212] rounded-[10px] p-2 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-display font-bold uppercase mb-1">Nama Staff</label>
            <select value={tugasUserId} onChange={e => setTugasUserId(e.target.value)} className="w-full border-2 border-[#121212] rounded-[10px] p-2 text-xs font-bold">
              {scheduledStaff.map(item => <option key={item.id} value={item.id}>{item.name} ({item.role})</option>)}
            </select>
          </div>
          <Input label="Label Target Tampilan (Opsional)" value={target} onChange={e => setTarget(e.target.value)} />
          <div>
            <label className="block text-xs font-display font-bold uppercase mb-1">Tugas Masak</label>
            <textarea rows={3} required value={catatan} onChange={e => setCatatan(e.target.value)} className="w-full border-2 border-[#121212] rounded-[10px] p-2 text-xs" placeholder="Contoh: Seduh Cold Brew 10L..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsTugasModalOpen(false)}>Batal</Button>
            <Button type="submit" disabled={saving} className="bg-[#2563EB] text-white border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] font-display font-black text-xs uppercase px-4 py-2 rounded-[10px]">{saving ? 'Menyimpan...' : 'Simpan Tugas Masak'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Atur Role Jadwal */}
      <Modal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} title="Atur Role dalam Jadwal">
        <div className="space-y-3">
          <p className="text-xs text-neutral-600">Owner tidak dapat dimasukkan ke jadwal. Pilih role yang boleh tampil dan menerima jadwal shift maupun tugas masak.</p>
          {(['staff', 'admin'] as UserRole[]).map(role => (
            <label key={role} className="flex gap-2 p-3 border-2 border-[#121212] rounded-[10px] cursor-pointer">
              <input type="checkbox" checked={allowedRoles.includes(role)} onChange={() => setAllowedRoles(roles => roles.includes(role) ? roles.filter(r => r !== role) : [...roles, role])} />
              <span className="font-display font-black text-xs uppercase">{role === 'staff' ? 'Staff Kasir' : 'Admin'}</span>
            </label>
          ))}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsRoleModalOpen(false)}>Batal</Button>
            <Button variant="primary" onClick={saveRoles} disabled={!allowedRoles.length} className="bg-[#FFEA00] font-black">Simpan Role</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
