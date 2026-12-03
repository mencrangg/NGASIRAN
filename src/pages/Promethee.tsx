import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Save, Trash2, Download, Calculator } from 'lucide-react';
import { Button } from '../components/common/Button';
import { PrometheeResults } from '../components/common/PrometheeResults';
import { useAuth } from '../context/AuthContext';
import { calculatePromethee, validateScenario, type Alternative, type Criterion, type Preference, type Scenario } from '../lib/promethee';

const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const criterion = (index: number): Criterion => ({ id: uid(), name: `Kriteria ${index}`, direction: 'benefit', weight: '1', preference: 'usual', q: '', p: '' });
const alternative = (index: number): Alternative => ({ id: uid(), name: `Menu ${index}`, values: {} });
const fresh = (count: number): Scenario => ({ id: uid(), name: 'Skenario baru', criteria: Array.from({ length: count }, (_, i) => criterion(i + 1)), alternatives: [alternative(1), alternative(2)], updatedAt: '' });
const preset = (): Scenario => {
  const criteria: Criterion[] = [
    { ...criterion(1), name: 'Jumlah terjual', weight: '1' },
    { ...criterion(2), name: 'Keuntungan per porsi (skor)', weight: '1' },
    { ...criterion(3), name: 'Penilaian pelanggan (skor)', weight: '1' },
    { ...criterion(4), name: 'Kemudahan bahan baku (skor)', weight: '1' },
  ];
  criteria.forEach(c => { c.scale = ['Sangat kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik'].map((label, i) => ({ id: uid(), label, score: String(i + 1) })); });
  const entries = [
    ['Kopi Susu Aren', '5', '4', '5', '3'],
    ['Nasi Goreng', '4', '5', '4', '4'],
    ['Es Teh Lemon', '3', '3', '4', '5'],
    ['Cappuccino', '3', '4', '4', '4'],
    ['Mie Goreng', '2', '4', '4', '5'],
    ['Roti Bakar', '2', '3', '5', '5'],
  ];
  return { id: uid(), name: 'Contoh menu unggulan', criteria, alternatives: entries.map(([name, ...values]) => ({ id: uid(), name, values: Object.fromEntries(criteria.map((c, i) => [c.id, values[i]])) })), updatedAt: '' };
};
const preferenceNames: Record<Preference, string> = { usual: 'Usual', u: 'U-Shape', v: 'V-Shape', level: 'Level' };
const field = 'w-full min-w-0 rounded-lg border border-neutral-400 bg-white px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-200';
const panel = 'rounded-xl border border-[#625f54] bg-white p-4 sm:p-5';
const readSaved = (key: string): Scenario[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((s: Scenario) => s && typeof s.id === 'string' && Array.isArray(s.criteria) && Array.isArray(s.alternatives)) : [];
  } catch { return []; }
};

