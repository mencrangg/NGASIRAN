import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, Boxes, Check, ChevronRight, Coffee, CreditCard, ReceiptText, ScanLine, Sparkles, Store, UtensilsCrossed, UsersRound } from 'lucide-react';
import { Button } from '../components/common/Button';

const features = [
  { icon: <CreditCard size={22} />, title: 'Kasir sat-set', copy: 'Pesanan, pembayaran, dan struk dalam satu alur yang ringkas.', color: 'bg-[#FFE600]' },
  { icon: <Boxes size={22} />, title: 'Stok terukur', copy: 'Pantau bahan, resep, HPP, nota pembelian, dan mutasi.', color: 'bg-[#A3E635]' },
  { icon: <BellRing size={22} />, title: 'Order tidak terlewat', copy: 'Notifikasi pesanan QR masuk langsung ke perangkat kasir.', color: 'bg-[#FF5C8A]' },
  { icon: <UsersRound size={22} />, title: 'Tim lebih rapi', copy: 'Kelola staff, shift mingguan, tugas masak, dan checklist.', color: 'bg-[#2563EB] text-white' },
];

export const Landing: React.FC = () => {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#FFFDF5] bg-[linear-gradient(to_right,rgba(17,17,17,0.065)_1px,transparent_1px),linear-gradient(to_bottom,rgba(17,17,17,0.065)_1px,transparent_1px)] bg-[size:30px_30px] text-[#111111]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_12%,rgba(255,230,0,0.48),transparent_26%),radial-gradient(circle_at_9%_75%,rgba(163,230,53,0.26),transparent_21%),radial-gradient(circle_at_91%_64%,rgba(37,99,235,0.15),transparent_24%)]" />

      <header className="fixed inset-x-0 top-0 z-50 border-b-[2.5px] border-[#111111] bg-[#FFFDF5]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3" aria-label="NGASIRAN beranda">
            <span className="grid h-11 w-11 place-items-center rounded-[8px] border-[3px] border-[#111111] bg-[#FFE600] shadow-[3px_3px_0_#111111] font-black text-[32px] leading-none [font-family:'Arial_Black',Arial,sans-serif]">N</span>
            <span><span className="block font-display text-lg font-black leading-none tracking-tight">NGASIRAN</span><span className="hidden pt-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-600 sm:block">POS untuk usaha kuliner</span></span>
          </Link>
          <Link to="/login"><Button variant="secondary" size="sm">Masuk Kasir</Button></Link>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-4 pt-[72px] sm:px-6 lg:px-8">
        <section className="grid gap-10 pb-16 pt-8 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pb-28 lg:pt-16">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border-[2px] border-[#111111] bg-white px-3 py-1.5 shadow-[2px_2px_0_#111111]"><Sparkles size={14} className="text-[#2563EB]" /><span className="font-display text-[11px] font-black uppercase tracking-wide">POS • Stok • Operasional</span></div>
            <h1 className="font-display text-5xl font-black uppercase leading-[0.92] tracking-[-0.06em] sm:text-6xl lg:text-7xl">Usaha kuliner<br /><span className="relative inline-block text-[#2563EB]">lebih rapi,</span><br />kasir lebih cepat.</h1>
            <p className="mt-6 max-w-xl text-sm font-medium leading-relaxed text-neutral-700 sm:text-base">NGASIRAN menyatukan kasir, stok bahan, resep, jadwal tim, serta pesanan QR dalam satu meja kerja yang mudah dipakai.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/login"><Button size="lg" rightIcon={<ArrowRight size={19} />} className="font-black">Mulai Kelola Usaha</Button></Link>
              <a href="#fitur" className="inline-flex h-12 items-center justify-center gap-1.5 rounded-[6px] border-[2px] border-[#111111] bg-white px-4 font-display text-xs font-black uppercase shadow-[3px_3px_0_#111111] transition-transform hover:-translate-x-px hover:-translate-y-px"><span>Lihat Fitur</span><ChevronRight size={16} /></a>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-bold text-neutral-700"><span className="flex items-center gap-1.5"><Check size={15} className="text-[#2563EB]" /> Multi-role untuk owner, admin, staff</span><span className="flex items-center gap-1.5"><Check size={15} className="text-[#2563EB]" /> Siap untuk cafe & resto</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px] py-5 lg:py-0">
            <div aria-hidden="true" className="absolute -right-4 -top-2 h-20 w-20 rounded-full border-[3px] border-[#111111] bg-[#FF5C8A] sm:-right-8" />
            <div aria-hidden="true" className="absolute -bottom-5 -left-3 h-24 w-24 rotate-12 rounded-[10px] border-[3px] border-[#111111] bg-[#A3E635]" />
            <div className="relative border-[3px] border-[#111111] bg-white p-3 shadow-[7px_7px_0_#111111] sm:p-4">
              <div className="flex items-center justify-between border-b-[2px] border-[#111111] pb-3"><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center border-2 border-[#111111] bg-[#FFE600]"><Store size={18} /></span><div><p className="font-display text-xs font-black uppercase">Kopi Senja</p><p className="text-[10px] font-medium text-neutral-500">Kasir • Hari ini</p></div></div><span className="border border-[#111111] bg-[#A3E635] px-2 py-1 font-display text-[10px] font-black">ONLINE</span></div>
              <div className="mt-3 grid grid-cols-[1.05fr_0.95fr] gap-3">
                <div className="border-[2px] border-[#111111] bg-[#FFFDF5] p-3"><div className="flex items-center justify-between"><span className="font-display text-[10px] font-black uppercase">Pesanan Aktif</span><span className="grid h-5 w-5 place-items-center rounded-full border border-[#111111] bg-[#FF5C8A] text-[10px] font-black">3</span></div><div className="mt-3 space-y-2"><div className="flex items-center gap-2 border border-[#111111] bg-white p-2"><Coffee size={15} /><span className="min-w-0 flex-1 truncate text-[10px] font-bold">2x Iced Latte</span><span className="text-[10px] font-black">04</span></div><div className="flex items-center gap-2 border border-[#111111] bg-white p-2"><UtensilsCrossed size={15} /><span className="min-w-0 flex-1 truncate text-[10px] font-bold">Nasi Goreng</span><span className="text-[10px] font-black">07</span></div></div></div>
                <div className="space-y-3"><div className="border-[2px] border-[#111111] bg-[#2563EB] p-3 text-white"><p className="text-[10px] font-bold uppercase">Omzet Hari Ini</p><p className="mt-2 font-display text-2xl font-black">Rp 1,8jt</p><p className="mt-1 text-[10px]">+12% dari kemarin</p></div><div className="border-[2px] border-[#111111] bg-[#FFE600] p-3"><div className="flex items-center gap-2"><ReceiptText size={17} /><span className="font-display text-[10px] font-black uppercase">Struk digital</span></div><div className="mt-2 border-t border-[#111111] pt-2 text-[10px] font-bold">Cetak • PDF • Bluetooth</div></div></div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2"><div className="border border-[#111111] bg-[#A3E635] p-2 text-center"><ScanLine size={16} className="mx-auto" /><p className="mt-1 text-[9px] font-black uppercase">QR Order</p></div><div className="border border-[#111111] bg-white p-2 text-center"><Boxes size={16} className="mx-auto" /><p className="mt-1 text-[9px] font-black uppercase">Stok</p></div><div className="border border-[#111111] bg-white p-2 text-center"><UsersRound size={16} className="mx-auto" /><p className="mt-1 text-[9px] font-black uppercase">Tim</p></div></div>
            </div>
          </div>
        </section>

        <section id="fitur" className="border-y-[3px] border-[#111111] bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-2"><div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="font-display text-xs font-black uppercase tracking-[0.14em] text-[#2563EB]">Satu sistem, satu ritme kerja</p><h2 className="mt-2 font-display text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">Bukan sekadar kasir.</h2></div><p className="max-w-sm text-xs leading-relaxed text-neutral-600">Mulai dari pesanan masuk sampai bahan habis, semua tercatat dalam alur operasional yang sama.</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{features.map((feature) => <article key={feature.title} className="min-h-44 border-[2px] border-[#111111] bg-white p-4 shadow-[4px_4px_0_#111111]"><span className={`grid h-10 w-10 place-items-center border-2 border-[#111111] ${feature.color}`}>{feature.icon}</span><h3 className="mt-5 font-display text-sm font-black uppercase">{feature.title}</h3><p className="mt-2 text-[11px] leading-relaxed text-neutral-600">{feature.copy}</p></article>)}</div></div>
        </section>

        <section className="py-16 sm:py-24"><div className="grid gap-5 lg:grid-cols-[0.78fr_1.22fr]"><div className="border-[3px] border-[#111111] bg-[#2563EB] p-6 text-white shadow-[6px_6px_0_#111111]"><p className="font-display text-[11px] font-black uppercase tracking-[0.15em] text-[#FFE600]">Alur kerja harian</p><h2 className="mt-3 font-display text-4xl font-black uppercase leading-[0.94]">Datang.<br />Jualan.<br />Terkendali.</h2><p className="mt-5 text-sm leading-relaxed text-blue-100">Tampilan dibuat untuk membantu tim bekerja cepat saat ramai, tanpa menghilangkan detail penting untuk owner.</p></div><div className="grid gap-3 sm:grid-cols-3"><div className="border-[2px] border-[#111111] bg-[#FFE600] p-5 shadow-[4px_4px_0_#111111]"><span className="font-display text-3xl font-black">01</span><h3 className="mt-8 font-display text-sm font-black uppercase">Pesanan Masuk</h3><p className="mt-2 text-[11px] leading-relaxed">Kasir atau pelanggan QR membuat order.</p></div><div className="border-[2px] border-[#111111] bg-white p-5 shadow-[4px_4px_0_#111111]"><span className="font-display text-3xl font-black">02</span><h3 className="mt-8 font-display text-sm font-black uppercase">Stok Bergerak</h3><p className="mt-2 text-[11px] leading-relaxed">Resep mengurangi bahan dan merekam mutasi.</p></div><div className="border-[2px] border-[#111111] bg-[#A3E635] p-5 shadow-[4px_4px_0_#111111]"><span className="font-display text-3xl font-black">03</span><h3 className="mt-8 font-display text-sm font-black uppercase">Usaha Terbaca</h3><p className="mt-2 text-[11px] leading-relaxed">Owner melihat rekap, tugas, jadwal, dan laporan.</p></div></div></div>
        </section>

        <section className="mb-12 border-[3px] border-[#111111] bg-[#FFE600] p-6 shadow-[7px_7px_0_#111111] sm:mb-16 sm:p-10"><div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between"><div><p className="font-display text-xs font-black uppercase tracking-[0.15em]">Siap mulai?</p><h2 className="mt-2 font-display text-3xl font-black uppercase leading-none tracking-[-0.04em] sm:text-4xl">Buka meja kasir Anda.</h2><p className="mt-3 max-w-xl text-sm font-medium">Masuk untuk mengelola usaha, atau buat akun usaha baru melalui alur demo SaaS NGASIRAN.</p></div><Link to="/login"><Button variant="cobalt" size="lg" rightIcon={<ArrowRight size={19} />} className="font-black">Mulai Sekarang</Button></Link></div>
        </section>
      </div>
    </main>
  );
};
