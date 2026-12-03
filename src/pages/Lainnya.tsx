import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bot, Calendar, CheckSquare, LogOut, QrCode, Settings, Users, UtensilsCrossed, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';

export const Lainnya: React.FC = () => {
  const { user, tenant, logout, canManageSettings } = useAuth();
  const navigate = useNavigate();

  const features = [
    { path: '/menu', title: 'Kelola Daftar Menu', description: 'Tambah menu, ubah harga, foto atau emoji, dan status aktif.', icon: UtensilsCrossed, color: 'yellow' },
    { path: '/settings', title: 'Pengaturan Usaha & Struk', description: 'Atur profil usaha, pajak, struk, printer Bluetooth, dan PIN supervisor.', icon: Settings, color: 'purple', restricted: true },
    { path: '/qr-meja', title: 'Cetak & Generator QR Meja', description: 'Buat kartu QR meja untuk pesanan mandiri pelanggan.', icon: QrCode, color: 'blue' },
    { path: '/staff', title: 'Kelola Staff & Hak Akses', description: 'Kelola daftar petugas, status aktif, dan peran tim.', icon: Users, color: 'green' },
    { path: '/jadwal', title: 'Jadwal Shift & Tugas Masak', description: 'Susun jadwal shift dan pembagian tugas masak tim.', icon: Calendar, color: 'green' },
    { path: '/checklist', title: 'Checklist Operasional Harian', description: 'Pantau daftar tugas buka dan tutup resto setiap hari.', icon: CheckSquare, color: 'blue' },
    { path: '/chatbot', title: 'AI Chatbot Assistant', description: 'Tanyakan stok bahan, omzet kasir, dan menu terlaris.', icon: Bot, color: 'yellow', restricted: true },
    { path: '/promethee', title: 'Menu Unggulan', description: 'Menentukan menu terunggul menggunakan metode PROMETHEE II.', icon: Award, color: 'purple', restricted: true },
  ];

  return (
    <div className="directory-page">
      <h1 className="directory-title">Lainnya</h1>
      <div className="directory-profile">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 shrink-0 rounded-[10px] bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center justify-center font-display font-black text-lg">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-black text-sm sm:text-base text-[#121212]">{user?.name}</h2>
              <span className="font-display text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-[#121212] bg-[#A3E635]">{user?.role}</span>
            </div>
            <p className="text-xs text-neutral-500">{user?.email}</p>
            <p className="text-[11px] font-mono-code font-bold text-[#2563EB]">Outlet: {tenant?.name} ({tenant?.code})</p>
          </div>
        </div>
      </div>

      <div className="directory-panel">
        <div className="directory-links">
          {features.filter(feature => !feature.restricted || canManageSettings).map(({ path, title, description, icon: Icon, color }) => (
            <button key={path} type="button" onClick={() => navigate(path)} className="feature-card">
              <span className={`feature-card-icon feature-card-icon--${color}`}><Icon size={21} strokeWidth={2} aria-hidden="true" /></span>
              <span className="feature-card-content">
                <span className="feature-card-title">{title}</span>
                <span className="feature-card-description">{description}</span>
                <span className="feature-card-action">Buka menu <ArrowRight size={16} aria-hidden="true" /></span>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="directory-logout">
        <Button type="button" variant="secondary" size="md" fullWidth onClick={logout} leftIcon={<LogOut size={16} />}>
          Keluar Dari Sesi Ini
        </Button>
      </div>
    </div>
  );
};
