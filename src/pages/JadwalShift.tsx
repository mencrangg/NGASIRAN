/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN POS - Phase 4: Jadwal Shift Mingguan & Tugas Masak / Prep Dapur
 * Built with Neo-Brutalist Kinetic POS design system.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  ChefHat,
  Plus,
  Trash2,
  Edit2,
  Users,
  Check,
  AlertTriangle,
  RotateCcw,
  Coffee,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { Shift, JadwalMinggu, TugasMasak, User, ApiResponse } from '../types';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Chip } from '../components/common/Chip';

const DAYS_OF_WEEK: ('Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu')[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

export const JadwalShift: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'shift' | 'masak'>('shift');
  const [selectedDay, setSelectedDay] = useState<string>('Senin');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Data states
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [jadwalList, setJadwalList] = useState<JadwalMinggu[]>([]);
  const [tugasMasakList, setTugasMasakList] = useState<TugasMasak[]>([]);
  const [staffList, setStaffList] = useState<User[]>([]);

  // Modals
  const [isJadwalModalOpen, setIsJadwalModalOpen] = useState(false);
  const [isTugasModalOpen, setIsTugasModalOpen] = useState(false);
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);

  // Form states for Shift Assignment
  const [jadwalHari, setJadwalHari] = useState<any>('Senin');
  const [jadwalShiftId, setJadwalShiftId] = useState('');
  const [jadwalUserId, setJadwalUserId] = useState('');
  const [isSubmittingJadwal, setIsSubmittingJadwal] = useState(false);

  // Form states for Tugas Masak
  const [tugasHari, setTugasHari] = useState<any>('Senin');
  const [tugasUserId, setTugasUserId] = useState('');
  const [tugasCatatan, setTugasCatatan] = useState('');
  const [tugasWaktu, setTugasWaktu] = useState('08:00');
  const [isSubmittingTugas, setIsSubmittingTugas] = useState(false);

  // Form states for Shift Definition
  const [shiftNama, setShiftNama] = useState('');
  const [shiftMulai, setShiftMulai] = useState('07:00');
  const [shiftSelesai, setShiftSelesai] = useState('15:00');

  const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3000);
  };

  const fetchData = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res: ApiResponse<{
        shifts: Shift[];
        jadwal: JadwalMinggu[];
        tugas_masak: TugasMasak[];
        staff: User[];
      }> = await apiRequest('get_jadwal_data');

      if (res.ok && res.data) {
        setShifts(res.data.shifts);
        setJadwalList(res.data.jadwal);
        setTugasMasakList(res.data.tugas_masak);
        setStaffList(res.data.staff);

        if (res.data.shifts.length > 0 && !jadwalShiftId) {
          setJadwalShiftId(res.data.shifts[0].id);
        }
        if (res.data.staff.length > 0 && !jadwalUserId) {
          setJadwalUserId(res.data.staff[0].id);
          setTugasUserId(res.data.staff[0].id);
        }
      } else {
        setErrorMsg(res.error || 'Gagal memuat jadwal operasional.');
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

  // Save Shift Assignment
  const handleSaveJadwal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jadwalShiftId || !jadwalUserId) {
      alert('Pilih shift dan petugas staff.');
      return;
    }

    setIsSubmittingJadwal(true);
    try {
      const payload: Partial<JadwalMinggu> = {
        hari: jadwalHari,
        shift_id: jadwalShiftId,
        user_id: jadwalUserId,
      };

      const res = await apiRequest('save_jadwal_item', { jadwal: payload });
      if (res.ok) {
        setIsJadwalModalOpen(false);
        showToast('Shift berhasil dijadwalkan!');
        fetchData();
      } else {
        alert(res.error || 'Gagal menyimpan jadwal.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan jadwal.');
    } finally {
      setIsSubmittingJadwal(false);
    }
  };

  // Delete Shift Assignment
  const handleDeleteJadwal = async (id: string) => {
    try {
      const res = await apiRequest('delete_jadwal_item', { id });
      if (res.ok) {
        showToast('Jadwal shift dihapus.');
        fetchData();
      } else {
        alert(res.error || 'Gagal menghapus jadwal.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus jadwal.');
    }
  };

  // Save Tugas Masak
  const handleSaveTugas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tugasUserId || !tugasCatatan.trim()) {
      alert('Pilih penanggung jawab dan isi rincian tugas masak.');
      return;
    }

    setIsSubmittingTugas(true);
    try {
      const payload: Partial<TugasMasak> = {
        hari: tugasHari,
        user_id: tugasUserId,
        catatan: tugasCatatan.trim(),
        waktu_target: tugasWaktu,
      };

      const res = await apiRequest('save_tugas_masak', { tugas: payload });
      if (res.ok) {
        setIsTugasModalOpen(false);
        setTugasCatatan('');
        showToast('Tugas masak dapur dicatat!');
        fetchData();
      } else {
        alert(res.error || 'Gagal menyimpan tugas.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan tugas.');
    } finally {
      setIsSubmittingTugas(false);
    }
  };

  // Delete Tugas Masak
  const handleDeleteTugas = async (id: string) => {
    try {
      const res = await apiRequest('delete_tugas_masak', { id });
      if (res.ok) {
        showToast('Tugas masak dihapus.');
        fetchData();
      } else {
        alert(res.error || 'Gagal menghapus tugas.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus tugas.');
    }
  };

  // Add Master Shift Definition
  const handleSaveShiftDef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftNama.trim()) return;

    try {
      const payload: Partial<Shift> = {
        nama: shiftNama.trim(),
        jam_mulai: shiftMulai,
        jam_selesai: shiftSelesai,
      };

      const res = await apiRequest('save_shift', { shift: payload });
      if (res.ok) {
        setIsShiftModalOpen(false);
        setShiftNama('');
        showToast('Master shift baru ditambahkan!');
        fetchData();
      } else {
        alert(res.error || 'Gagal menyimpan shift.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan shift.');
    }
  };

  const handleDeleteShift = async (shiftId: string, shiftName: string) => {
    if (confirm(`Hapus master shift "${shiftName}"?`)) {
      try {
        const res = await apiRequest('delete_shift', { id: shiftId });
        if (res.ok) {
          showToast('Master shift berhasil dihapus!');
          fetchData();
        } else {
          alert(res.error || 'Gagal menghapus shift.');
        }
      } catch (err: any) {
        alert(err.message || 'Error hapus shift.');
      }
    }
  };

  // Filtered schedules for selected day
  const currentDayJadwal = useMemo(() => {
    return jadwalList.filter((j) => j.hari === selectedDay);
  }, [jadwalList, selectedDay]);

  // Filtered cooking tasks for selected day
  const currentDayTugas = useMemo(() => {
    return tugasMasakList.filter((t) => t.hari === selectedDay);
  }, [tugasMasakList, selectedDay]);

  return (
    <div className="flex-1 max-w-5xl mx-auto w-full p-3 sm:p-6 space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 bg-[#111111] text-white px-4 py-2.5 rounded-[6px] border-[2px] border-white shadow-[4px_4px_0_#FFE600] font-display font-black text-xs uppercase flex items-center gap-2 animate-bounce">
          <Check size={16} className="text-[#A3E635]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/lainnya')}
            className="w-10 h-10 bg-white hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#111111] cursor-pointer transition-colors shrink-0"
            title="Kembali ke Lainnya"
          >
            <ArrowLeft size={20} strokeWidth={2.8} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#FFE600] text-[#111111] px-2.5 py-0.5 rounded-full border-[1.5px] border-[#111111] font-display font-black text-[10px] uppercase tracking-wider">
                Fase 4: Operasional Kafe
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                Kalender Mingguan
              </span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#111111] mt-1">
              Jadwal Shift & Dapur
            </h1>
            <p className="text-xs text-neutral-600 mt-0.5">
              Atur rotasi giliran kerja kasir/barista dan daftar persiapan batch masak harian.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          {isOwnerOrAdmin && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsShiftModalOpen(true)}
              leftIcon={<Clock size={16} strokeWidth={2.5} />}
              className="text-xs font-bold w-full sm:w-auto"
            >
              + Master Jam Shift
            </Button>
          )}

          {/* Tab Switcher */}
          <div className="flex bg-[#FFFDF5] p-1.5 rounded-[8px] border-[2.5px] border-[#111111] shadow-[3px_3px_0_#111111] w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('shift')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-[6px] font-display font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'shift'
                ? 'bg-[#FFE600] text-[#111111] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <Clock size={16} />
            <span>Shift Kasir & Bar</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('masak')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-[6px] font-display font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
              activeTab === 'masak'
                ? 'bg-[#2563EB] text-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <ChefHat size={16} />
            <span>Tugas Masak / Prep</span>
          </button>
        </div>
      </div>
    </div>

      {/* Day Selector Chips (Senin s/d Minggu) */}
      <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-3 shadow-[3px_3px_0_#111111] flex items-center gap-2 overflow-x-auto">
        <span className="text-xs font-display font-black uppercase text-neutral-500 mr-2 flex items-center gap-1 shrink-0">
          <Calendar size={14} /> Pilih Hari:
        </span>
        {DAYS_OF_WEEK.map((day) => {
          const shiftCount = jadwalList.filter((j) => j.hari === day).length;
          const tugasCount = tugasMasakList.filter((t) => t.hari === day).length;
          const count = activeTab === 'shift' ? shiftCount : tugasCount;

          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`px-3.5 py-1.5 rounded-full border-[2px] font-display font-black text-xs uppercase tracking-wider transition-all shrink-0 flex items-center gap-1.5 ${
                selectedDay === day
                  ? 'bg-[#FFE600] text-[#111111] border-[#111111] shadow-[2px_2px_0_#111111] translate-x-0.5 translate-y-0.5'
                  : 'bg-[#FFFDF5] text-neutral-600 border-[#111111] hover:bg-neutral-100'
              }`}
            >
              <span>{day}</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white border border-[#111111] font-mono">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Loading & Error States */}
      {isLoading && (
        <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-12 text-center shadow-[4px_4px_0_#111111]">
          <div className="w-10 h-10 bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] flex items-center justify-center font-display font-black text-lg mx-auto animate-spin">
            NG!
          </div>
          <p className="font-display font-bold text-xs uppercase tracking-wider text-[#111111] mt-3">
            Memuat kalender jadwal operasional...
          </p>
        </div>
      )}

      {errorMsg && !isLoading && (
        <div className="bg-[#FFF1F2] border-[2.5px] border-[#FF5C8A] rounded-[8px] p-4 text-[#BA1A1A] text-xs font-bold flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="secondary" size="sm" onClick={fetchData} leftIcon={<RotateCcw size={14} />}>
            Coba Lagi
          </Button>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: JADWAL SHIFT MINGGUAN                                   */}
      {/* ============================================================== */}
      {activeTab === 'shift' && !isLoading && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#FFFDF5] p-3.5 rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111]">
            <div>
              <h3 className="font-display font-black text-sm uppercase text-[#111111] flex items-center gap-1.5">
                <Clock size={16} className="text-[#2563EB]" />
                <span>Shift Kerja Hari {selectedDay} ({currentDayJadwal.length} Petugas)</span>
              </h3>
              <p className="text-xs text-neutral-600">
                Rotasi penugasan staff kasir dan barista yang bertugas
              </p>
            </div>

            {isOwnerOrAdmin && (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsShiftModalOpen(true)}
                  className="text-xs font-bold"
                >
                  + Master Jam Shift
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setJadwalHari(selectedDay);
                    setIsJadwalModalOpen(true);
                  }}
                  leftIcon={<Plus size={16} />}
                  className="font-black text-xs bg-[#FFE600]"
                >
                  + Jadwalkan Petugas
                </Button>
              </div>
            )}
          </div>

          {currentDayJadwal.length === 0 ? (
            <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-10 text-center shadow-[4px_4px_0_#111111] space-y-3">
              <div className="w-12 h-12 bg-[#FFFDF5] rounded-full border-[1.5px] border-[#111111] flex items-center justify-center text-neutral-400 mx-auto">
                <Users size={24} />
              </div>
              <p className="text-xs text-neutral-600">
                Belum ada staff yang dijadwalkan bertugas pada hari <b>{selectedDay}</b>.
              </p>
              {isOwnerOrAdmin && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setJadwalHari(selectedDay);
                    setIsJadwalModalOpen(true);
                  }}
                  leftIcon={<Plus size={14} />}
                  className="font-black text-xs bg-[#FFE600]"
                >
                  Jadwalkan Petugas Sekarang
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentDayJadwal.map((item) => {
                const shiftDef = shifts.find((s) => s.id === item.shift_id);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-4 shadow-[4px_4px_0_#111111] flex flex-col justify-between space-y-3 transition-transform hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full border border-[#111111] bg-[#FFE600] font-display font-black text-[10px] uppercase tracking-wider text-[#111111]">
                          {item.shift_nama || shiftDef?.nama || 'Shift'}
                        </span>
                        {isOwnerOrAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteJadwal(item.id)}
                            title="Hapus jadwal"
                            className="text-neutral-400 hover:text-[#FF5C8A] p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[6px] bg-[#2563EB] text-white border-[1.5px] border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center font-display font-black text-base">
                          {item.user_name.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-display font-black text-sm text-[#111111]">
                            {item.user_name}
                          </h4>
                          <span className="text-[11px] font-mono text-neutral-500 flex items-center gap-1 mt-0.5">
                            <Clock size={12} />
                            {shiftDef ? `${shiftDef.jam_mulai} - ${shiftDef.jam_selesai}` : '08:00 - 16:00'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                      <span>Hari {item.hari}</span>
                      <span className="text-[#16A34A] font-bold">Terjadwal</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: TUGAS MASAK & PREP DAPUR / BAR                          */}
      {/* ============================================================== */}
      {activeTab === 'masak' && !isLoading && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#FFFDF5] p-3.5 rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111]">
            <div>
              <h3 className="font-display font-black text-sm uppercase text-[#111111] flex items-center gap-1.5">
                <ChefHat size={16} className="text-[#A3E635]" />
                <span>Tugas Masak Hari {selectedDay} ({currentDayTugas.length} Tugas)</span>
              </h3>
              <p className="text-xs text-neutral-600">
                Instruksi batching espresso, seduh cold brew, sirup, pastry, dan marinasi
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setTugasHari(selectedDay);
                setIsTugasModalOpen(true);
              }}
              leftIcon={<Plus size={16} />}
              className="font-black text-xs bg-[#2563EB] text-white"
            >
              + Catat Tugas Masak
            </Button>
          </div>

          {currentDayTugas.length === 0 ? (
            <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-10 text-center shadow-[4px_4px_0_#111111] space-y-3">
              <div className="w-12 h-12 bg-[#FFFDF5] rounded-full border-[1.5px] border-[#111111] flex items-center justify-center text-neutral-400 mx-auto">
                <Coffee size={24} />
              </div>
              <p className="text-xs text-neutral-600">
                Belum ada instruksi tugas masak yang dicatat untuk hari <b>{selectedDay}</b>.
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setTugasHari(selectedDay);
                  setIsTugasModalOpen(true);
                }}
                leftIcon={<Plus size={14} />}
                className="font-black text-xs bg-[#FFE600]"
              >
                Tambah Tugas Masak Hari Ini
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentDayTugas.map((tugas) => (
                <div
                  key={tugas.id}
                  className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-4 shadow-[4px_4px_0_#111111] flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full border border-[#111111] bg-[#A3E635] font-display font-black text-[10px] uppercase text-[#111111]">
                          Target {tugas.waktu_target || 'Pagi'}
                        </span>
                        <span className="text-xs font-mono font-bold text-neutral-600">
                          PIC: {tugas.user_name || 'Staff'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteTugas(tugas.id)}
                        title="Hapus tugas masak"
                        className="text-neutral-400 hover:text-[#FF5C8A] p-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="mt-3 bg-[#FFFDF5] p-3 rounded-[6px] border border-[#111111]">
                      <p className="font-medium text-xs text-[#111111] leading-relaxed">
                        {tugas.catatan}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                    <span>Hari {tugas.hari}</span>
                    <span className="text-[#2563EB] font-bold">Harus Selesai Tepat Waktu</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: JADWALKAN SHIFT */}
      <Modal
        isOpen={isJadwalModalOpen}
        onClose={() => setIsJadwalModalOpen(false)}
        title="Jadwalkan Shift Staff"
      >
        <form onSubmit={handleSaveJadwal} className="space-y-4">
          <div>
            <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
              Hari Bertugas
            </label>
            <select
              value={jadwalHari}
              onChange={(e) => setJadwalHari(e.target.value)}
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-display font-bold uppercase text-[#111111]">
                Pilihan Shift
              </label>
              {isOwnerOrAdmin && (
                <button
                  type="button"
                  onClick={() => setIsShiftModalOpen(true)}
                  className="text-[10px] font-black uppercase text-[#2563EB] hover:underline cursor-pointer flex items-center gap-0.5"
                >
                  <Plus size={12} />
                  <span>Master Jam Shift</span>
                </button>
              )}
            </div>
            <select
              value={jadwalShiftId}
              onChange={(e) => setJadwalShiftId(e.target.value)}
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            >
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} ({s.jam_mulai} - {s.jam_selesai})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
              Petugas Staff
            </label>
            <select
              value={jadwalUserId}
              onChange={(e) => setJadwalUserId(e.target.value)}
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            >
              {staffList.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.role.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsJadwalModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmittingJadwal}
              className="font-black bg-[#FFE600]"
            >
              {isSubmittingJadwal ? 'Menyimpan...' : 'Simpan Jadwal Shift'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: TAMBAH TUGAS MASAK */}
      <Modal
        isOpen={isTugasModalOpen}
        onClose={() => setIsTugasModalOpen(false)}
        title="Catat Tugas Masak / Prep Dapur"
      >
        <form onSubmit={handleSaveTugas} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
                Hari
              </label>
              <select
                value={tugasHari}
                onChange={(e) => setTugasHari(e.target.value)}
                className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
                Jam Target Selesai
              </label>
              <input
                type="time"
                value={tugasWaktu}
                onChange={(e) => setTugasWaktu(e.target.value)}
                className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-mono font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
              Penanggung Jawab (PIC)
            </label>
            <select
              value={tugasUserId}
              onChange={(e) => setTugasUserId(e.target.value)}
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            >
              {staffList.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.role.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
              Catatan Tugas / Resep Batch
            </label>
            <textarea
              rows={3}
              placeholder="Contoh: Seduh Cold Brew 10L, Rebus Sirup Gula Aren 5 Botol, Siapkan 25 pcs Croissant..."
              value={tugasCatatan}
              onChange={(e) => setTugasCatatan(e.target.value)}
              required
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsTugasModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmittingTugas}
              className="font-black bg-[#FFE600]"
            >
              {isSubmittingTugas ? 'Menyimpan...' : 'Simpan Tugas'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: MASTER JAM SHIFT */}
      <Modal
        isOpen={isShiftModalOpen}
        onClose={() => setIsShiftModalOpen(false)}
        title="Master Jam Kerja Shift"
      >
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-display font-black uppercase tracking-wider text-[#111111] mb-2 flex items-center justify-between">
              <span>Daftar Shift Aktif ({shifts.length})</span>
            </h4>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
              {shifts.map((s) => (
                <div
                  key={s.id}
                  className="bg-[#FFFDF5] p-2.5 rounded-[6px] border-[1.5px] border-[#111111] shadow-[1.5px_1.5px_0_#111111] flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-display font-bold text-xs text-[#111111]">{s.nama}</p>
                    <p className="text-[11px] font-mono font-bold text-[#2563EB]">
                      {s.jam_mulai} - {s.jam_selesai}
                    </p>
                  </div>
                  {shifts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteShift(s.id, s.nama)}
                      className="p-1.5 text-neutral-400 hover:text-[#BA1A1A] hover:bg-red-50 rounded cursor-pointer transition-colors"
                      title="Hapus master shift"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="border-t-[2px] border-neutral-200 pt-3">
            <h4 className="text-xs font-display font-black uppercase tracking-wider text-[#111111] mb-2">
              + Tambah Master Shift Baru
            </h4>
            <form onSubmit={handleSaveShiftDef} className="space-y-3">
              <Input
                label="Nama Shift"
                placeholder="Contoh: Shift Pagi (Opening), Shift Sore (Closing)"
                value={shiftNama}
                onChange={(e) => setShiftNama(e.target.value)}
                required
                autoFocus
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
                    Jam Mulai
                  </label>
                  <input
                    type="time"
                    value={shiftMulai}
                    onChange={(e) => setShiftMulai(e.target.value)}
                    required
                    className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
                    Jam Selesai
                  </label>
                  <input
                    type="time"
                    value={shiftSelesai}
                    onChange={(e) => setShiftSelesai(e.target.value)}
                    required
                    className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsShiftModalOpen(false)}
                >
                  Tutup
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="font-black bg-[#FFE600]"
                >
                  Simpan Shift Baru
                </Button>
              </div>
            </form>
          </div>
        </div>
      </Modal>
    </div>
  );
};