export const Promethee: React.FC = () => {
  const navigate = useNavigate();
  const { tenant } = useAuth();
  const key = `ngasiran_promethee_scenarios_${tenant?.id || 'local'}`;
  const [saved, setSaved] = useState<Scenario[]>(() => readSaved(key));
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [count, setCount] = useState('4');
  const [resultVisible, setResultVisible] = useState(false);
  const [message, setMessage] = useState('');
  const error = scenario ? validateScenario(scenario) : null;
  const results = useMemo(() => scenario && resultVisible && !error ? calculatePromethee(scenario) : null, [scenario, resultVisible, error]);

  const update = (next: Scenario) => { setScenario(next); setResultVisible(false); setMessage(''); };
  const updateCriterion = (id: string, change: Partial<Criterion>) => {
    if (scenario) update({ ...scenario, criteria: scenario.criteria.map(c => c.id === id ? { ...c, ...change } : c) });
  };
  const updateAlternative = (id: string, change: Partial<Alternative>) => {
    if (scenario) update({ ...scenario, alternatives: scenario.alternatives.map(a => a.id === id ? { ...a, ...change } : a) });
  };
  const persist = (items: Scenario[]) => {
    try { localStorage.setItem(key, JSON.stringify(items)); setSaved(items); return true; }
    catch { setMessage('Penyimpanan browser gagal. Periksa izin atau ruang penyimpanan.'); return false; }
  };
  const save = () => {
    if (!scenario) return;
    if (!scenario.name.trim()) { setMessage('Isi nama skenario sebelum menyimpan.'); return; }
    const next = { ...scenario, updatedAt: new Date().toISOString() };
    if (persist([next, ...saved.filter(s => s.id !== next.id)])) { setScenario(next); setMessage('Skenario tersimpan di browser ini.'); }
  };
  const download = async () => {
    if (!scenario || error) { setMessage(error || 'Periksa data terlebih dahulu.'); return; }
    try {
      const { createPrometheeWorkbook } = await import('../lib/prometheeExcel');
      const buffer = await createPrometheeWorkbook(scenario);
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = 'promethee-menu-unggulan.xlsx'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage('Gagal membuat file Excel. Silakan coba lagi.');
    }
  };
  const inputCount = Number(count);
  return (
    <div className="flex-1 w-full p-3 sm:p-4 lg:px-8 lg:py-6 space-y-4">
      <header className="page-sticky-header flex items-center gap-3">
        <button type="button" aria-label="Kembali ke Lainnya" onClick={() => navigate('/lainnya')} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#121212] bg-white hover:bg-[#FFEA00]"><ArrowLeft size={20} /></button>
        <div><h1>Menu Unggulan</h1><p className="text-xs text-neutral-600">Menentukan menu terunggul menggunakan metode PROMETHEE II.</p></div>
      </header>
      <div className="rounded-lg border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950">Data simulasi disimpan di browser perangkat ini dan terpisah dari data transaksi.</div>
      <section className={panel}>
        <h2 className="font-display text-lg font-bold">Mulai perhitungan</h2>
        <p className="mt-1 text-sm text-neutral-600">Pilih preset atau tentukan jumlah kriteria untuk membuat skenario.</p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <Button type="button" variant="primary" onClick={() => { update(preset()); }}>Gunakan Preset</Button>
          <label className="text-sm font-bold">Jumlah kriteria<input className={field + ' mt-1 w-32'} type="number" min="1" max="20" step="1" value={count} onChange={e => setCount(e.target.value)} /></label>
          <Button type="button" variant="secondary" disabled={!Number.isInteger(inputCount) || inputCount < 1 || inputCount > 20} onClick={() => update(fresh(inputCount))}>Buat Baru</Button>
        </div>
      </section>
      {saved.length > 0 && <section className={panel}><h2 className="font-display text-lg font-bold">Skenario tersimpan</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{saved.map(item => <div key={item.id} className="flex min-w-0 items-center gap-2 rounded-lg border border-neutral-300 p-2"><button type="button" className="min-w-0 flex-1 text-left" onClick={() => update(structuredClone(item))}><span className="block truncate font-bold">{item.name}</span><span className="text-xs text-neutral-600">{item.criteria.length} kriteria · {item.alternatives.length} menu</span></button><button type="button" aria-label={`Hapus skenario ${item.name}`} className="grid h-10 w-10 place-items-center rounded-lg text-red-700 hover:bg-red-50" onClick={() => { if (window.confirm(`Hapus skenario “${item.name}” dari browser?`)) { if (persist(saved.filter(s => s.id !== item.id))) setMessage('Skenario dihapus.'); } }}><Trash2 size={18} /></button></div>)}</div></section>}
      {scenario && <>
        <section className={panel}>
          <div className="flex flex-wrap items-end justify-between gap-3"><label className="w-full max-w-md text-sm font-bold">Nama skenario<input className={field + ' mt-1'} value={scenario.name} onChange={e => update({ ...scenario, name: e.target.value })} /></label><Button type="button" variant="secondary" leftIcon={<Save size={16} />} onClick={save}>Simpan Skenario</Button></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-bold">1. Kriteria & bobot</h2><p className="text-sm text-neutral-600">Bobot dinormalisasi otomatis. Benefit semakin besar semakin baik, cost semakin kecil semakin baik.</p></div><Button type="button" variant="secondary" size="sm" leftIcon={<Plus size={15} />} onClick={() => update({ ...scenario, criteria: [...scenario.criteria, criterion(scenario.criteria.length + 1)] })}>Tambah Kriteria</Button></div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">{scenario.criteria.map((c, i) => <div key={c.id} className="rounded-lg border border-neutral-300 bg-[#fffdf7] p-3">
            <div className="flex items-center justify-between gap-2"><strong className="font-display">K{i + 1} · Kriteria {i + 1}</strong><button type="button" disabled={scenario.criteria.length <= 1} aria-label={`Hapus ${c.name}`} className="grid h-9 w-9 place-items-center rounded text-red-700 disabled:opacity-30" onClick={() => update({ ...scenario, criteria: scenario.criteria.filter(item => item.id !== c.id), alternatives: scenario.alternatives.map(a => { const values = { ...a.values }; delete values[c.id]; return { ...a, values }; }) })}><Trash2 size={17} /></button></div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="col-span-2 text-xs font-bold">Nama kriteria<input className={field + ' mt-1'} value={c.name} onChange={e => updateCriterion(c.id, { name: e.target.value })} /></label>
              <label className="text-xs font-bold">Jenis<select className={field + ' mt-1'} value={c.direction} onChange={e => updateCriterion(c.id, { direction: e.target.value as Criterion['direction'] })}><option value="benefit">Benefit</option><option value="cost">Cost</option></select></label>
              <label className="text-xs font-bold">Bobot<input type="number" min="0" step="any" className={field + ' mt-1'} value={c.weight} onChange={e => updateCriterion(c.id, { weight: e.target.value })} /></label>
              <label className="col-span-2 text-xs font-bold">Fungsi preferensi<select className={field + ' mt-1'} value={c.preference} onChange={e => updateCriterion(c.id, { preference: e.target.value as Preference })}>{Object.entries(preferenceNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
              {(c.preference === 'u' || c.preference === 'level') && <label className="text-xs font-bold">Ambang q<input type="number" min="0" step="any" className={field + ' mt-1'} value={c.q} onChange={e => updateCriterion(c.id, { q: e.target.value })} /></label>}
              {(c.preference === 'v' || c.preference === 'level') && <label className="text-xs font-bold">Ambang p<input type="number" min="0" step="any" className={field + ' mt-1'} value={c.p} onChange={e => updateCriterion(c.id, { p: e.target.value })} /></label>}
            </div>
          </div>)}</div>
          <p className="mt-3 text-xs text-neutral-600">Usual: selisih positif bernilai 1. U-Shape: 1 jika selisih melebihi q. V-Shape: naik linier hingga p. Level: 0 hingga q, 0,5 hingga p, lalu 1.</p>
        </section>
        <section className={panel}>
          <h2 className="font-display text-lg font-bold">2. Bobot penilaian subkriteria</h2>
          <p className="mt-1 text-sm text-neutral-600">Susun skala sebagai panduan saat mengisi nilai menu. Nilai skala berbeda dari bobot kepentingan kriteria.</p>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">{scenario.criteria.map((c, i) => <div key={c.id} className="rounded-lg border border-neutral-300 p-3">
            <h3 className="font-bold">K{i + 1} · {c.name}</h3>
            <div className="mt-2 space-y-2">{(c.scale || []).map(item => <div key={item.id} className="flex gap-2">
              <input aria-label={`Subkriteria ${c.name}`} placeholder="Subkriteria" className={field + ' flex-1'} value={item.label} onChange={e => updateCriterion(c.id, { scale: (c.scale || []).map(row => row.id === item.id ? { ...row, label: e.target.value } : row) })} />
              <input aria-label={`Nilai subkriteria ${c.name}`} placeholder="Nilai" type="number" step="any" className={field + ' !w-24'} value={item.score} onChange={e => updateCriterion(c.id, { scale: (c.scale || []).map(row => row.id === item.id ? { ...row, score: e.target.value } : row) })} />
              <button type="button" aria-label={`Hapus subkriteria ${item.label}`} onClick={() => updateCriterion(c.id, { scale: (c.scale || []).filter(row => row.id !== item.id) })} className="grid h-10 w-10 shrink-0 place-items-center text-red-700"><Trash2 size={17} /></button>
            </div>)}</div>
            <button type="button" className="mt-2 min-h-10 text-sm font-bold text-blue-700" onClick={() => updateCriterion(c.id, { scale: [...(c.scale || []), { id: uid(), label: '', score: '' }] })}>+ Tambah subkriteria</button>
          </div>)}</div>
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-bold">3. Data penilaian menu</h2><p className="text-sm text-neutral-600">Masukkan nilai angka untuk setiap kriteria. Gunakan titik untuk desimal.</p></div><Button type="button" variant="secondary" size="sm" leftIcon={<Plus size={15} />} onClick={() => update({ ...scenario, alternatives: [...scenario.alternatives, alternative(scenario.alternatives.length + 1)] })}>Tambah Menu</Button></div>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-max border-collapse text-sm"><thead><tr className="bg-[#FFF8E7] text-left"><th className="p-2">Nama menu</th>{scenario.criteria.map((c, i) => <th key={c.id} className="p-2">K{i + 1} · {c.name || 'Kriteria'}</th>)}<th className="p-2">Hapus</th></tr></thead><tbody>{scenario.alternatives.map((a, i) => <tr key={a.id} className="border-b border-neutral-200"><td className="p-1"><input aria-label={`Nama menu ${i + 1}`} className={field + ' w-44'} value={a.name} onChange={e => updateAlternative(a.id, { name: e.target.value })} /></td>{scenario.criteria.map(c => <td key={c.id} className="p-1"><input aria-label={`${c.name}, ${a.name}`} type="number" step="any" className={field + ' w-32'} value={a.values[c.id] ?? ''} onChange={e => updateAlternative(a.id, { values: { ...a.values, [c.id]: e.target.value } })} /></td>)}<td className="p-1"><button type="button" disabled={scenario.alternatives.length <= 2} aria-label={`Hapus ${a.name}`} className="grid h-10 w-10 place-items-center text-red-700 disabled:opacity-30" onClick={() => update({ ...scenario, alternatives: scenario.alternatives.filter(item => item.id !== a.id) })}><Trash2 size={17} /></button></td></tr>)}</tbody></table></div>
          <p className="mt-2 text-xs text-neutral-600 sm:hidden">Geser tabel ke samping untuk melihat semua kriteria.</p>
          <div className="mt-4 flex flex-wrap gap-2"><Button type="button" variant="primary" leftIcon={<Calculator size={16} />} onClick={() => { if (error) { setMessage(error); setResultVisible(false); } else { setMessage(''); setResultVisible(true); } }}>Hitung PROMETHEE</Button><Button type="button" variant="secondary" leftIcon={<Download size={16} />} onClick={download}>Ekspor Excel</Button></div>
        </section>
      </>}
      {message && <p role="status" className="rounded-lg border border-neutral-400 bg-white p-3 text-sm font-bold">{message}</p>}
      {results && scenario && <PrometheeResults scenario={scenario} pairs={results.pairs} ranking={results.ranking} />}
    </div>
  );
};
