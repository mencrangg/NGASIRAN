/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Login & Owner Registration Screen with Quick Demo Accounts in Mock Mode
 */

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS } from '../api/mock';
import { toggleForceMockMode } from '../api/client';
import { UserRole } from '../types';
import { Store, User, Lock, ArrowRight, Sparkles, Shield, UserCheck } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export const Login: React.FC = () => {
  const { login, registerOwner, isMockMode, switchDemoUser } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState<string>('owner@ngasiran.id');
  const [password, setPassword] = useState<string>('password123');

  // Register fields
  const [name, setName] = useState<string>('');
  const [tenantName, setTenantName] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('');

  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');

    const res = await login(email, password);
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Email atau password salah');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !tenantName || !regEmail || !regPassword) {
      setErrorMsg('Semua kolom pendaftaran wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const res = await registerOwner(name, regEmail, regPassword, tenantName);
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Pendaftaran gagal');
    }
  };

  const handleQuickDemo = async (role: UserRole) => {
    setIsSubmitting(true);
    setErrorMsg('');
    await switchDemoUser(role);
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF5] flex flex-col justify-center items-center p-4 selection:bg-[#FFE600]">
      {/* Brand Logo & Headline */}
      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-[#FFE600] rounded-[8px] border-[3px] border-[#111111] shadow-[4px_4px_0_#111111] mx-auto flex items-center justify-center font-display font-black text-3xl tracking-tighter text-[#111111] mb-3">
          NG!
        </div>
        <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#111111]">
          NGASIRAN POS
        </h1>
        <p className="text-xs sm:text-sm font-medium text-neutral-600 mt-1 max-w-sm mx-auto">
          Sistem Kasir & Operasional Multi-Tenant untuk Kafe & Restoran Modern
        </p>
      </div>

      {/* Main Login / Register Card */}
      <div className="w-full max-w-md bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[6px_6px_0_#111111] overflow-hidden">
        {/* Tab Header */}
        <div className="grid grid-cols-2 border-b-[2.5px] border-[#111111] bg-neutral-100">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-3 font-display font-black text-xs uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#111111] border-b-[3px] border-b-[#FFE600]'
                : 'text-neutral-500 hover:text-black'
            }`}
          >
            Masuk Kasir
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-3 font-display font-black text-xs uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#111111] border-b-[3px] border-b-[#FFE600]'
                : 'text-neutral-500 hover:text-black'
            }`}
          >
            Daftar Usaha Baru
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-3.5">
              <Input
                label="Alamat Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@kafe.id"
                leftIcon={<User size={16} />}
              />

              <Input
                label="Password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                leftIcon={<Lock size={16} />}
              />

              {errorMsg && (
                <div className="p-2.5 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[6px] text-xs font-bold text-[#BA1A1A]">
                  ⚠️ {errorMsg}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting}
                rightIcon={<ArrowRight size={18} />}
                className="mt-2"
              >
                {isSubmitting ? 'Memproses...' : 'Masuk Ke Kasir'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <Input
                label="Nama Pemilik (Owner)"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                leftIcon={<User size={16} />}
              />

              <Input
                label="Nama Kafe / Resto"
                required
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
                placeholder="Contoh: Kopi Cerita Senopati"
                leftIcon={<Store size={16} />}
              />

              <Input
                label="Email Login"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="owner@kopicerita.id"
              />

              <Input
                label="Password Akun"
                type="password"
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
              />

              {errorMsg && (
                <div className="p-2.5 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[6px] text-xs font-bold text-[#BA1A1A]">
                  ⚠️ {errorMsg}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting}
                className="mt-2 font-black"
              >
                {isSubmitting ? 'Mendaftarkan Usaha...' : 'Buat Akun & Spreadsheet'}
              </Button>
            </form>
          )}

          {/* MOCK MODE DEMO LOGIN BUTTONS */}
          {isMockMode ? (
            <div className="pt-3 border-t-[2px] border-neutral-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-[#111111]">
                  <Sparkles size={14} className="text-[#2563EB]" />
                  <span className="font-display font-black text-xs uppercase tracking-wider">
                    Quick Login Demo (Mock Mode)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleForceMockMode(false)}
                  className="text-[10px] font-bold text-neutral-500 hover:text-black underline cursor-pointer"
                  title="Kembali ke mode database Google Sheets"
                >
                  Kembali ke Live
                </button>
              </div>
              <p className="text-[11px] text-neutral-500 mb-2.5">
                Klik salah satu akun di bawah untuk mencoba langsung dengan hak akses peran masing-masing:
              </p>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemo('owner')}
                  className="p-2.5 bg-[#FFFDF5] hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-[#FFE600] border border-[#111111] flex items-center justify-center font-bold text-xs">
                      👑
                    </div>
                    <div>
                      <p className="font-display font-black text-xs text-[#111111]">
                        Imam Al Qordlowi (Owner)
                      </p>
                      <p className="text-[10px] text-neutral-600">Akses Penuh + Ubah PIN</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-[#111111] text-white px-2 py-0.5 rounded">
                    Masuk
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin')}
                  className="p-2.5 bg-[#FFFDF5] hover:bg-[#2563EB] hover:text-white group rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-[#2563EB] text-white border border-[#111111] flex items-center justify-center font-bold text-xs">
                      🛡️
                    </div>
                    <div>
                      <p className="font-display font-black text-xs text-[#111111] group-hover:text-white">
                        Wahyu Candra Triawan (Admin)
                      </p>
                      <p className="text-[10px] text-neutral-600 group-hover:text-neutral-200">
                        Kelola Menu & Pengaturan
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-[#111111] text-white px-2 py-0.5 rounded group-hover:bg-white group-hover:text-black">
                    Masuk
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemo('staff')}
                  className="p-2.5 bg-[#FFFDF5] hover:bg-[#A3E635] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-[#A3E635] border border-[#111111] flex items-center justify-center font-bold text-xs">
                      💼
                    </div>
                    <div>
                      <p className="font-display font-black text-xs text-[#111111]">
                        Imut Rizman (Staff)
                      </p>
                      <p className="text-[10px] text-neutral-600">Kasir & Transaksi POS</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-[#111111] text-white px-2 py-0.5 rounded">
                    Masuk
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-3 border-t-[2px] border-neutral-200 text-center">
              <button
                type="button"
                onClick={() => toggleForceMockMode(true)}
                className="w-full p-2.5 bg-[#FFFDF5] hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Sparkles size={15} className="text-[#2563EB]" />
                <span className="font-display font-black text-xs uppercase tracking-wider text-[#111111]">
                  Coba Demo Instan (Mock Mode)
                </span>
              </button>
              <p className="text-[10px] text-neutral-500 mt-1.5">
                Eksplorasi seluruh fitur kasir, menu, stok, dan laporan tanpa perlu login spreadsheet.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
