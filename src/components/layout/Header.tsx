/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Header Component
 */

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { User as UserIcon, Shield, Sparkles, LogOut, ChevronDown, Bell, Bluetooth } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useOrderNotification } from '../../context/OrderNotificationContext';
import { bluetoothPrinter } from '../../lib/bluetoothPrinter';

interface HeaderProps {
  businessName?: string;
}

export const Header: React.FC<HeaderProps> = ({ businessName }) => {
  const { user, tenant, isMockMode, switchDemoUser, logout } = useAuth();
  const { hasNotificationPermission, requestPermission, playTestChime } = useOrderNotification();
  const [showRoleMenu, setShowRoleMenu] = useState<boolean>(false);
  const [isConnectingPrinter, setIsConnectingPrinter] = useState(false);
  const navigate = useNavigate();

  const handleConnectPrinter = async () => {
    if (isConnectingPrinter) return;
    setIsConnectingPrinter(true);
    const result = await bluetoothPrinter.connect();
    setIsConnectingPrinter(false);
    if (!result.success) alert(result.error || 'Gagal menyambungkan printer Bluetooth.');
  };

  const handleRoleSwitch = async (role: UserRole) => {
    setShowRoleMenu(false);
    await switchDemoUser(role);
  };

  const getRoleBadgeColor = (role?: UserRole) => {
    switch (role) {
      case 'owner':
        return 'bg-[#FFEA00] text-[#111111]';
      case 'admin':
        return 'bg-[#2563EB] text-white';
      case 'staff':
      default:
        return 'bg-[#A3E635] text-[#111111]';
    }
  };

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between gap-2 border-b-2 border-[#121212] bg-[#FFF8E7]/95 px-3 py-2.5 shadow-[0_4px_0_rgba(18,18,18,0.04)] backdrop-blur-md select-none sm:px-6 lg:px-8">
      {/* Brand Zone */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Buka kasir"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border-2 border-[#121212] bg-[#FFEA00] shadow-[1px_1px_0_#121212] cursor-pointer active:translate-x-[1px] active:translate-y-[1px]"
        >
          <span className="font-black text-[30px] leading-none text-[#111111] [font-family:'Arial_Black',Arial,sans-serif]">N</span>
        </button>

        <div className="min-w-0">
          <h1 className="font-display font-black text-sm sm:text-base tracking-tight text-[#111111] leading-none uppercase truncate max-w-[100px] sm:max-w-[320px]">
            {businessName || tenant?.name || 'NGASIRAN POS'}
          </h1>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mt-0.5">
            KASIR & POS DIGITAL
          </p>
        </div>
      </div>

      {/* Right Zone: Mock Tag & Role Profile Button */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 relative">
        {isMockMode && (
          <div className="hidden sm:inline-flex items-center gap-1 bg-[#BBF7D0] text-[#111111] px-2 py-0.5 rounded-full border-[1.5px] border-[#111111] text-[10px] font-extrabold tracking-wider uppercase">
            <Sparkles size={11} />
            <span>Mock Mode</span>
          </div>
        )}

        {/* Order Notification Bell Trigger */}
        <button
          type="button"
          aria-label={hasNotificationPermission ? 'Uji suara notifikasi' : 'Aktifkan notifikasi'}
          onClick={() => {
            if (!hasNotificationPermission) {
              requestPermission();
            } else {
              playTestChime();
            }
          }}
          className={`h-10 w-10 rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center cursor-pointer transition-colors ${
            hasNotificationPermission
              ? 'bg-white hover:bg-neutral-50 text-[#111111]'
              : 'bg-[#FFEA00] hover:bg-[#FACC15] text-[#111111]'
          }`}
          title={
            hasNotificationPermission
              ? 'Notifikasi Suara Pesanan Aktif (Klik untuk tes nada dering)'
              : 'Klik untuk aktifkan notifikasi suara & sistem saat ada pesanan'
          }
        >
          <Bell size={16} strokeWidth={2.5} />
        </button>

        <button
          type="button"
          onClick={handleConnectPrinter}
          disabled={isConnectingPrinter}
          aria-label="Sambungkan printer Bluetooth"
          title={bluetoothPrinter.isConnected ? `Printer terhubung: ${bluetoothPrinter.deviceName || 'Thermal Printer'}` : 'Sambungkan printer Bluetooth'}
          className={`h-10 w-10 rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center transition-colors ${bluetoothPrinter.isConnected ? 'bg-[#A3E635] text-[#111111]' : 'bg-white hover:bg-[#2563EB] hover:text-white'} ${isConnectingPrinter ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}
        >
          <Bluetooth size={17} strokeWidth={2.5} className={isConnectingPrinter ? 'animate-pulse' : ''} />
        </button>

        {/* User Role Profile Trigger */}
        <button
          type="button"
          aria-label="Menu akun"
          aria-expanded={showRoleMenu}
          onClick={() => setShowRoleMenu(!showRoleMenu)}
          className="flex h-10 items-center gap-1.5 rounded-[10px] border-2 border-[#121212] bg-white px-2 shadow-[1px_1px_0_#121212] transition-colors hover:bg-[#FFF3B0] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer sm:gap-2 sm:px-3"
        >
          <div className="w-6 h-6 rounded-full bg-neutral-200 border-[1.5px] border-[#111111] flex items-center justify-center text-xs font-bold">
            <UserIcon size={13} />
          </div>
          <span className="font-display text-xs font-bold text-[#111111] hidden md:inline truncate max-w-[100px]">
            {user?.name?.split(' ')[0] || 'User'}
          </span>
          <span
            className={`font-display text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full border-[1.5px] border-[#111111] ${getRoleBadgeColor(
              user?.role
            )}`}
          >
            {user?.role || 'staff'}
          </span>
          <ChevronDown size={14} strokeWidth={2.5} />
        </button>

        {/* Dropdown Role Switcher & Profile Options */}
        {showRoleMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowRoleMenu(false)}
            />
            <div className="absolute right-0 top-12 z-50 w-64 bg-white border-[2.5px] border-[#111111] rounded-[8px] shadow-[2px_2px_0_#111111] p-3 animate-in fade-in zoom-in-95 duration-75">
              <div className="border-b-[2px] border-neutral-200 pb-2 mb-2">
                <p className="font-display font-extrabold text-xs text-[#111111]">
                  {user?.name}
                </p>
                <p className="text-[11px] text-neutral-500 truncate">{user?.email}</p>
                <p className="text-[10px] font-mono-code font-bold text-[#2563EB] mt-0.5">
                  Tenant: {tenant?.code}
                </p>
              </div>

              {isMockMode && (
                <div className="mb-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 mb-1.5 flex items-center gap-1">
                    <Shield size={12} />
                    <span>Ganti Role Demo (Mock Mode):</span>
                  </p>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('owner')}
                      className={`h-8 px-2 rounded-[5px] text-xs font-bold font-display uppercase tracking-wider flex items-center justify-between border-[1.5px] border-[#111111] ${
                        user?.role === 'owner'
                          ? 'bg-[#FFEA00] text-[#111111] shadow-[1px_1px_0_#111111]'
                          : 'bg-white hover:bg-neutral-100 text-[#111111]'
                      }`}
                    >
                      <span>Owner (Semua Akses)</span>
                      {user?.role === 'owner' && <span>✓</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('admin')}
                      className={`h-8 px-2 rounded-[5px] text-xs font-bold font-display uppercase tracking-wider flex items-center justify-between border-[1.5px] border-[#111111] ${
                        user?.role === 'admin'
                          ? 'bg-[#2563EB] text-white shadow-[1px_1px_0_#111111]'
                          : 'bg-white hover:bg-neutral-100 text-[#111111]'
                      }`}
                    >
                      <span>Admin (Kecuali PIN)</span>
                      {user?.role === 'admin' && <span>✓</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('staff')}
                      className={`h-8 px-2 rounded-[5px] text-xs font-bold font-display uppercase tracking-wider flex items-center justify-between border-[1.5px] border-[#111111] ${
                        user?.role === 'staff'
                          ? 'bg-[#A3E635] text-[#111111] shadow-[1px_1px_0_#111111]'
                          : 'bg-white hover:bg-neutral-100 text-[#111111]'
                      }`}
                    >
                      <span>Staff Kasir</span>
                      {user?.role === 'staff' && <span>✓</span>}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowRoleMenu(false);
                  logout();
                }}
                className="w-full h-9 rounded-[5px] border-[1.5px] border-[#111111] bg-neutral-100 hover:bg-[#FF5C8A] text-[#111111] text-xs font-extrabold uppercase font-display flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut size={14} />
                <span>Keluar Akun</span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};
