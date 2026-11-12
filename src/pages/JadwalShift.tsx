/**
 * NGASIRAN POS - Weekly Shift & Kitchen Prep Schedule
 * Shift labels are display-only. The calendar uses real dates for each week.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Plus,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { ApiResponse, JadwalMinggu, Shift, TugasMasak, User } from '../types';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';

const DAYS_OF_WEEK = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;
type DayName = (typeof DAYS_OF_WEEK)[number];

const toDateKey = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

const getMonday = (date: Date) => {
  const result = new Date(date);
  const day = result.getDay() || 7;
  result.setDate(result.getDate() - day + 1);
  result.setHours(0, 0, 0, 0);
  return result;
};

const getDayName = (date: Date): DayName => DAYS_OF_WEEK[(date.getDay() + 6) % 7];

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);

export const JadwalShift: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'shift' | 'masak'>('shift');
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [jadwalList, setJadwalList] = useState<JadwalMinggu[]>([]);
  const [tugasMasakList, setTugasMasakList] = useState<TugasMasak[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);

  const [isJadwalModalOpen, setIsJadwalModalOpen] = useState(false);
  const [isTugasModalOpen, setIsTugasModalOpen] = useState(false);
  const [jadwalTanggal, setJadwalTanggal] = useState(toDateKey(getMonday(new Date())));
  const [jadwalShiftId, setJadwalShiftId] = useState('');
  const [jadwalUserId, setJadwalUserId] = useState('');
  const [tugasTanggal, setTugasTanggal] = useState(toDateKey(getMonday(new Date())));
  const [tugasUserId, setTugasUserId] = useState('');
  const [tugasCatatan, setTugasCatatan] = useState('');
  const [tugasTarget, setTugasTarget] = useState('Sebelum operasional');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin';
  const weekDays = useMemo(
    () => DAYS_OF_WEEK.map((_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      return { date, key: toDateKey(date), name: getDayName(date) };
    }),
    [weekStart]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((current) => (current === msg ? null : current)), 3000);
  };

  const fetchData = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res: ApiResponse<{ shifts: Shift[]; jadwal: JadwalMinggu[]; tugas_masak: TugasMasak[]; staff: User[] }> =
        await apiRequest('get_jadwal_data');
      if (!res.ok || !res.data) {
        setErrorMsg(res.error || 'Gagal memuat jadwal operasional.');
        return;
      }
      setShifts(res.data.shifts || []);
      setJadwalList(res.data.jadwal || []);
      setTugasMasakList(res.data.tugas_masak || []);
      setStaffList(res.data.staff || []);
      if (!jadwalShiftId && res.data.shifts?.[0]) setJadwalShiftId(res.data.shifts[0].id);
      if (!jadwalUserId && res.data.staff?.[0]) {
        setJadwalUserId(res.data.staff[0].id);
        setTugasUserId(res.data.staff[0].id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isInWeek = (item: { hari: string; tanggal?: string }, dateKey: string, dayName: DayName) =>
    item.tanggal ? item.tanggal === dateKey : item.hari === dayName;

  const weeklyJadwal = useMemo(
    () => jadwalList.filter((item) => weekDays.some((day) => isInWeek(item, day.key, day.name))),
    [jadwalList, weekDays]
  );

  const weeklyTugas = useMemo(
    () => tugasMasakList.filter((item) => weekDays.some((day) => isInWeek(item, day.key, day.name))),
    [tugasMasakList, weekDays]
  );

  const openJadwalModal = (date = weekDays[0]) => {
    setJadwalTanggal(date.key);
    setIsJadwalModalOpen(true);
  };

  const openTugasModal = (date = weekDays[0]) => {
    setTugasTanggal(date.key);
    setIsTugasModalOpen(true);
  };

  const handleSaveJadwal = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!jadwalShiftId || !jadwalUserId || !jadwalTanggal) return;
    setIsSubmitting(true);
    try {
      const date = new Date(`${jadwalTanggal}T00:00:00`);
      const selectedShift = shifts.find((shift) => shift.id === jadwalShiftId);
      const selectedStaff = staffList.find((staff) => staff.id === jadwalUserId);
      const res = await apiRequest('save_jadwal_item', {
        jadwal: {
          hari: getDayName(date),
          tanggal: jadwalTanggal,
          shift_id: jadwalShiftId,
          shift_nama: selectedShift?.nama || 'Shift',
          user_id: jadwalUserId,
          user_name: selectedStaff?.name || 'Staff',
        },
      });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan jadwal.');
      setIsJadwalModalOpen(false);
      showToast('Jadwal shift berhasil disimpan.');
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan jadwal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveTugas = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!tugasTanggal || !tugasUserId || !tugasCatatan.trim()) return;
    setIsSubmitting(true);
    try {
      const date = new Date(`${tugasTanggal}T00:00:00`);
      const selectedStaff = staffList.find((staff) => staff.id === tugasUserId);
      const res = await apiRequest('save_tugas_masak', {
        tugas: {
          hari: getDayName(date),
          tanggal: tugasTanggal,
          user_id: tugasUserId,
          user_name: selectedStaff?.name || 'Staff',
          catatan: tugasCatatan.trim(),
          waktu_target: tugasTarget.trim(),
        },
      });
      if (!res.ok) throw new Error(res.error || 'Gagal menyimpan tugas.');
      setIsTugasModalOpen(false);
      setTugasCatatan('');
      showToast('Tugas persiapan berhasil disimpan.');
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan tugas.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteItem = async (action: 'delete_jadwal_item' | 'delete_tugas_masak', id: string) => {
    if (!confirm('Hapus data ini dari jadwal?')) return;
    const res = await apiRequest(action, { id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus data.');
    showToast('Data jadwal berhasil dihapus.');
    fetchData();
  };

  const moveWeek = (amount: number) => {
    setWeekStart((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + amount * 7);
      return next;
    });
  };

  const shiftLabel = (item: JadwalMinggu) =>
    item.shift_nama || shifts.find((shift) => shift.id === item.shift_id)?.nama || 'Shift';

  return (
    <div className="flex-1 max-w-6xl mx-auto w-full p-3 sm:p-6 space-y-5">
      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 bg-[#111111] text-white px-4 py-2.5 rounded-[6px] border-[2px] border-white shadow-[4px_4px_0_#FFE600] font-display font-black text-xs uppercase flex items-center gap-2">
          <Check size={16} className="text-[#A3E635]" />
          <span>{toastMsg}</span>
        </div>
      )}

      <header className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => navigate('/lainnya')} className="w-10 h-10 bg-white hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center cursor-pointer shrink-0" title="Kembali ke Lainnya">
            <ArrowLeft size={20} strokeWidth={2.8} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#FFE600] text-[#111111] px-2.5 py-0.5 rounded-full border-[1.5px] border-[#111111] font-display font-black text-[10px] uppercase tracking-wider">Operasional Kafe</span>
              <span className="text-xs text-neutral-500 font-mono">Jadwal Mingguan</span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#111111] mt-1">Jadwal Shift & Tugas Masak</h1>
            <p className="text-xs text-neutral-600 mt-0.5">Tampilkan rotasi staff satu minggu penuh menggunakan tanggal kalender aktual.</p>
          </div>
        </div>

        <div className="flex bg-[#FFFDF5] p-1.5 rounded-[8px] border-[2.5px] border-[#111111] shadow-[3px_3px_0_#111111] w-full sm:w-auto">
          <button type="button" onClick={() => setActiveTab('shift')} className={`flex-1 sm:flex-initial px-4 py-2 rounded-[6px] font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 ${activeTab === 'shift' ? 'bg-[#FFE600] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]' : 'text-neutral-600'}`}>
            <Users size={16} /> Jadwal Shift
          </button>
          <button type="button" onClick={() => setActiveTab('masak')} className={`flex-1 sm:flex-initial px-4 py-2 rounded-[6px] font-display font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 ${activeTab === 'masak' ? 'bg-[#2563EB] text-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]' : 'text-neutral-600'}`}>
            <ChefHat size={16} /> Tugas Masak
          </button>
        </div>
      </header>

      <section className="bg-[#FFFDF5] rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays size={19} className="text-[#2563EB]" />
          <div>
            <p className="font-display font-black text-xs uppercase text-[#111111]">Periode Jadwal</p>
            <p className="text-xs font-mono text-neutral-600">{formatDate(weekDays[0].date)} — {formatDate(weekDays[6].date)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button type="button" variant="secondary" size="sm" onClick={() => moveWeek(-1)} leftIcon={<ChevronLeft size={16} />}>Minggu Sebelumnya</Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setWeekStart(getMonday(new Date()))}>Minggu Ini</Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => moveWeek(1)} rightIcon={<ChevronRight size={16} />}>Berikutnya</Button>
        </div>
      </section>

      {isLoading && <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-12 text-center shadow-[4px_4px_0_#111111]"><div className="w-10 h-10 bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] flex items-center justify-center font-display font-black text-lg mx-auto animate-spin">NG!</div><p className="font-display font-bold text-xs uppercase tracking-wider mt-3">Memuat jadwal mingguan...</p></div>}
      {errorMsg && !isLoading && <div className="bg-[#FFF1F2] border-[2.5px] border-[#FF5C8A] rounded-[8px] p-4 text-[#BA1A1A] text-xs font-bold flex items-center justify-between"><span>{errorMsg}</span><Button variant="secondary" size="sm" onClick={fetchData} leftIcon={<RotateCcw size={14} />}>Coba Lagi</Button></div>}

      {!isLoading && !errorMsg && activeTab === 'shift' && (
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div><h2 className="font-display font-black text-base uppercase flex items-center gap-2"><Users size={19} className="text-[#2563EB]" />Tabel Jadwal Shift Mingguan</h2><p className="text-xs text-neutral-600 mt-0.5">Nama shift hanya label tampilan; sistem tidak melacak jam hadir atau absensi.</p></div>
            {isOwnerOrAdmin && <Button type="button" variant="primary" onClick={() => openJadwalModal()} leftIcon={<Plus size={16} />} className="font-black bg-[#FFE600]">Tambah Jadwal</Button>}
          </div>
          <div className="overflow-x-auto bg-white rounded-[10px] border-[2.5px] border-[#111111] shadow-[4px_4px_0_#111111]">
            <table className="w-full min-w-[900px] text-left border-collapse">
              <thead className="bg-[#FFE600] border-b-[2px] border-[#111111]">
                <tr>
                  <th className="p-3 text-xs font-display font-black uppercase sticky left-0 bg-[#FFE600] z-10 min-w-44">Nama Staff</th>
                  {weekDays.map((day) => (
                    <th key={day.key} className="p-3 text-center text-xs font-display font-black uppercase min-w-28 border-l border-[#111111]">
                      <span className="block">{day.name}</span>
                      <span className="block text-[10px] font-mono normal-case mt-0.5">{formatDate(day.date)}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staffList.length ? staffList.map((staff) => (
                  <tr key={staff.id} className="border-b border-neutral-200 last:border-0 hover:bg-[#FFFDF5]">
                    <td className="p-3 sticky left-0 bg-white group-hover:bg-[#FFFDF5] border-r border-neutral-200 z-10">
                      <div className="flex items-center gap-2"><span className="w-7 h-7 rounded-full bg-[#2563EB] text-white border border-[#111111] flex items-center justify-center font-display font-black text-xs">{staff.name.charAt(0)}</span><div><p className="font-display font-black text-xs">{staff.name}</p><p className="text-[10px] uppercase text-neutral-500">{staff.role}</p></div></div>
                    </td>
                    {weekDays.map((day) => {
                      const assignments = weeklyJadwal.filter((item) => item.user_id === staff.id && isInWeek(item, day.key, day.name));
                      return <td key={day.key} className="p-2 align-top border-l border-neutral-200">{assignments.length ? <div className="space-y-1.5">{assignments.map((item) => <div key={item.id} className="flex items-center gap-1 bg-[#FFFDF5] border border-[#111111] rounded-[5px] px-1.5 py-1 shadow-[1px_1px_0_#111111]"><span className="min-w-0 flex-1 text-[10px] font-display font-black leading-tight truncate" title={shiftLabel(item)}>{shiftLabel(item)}</span>{isOwnerOrAdmin && <button type="button" onClick={() => deleteItem('delete_jadwal_item', item.id)} title="Hapus jadwal" className="text-neutral-400 hover:text-[#BA1A1A] cursor-pointer"><Trash2 size={12} /></button>}</div>)}</div> : isOwnerOrAdmin ? <button type="button" onClick={() => { setJadwalUserId(staff.id); openJadwalModal(day); }} className="w-full min-h-10 border border-dashed border-neutral-300 rounded-[5px] text-[10px] font-bold text-neutral-400 hover:text-[#2563EB] hover:border-[#2563EB] cursor-pointer">+ Shift</button> : <span className="block text-center text-neutral-300 text-xs">—</span>}</td>;
                    })}
                  </tr>
                )) : <tr><td colSpan={8} className="p-10 text-center text-xs text-neutral-500">Belum ada staff aktif untuk ditampilkan.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!isLoading && !errorMsg && activeTab === 'masak' && (
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3"><div><h2 className="font-display font-black text-base uppercase flex items-center gap-2"><ChefHat size={19} className="text-[#2563EB]" />Tabel Tugas Masak Mingguan</h2><p className="text-xs text-neutral-600 mt-0.5">Nama staff di kiri, hari dan tanggal aktual memanjang ke kanan.</p></div>{isOwnerOrAdmin && <Button type="button" variant="primary" onClick={() => openTugasModal()} leftIcon={<Plus size={16} />} className="font-black bg-[#2563EB] text-white">Tambah Tugas Masak</Button>}</div>
          <div className="overflow-x-auto bg-white rounded-[10px] border-[2.5px] border-[#111111] shadow-[4px_4px_0_#111111]"><table className="w-full min-w-[900px] text-left border-collapse"><thead className="bg-[#2563EB] text-white border-b-[2px] border-[#111111]"><tr><th className="p-3 text-xs font-display font-black uppercase sticky left-0 bg-[#2563EB] z-10 min-w-44">Nama Staff</th>{weekDays.map((day) => <th key={day.key} className="p-3 text-center text-xs font-display font-black uppercase min-w-28 border-l border-[#111111]"><span className="block">{day.name}</span><span className="block text-[10px] font-mono normal-case mt-0.5">{formatDate(day.date)}</span></th>)}</tr></thead><tbody>{staffList.length ? staffList.map((staff) => <tr key={staff.id} className="border-b border-neutral-200 last:border-0 hover:bg-[#FFFDF5]"><td className="p-3 sticky left-0 bg-white border-r border-neutral-200 z-10"><div className="flex items-center gap-2"><span className="w-7 h-7 rounded-full bg-[#2563EB] text-white border border-[#111111] flex items-center justify-center font-display font-black text-xs">{staff.name.charAt(0)}</span><div><p className="font-display font-black text-xs">{staff.name}</p><p className="text-[10px] uppercase text-neutral-500">{staff.role}</p></div></div></td>{weekDays.map((day) => { const tasks = weeklyTugas.filter((task) => task.user_id === staff.id && isInWeek(task, day.key, day.name)); return <td key={day.key} className="p-2 align-top border-l border-neutral-200">{tasks.length ? <div className="space-y-1.5">{tasks.map((task) => <div key={task.id} className="bg-[#FFFDF5] border border-[#111111] rounded-[5px] px-1.5 py-1 shadow-[1px_1px_0_#111111]"><div className="flex gap-1"><p className="min-w-0 flex-1 text-[10px] font-bold leading-tight line-clamp-2">{task.catatan}</p>{isOwnerOrAdmin && <button type="button" onClick={() => deleteItem('delete_tugas_masak', task.id)} title="Hapus tugas masak" className="text-neutral-400 hover:text-[#BA1A1A] cursor-pointer"><Trash2 size={12} /></button>}</div>{task.waktu_target && <p className="text-[9px] font-mono text-[#2563EB] mt-1">{task.waktu_target}</p>}</div>)}</div> : isOwnerOrAdmin ? <button type="button" onClick={() => { setTugasUserId(staff.id); openTugasModal(day); }} className="w-full min-h-10 border border-dashed border-neutral-300 rounded-[5px] text-[10px] font-bold text-neutral-400 hover:text-[#2563EB] hover:border-[#2563EB] cursor-pointer">+ Tugas</button> : <span className="block text-center text-neutral-300 text-xs">—</span>}</td>; })}</tr>) : <tr><td colSpan={8} className="p-10 text-center text-xs text-neutral-500"><Coffee size={22} className="mx-auto mb-2" />Belum ada staff aktif untuk ditampilkan.</td></tr>}</tbody></table></div>
        </section>
      )}

      <Modal isOpen={isJadwalModalOpen} onClose={() => setIsJadwalModalOpen(false)} title="Tambah Jadwal Shift">
        <form onSubmit={handleSaveJadwal} className="space-y-4"><div><label className="block text-xs font-display font-bold uppercase mb-1">Tanggal Bertugas</label><input type="date" value={jadwalTanggal} onChange={(event) => setJadwalTanggal(event.target.value)} min={weekDays[0].key} max={weekDays[6].key} required className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-mono font-bold" /></div><div><label className="block text-xs font-display font-bold uppercase mb-1">Label Shift</label><select value={jadwalShiftId} onChange={(event) => setJadwalShiftId(event.target.value)} className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold">{shifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.nama}</option>)}</select><p className="mt-1 text-[10px] text-neutral-500">Label hanya untuk tampilan jadwal, bukan pencatatan jam kerja.</p></div><div><label className="block text-xs font-display font-bold uppercase mb-1">Petugas Staff</label><select value={jadwalUserId} onChange={(event) => setJadwalUserId(event.target.value)} className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold">{staffList.map((staff) => <option key={staff.id} value={staff.id}>{staff.name} ({staff.role.toUpperCase()})</option>)}</select></div><div className="pt-2 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setIsJadwalModalOpen(false)}>Batal</Button><Button type="submit" variant="primary" disabled={isSubmitting} className="font-black bg-[#FFE600]">{isSubmitting ? 'Menyimpan...' : 'Simpan Jadwal'}</Button></div></form>
      </Modal>

      <Modal isOpen={isTugasModalOpen} onClose={() => setIsTugasModalOpen(false)} title="Tambah Tugas Masak">
        <form onSubmit={handleSaveTugas} className="space-y-4"><div><label className="block text-xs font-display font-bold uppercase mb-1">Tanggal Tugas</label><input type="date" value={tugasTanggal} onChange={(event) => setTugasTanggal(event.target.value)} min={weekDays[0].key} max={weekDays[6].key} required className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-mono font-bold" /></div><div><label className="block text-xs font-display font-bold uppercase mb-1">Penanggung Jawab (PIC)</label><select value={tugasUserId} onChange={(event) => setTugasUserId(event.target.value)} className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold">{staffList.map((staff) => <option key={staff.id} value={staff.id}>{staff.name} ({staff.role.toUpperCase()})</option>)}</select></div><Input label="Label Target Tampilan (Opsional)" value={tugasTarget} onChange={(event) => setTugasTarget(event.target.value)} placeholder="Contoh: Sebelum operasional / Sore hari" /><div><label className="block text-xs font-display font-bold uppercase mb-1">Catatan Tugas / Resep Batch</label><textarea rows={3} value={tugasCatatan} onChange={(event) => setTugasCatatan(event.target.value)} required placeholder="Contoh: Seduh Cold Brew 10L, siapkan 25 pcs Croissant..." className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs" /></div><div className="pt-2 flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setIsTugasModalOpen(false)}>Batal</Button><Button type="submit" variant="primary" disabled={isSubmitting} className="font-black bg-[#2563EB] text-white">{isSubmitting ? 'Menyimpan...' : 'Simpan Tugas'}</Button></div></form>
      </Modal>
    </div>
  );
};
