/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN POS - Phase 4: Kelola Staff & Hak Akses (Staff Management)
 * Built with Neo-Brutalist Kinetic POS design system.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Shield,
  ShieldAlert,
  Lock,
  Search,
  Check,
  X,
  Trash2,
  Edit2,
  Power,
  Crown,
  UserCheck,
  UserX,
  RotateCcw,
  Sparkles,
  KeyRound,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { User, UserRole, ApiResponse } from '../types';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { Input } from '../components/common/Input';
import { Chip } from '../components/common/Chip';

export const StaffManagement: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [staffList, setStaffList] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'owner' | 'admin' | 'staff'>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [deleteConfirmStaff, setDeleteConfirmStaff] = useState<User | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<UserRole>('staff');
  const [formPassword, setFormPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOwner = currentUser?.role === 'owner';
  const isAdminOrOwner = currentUser?.role === 'owner' || currentUser?.role === 'admin';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3000);
  };

  const fetchStaff = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res: ApiResponse<{ users: User[] }> = await apiRequest('get_staff_list');
      if (res.ok && res.data) {
        setStaffList(res.data.users);
      } else {
        setErrorMsg(res.error || 'Gagal memuat daftar staff.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAdminOrOwner) {
      fetchStaff();
    }
  }, [isAdminOrOwner]);

  const handleOpenAddModal = () => {
    setEditingStaff(null);
    setFormName('');
    setFormEmail('');
    setFormRole('staff');
    setFormPassword('');
    setShowPassword(false);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (staff: User) => {
    setEditingStaff(staff);
    setFormName(staff.name);
    setFormEmail(staff.email);
    setFormRole(staff.role);
    setFormPassword('');
    setShowPassword(false);
    setIsFormModalOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.trim()) {
      alert('Nama dan email staff wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Partial<User> = {
        id: editingStaff?.id,
        name: formName.trim(),
        email: formEmail.trim().toLowerCase(),
        role: formRole,
        password: formPassword.trim() || undefined,
      };

      const res = await apiRequest('save_staff', { staff: payload });
      if (res.ok) {
        setIsFormModalOpen(false);
        showToast(editingStaff ? 'Data staff diperbarui!' : 'Staff baru berhasil ditambahkan!');
        fetchStaff();
      } else {
        alert(res.error || 'Gagal menyimpan data staff.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menyimpan data staff.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (staff: User) => {
    if (staff.role === 'owner') {
      alert('Akun Owner tidak dapat dinonaktifkan.');
      return;
    }
    if (staff.id === currentUser?.id) {
      alert('Anda tidak dapat menonaktifkan akun sendiri.');
      return;
    }

    try {
      const res = await apiRequest('toggle_staff_status', { id: staff.id });
      if (res.ok) {
        showToast(`Status ${staff.name} berhasil diubah.`);
        fetchStaff();
      } else {
        alert(res.error || 'Gagal mengubah status staff.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal mengubah status staff.');
    }
  };

  const handleDeleteStaff = async () => {
    if (!deleteConfirmStaff) return;
    try {
      const res = await apiRequest('delete_staff', { id: deleteConfirmStaff.id });
      if (res.ok) {
        setDeleteConfirmStaff(null);
        showToast(`Staff ${deleteConfirmStaff.name} telah dihapus.`);
        fetchStaff();
      } else {
        alert(res.error || 'Gagal menghapus staff.');
      }
    } catch (err: any) {
      alert(err.message || 'Gagal menghapus staff.');
    }
  };

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'all' || s.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [staffList, searchQuery, roleFilter]);

  // Role restriction screen for Staff
  if (!isAdminOrOwner) {
    return (
      <div className="flex-1 max-w-lg mx-auto w-full p-4 sm:p-6 flex flex-col justify-center items-center text-center">
        <div className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[6px_6px_0_#111111] p-6 sm:p-8 w-full space-y-4">
          <div className="w-16 h-16 rounded-[8px] bg-[#FF5C8A] border-[2.5px] border-[#111111] shadow-[3px_3px_0_#111111] flex items-center justify-center text-white mx-auto">
            <Lock size={32} />
          </div>
          <h2 className="font-display font-black text-xl uppercase tracking-tight text-[#111111]">
            Akses Dibatasi: Khusus Owner & Admin
          </h2>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Halaman Kelola Staff & Hak Akses hanya dapat dibuka oleh Owner dan Admin outlet. Akun dengan peran <span className="font-bold uppercase text-[#111111]">Staff</span> tidak diizinkan mengubah anggota tim atau hak akses.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/lainnya')}
            leftIcon={<ArrowLeft size={16} />}
          >
            Kembali ke Lainnya
          </Button>
        </div>
      </div>
    );
  }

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
                Manajemen Tim
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                Total {staffList.length} Petugas
              </span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#111111] mt-1">
              Kelola Staff & Akses
            </h1>
            <p className="text-xs text-neutral-600 mt-0.5">
              Daftarkan kasir, barista, dan supervisor untuk operasional outlet kafe.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={handleOpenAddModal}
          leftIcon={<UserPlus size={18} />}
          className="font-black text-xs bg-[#FFE600] w-full sm:w-auto"
        >
          + Tambah Staff Baru
        </Button>
      </div>

      {/* Stats Quick Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-3 rounded-[8px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]">
          <span className="text-[10px] font-display font-bold uppercase text-neutral-500">
            Total Pengguna
          </span>
          <p className="font-display font-black text-xl tabular-nums text-[#111111]">
            {staffList.length}
          </p>
        </div>
        <div className="bg-[#FFFDF5] p-3 rounded-[8px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]">
          <span className="text-[10px] font-display font-bold uppercase text-neutral-500">
            Owner & Admin
          </span>
          <p className="font-display font-black text-xl tabular-nums text-[#2563EB]">
            {staffList.filter((s) => s.role === 'owner' || s.role === 'admin').length}
          </p>
        </div>
        <div className="bg-[#FFFDF5] p-3 rounded-[8px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]">
          <span className="text-[10px] font-display font-bold uppercase text-neutral-500">
            Staff / Kasir
          </span>
          <p className="font-display font-black text-xl tabular-nums text-[#111111]">
            {staffList.filter((s) => s.role === 'staff').length}
          </p>
        </div>
        <div className="bg-[#A3E635]/20 p-3 rounded-[8px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111]">
          <span className="text-[10px] font-display font-bold uppercase text-neutral-500">
            Status Aktif
          </span>
          <p className="font-display font-black text-xl tabular-nums text-[#111111]">
            {staffList.filter((s) => s.is_active).length}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-3.5 shadow-[3px_3px_0_#111111] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Cari nama atau email staff..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#FFFDF5] border-[2px] border-[#111111] rounded-[6px] pl-9 pr-3 py-2 text-xs font-bold text-[#111111] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Chip
            label="Semua"
            active={roleFilter === 'all'}
            onClick={() => setRoleFilter('all')}
            color="cobalt"
          />
          <Chip
            label="Owner"
            active={roleFilter === 'owner'}
            onClick={() => setRoleFilter('owner')}
            color="yellow"
          />
          <Chip
            label="Admin"
            active={roleFilter === 'admin'}
            onClick={() => setRoleFilter('admin')}
            color="cobalt"
          />
          <Chip
            label="Staff"
            active={roleFilter === 'staff'}
            onClick={() => setRoleFilter('staff')}
            color="yellow"
          />
        </div>
      </div>

      {/* Staff List Table & Cards */}
      {isLoading ? (
        <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-12 text-center shadow-[4px_4px_0_#111111]">
          <div className="w-10 h-10 bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] flex items-center justify-center font-display font-black text-lg mx-auto animate-spin">
            NG!
          </div>
          <p className="font-display font-bold text-xs uppercase tracking-wider text-[#111111] mt-3">
            Memuat data tim staff...
          </p>
        </div>
      ) : errorMsg ? (
        <div className="bg-[#FFF1F2] border-[2.5px] border-[#FF5C8A] rounded-[8px] p-4 text-[#BA1A1A] text-xs font-bold">
          {errorMsg}
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="bg-white rounded-[10px] border-[2.5px] border-[#111111] p-10 text-center shadow-[4px_4px_0_#111111] text-xs text-neutral-500">
          Tidak ada staff yang cocok dengan kriteria pencarian.
        </div>
      ) : (
        <div className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-[2.5px] border-[#111111] bg-[#FFFDF5] font-display font-black uppercase text-neutral-700">
                  <th className="py-3 px-4">Nama Petugas</th>
                  <th className="py-3 px-4">Email / Akun</th>
                  <th className="py-3 px-4">Peran (Role)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y-[1.5px] divide-neutral-200">
                {filteredStaff.map((staff) => {
                  const isCurrent = staff.id === currentUser?.id;
                  const canEdit =
                    isOwner || (currentUser?.role === 'admin' && staff.role === 'staff');

                  return (
                    <tr key={staff.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-[6px] border-[1.5px] border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center font-display font-black text-sm shrink-0 ${
                              staff.role === 'owner'
                                ? 'bg-[#FFE600] text-[#111111]'
                                : staff.role === 'admin'
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-[#A3E635] text-[#111111]'
                            }`}
                          >
                            {staff.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-display font-black text-sm text-[#111111] flex items-center gap-1.5">
                              {staff.name}
                              {isCurrent && (
                                <span className="text-[10px] bg-neutral-100 text-neutral-700 px-1.5 py-0.2 rounded border border-neutral-300 font-sans font-normal">
                                  Anda
                                </span>
                              )}
                            </span>
                            <span className="text-[10px] text-neutral-400 font-mono block">
                              Terdaftar:{' '}
                              {new Date(staff.created_at).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-neutral-600">
                        {staff.email}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {staff.role === 'owner' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#111111] bg-[#FFE600] text-[#111111] font-display font-black text-[10px] uppercase shadow-[1.5px_1.5px_0_#111111]">
                            <Crown size={12} />
                            <span>Owner</span>
                          </span>
                        )}
                        {staff.role === 'admin' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#111111] bg-[#2563EB] text-white font-display font-black text-[10px] uppercase shadow-[1.5px_1.5px_0_#111111]">
                            <Shield size={12} />
                            <span>Admin</span>
                          </span>
                        )}
                        {staff.role === 'staff' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#111111] bg-[#A3E635] text-[#111111] font-display font-black text-[10px] uppercase shadow-[1.5px_1.5px_0_#111111]">
                            <Users size={12} />
                            <span>Staff Kasir</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(staff)}
                          disabled={staff.role === 'owner' || isCurrent || !canEdit}
                          title={staff.role === 'owner' ? 'Owner selalu aktif' : 'Klik untuk ganti status'}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-display font-bold transition-transform ${
                            staff.is_active
                              ? 'bg-[#BBF7D0] text-[#111111] border-[#111111]'
                              : 'bg-neutral-100 text-neutral-400 border-neutral-300'
                          } ${canEdit && staff.role !== 'owner' && !isCurrent ? 'hover:scale-105 cursor-pointer' : 'cursor-default'}`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              staff.is_active ? 'bg-[#16A34A]' : 'bg-neutral-400'
                            }`}
                          />
                          <span>{staff.is_active ? 'Aktif' : 'Nonaktif'}</span>
                        </button>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(staff)}
                              title="Edit Staff"
                              className="p-1.5 text-neutral-600 hover:text-[#2563EB] hover:bg-neutral-100 rounded-[4px] border border-transparent hover:border-[#111111] transition-all"
                            >
                              <Edit2 size={15} />
                            </button>
                          )}

                          {isOwner && staff.role !== 'owner' && !isCurrent && (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmStaff(staff)}
                              title="Hapus Staff Permanen"
                              className="p-1.5 text-neutral-400 hover:text-[#FF5C8A] hover:bg-red-50 rounded-[4px] border border-transparent hover:border-[#FF5C8A] transition-all"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH / EDIT STAFF */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={editingStaff ? `Ubah Data: ${editingStaff.name}` : 'Tambah Staff Baru'}
      >
        <form onSubmit={handleSaveStaff} className="space-y-4">
          <Input
            label="Nama Lengkap Staff"
            placeholder="Contoh: Rian Pratama (Barista)"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            required
            autoFocus
          />

          <Input
            label="Email / Username Login"
            placeholder="Contoh: rian.barista@ngasiran.id"
            type="email"
            value={formEmail}
            onChange={(e) => setFormEmail(e.target.value)}
            required
            hint="Email ini digunakan staff saat masuk ke sistem POS kasir."
          />

          <Input
            label={editingStaff ? 'Password Login (Opsional)' : 'Password Login Staff'}
            placeholder={editingStaff ? 'Biarkan kosong jika tidak diubah' : 'Minimal 6 karakter (Default: password123)'}
            type={showPassword ? 'text' : 'password'}
            value={formPassword}
            onChange={(e) => setFormPassword(e.target.value)}
            leftIcon={<KeyRound size={16} />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-neutral-500 hover:text-black focus:outline-none cursor-pointer p-1"
                tabIndex={-1}
                title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
            hint={
              editingStaff
                ? 'Kosongkan jika tidak ingin mengganti password staff ini.'
                : 'Kata sandi awal untuk staff login. Jika dikosongkan, default adalah "password123".'
            }
          />

          <div>
            <label className="block text-xs font-display font-bold uppercase text-[#111111] mb-1">
              Peran Akun (Role)
            </label>
            <select
              value={formRole}
              onChange={(e) => setFormRole(e.target.value as UserRole)}
              disabled={editingStaff?.role === 'owner'}
              className="w-full bg-white border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] rounded-[6px] px-3 py-2 text-xs font-bold text-[#111111] focus:bg-[#FFFDF5] focus:outline-none"
            >
              <option value="staff">Staff (Kasir, Barista, Kitchen)</option>
              {isOwner && <option value="admin">Admin (Supervisor & Operasional)</option>}
              {editingStaff?.role === 'owner' && <option value="owner">Owner (Pemilik Usaha)</option>}
            </select>
          </div>

          {/* Info Card: Perbedaan Password Akun vs PIN Supervisor */}
          <div className="bg-[#FFFDF5] p-3 rounded-[6px] border border-[#111111] text-[11px] text-neutral-600 space-y-1.5">
            <p className="font-bold text-[#111111] uppercase">Catatan Login & Otorisasi PIN:</p>
            <p>
              &bull; <b>Login Kasir</b>: Staff dan Admin masuk menggunakan <b>Email</b> dan <b>Password</b> di atas.
            </p>
            <p>
              &bull; <b>PIN Supervisor (6-Digit)</b>: Bukan PIN akun per orang, melainkan <b>PIN Otorisasi Toko</b> yang digunakan saat kasir ingin melakukan <b>Void</b> atau <b>Refund</b> pesanan. PIN ini dikelola oleh Owner di menu <b>Pengaturan Usaha</b>.
            </p>
            <p className="pt-1 border-t border-neutral-200">
              &bull; <b>Staff</b>: Akses Kasir POS, Pesanan, Stok & Resep, Checklist Harian.
              <br />
              &bull; <b>Admin</b>: Hak akses Staff + Laporan Keuangan, Void/Refund, Pengaturan, Kelola Staff.
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsFormModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="font-black bg-[#FFE600]"
            >
              {isSubmitting ? 'Menyimpan...' : editingStaff ? 'Simpan Perubahan' : 'Tambah Staff'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: KONFIRMASI HAPUS STAFF */}
      <Modal
        isOpen={!!deleteConfirmStaff}
        onClose={() => setDeleteConfirmStaff(null)}
        title="Hapus Staff Permanen?"
      >
        <div className="space-y-4">
          <p className="text-xs text-neutral-600 leading-relaxed">
            Apakah Anda yakin ingin menghapus akun staff <b className="text-[#111111]">{deleteConfirmStaff?.name}</b> ({deleteConfirmStaff?.email})? Riwayat transaksi dan audit yang pernah dikerjakan oleh staff ini akan tetap tersimpan dalam sistem.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteConfirmStaff(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="coral"
              onClick={handleDeleteStaff}
              className="font-black text-xs"
            >
              Hapus Staff
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
