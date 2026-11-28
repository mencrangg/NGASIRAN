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
import { Store, User, Lock, ArrowRight, Sparkles, Shield, UserCheck, Check, ChevronLeft, CreditCard, Crown, Zap, Coffee, Package, ReceiptText, UtensilsCrossed } from 'lucide-react';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export const Login: React.FC = () => {
  const { login, registerOwner, isMockMode, switchDemoUser } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [registerStep, setRegisterStep] = useState<1 | 2 | 3>(1);
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'business'>('pro');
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
    if (registerStep === 1) {
      if (!name || !tenantName || !regEmail || !regPassword) return setErrorMsg('Semua kolom pendaftaran wajib diisi.');
      if (regPassword.length < 6) return setErrorMsg('Password minimal 6 karakter.');
      setErrorMsg(''); setRegisterStep(2);
      return;
    }
    if (registerStep === 2) {
      setRegisterStep(3);
      return;
    }

    setIsSubmitting(true); setErrorMsg('');
    const res = await registerOwner(name, regEmail, regPassword, tenantName);
    setIsSubmitting(false);
    if (!res.success) return setErrorMsg(res.error || 'Pendaftaran gagal');
    localStorage.setItem('ngasiran_demo_subscription', JSON.stringify({ plan: selectedPlan, status: 'active', billing_mode: 'demo', started_at: new Date().toISOString(), expires_at: new Date(Date.now() + 30 * 86400000).toISOString() }));
  };

  const handleQuickDemo = async (role: UserRole) => {
    setIsSubmitting(true);
    setErrorMsg('');
    await switchDemoUser(role);
    setIsSubmitting(false);
  };

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-[#FFF8E7] bg-[linear-gradient(to_right,rgba(17,17,17,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(17,17,17,0.07)_1px,transparent_1px)] bg-[size:28px_28px] flex flex-col justify-center items-center p-4 selection:bg-[#FFEA00]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,230,0,0.32),transparent_33%),radial-gradient(circle_at_9%_82%,rgba(163,230,53,0.25),transparent_20%),radial-gradient(circle_at_91%_16%,rgba(37,99,235,0.16),transparent_23%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-4 border-[2px] border-[#121212]/10 rounded-[18px]" />
      {/* Neo-brutalist POS decorations: desktop only, never overlap the form. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden xl:block overflow-hidden">
        <div className="absolute left-[7%] top-[17%] w-48 bg-white border-[2px] border-[#121212] rounded-[10px] shadow-[1px_2px_0_#121212] -rotate-6 p-3">
          <div className="flex items-center justify-between border-b-[2px] border-[#121212] pb-2"><span className="font-display font-black text-xs uppercase">Pesanan Baru</span><span className="w-3 h-3 bg-[#FF5C8A] border border-[#121212] rounded-full" /></div>
          <div className="mt-3 flex items-center gap-2"><span className="w-9 h-9 bg-[#FFEA00] border-2 border-[#121212] rounded-[5px] flex items-center justify-center"><Coffee size={19} /></span><div><p className="font-display font-black text-xs">Iced Latte</p><p className="text-[10px] text-neutral-500">2x • Meja 04</p></div></div>
          <div className="mt-3 bg-[#121212] text-white px-2 py-1 text-[10px] font-bold">Rp 56.000</div>
        </div>
        <div className="absolute left-[16%] bottom-[16%] w-28 h-28 bg-[#A3E635] border-[2px] border-[#121212] shadow-[2px_2px_0_#121212] rounded-[10px] rotate-6 flex flex-col items-center justify-center"><Package size={30} /><span className="mt-1 font-display font-black text-[10px] uppercase">Stok Aman</span></div>
        <div className="absolute right-[8%] top-[20%] w-40 bg-[#2563EB] text-white border-[2px] border-[#121212] rounded-[10px] shadow-[1px_2px_0_#121212] rotate-6 p-3"><div className="flex items-center gap-2"><ReceiptText size={21} /><span className="font-display font-black text-xs uppercase">Struk #042</span></div><div className="my-3 border-t border-dashed border-white/70" /><p className="text-[10px]">Tunai</p><p className="font-display font-black text-lg">LUNAS</p></div>
        <div className="absolute right-[18%] bottom-[15%] w-24 h-24 bg-[#FFEA00] border-[2px] border-[#121212] shadow-[2px_2px_0_#121212] rounded-full -rotate-12 flex items-center justify-center"><UtensilsCrossed size={35} /></div>
        <div className="absolute left-[31%] top-[10%] text-[#FF5C8A] font-display font-black text-5xl rotate-12">+</div>
        <div className="absolute right-[31%] bottom-[10%] text-[#2563EB] font-display font-black text-5xl -rotate-12">×</div>
      </div>

      {/* Brand Logo & Headline */}
      <div className="relative z-10 text-center mb-6">
        <div className="w-[76px] h-[76px] mx-auto mb-4 bg-[#FFEA00] border-[2px] border-[#121212] rounded-[12px] shadow-[2px_2px_0_#121212] flex items-center justify-center" aria-label="Logo N NGASIRAN">
          <span className="font-black text-[56px] leading-none text-[#121212] [font-family:'Arial_Black',Arial,sans-serif]">N</span>
        </div>
        <h1 className="font-display font-black text-2xl sm:text-3xl uppercase tracking-tight text-[#121212]">
          NGASIRAN POS
        </h1>
        <p className="text-xs sm:text-sm font-medium text-neutral-600 mt-1 max-w-sm mx-auto">
          Sistem Kasir & Operasional Multi-Tenant untuk Kafe & Restoran Modern
        </p>
      </div>

      {/* Main Login / Register Card */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-[10px] border-[2px] border-[#121212] shadow-[1px_2px_0_#121212] overflow-hidden">
        {/* Tab Header */}
        <div className="grid grid-cols-2 border-b-[2.5px] border-[#121212] bg-neutral-100">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-3 font-display font-black text-xs uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#121212] border-b-[3px] border-b-[#FFEA00]'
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
                ? 'bg-white text-[#121212] border-b-[3px] border-b-[#FFEA00]'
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
                <div className="p-2.5 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[10px] text-xs font-bold text-[#BA1A1A]">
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
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((step) => <React.Fragment key={step}><span className={`w-7 h-7 rounded-full border-2 border-[#121212] flex items-center justify-center text-[11px] font-display font-black ${registerStep >= step ? 'bg-[#FFEA00]' : 'bg-white text-neutral-400'}`}>{registerStep > step ? <Check size={14} /> : step}</span>{step < 3 && <span className={`h-1 flex-1 ${registerStep > step ? 'bg-[#121212]' : 'bg-neutral-200'}`} />}</React.Fragment>)}
              </div>

              {registerStep === 1 && <>
                <p className="text-xs font-bold text-neutral-600">Langkah 1 dari 3 — Buat akun usaha.</p>
                <Input label="Nama Pemilik (Owner)" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Budi Santoso" leftIcon={<User size={16} />} />
                <Input label="Nama Kafe / Resto" required value={tenantName} onChange={(e) => setTenantName(e.target.value)} placeholder="Contoh: Kopi Cerita Senopati" leftIcon={<Store size={16} />} />
                <Input label="Email Login" type="email" required value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="owner@kopicerita.id" />
                <Input label="Password Akun" type="password" required value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Minimal 6 karakter" />
              </>}

              {registerStep === 2 && <>
                <div className="flex items-center justify-between"><p className="text-xs font-bold text-neutral-600">Langkah 2 dari 3 — Pilih paket.</p><button type="button" onClick={() => setRegisterStep(1)} className="text-[10px] font-black underline">Ubah data</button></div>
                <div className="space-y-2">
                  {[{ id: 'starter', name: 'Starter', price: 'Rp99.000', desc: '1 outlet • fitur inti POS', icon: <Zap size={16} /> }, { id: 'pro', name: 'Pro', price: 'Rp199.000', desc: 'Stok, HPP, laporan, AI Bot', icon: <Crown size={16} /> }, { id: 'business', name: 'Business', price: 'Rp399.000', desc: 'Multi-outlet • prioritas support', icon: <Store size={16} /> }].map((plan) => <button key={plan.id} type="button" onClick={() => setSelectedPlan(plan.id as typeof selectedPlan)} className={`w-full p-3 text-left rounded-[10px] border-[2px] border-[#121212] flex items-center justify-between gap-3 cursor-pointer ${selectedPlan === plan.id ? 'bg-[#FFEA00] shadow-[1px_1px_0_#121212]' : 'bg-white hover:bg-[#FFF8E7]'}`}><div className="flex items-center gap-2"><span className="w-8 h-8 border border-[#121212] rounded-[5px] bg-white flex items-center justify-center">{plan.icon}</span><div><p className="font-display font-black text-xs uppercase">{plan.name}</p><p className="text-[10px] text-neutral-600">{plan.desc}</p></div></div><span className="font-display font-black text-xs">{plan.price}<span className="text-[9px]">/bln</span></span></button>)}
                </div>
              </>}

              {registerStep === 3 && <>
                <div className="flex items-center justify-between"><p className="text-xs font-bold text-neutral-600">Langkah 3 dari 3 — Konfirmasi demo.</p><button type="button" onClick={() => setRegisterStep(2)} className="text-[10px] font-black underline">Ubah paket</button></div>
                <div className="p-4 bg-[#FFF8E7] border-[2px] border-[#121212] rounded-[10px] shadow-[1px_1px_0_#121212] space-y-3"><div className="flex justify-between items-center"><span className="font-display font-black text-sm uppercase">Paket {selectedPlan}</span><span className="bg-[#2563EB] text-white text-[10px] font-black px-2 py-1 border border-[#121212] rounded">SIMULASI</span></div><div className="border-t border-[#121212] pt-2 flex justify-between text-xs"><span>Metode pembayaran</span><span className="font-bold flex items-center gap-1"><CreditCard size={14} /> QRIS / Transfer</span></div><div className="flex justify-between text-xs"><span>Masa aktif</span><span className="font-bold">30 hari</span></div><p className="text-[10px] text-neutral-600">Ini alur pembayaran simulasi untuk demonstrasi SaaS. Tidak ada uang atau data pembayaran yang diproses.</p></div>
              </>}

              {errorMsg && <div className="p-2.5 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[10px] text-xs font-bold text-[#BA1A1A]">⚠️ {errorMsg}</div>}
              <div className="flex gap-2">{registerStep > 1 && <Button type="button" variant="secondary" size="lg" onClick={() => setRegisterStep((registerStep - 1) as 1 | 2 | 3)} leftIcon={<ChevronLeft size={18} />}>Kembali</Button>}<Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting} rightIcon={registerStep === 3 ? <Check size={18} /> : <ArrowRight size={18} />} className="font-black">{isSubmitting ? 'Memproses...' : registerStep === 1 ? 'Pilih Paket' : registerStep === 2 ? 'Lanjut Pembayaran' : 'Aktifkan Paket Demo'}</Button></div>
            </form>
          )}

          {/* MOCK MODE DEMO LOGIN BUTTONS */}
          {isMockMode ? (
            <div className="pt-3 border-t-[2px] border-neutral-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-[#121212]">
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
                  className="p-2.5 bg-[#FFF8E7] hover:bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-[#FFEA00] border border-[#121212] flex items-center justify-center font-bold text-xs">
                      👑
                    </div>
                    <div>
                      <p className="font-display font-black text-xs text-[#121212]">
                        Imam Al Qordlowi (Owner)
                      </p>
                      <p className="text-[10px] text-neutral-600">Akses Penuh + Ubah PIN</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-[#121212] text-white px-2 py-0.5 rounded">
                    Masuk
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin')}
                  className="p-2.5 bg-[#FFF8E7] hover:bg-[#2563EB] hover:text-white group rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-[#2563EB] text-white border border-[#121212] flex items-center justify-center font-bold text-xs">
                      🛡️
                    </div>
                    <div>
                      <p className="font-display font-black text-xs text-[#121212] group-hover:text-white">
                        Wahyu Candra Triawan (Admin)
                      </p>
                      <p className="text-[10px] text-neutral-600 group-hover:text-neutral-200">
                        Kelola Menu & Pengaturan
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-[#121212] text-white px-2 py-0.5 rounded group-hover:bg-white group-hover:text-black">
                    Masuk
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemo('staff')}
                  className="p-2.5 bg-[#FFF8E7] hover:bg-[#A3E635] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] text-left flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded bg-[#A3E635] border border-[#121212] flex items-center justify-center font-bold text-xs">
                      💼
                    </div>
                    <div>
                      <p className="font-display font-black text-xs text-[#121212]">
                        Imut Rizman (Staff)
                      </p>
                      <p className="text-[10px] text-neutral-600">Kasir & Transaksi POS</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase bg-[#121212] text-white px-2 py-0.5 rounded">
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
                className="w-full p-2.5 bg-[#FFF8E7] hover:bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Sparkles size={15} className="text-[#2563EB]" />
                <span className="font-display font-black text-xs uppercase tracking-wider text-[#121212]">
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
