export type Preference = 'usual' | 'u' | 'v' | 'level';
export interface Criterion {
  id: string;
  name: string;
  direction: 'benefit' | 'cost';
  weight: string;
  preference: Preference;
  q: string;
  p: string;
  scale?: { id: string; label: string; score: string }[];
}
export interface Alternative { id: string; name: string; values: Record<string, string> }
export interface Scenario { id: string; name: string; criteria: Criterion[]; alternatives: Alternative[]; updatedAt: string }
export interface PairComparison {
  from: Alternative;
  to: Alternative;
  values: { criterion: Criterion; difference: number; preference: number; contribution: number }[];
  index: number;
}
export interface Ranking { alternative: Alternative; leaving: number; entering: number; net: number }

export function validateScenario(s: Scenario): string | null {
  if (!s.name.trim()) return 'Isi nama skenario.';
  if (s.criteria.length < 1 || s.alternatives.length < 2) return 'Gunakan minimal satu kriteria dan dua menu.';
  if (s.criteria.some(c => !c.name.trim())) return 'Isi nama setiap kriteria.';
  if (s.alternatives.some(a => !a.name.trim())) return 'Isi nama setiap menu.';
  if (s.criteria.some(c => !c.weight.trim() || !Number.isFinite(Number(c.weight)) || Number(c.weight) < 0)) return 'Bobot harus berupa angka nol atau lebih.';
  if (s.criteria.reduce((sum, c) => sum + Number(c.weight), 0) <= 0) return 'Jumlah bobot harus lebih dari nol.';
  for (const c of s.criteria) {
    if (c.scale?.some(item => !item.label.trim() || !item.score.trim() || !Number.isFinite(Number(item.score)))) return `Lengkapi nama dan nilai subkriteria untuk ${c.name}.`;
    if ((c.preference === 'u' || c.preference === 'level') && (!c.q.trim() || !Number.isFinite(Number(c.q)) || Number(c.q) < 0)) return `Ambang q untuk ${c.name} harus nol atau lebih.`;
    if ((c.preference === 'v' || c.preference === 'level') && (!c.p.trim() || !Number.isFinite(Number(c.p)) || Number(c.p) <= 0)) return `Ambang p untuk ${c.name} harus lebih dari nol.`;
    if (c.preference === 'level' && Number(c.p) <= Number(c.q)) return `Ambang p untuk ${c.name} harus lebih besar dari q.`;
  }
  if (s.alternatives.some(a => s.criteria.some(c => !a.values[c.id]?.trim() || !Number.isFinite(Number(a.values[c.id]))))) return 'Isi nilai angka untuk setiap menu dan kriteria.';
  return null;
}

export function calculatePromethee(s: Scenario): { pairs: PairComparison[]; ranking: Ranking[] } {
  const error = validateScenario(s);
  if (error) throw new Error(error);
  const totalWeight = s.criteria.reduce((sum, c) => sum + Number(c.weight), 0);
  const pairs: PairComparison[] = [];
  for (const from of s.alternatives) {
    for (const to of s.alternatives) {
      if (from.id === to.id) continue;
      const values = s.criteria.map(criterion => {
        const difference = (Number(from.values[criterion.id]) - Number(to.values[criterion.id])) * (criterion.direction === 'benefit' ? 1 : -1);
        let preference = 0;
        if (criterion.preference === 'usual') preference = difference > 0 ? 1 : 0;
        if (criterion.preference === 'u') preference = difference > Number(criterion.q) ? 1 : 0;
        if (criterion.preference === 'v') preference = Math.max(0, Math.min(1, difference / Number(criterion.p)));
        if (criterion.preference === 'level') preference = difference <= Number(criterion.q) ? 0 : difference <= Number(criterion.p) ? 0.5 : 1;
        return { criterion, difference, preference, contribution: preference * Number(criterion.weight) / totalWeight };
      });
      pairs.push({ from, to, values, index: values.reduce((sum, value) => sum + value.contribution, 0) });
    }
  }
  const ranking = s.alternatives.map(alternative => {
    const leaving = pairs.filter(pair => pair.from.id === alternative.id).reduce((sum, pair) => sum + pair.index, 0) / (s.alternatives.length - 1);
    const entering = pairs.filter(pair => pair.to.id === alternative.id).reduce((sum, pair) => sum + pair.index, 0) / (s.alternatives.length - 1);
    return { alternative, leaving, entering, net: leaving - entering };
  }).sort((a, b) => b.net - a.net);
  return { pairs, ranking };
}

export function csvExport(s: Scenario): string {
  const { pairs, ranking } = calculatePromethee(s);
  const totalWeight = s.criteria.reduce((sum, c) => sum + Number(c.weight), 0);
  const rows: (string | number)[][] = [
    ['SIMULASI PROMETHEE II'], ['Skenario', s.name],
    ['Bobot dinormalisasi dengan membagi setiap bobot dengan total bobot. Selisih positif berarti menu A lebih baik.'],
    [], ['KRITERIA'], ['Kriteria', 'Arah', 'Bobot', 'Bobot ternormalisasi', 'Fungsi', 'q', 'p'],
    ...s.criteria.map(c => [c.name, c.direction, Number(c.weight), Number(c.weight) / totalWeight, c.preference, c.q, c.p]),
    [], ['SKALA PENILAIAN'], ['Kriteria', 'Subkriteria', 'Nilai'],
    ...s.criteria.flatMap(c => (c.scale || []).map(item => [c.name, item.label, Number(item.score)])),
    [], ['DATA MENU'], ['Menu', ...s.criteria.map(c => c.name)],
    ...s.alternatives.map(a => [a.name, ...s.criteria.map(c => Number(a.values[c.id]))]),
    [], ['PERBANDINGAN BERPASANGAN'], ['Menu A', 'Menu B', 'Kriteria', 'Selisih terarah', 'Preferensi', 'Bobot ternormalisasi', 'Kontribusi', 'Indeks preferensi pasangan'],
    ...pairs.flatMap(pair => pair.values.map(v => [pair.from.name, pair.to.name, v.criterion.name, v.difference, v.preference, Number(v.criterion.weight) / totalWeight, v.contribution, pair.index])),
    [], ['MATRIKS INDEKS PREFERENSI'], ['Dari / ke', ...s.alternatives.map(a => a.name)],
    ...s.alternatives.map(a => [a.name, ...s.alternatives.map(b => a.id === b.id ? '-' : pairs.find(pair => pair.from.id === a.id && pair.to.id === b.id)!.index)]),
    [], ['HASIL'], ['Peringkat', 'Menu', 'Leaving flow', 'Entering flow', 'Net flow'],
    ...ranking.map(r => [ranking.findIndex(item => item.net === r.net) + 1, r.alternative.name, r.leaving, r.entering, r.net]),
  ];
  return '\uFEFF' + rows.map(row => row.map(value => {
    const cell = typeof value === 'number' ? String(value).replace('.', ',') : String(value);
    const safe = typeof value === 'string' && /^[\t\r\n ]*[=+\-@]/.test(cell) ? "'" + cell : cell;
    return '"' + safe.replace(/"/g, '""') + '"';
  }).join(';')).join('\r\n');
}
