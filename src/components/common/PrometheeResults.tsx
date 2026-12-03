import React from 'react';
import type { PairComparison, Ranking, Scenario } from '../../lib/promethee';

const fmt = (n: number) => n.toLocaleString('id-ID', { maximumFractionDigits: 6 });
const box = 'rounded-xl border border-[#625f54] bg-white p-4 sm:p-5';
const table = 'w-full min-w-max border-collapse text-left text-sm';
const th = 'border border-neutral-300 bg-[#FFF8E7] px-3 py-2';
const td = 'border border-neutral-300 px-3 py-2';

export function PrometheeResults({ scenario, pairs, ranking }: { scenario: Scenario; pairs: PairComparison[]; ranking: Ranking[] }) {
  const totalWeight = scenario.criteria.reduce((sum, c) => sum + Number(c.weight), 0);
  const equalWeights = scenario.criteria.every(c => Number(c.weight) === Number(scenario.criteria[0].weight));
  return (
    <div className="space-y-4">
      <section className={box}>
        <h2 className="font-display text-lg font-bold">4. Nilai preferensi kriteria</h2>
        <p className="mt-1 text-sm text-neutral-600">x adalah selisih terarah A terhadap B. P(x) dihitung dengan fungsi preferensi masing-masing kriteria.</p>
        <div className="mt-3 overflow-x-auto"><table className={table}><thead><tr><th className={th} rowSpan={2}>Kriteria</th>{pairs.map(pair => <th key={pair.from.id + pair.to.id} colSpan={2} className={th}>{pair.from.name} → {pair.to.name}</th>)}</tr><tr>{pairs.map(pair => <React.Fragment key={pair.from.id + pair.to.id}><th className={th}>x</th><th className={th}>P(x)</th></React.Fragment>)}</tr></thead><tbody>{scenario.criteria.map((criterion, i) => <tr key={criterion.id}><th className={td}>K{i + 1} · {criterion.name}</th>{pairs.map(pair => <React.Fragment key={pair.from.id + pair.to.id}><td className={td}>{fmt(pair.values[i].difference)}</td><td className={td}>{fmt(pair.values[i].preference)}</td></React.Fragment>)}</tr>)}</tbody></table></div>
      </section>
      <section className={box}>
        <h2 className="font-display text-lg font-bold">5. Indeks preferensi multikriteria</h2>
        <p className="mt-1 text-sm text-neutral-600">{equalWeights ? 'Bobot setiap kriteria sama, sehingga indeks adalah rata-rata nilai preferensi.' : `Indeks dihitung dengan bobot tiap kriteria. Total bobot saat ini ${fmt(totalWeight)}.`}</p>
        <div className="mt-3 space-y-1 text-sm">{pairs.map(pair => <p key={pair.from.id + pair.to.id} className="break-words">{pair.from.name} → {pair.to.name} = 1/{equalWeights ? scenario.criteria.length : fmt(totalWeight)} × ({pair.values.map(v => equalWeights ? fmt(v.preference) : `${fmt(v.preference)} × ${fmt(Number(v.criterion.weight))}`).join(' + ')}) = <b>{fmt(pair.index)}</b></p>)}</div>
        <div className="mt-3 overflow-x-auto"><table className={table}><thead><tr><th className={th}>Dari / ke</th>{scenario.alternatives.map(a => <th key={a.id} className={th}>{a.name}</th>)}</tr></thead><tbody>{scenario.alternatives.map(a => <tr key={a.id}><th className={th}>{a.name}</th>{scenario.alternatives.map(b => <td key={b.id} className={td}>{a.id === b.id ? '—' : fmt(pairs.find(pair => pair.from.id === a.id && pair.to.id === b.id)!.index)}</td>)}</tr>)}</tbody></table></div>
      </section>
      <section className={box}>
        <h2 className="font-display text-lg font-bold">6. Leaving flow</h2>
        <p className="mt-1 text-sm text-neutral-600">Leaving flow adalah rata-rata indeks pada baris setiap menu.</p>
        <div className="mt-3 space-y-2 text-sm">{scenario.alternatives.map(a => {
          const result = ranking.find(r => r.alternative.id === a.id)!;
          const leaving = pairs.filter(pair => pair.from.id === a.id);
          return <p key={a.id} className="rounded-lg bg-[#fffdf7] p-3 break-words"><b>{a.name}</b> = 1 / ({scenario.alternatives.length} − 1) × ({leaving.map(p => fmt(p.index)).join(' + ')}) = <b>{fmt(result.leaving)}</b></p>;
        })}</div>
      </section>
      <section className={box}>
        <h2 className="font-display text-lg font-bold">7. Entering flow</h2>
        <p className="mt-1 text-sm text-neutral-600">Entering flow adalah rata-rata indeks pada kolom setiap menu.</p>
        <div className="mt-3 space-y-2 text-sm">{scenario.alternatives.map(a => {
          const result = ranking.find(r => r.alternative.id === a.id)!;
          const entering = pairs.filter(pair => pair.to.id === a.id);
          return <p key={a.id} className="rounded-lg bg-[#fffdf7] p-3 break-words"><b>{a.name}</b> = 1 / ({scenario.alternatives.length} − 1) × ({entering.map(p => fmt(p.index)).join(' + ')}) = <b>{fmt(result.entering)}</b></p>;
        })}</div>
      </section>
      <section className={box}>
        <h2 className="font-display text-lg font-bold">8. Net flow</h2>
        <p className="mt-1 text-sm text-neutral-600">Net flow adalah leaving flow dikurangi entering flow.</p>
        <div className="mt-3 space-y-2 text-sm">{scenario.alternatives.map(a => {
          const result = ranking.find(r => r.alternative.id === a.id)!;
          return <p key={a.id} className="rounded-lg bg-[#fffdf7] p-3 break-words"><b>{a.name}</b> = {fmt(result.leaving)} − {fmt(result.entering)} = <b>{fmt(result.net)}</b></p>;
        })}</div>
        <p className="mt-2 text-xs text-neutral-600">Angka ditampilkan hingga 6 desimal. Perhitungan menggunakan nilai lengkap sebelum pembulatan.</p>
      </section>
      <section className={box}>
        <h2 className="font-display text-lg font-bold">9. Hasil menu unggulan</h2>
        <p className="mt-1 text-sm text-neutral-600">Menu dengan net flow tertinggi menempati peringkat pertama. Nilai sama mendapat peringkat yang sama.</p>
        <div className="mt-3 overflow-x-auto"><table className={table}><thead><tr>{['Peringkat', 'Menu', 'Leaving flow', 'Entering flow', 'Net flow'].map(label => <th key={label} className={th}>{label}</th>)}</tr></thead><tbody>{ranking.map(r => <tr key={r.alternative.id}><td className={td}>{ranking.findIndex(item => item.net === r.net) + 1}</td><td className={td}>{r.alternative.name}</td><td className={td}>{fmt(r.leaving)}</td><td className={td}>{fmt(r.entering)}</td><td className={td}><b>{fmt(r.net)}</b></td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
