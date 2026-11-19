/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN POS - Phase 4: Checklist Operasional Harian (Opening & Closing)
 * Built with Neo-Brutalist Kinetic POS design system.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  Square,
  Check,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Calendar,
  Clock,
  UserCheck,
  AlertCircle,
  Coffee,
  Moon,
  Sun,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import {
  ChecklistKategori,
  ChecklistTugas,
  ChecklistLog,
  ApiResponse,
} from '../types';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Chip } from '../components/common/Chip';
import { CategoryScroll } from '../components/common/CategoryScroll';

const jakartaDateKey = (value = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value);
  const part = (type: string) => parts.find((item) => item.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

export const ChecklistOperasional: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [categories, setCategories] = useState<ChecklistKategori[]>([]);
  const [tasks, setTasks] = useState<ChecklistTugas[]>([]);
  const [logs, setLogs] = useState<ChecklistLog[]>([]);
  const [activeCatId, setActiveCatId] = useState<string>('all');
  const [tanggal, setTanggal] = useState<string>(() => jakartaDateKey());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [newTaskJudul, setNewTaskJudul] = useState('');
  const [newTaskCatId, setNewTaskCatId] = useState('');
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);

  // Category Modal
  const [isAddCatModalOpen, setIsAddCatModalOpen] = useState(false);
  const [newCatNama, setNewCatNama] = useState('');
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);

  const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin';
  const isToday = tanggal === jakartaDateKey();

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3000);
  };

  const fetchChecklist = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res: ApiResponse<{
        categories: ChecklistKategori[];
        tasks: ChecklistTugas[];
        logs: ChecklistLog[];
        tanggal: string;
      }> = await apiRequest('get_checklist_data', { tanggal });

      if (res.ok && res.data) {
        setCategories(res.data.categories);
        setTasks(res.data.tasks);
        setLogs(res.data.logs);
        if (res.data.categories.length > 0 && !newTaskCatId) {
          setNewTaskCatId(res.data.categories[0].id);
        }
      } else {
        setErrorMsg(res.error || 'Gagal memuat checklist operasional.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChecklist();
  }, [tanggal]);

  // Toggle task completion
  const handleToggleTask = async (taskId: string) => {
    if (!isToday) return;
    try {
      const res: ApiResponse<{ log: ChecklistLog }> = await apiRequest(
        'toggle_checklist_task',
        { tugas_id: taskId, tanggal }
      );

      if (res.ok && res.data) {
        const updatedLog = res.data.log;
        setLogs((prev) => {
          const idx = prev.findIndex((l) => l.tugas_id === taskId && l.tanggal === tanggal);
          if (idx >= 0) {
            return prev.map((l, i) => (i === idx ? updatedLog : l));
          } else {
            return [...prev, updatedLog];
          }
        });

        if (updatedLog.selesai) {
          showToast('Tugas ditandai selesai! ✓');
        }
      } else {
        alert(res.error || 'Gagal mengubah status tugas.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal mengubah status tugas.');
    }
  };

  // Add new task definition
  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskJudul.trim() || !newTaskCatId) {
      alert('Pilih kategori dan isi judul butir checklist.');
      return;
    }

    setIsSubmittingTask(true);
    try {
      const payload: Partial<ChecklistTugas> = {
        judul: newTaskJudul.trim(),
        kategori_id: newTaskCatId,
      };

      const res = await apiRequest('save_checklist_task', { task: payload });
      if (res.ok) {
        setIsAddTaskModalOpen(false);
        setNewTaskJudul('');
        showToast('Butir tugas checklist baru ditambahkan!');
        fetchChecklist();
      } else {
        alert(res.error || 'Gagal menambahkan tugas.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menambahkan tugas.');
    } finally {
      setIsSubmittingTask(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatNama.trim()) {
      alert('Nama kategori checklist wajib diisi.');
      return;
    }

    setIsSubmittingCat(true);
    try {
      const res: ApiResponse<{ category: ChecklistKategori }> = await apiRequest(
        'save_checklist_kategori',
        { nama: newCatNama.trim() }
      );

      if (res.ok && res.data) {
        showToast('Kategori checklist berhasil dibuat!');
        setNewCatNama('');
        setIsAddCatModalOpen(false);
        await fetchChecklist();
        if (res.data.category?.id) {
          setActiveCatId(res.data.category.id);
          setNewTaskCatId(res.data.category.id);
        }
      } else {
        alert(res.error || 'Gagal menyimpan kategori checklist.');
      }
    } catch (err: any) {
      alert(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsSubmittingCat(false);
    }
  };

  const handleDeleteCategory = async (id: string, nama: string) => {
    if (!confirm(`Hapus kategori "${nama}"? Kategori yang masih memiliki tugas tidak dapat dihapus.`)) return;
    const res = await apiRequest('delete_checklist_kategori', { id });
    if (!res.ok) return alert(res.error || 'Gagal menghapus kategori.');
    if (activeCatId === id) setActiveCatId('all');
    fetchChecklist();
  };

  // Delete task definition
  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Hapus butir tugas checklist ini?')) return;
    try {
      const res = await apiRequest('delete_checklist_task', { id: taskId });
      if (res.ok) {
        showToast('Tugas checklist dihapus.');
        fetchChecklist();
      } else {
        alert(res.error || 'Gagal menghapus tugas.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus tugas.');
    }
  };

  // Reset checklist for today
  const handleResetToday = async () => {
    if (!isToday || !confirm('Reset semua centang checklist hari ini?')) return;
    try {
      const res = await apiRequest('reset_checklist_today', { tanggal });
      if (res.ok) {
        showToast('Checklist tanggal ini telah direset.');
        fetchChecklist();
      } else {
        alert(res.error || 'Gagal mereset checklist.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal mereset checklist.');
    }
  };

  // Progress stats
  const totalTasks = tasks.length;
  const completedCount = useMemo(() => {
    return tasks.filter((t) => {
      const log = logs.find((l) => l.tugas_id === t.id && l.tanggal === tanggal);
      return log && log.selesai;
    }).length;
  }, [tasks, logs, tanggal]);

  const percentage = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  // Filter tasks by category
  const filteredTasks = useMemo(() => {
    if (activeCatId === 'all') return tasks;
    return tasks.filter((t) => t.kategori_id === activeCatId);
  }, [tasks, activeCatId]);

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
      <div className="page-sticky-header bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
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
                Standar Operasional Kafe
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                Audit Petugas
              </span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#111111] mt-1">
              Checklist Operasional
            </h1>
            <p className="text-xs text-neutral-600 mt-0.5">
              Daftar periksa harian pembukaan kafe, sanitasi bar, dan penutupan resto.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {isOwnerOrAdmin && (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setIsAddCatModalOpen(true)}
                leftIcon={<Plus size={16} />}
                className="font-bold text-xs w-full sm:w-auto"
              >
                + Kategori Checklist
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => setIsAddTaskModalOpen(true)}
                leftIcon={<Plus size={16} />}
                className="font-black text-xs bg-[#FFE600] w-full sm:w-auto"
              >
                + Butir Checklist
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Progress & Date Bar Card */}
      <div className="bg-white rounded-[10px] border-[3px] border-[#111111] p-4 sm:p-5 shadow-[4px_4px_0_#111111] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-black text-base uppercase text-[#111111]">
                Progres Operasional Kafe:
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border border-[#111111] font-display font-black text-xs ${
                  percentage === 100
                    ? 'bg-[#A3E635] text-[#111111]'
                    : 'bg-[#FFE600] text-[#111111]'
                }`}
              >
                {percentage}% SELESAI
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-0.5">
              {completedCount} dari {totalTasks} butir tugas telah ditandai oleh staff on-duty
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {!isToday && <span className="rounded-full border border-[#111111] bg-[#E5E7EB] px-2 py-1 text-[10px] font-black uppercase">Mode Lihat</span>}
            <input
              type="date"
              value={tanggal}
              max={jakartaDateKey()}
              onChange={(e) => setTanggal(e.target.value)}
              className="bg-[#FFFDF5] border-[2px] border-[#111111] rounded-[6px] px-3 py-1.5 text-xs font-mono font-bold text-[#111111] shadow-[2px_2px_0_#111111]"
            />
            {isOwnerOrAdmin && isToday && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetToday}
                title="Reset centang hari ini"
                leftIcon={<RotateCcw size={14} />}
                className="text-xs font-bold"
              >
                Reset Hari Ini
              </Button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#FFFDF5] h-5 rounded-full border-[2px] border-[#111111] overflow-hidden p-0.5 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1)]">
          <div
            style={{ width: `${percentage}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              percentage === 100 ? 'bg-[#A3E635]' : 'bg-[#FFE600]'
            }`}
          />
        </div>
      </div>

      {/* Category Filter Chips with PC Arrow Buttons & Drag/Wheel Scroll */}
      <CategoryScroll>
        <Chip
          label="Semua Tugas"
          active={activeCatId === 'all'}
          onClick={() => setActiveCatId('all')}
          color="cobalt"
        />
        {categories.map((c) => {
          const catTasks = tasks.filter((t) => t.kategori_id === c.id);
          const catCompleted = catTasks.filter((t) => {
            const l = logs.find((log) => log.tugas_id === t.id && log.tanggal === tanggal);
            return l && l.selesai;
          }).length;

          return (
            <Chip
              key={c.id}
              label={`${c.nama} (${catCompleted}/${catTasks.length})`}
              active={activeCatId === c.id}
              onClick={() => setActiveCatId(c.id)}
              color="yellow"
            />
          );
        })}

        {isOwnerOrAdmin && (
          <button
            type="button"
            onClick={() => setIsAddCatModalOpen(true)}
            className="h-9 px-3 rounded-full border-[1.5px] border-dashed border-[#111111] bg-white text-xs font-bold font-display uppercase tracking-wider text-[#111111] hover:bg-[#FFE600] whitespace-nowrap cursor-pointer transition-colors shrink-0"
          >
            + Kategori
          </button>
        )}
      </CategoryScroll>

      {/* Checklist Task Cards */}
      {isLoading ? (
        <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-12 text-center shadow-[4px_4px_0_#111111]">
          <div className="w-10 h-10 bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] flex items-center justify-center font-display font-black text-lg mx-auto animate-spin">
            NG!
          </div>
          <p className="font-display font-bold text-xs uppercase tracking-wider text-[#111111] mt-3">
            Memuat daftar periksa operasional...
          </p>
        </div>
      ) : errorMsg ? (
        <div className="bg-[#FFF1F2] border-[2.5px] border-[#FF5C8A] rounded-[8px] p-4 text-[#BA1A1A] text-xs font-bold">
          {errorMsg}
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-10 text-center shadow-[4px_4px_0_#111111] text-xs text-neutral-500">
          Tidak ada tugas dalam kategori ini.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const cat = categories.find((c) => c.id === task.kategori_id);
            const log = logs.find((l) => l.tugas_id === task.id && l.tanggal === tanggal);
            const isCompleted = !!(log && log.selesai);

            return (
              <div
                key={task.id}
                className={`p-3.5 sm:p-4 rounded-[10px] border-[2.5px] border-[#111111] transition-all flex items-start justify-between gap-3 ${
                  isCompleted
                    ? 'bg-[#FFFDF5] shadow-[2px_2px_0_#111111]'
                    : 'bg-white shadow-[4px_4px_0_#111111] hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-start gap-3 flex-1">
                  {/* Big Kinetic Checkbox Button */}
                  <button
                    type="button"
                    disabled={!isToday}
                    onClick={() => handleToggleTask(task.id)}
                    aria-label={isToday ? `Tandai ${task.judul}` : 'Checklist tanggal lampau hanya dapat dilihat'}
                    className={`w-7 h-7 rounded-[6px] border-[2px] border-[#111111] flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                      !isToday ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                    } ${isCompleted
                      ? 'bg-[#A3E635] text-[#111111] shadow-[1.5px_1.5px_0_#111111] scale-105'
                      : 'bg-white text-transparent hover:bg-neutral-100 shadow-[2px_2px_0_#111111]'
                    }`}
                  >
                    <Check size={18} strokeWidth={3} className={isCompleted ? 'block' : 'hidden'} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-display font-black uppercase px-2 py-0.5 rounded-full border border-[#111111] bg-white text-neutral-700">
                        {cat?.nama || 'Operasional'}
                      </span>
                    </div>

                    <h4
                      className={`font-display font-black text-sm mt-1 leading-snug transition-all ${
                        isCompleted
                          ? 'line-through text-neutral-400'
                          : 'text-[#111111]'
                      }`}
                    >
                      {task.judul}
                    </h4>

                    {/* Audit Stamp */}
                    {isCompleted && log && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-mono text-[#16A34A] font-bold">
                        <UserCheck size={14} />
                        <span>
                          Dikerjakan oleh {log.petugas_nama} (jam {log.waktu_selesai})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {isOwnerOrAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id)}
                    title="Hapus butir checklist"
                    className="text-neutral-400 hover:text-[#FF5C8A] p-1.5 rounded hover:bg-neutral-100 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL: TAMBAH BUTIR CHECKLIST */}
      <Modal
        isOpen={isAddTaskModalOpen}
        onClose={() => setIsAddTaskModalOpen(false)}
        title="Tambah Butir Checklist Baru"
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-display font-bold uppercase text-[#111111]">
                Kategori Operasional
              </label>
              <button
                type="button"
                onClick={() => setIsAddCatModalOpen(true)}
                className="text-[10px] font-black uppercase text-[#2563EB] hover:underline cursor-pointer flex items-center gap-0.5"
              >
                <Plus size={12} />
                <span>Kategori Baru</span>
              </button>
            </div>
            <select
              value={newTaskCatId}
              onChange={(e) => setNewTaskCatId(e.target.value)}
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nama}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Judul Tugas Operasional"
            placeholder="Contoh: Bersihkan filter air RO & kuras ice maker"
            value={newTaskJudul}
            onChange={(e) => setNewTaskJudul(e.target.value)}
            required
            autoFocus
            hint="Tuliskan instruksi yang singkat, jelas, dan mudah dicek staff."
          />

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddTaskModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmittingTask}
              className="font-black bg-[#FFE600]"
            >
              {isSubmittingTask ? 'Menyimpan...' : 'Simpan Butir Checklist'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: TAMBAH KATEGORI CHECKLIST */}
      <Modal
        isOpen={isAddCatModalOpen}
        onClose={() => setIsAddCatModalOpen(false)}
        title="Tambah Kategori Checklist"
        maxWidth="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div className="space-y-1 max-h-32 overflow-y-auto">{categories.map(category => <div key={category.id} className="flex items-center justify-between border border-[#111111] rounded-[5px] bg-[#FFFDF5] px-2 py-1.5"><span className="text-xs font-bold">{category.nama}</span><button type="button" onClick={() => handleDeleteCategory(category.id, category.nama)} className="w-7 h-7 border border-[#111111] rounded bg-[#FFF1F2] text-[#BA1A1A] hover:bg-[#FF5C8A] hover:text-[#111111]"><Trash2 size={13} className="mx-auto" /></button></div>)}</div>
          <Input
            label="Nama Kategori Checklist"
            placeholder="Contoh: Barista Opening, Dapur & Sanitasi, Closing Kasir"
            value={newCatNama}
            onChange={(e) => setNewCatNama(e.target.value)}
            required
            autoFocus
          />

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsAddCatModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmittingCat}
              className="font-black bg-[#FFE600]"
            >
              {isSubmittingCat ? 'Menyimpan...' : 'Simpan Kategori'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
