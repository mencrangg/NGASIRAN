/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Lainnya (More Menu) - Hub for Settings, Kelola Menu, Staff, and Phase Roadmap
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Settings,
  UtensilsCrossed,
  QrCode,
  Users,
  Calendar,
  CheckSquare,
  Bot,
  LogOut,
  ChevronRight,
  ShieldAlert,
  Info,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const Lainnya: React.FC = () => {
  const { user, tenant, logout, canManageSettings } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex-1 max-w-4xl mx-auto w-full p-3 sm:p-4 lg:p-6 flex flex-col gap-4">
      {/* User Header Profile Card */}
      <div className="bg-white rounded-[8px] border-[2px] border-[#111111] p-4 shadow-[3px_3px_0_#111111] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[6px] bg-[#FFE600] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center font-display font-black text-lg">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-black text-sm sm:text-base text-[#111111]">
                {user?.name}
              </h2>
              <span className="font-display text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-[#111111] bg-[#A3E635]">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-neutral-500">{user?.email}</p>
            <p className="text-[11px] font-mono-code font-bold text-[#2563EB]">
              Outlet: {tenant?.name} ({tenant?.code})
            </p>
          </div>
        </div>
      </div>

      {/* Main Available Modules (Phase 1) */}
      <div className="bg-white rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] overflow-hidden">
        <div className="bg-[#FFE600] px-4 py-2.5 border-b-[2px] border-[#111111] font-display font-black text-xs uppercase tracking-wider">
          Menu Utama & Pengaturan
        </div>

        <div className="divide-y divide-neutral-200">
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFFDF5] border border-[#111111] flex items-center justify-center text-[#111111]">
                <UtensilsCrossed size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#111111]">
                  Kelola Daftar Menu
                </p>
                <p className="text-xs text-neutral-500">
                  Tambah menu, ubah harga, foto/emoji, dan status aktif
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFFDF5] border border-[#111111] flex items-center justify-center text-[#111111]">
                <Settings size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#111111]">
                  Pengaturan Usaha & Struk
                </p>
                <p className="text-xs text-neutral-500">
                  Profil kafe, pajak PB1, format struk, printer bluetooth, & PIN supervisor
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/qr-meja')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFE600] border border-[#111111] flex items-center justify-center text-[#111111]">
                <QrCode size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-black text-sm text-[#111111]">
                    Cetak & Generator QR Meja
                  </p>
                  <span className="font-display text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#2563EB] text-white">
                    Fase 2
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Kartu QR code meja untuk pesanan mandiri pelanggan
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          {/* Phase 4 Active Modules */}
          <button
            type="button"
            onClick={() => navigate('/staff')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#A3E635] border border-[#111111] flex items-center justify-center text-[#111111]">
                <Users size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-black text-sm text-[#111111]">
                    Kelola Staff & Hak Akses
                  </p>
                  <span className="font-display text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#111111] text-white">
                    Fase 4
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Daftar kasir & supervisor, status aktif, dan peran tim
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/jadwal')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFE600] border border-[#111111] flex items-center justify-center text-[#111111]">
                <Calendar size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-black text-sm text-[#111111]">
                    Jadwal Shift & Tugas Masak
                  </p>
                  <span className="font-display text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#111111] text-white">
                    Fase 4
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Rotasi shift kasir/barista dan instruksi batching dapur
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/checklist')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#2563EB] text-white border border-[#111111] flex items-center justify-center">
                <CheckSquare size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-black text-sm text-[#111111]">
                    Checklist Operasional Harian
                  </p>
                  <span className="font-display text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#111111] text-white">
                    Fase 4
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Daftar buka/tutup resto dengan stempel audit petugas
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/chatbot')}
            className="w-full p-4 hover:bg-[#FFFDF5] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFE600] border border-[#111111] flex items-center justify-center text-[#111111]">
                <Bot size={18} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-black text-sm text-[#111111]">
                    AI Chatbot Assistant (Groq)
                  </p>
                  <span className="font-display text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-[#2563EB] text-white">
                    Fase 5
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Tanya stok bahan, omzet kasir, dan menu terlaris via percakapan & tool calling
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>
        </div>
      </div>

      {/* Production Readiness Status Card */}
      <div className="bg-[#FFFDF5] rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[6px] bg-[#A3E635] border-[1.5px] border-[#111111] flex items-center justify-center text-[#111111]">
            <Sparkles size={20} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-display font-black text-sm text-[#111111] uppercase">
                NGASIRAN POS v1.0 Production Ready
              </h3>
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-[#16A34A] text-white font-mono">
                Lengkap Fase 1 - 5
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-0.5">
              Seluruh modul Kasir POS, Stok Resep, QR Meja, Laporan Keuangan, Operasional Staff, dan AI Bot telah siap digunakan.
            </p>
          </div>
        </div>
      </div>

      {/* Logout Button */}
      <div className="pt-2">
        <Button
          type="button"
          variant="secondary"
          size="md"
          fullWidth
          onClick={logout}
          leftIcon={<LogOut size={16} />}
        >
          Keluar Dari Sesi Ini
        </Button>
      </div>
    </div>
  );
};
