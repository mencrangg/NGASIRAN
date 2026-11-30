import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Boxes, ClipboardCheck, ReceiptText, ScanLine } from 'lucide-react';
import { ReceiptIllustration } from '../components/common/ReceiptIllustration';

const features = [
  { icon: ReceiptText, title: 'Kasir & pembayaran', copy: 'Buka pesanan, tambah menu saat tamu memesan lagi, lalu terima pembayaran dan cetak struk.' },
  { icon: ScanLine, title: 'Pesanan dari meja', copy: 'Tamu memesan lewat QR meja. Pesanan masuk ke kasir beserta notifikasi.' },
  { icon: Boxes, title: 'Stok & resep', copy: 'Catat pembelian dan pemakaian bahan. Lihat biaya setiap komposisi dan HPP per porsi.' },
  { icon: ClipboardCheck, title: 'Tim & laporan', copy: 'Susun shift, cek tugas harian, lalu tinjau penjualan dan pengeluaran outlet.' },
];

export function Landing() {
  return (
    <main className="welcome">
      <header className="welcome-nav">
        <Link to="/" className="brand-lockup" aria-label="Beranda NGASIRAN">
          <span className="brand-initial"><img src="/logo-192.png" alt="" className="w-full h-full object-cover rounded-[inherit]" /></span> NGASIRAN
        </Link>
        <Link to="/login" className="landing-link landing-link-light">Masuk kasir <ArrowRight size={17} /></Link>
      </header>
      <section className="welcome-hero">
        <div className="welcome-intro">
          <h1>Usaha kuliner<br />lebih rapi,<br /><em>kasir lebih cepat.</em></h1>
          <p>Kelola pesanan, stok bahan, dan jadwal tim dari satu meja kasir. Untuk warung kopi, kafe, dan restoran.</p>
          <div className="welcome-actions">
            <Link to="/login" className="landing-link landing-link-primary">Mulai kelola usaha <ArrowRight size={18} /></Link>
            <a href="#fitur" className="feature-link">Lihat fitur <ArrowDown size={16} /></a>
          </div>
        </div>
        <ReceiptIllustration />
      </section>
      <section id="fitur" className="feature-index">
        <h2>Dari meja tamu<br />sampai tutup kas.</h2>
        <div>
          {features.map(({ icon: Icon, title, copy }) => (
            <article key={title}>
              <Icon size={24} aria-hidden="true" />
              <div><h3>{title}</h3><p>{copy}</p></div>
            </article>
          ))}
        </div>
      </section>
      <footer className="welcome-footer">
        <h2>Buka meja kasir Anda.</h2>
        <Link to="/login" className="landing-link landing-link-primary">Masuk atau daftar <ArrowRight size={17} /></Link>
      </footer>
    </main>
  );
}
