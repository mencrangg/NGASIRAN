import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Check, ChefHat, ChevronLeft, ChevronRight, Coffee, Plus, RotateCcw, Trash2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { ApiResponse, JadwalMinggu, Shift, TugasMasak, User, UserRole } from '../types';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;
type DayName = (typeof DAYS)[number];
const dateKey = (value: Date) => new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const mondayOf = (value: Date) => { const date = new Date(value); const day = date.getDay() || 7; date.setDate(date.getDate() - day + 1); date.setHours(0, 0, 0, 0); return date; };
const dayName = (value: Date): DayName => DAYS[(value.getDay() + 6) % 7];
const formatDate = (value: Date) => new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(value);
const normalizeDate = (value?: string) => { if (!value) return ''; const match = String(value).match(/^\d{4}-\d{2}-\d{2}/); if (match) return match[0]; const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : dateKey(date); };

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
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isJadwalModalOpen, setIsJadwalModalOpen] = useState(false);
  const [isTugasModalOpen, setIsTugasModalOpen] = useState(false);
  const [tanggal, setTanggal] = useState(dateKey(mondayOf(new Date())));
  const [userId, setUserId] = useState('');
  const [shiftId, setShiftId] = useState('');
  const [tugasTanggal, setTugasTanggal] = useState(dateKey(mondayOf(new Date())));
  const [tugasUserId, setTugasUserId] = useState('');
  const [catatan, setCatatan] = useState('');
  const [target, setTarget] = useState('Sebelum operasional');
  const [saving, setSaving] = useState(false);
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
      if (!shiftId && res.data.shifts?.[0]) setShiftId(res.data.shifts[0].id);
      if (!userId && eligible[0]) { setUserId(eligible[0].id); setTugasUserId(eligible[0].id); }
    } catch (err: any) { setError(err.message || 'Terjadi kesalahan sistem.'); }
    finally { setIsLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openJadwal = (day = days[0], selectedUserId = '') => { setTanggal(day.key); if (selectedUserId) setUserId(selectedUserId); setIsJadwalModalOpen(true); };
  const openTugas = (day = days[0], selectedUserId = '') => { setTugasTanggal(day.key); if (selectedUserId) setTugasUserId(selectedUserId); setIsTugasModalOpen(true); };
  const saveJadwal = async (event: React.FormEvent) => {
    event.preventDefault(); const selectedUser = scheduledStaff.find((item) => item.id === userId); const selectedShift = shifts.find((item) => item.id === shiftId);
    if (!selectedUser || !selectedShift || !tanggal) return alert('Pilih staff, label shift, dan tanggal.');
    setSaving(true);
    try {
      const date = new Date(`${tanggal}T00:00:00`);
      const res = await apiRequest('save_jadwal_item', { jadwal: { hari: dayName(date), tanggal, shift_id: shiftId, shift_nama: selectedShift.nama, user_id: selectedUser.id, user_name: selectedUser.name } });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan jadwal.');
      setIsJadwalModalOpen(false); showToast('Jadwal shift tersimpan.'); load();
    } catch (err: any) { alert(err.message || 'Gagal menyimpan jadwal.'); } finally { setSaving(false); }
  };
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
  const deleteItem = async (action: 'delete_jadwal_item' | 'delete_tugas_masak', id: string) => { if (!confirm('Hapus data ini?')) return; const res = await apiRequest(action, { id }); if (!res.ok) return alert(res.error || 'Gagal menghapus data.'); showToast('Data dihapus.'); load(); };
  const saveRoles = async () => { const res = await apiRequest('save_jadwal_roles', { roles: allowedRoles }); if (!res.ok) return alert(res.error || 'Gagal menyimpan pengaturan role.'); setIsRoleModalOpen(false); showToast('Role jadwal diperbarui.'); load(); };
  const shiftLabel = (item: JadwalMinggu) => item.shift_nama || shifts.find((shift) => shift.id === item.shift_id)?.nama || 'Shift';
  const cell = (items: (JadwalMinggu | TugasMasak)[], action: 'delete_jadwal_item' | 'delete_tugas_masak', emptyText: string, onAdd: () => void, render: (item: any) => React.ReactNode) => items.length ? <div className="space-y-1.5">{items.map((item) => <div key={item.id} className="bg-[#FFFDF5] border border-[#111111] rounded-[5px] px-1.5 py-1 shadow-[1px_1px_0_#111111]"><div className="flex items-start gap-1"><div className="min-w-0 flex-1">{render(item)}</div>{canManage && <button type="button" onClick={() => deleteItem(action, item.id)} title="Hapus" className="text-neutral-400 hover:text-[#BA1A1A] cursor-pointer"><Trash2 size={12} /></button>}</div></div>)}</div> : canManage ? <button type="button" onClick={onAdd} className="w-full min-h-10 border border-dashed border-neutral-300 rounded-[5px] text-[10px] font-bold text-neutral-400 hover:text-[#2563EB] hover:border-[#2563EB] cursor-pointer">{emptyText}</button> : <span className="block text-center text-neutral-300 text-xs">—</span>;

  return <div className="flex-1 max-w-6xl mx-auto w-full p-3 sm:p-6 space-y-5">
    {toast && <div className="fixed top-20 right-4 z-50 bg-[#111111] text-white px-4 py-2.5 rounded-[6px] border-[2px] border-white shadow-[4px_4px_0_#FFE600] font-display font-black text-xs uppercase flex items-center gap-2"><Check size={16} className="text-[#A3E635]" />{toast}</div>}
    <header className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"><div className="flex items-center gap-3"><button type="button" onClick={() => navigate('/lainnya')} className="w-10 h-10 bg-white hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center cursor-pointer"><ArrowLeft size={20} /></button><div><div className="flex items-center gap-2"><span className="bg-[#FFE600] px-2.5 py-0.5 rounded-full border border-[#111111] font-display font-black text-[10px] uppercase">Operasional Kafe</span><span className="text-xs text-neutral-500 font-mono">Jadwal Mingguan</span></div><h1 className="font-display font-black text-2xl sm:text-3xl uppercase mt-1">Jadwal Shift & Tugas Masak</h1><p className="text-xs text-neutral-600 mt-0.5">Tanggal aktual, nama staff di kiri, dan hari dalam satu tabel mingguan.</p></div></div><div className="flex bg-[#FFFDF5] p-1.5 rounded-[8px] border-[2.5px] border-[#111111] shadow-[3px_3px_0_#111111] w-full sm:w-auto"><button type="button" onClick={() => setTab('shift')} className={`flex-1 px-4 py-2 rounded-[6px] font-display font-black text-xs uppercase flex justify-center gap-1.5 ${tab === 'shift' ? 'bg-[#FFE600] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]' : 'text-neutral-600'}`}><Users size={16} />Jadwal Shift</button><button type="button" onClick={() => setTab('masak')} className={`flex-1 px-4 py-2 rounded-[6px] font-display font-black text-xs uppercase flex justify-center gap-1.5 ${tab === 'masak' ? 'bg-[#2563EB] text-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]' : 'text-neutral-600'}`}><ChefHat size={16} />Tugas Masak</button></div></header>
    <section className="bg-[#FFFDF5] rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] p-3 flex flex-col sm:flex-row justify-between gap-3"><div className="flex items-center gap-2"><CalendarDays size={19} className="text-[#2563EB]" /><div><p className="font-display font-black text-xs uppercase">Periode Jadwal</p><p className="text-xs font-mono text-neutral-600">{formatDate(days[0].date)} — {formatDate(days[6].date)}</p></div></div><div className="flex gap-2"><Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart((current) => new Date(current.setDate(current.getDate() - 7)))} leftIcon={<ChevronLeft size={16} />}>Sebelumnya</Button><Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart(mondayOf(new Date()))}>Minggu Ini</Button><Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart((current) => new Date(current.setDate(current.getDate() + 7)))} rightIcon={<ChevronRight size={16} />}>Berikutnya</Button></div></section>
    {isLoading && <div className="bg-white rounded-[10px] border-[2px] border-[#111111] p-12 text-center"><RotateCcw className="mx-auto animate-spin" /><p className="text-xs mt-3">Memuat jadwal...</p></div>}
    {error && !isLoading && <div className="bg-red-50 border-2 border-red-700 p-4 text-xs font-bold flex justify-between"><span>{error}</span><Button size="sm" variant="secondary" onClick={load}>Coba Lagi</Button></div>}
    {!isLoading && !error && <section className="space-y-3"><div className="flex flex-col sm:flex-row justify-between gap-3"><div><h2 className="font-display font-black text-base uppercase flex gap-2">{tab === 'shift' ? <Users size={19} /> : <ChefHat size={19} />}Tabel {tab === 'shift' ? 'Jadwal Shift' : 'Tugas Masak'} Mingguan</h2><p className="text-xs text-neutral-600 mt-0.5">{tab === 'shift' ? 'Label shift hanya tampilan, bukan absensi atau jam kerja.' : 'Tugas masak per staff dan tanggal aktual.'}</p></div><div className="flex gap-2">{isOwner && <Button type="button" variant="secondary" onClick={() => setIsRoleModalOpen(true)}>Atur Role Jadwal</Button>}{canManage && <Button type="button" variant="primary" onClick={() => tab === 'shift' ? openJadwal() : openTugas()} leftIcon={<Plus size={16} />} className={tab === 'shift' ? 'bg-[#FFE600] font-black' : 'bg-[#2563EB] text-white font-black'}>Tambah {tab === 'shift' ? 'Jadwal' : 'Tugas Masak'}</Button>}</div></div><div className="overflow-x-auto bg-white rounded-[10px] border-[2.5px] border-[#111111] shadow-[4px_4px_0_#111111]"><table className="w-full min-w-[900px] border-collapse"><thead className={tab === 'shift' ? 'bg-[#FFE600]' : 'bg-[#2563EB] text-white'}><tr><th className={`p-3 text-left text-xs font-display font-black uppercase sticky left-0 z-10 min-w-44 ${tab === 'shift' ? 'bg-[#FFE600]' : 'bg-[#2563EB]'}`}>Nama Staff</th>{days.map((day) => <th key={day.key} className="p-3 text-center text-xs font-display font-black uppercase min-w-28 border-l border-[#111111]"><span className="block">{day.name}</span><span className="block text-[10px] font-mono normal-case mt-0.5">{formatDate(day.date)}</span></th>)}</tr></thead><tbody>{scheduledStaff.length ? scheduledStaff.map((staffItem) => <tr key={staffItem.id} className="border-b border-neutral-200 last:border-0"><td className="p-3 text-left sticky left-0 bg-white border-r border-neutral-200 z-10"><div className="flex gap-2 items-center"><span className="w-7 h-7 rounded-full bg-[#2563EB] text-white border border-[#111111] flex items-center justify-center font-display font-black text-xs">{staffItem.name.charAt(0)}</span><div><p className="font-display font-black text-xs">{staffItem.name}</p><p className="text-[10px] uppercase text-neutral-500">{staffItem.role}</p></div></div></td>{days.map((day) => { const entries = tab === 'shift' ? jadwal.filter((item) => item.user_id === staffItem.id && inDay(item, day)) : tugasMasak.filter((item) => item.user_id === staffItem.id && inDay(item, day)); return <td key={day.key} className="p-2 align-top border-l border-neutral-200">{tab === 'shift' ? cell(entries as JadwalMinggu[], 'delete_jadwal_item', '+ Shift', () => openJadwal(day, staffItem.id), (item: JadwalMinggu) => <p className="text-[10px] font-display font-black leading-tight truncate" title={shiftLabel(item)}>{shiftLabel(item)}</p>) : cell(entries as TugasMasak[], 'delete_tugas_masak', '+ Tugas', () => openTugas(day, staffItem.id), (item: TugasMasak) => <><p className="text-[10px] font-bold leading-tight line-clamp-2">{item.catatan}</p>{item.waktu_target && <p className="text-[9px] font-mono text-[#2563EB] mt-1">{item.waktu_target}</p>}</>)}</td>; })}</tr>) : <tr><td colSpan={8} className="p-10 text-center text-xs text-neutral-500">Tidak ada staff sesuai role jadwal. Owner dapat mengatur role melalui tombol <b>Atur Role Jadwal</b>.</td></tr>}</tbody></table></div></section>}
    <Modal isOpen={isJadwalModalOpen} onClose={() => setIsJadwalModalOpen(false)} title="Tambah Jadwal Shift"><form onSubmit={saveJadwal} className="space-y-4"><div><label className="block text-xs font-display font-bold uppercase mb-1">Tanggal Bertugas</label><input type="date" value={tanggal} min={days[0].key} max={days[6].key} onChange={(event) => setTanggal(event.target.value)} required className="w-full border-2 border-[#111111] rounded-[6px] p-2 text-xs font-mono" /></div><div><label className="block text-xs font-display font-bold uppercase mb-1">Nama Staff</label><select value={userId} onChange={(event) => setUserId(event.target.value)} className="w-full border-2 border-[#111111] rounded-[6px] p-2 text-xs font-bold">{scheduledStaff.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.role})</option>)}</select></div><div><label className="block text-xs font-display font-bold uppercase mb-1">Label Shift</label><select value={shiftId} onChange={(event) => setShiftId(event.target.value)} className="w-full border-2 border-[#111111] rounded-[6px] p-2 text-xs font-bold">{shifts.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select></div><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setIsJadwalModalOpen(false)}>Batal</Button><Button type="submit" variant="primary" disabled={saving} className="bg-[#FFE600] font-black">{saving ? 'Menyimpan...' : 'Simpan Jadwal'}</Button></div></form></Modal>
    <Modal isOpen={isTugasModalOpen} onClose={() => setIsTugasModalOpen(false)} title="Tambah Tugas Masak"><form onSubmit={saveTugas} className="space-y-4"><div><label className="block text-xs font-display font-bold uppercase mb-1">Tanggal</label><input type="date" value={tugasTanggal} min={days[0].key} max={days[6].key} onChange={(event) => setTugasTanggal(event.target.value)} required className="w-full border-2 border-[#111111] rounded-[6px] p-2 text-xs font-mono" /></div><div><label className="block text-xs font-display font-bold uppercase mb-1">Nama Staff</label><select value={tugasUserId} onChange={(event) => setTugasUserId(event.target.value)} className="w-full border-2 border-[#111111] rounded-[6px] p-2 text-xs font-bold">{scheduledStaff.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.role})</option>)}</select></div><Input label="Label Target Tampilan (Opsional)" value={target} onChange={(event) => setTarget(event.target.value)} /><div><label className="block text-xs font-display font-bold uppercase mb-1">Tugas Masak</label><textarea rows={3} required value={catatan} onChange={(event) => setCatatan(event.target.value)} className="w-full border-2 border-[#111111] rounded-[6px] p-2 text-xs" placeholder="Contoh: Seduh Cold Brew 10L..." /></div><div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setIsTugasModalOpen(false)}>Batal</Button><Button type="submit" variant="primary" disabled={saving} className="bg-[#2563EB] text-white font-black">{saving ? 'Menyimpan...' : 'Simpan Tugas Masak'}</Button></div></form></Modal>
    <Modal isOpen={isRoleModalOpen} onClose={() => setIsRoleModalOpen(false)} title="Atur Role dalam Jadwal"><div className="space-y-3"><p className="text-xs text-neutral-600">Owner tidak dapat dimasukkan ke jadwal. Pilih role yang boleh tampil dan menerima jadwal shift maupun tugas masak.</p>{(['staff', 'admin'] as UserRole[]).map((role) => <label key={role} className="flex gap-2 p-3 border-2 border-[#111111] rounded-[6px] cursor-pointer"><input type="checkbox" checked={allowedRoles.includes(role)} onChange={() => setAllowedRoles((roles) => roles.includes(role) ? roles.filter((item) => item !== role) : [...roles, role])} /><span className="font-display font-black text-xs uppercase">{role === 'staff' ? 'Staff Kasir' : 'Admin'}</span></label>)}<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsRoleModalOpen(false)}>Batal</Button><Button variant="primary" onClick={saveRoles} disabled={!allowedRoles.length} className="bg-[#FFE600] font-black">Simpan Role</Button></div></div></Modal>
  </div>;
};
