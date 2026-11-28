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
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const Lainnya: React.FC = () => {
  const { user, tenant, logout, canManageSettings } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex-1 w-full p-3 sm:p-4 lg:px-8 lg:py-6 flex flex-col gap-4">
      {/* User Header Profile Card */}
      <div className="bg-white rounded-[12px] border-[2px] border-[#121212] p-4 shadow-[1px_1px_0_#121212] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[10px] bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center justify-center font-display font-black text-lg">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-black text-sm sm:text-base text-[#121212]">
                {user?.name}
              </h2>
              <span className="font-display text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-[#121212] bg-[#A3E635]">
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
      <div className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] overflow-hidden">
        <div className="bg-[#FFEA00] px-4 py-2.5 border-b-[2px] border-[#121212] font-display font-black text-xs uppercase tracking-wider">
          Menu Utama & Pengaturan
        </div>

        <div className="divide-y divide-neutral-200">
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFF8E7] border border-[#121212] flex items-center justify-center text-[#121212]">
                <UtensilsCrossed size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  Kelola Daftar Menu
                </p>
                <p className="text-xs text-neutral-500">
                  Tambah menu, ubah harga, foto/emoji, dan status aktif
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          {canManageSettings && <button
            type="button"
            onClick={() => navigate('/settings')}
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFF8E7] border border-[#121212] flex items-center justify-center text-[#121212]">
                <Settings size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  Pengaturan Usaha & Struk
                </p>
                <p className="text-xs text-neutral-500">
                  Profil kafe, pajak PB1, format struk, printer bluetooth, & PIN supervisor
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>}

          <button
            type="button"
            onClick={() => navigate('/qr-meja')}
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFEA00] border border-[#121212] flex items-center justify-center text-[#121212]">
                <QrCode size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  Cetak & Generator QR Meja
                </p>
                <p className="text-xs text-neutral-500">
                  Kartu QR code meja untuk pesanan mandiri pelanggan
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          {/* Tim & Operasional Modules */}
          <button
            type="button"
            onClick={() => navigate('/staff')}
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#A3E635] border border-[#121212] flex items-center justify-center text-[#121212]">
                <Users size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  Kelola Staff & Hak Akses
                </p>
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
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFEA00] border border-[#121212] flex items-center justify-center text-[#121212]">
                <Calendar size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  Jadwal Shift & Tugas Masak
                </p>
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
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#2563EB] text-white border border-[#121212] flex items-center justify-center">
                <CheckSquare size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  Checklist Operasional Harian
                </p>
                <p className="text-xs text-neutral-500">
                  Daftar buka/tutup resto dengan stempel audit petugas
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>

          {canManageSettings && <button
            type="button"
            onClick={() => navigate('/chatbot')}
            className="w-full p-4 hover:bg-[#FFF8E7] flex items-center justify-between cursor-pointer transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-[5px] bg-[#FFEA00] border border-[#121212] flex items-center justify-center text-[#121212]">
                <Bot size={18} />
              </div>
              <div>
                <p className="font-display font-black text-sm text-[#121212]">
                  AI Chatbot Assistant (Groq)
                </p>
                <p className="text-xs text-neutral-500">
                  Tanya stok bahan, omzet kasir, dan menu terlaris via percakapan & tool calling
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-neutral-400" />
          </button>}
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
