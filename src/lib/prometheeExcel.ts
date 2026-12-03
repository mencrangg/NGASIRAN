import type { Worksheet } from 'exceljs';
import { calculatePromethee, type Scenario } from './promethee';

type Cell = string | number | null;

export async function createPrometheeWorkbook(scenario: Scenario): Promise<ArrayBuffer> {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'NGASIRAN';
  workbook.created = new Date();
  const { pairs, ranking } = calculatePromethee(scenario);
  const total = scenario.criteria.reduce((sum, c) => sum + Number(c.weight), 0);
  const columnCount = Math.max(8, scenario.criteria.length + 1, scenario.alternatives.length + 1);
  const ws: Worksheet = workbook.addWorksheet('Menu Unggulan', { views: [{ state: 'frozen', ySplit: 2 }] });
  ws.columns = Array.from({ length: columnCount }, (_, i) => ({ width: i === 0 ? 27 : i === 1 ? 30 : 21 }));
  ws.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };

  function title(text: string, color = 'FFFFEA00'): void {
    const row = ws.addRow([text]);
    ws.mergeCells(row.number, 1, row.number, columnCount);
    row.height = 28;
    const cell = row.getCell(1);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
    cell.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF121212' } };
    cell.alignment = { vertical: 'middle' };
  }
  function note(text: string): void {
    const row = ws.addRow([text]);
    ws.mergeCells(row.number, 1, row.number, columnCount);
    row.height = 29;
    row.getCell(1).font = { name: 'Arial', size: 10, italic: true, color: { argb: 'FF55524B' } };
    row.getCell(1).alignment = { wrapText: true, vertical: 'middle' };
  }
  function header(values: string[]): void {
    const row = ws.addRow(values);
    row.height = 32;
    row.eachCell(cell => {
      cell.font = { name: 'Arial', bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF30302D' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
  }
  function append(cells: Cell[], highlight = false): void {
    const row = ws.addRow(cells);
    const lines = cells.reduce<number>((max, value, index) => {
      const width = Number(ws.getColumn(index + 1).width) || 21;
      return typeof value === 'string' ? Math.max(max, Math.ceil(value.length / width)) : max;
    }, 1);
    row.height = Math.max(27, lines * 15);
    row.eachCell({ includeEmpty: true }, cell => {
      cell.font = { name: 'Arial', size: 10, bold: highlight, color: { argb: 'FF121212' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
      cell.border = { bottom: { style: 'hair', color: { argb: 'FFD5D0C4' } } };
      if (highlight || row.number % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: highlight ? 'FFE4F5DA' : 'FFFFF9E9' } };
      if (typeof cell.value === 'number') cell.numFmt = '#,##0.######;[Red]-#,##0.######;0';
    });
  }
  function space(): void { ws.addRow([]); }

  title('HASIL SIMULASI PROMETHEE II');
  append(['Skenario', scenario.name]);
  space();
  title('1. Kriteria dan bobot');
  header(['Kode', 'Kriteria', 'Jenis', 'Bobot', 'Bobot normal', 'Preferensi', 'Ambang q', 'Ambang p']);
  scenario.criteria.forEach((c, i) => append([
    `K${i + 1}`, c.name, c.direction === 'benefit' ? 'Benefit' : 'Cost',
    Number(c.weight), Number(c.weight) / total,
    { usual: 'Usual', u: 'U-Shape', v: 'V-Shape', level: 'Level' }[c.preference],
    c.preference === 'u' || c.preference === 'level' ? Number(c.q) : null,
    c.preference === 'v' || c.preference === 'level' ? Number(c.p) : null,
  ]));
  space();
  title('2. Skala penilaian subkriteria');
  header(['Kode', 'Kriteria', 'Subkriteria', 'Nilai']);
  scenario.criteria.forEach((c, i) => (c.scale || []).forEach(item => append([`K${i + 1}`, c.name, item.label, Number(item.score)])));
  if (!scenario.criteria.some(c => c.scale?.length)) note('Tidak ada subkriteria yang ditambahkan.');
  space();
  title('3. Data penilaian menu');
  header(['Menu', ...scenario.criteria.map((c, i) => `K${i + 1} · ${c.name}`)]);
  scenario.alternatives.forEach(a => append([a.name, ...scenario.criteria.map(c => Number(a.values[c.id]))]));
  space();
  title('4. Nilai preferensi kriteria');
  note('Selisih terarah positif berarti menu A lebih baik. Kontribusi = P(x) × bobot normal.');
  header(['Menu A', 'Menu B', 'Kode', 'Kriteria', 'Selisih terarah', 'P(x)', 'Kontribusi']);
  pairs.forEach(pair => pair.values.forEach((value, i) => append([pair.from.name, pair.to.name, `K${i + 1}`, value.criterion.name, value.difference, value.preference, value.contribution])));
  space();
  title('5. Indeks preferensi multikriteria');
  note('Indeks adalah jumlah kontribusi tiap kriteria. Baris menunjukkan menu A dan kolom menunjukkan menu B.');
  header(['Dari / ke', ...scenario.alternatives.map(a => a.name)]);
  scenario.alternatives.forEach(a => append([a.name, ...scenario.alternatives.map(b => a.id === b.id ? null : pairs.find(pair => pair.from.id === a.id && pair.to.id === b.id)!.index)]));
  space();
  title('6. Leaving flow');
  note('Leaving flow adalah rata-rata indeks pada baris setiap menu.');
  header(['Menu', 'Indeks yang dijumlahkan', 'Pembagi', 'Leaving flow']);
  scenario.alternatives.forEach(a => {
    const result = ranking.find(r => r.alternative.id === a.id)!;
    const indexes = pairs.filter(pair => pair.from.id === a.id).map(pair => pair.index);
    append([a.name, indexes.join(' + '), scenario.alternatives.length - 1, result.leaving]);
  });
  space();
  title('7. Entering flow');
  note('Entering flow adalah rata-rata indeks pada kolom setiap menu.');
  header(['Menu', 'Indeks yang dijumlahkan', 'Pembagi', 'Entering flow']);
  scenario.alternatives.forEach(a => {
    const result = ranking.find(r => r.alternative.id === a.id)!;
    const indexes = pairs.filter(pair => pair.to.id === a.id).map(pair => pair.index);
    append([a.name, indexes.join(' + '), scenario.alternatives.length - 1, result.entering]);
  });
  space();
  title('8. Net flow');
  note('Net flow = leaving flow − entering flow.');
  header(['Menu', 'Leaving flow', 'Entering flow', 'Net flow']);
  scenario.alternatives.forEach(a => {
    const result = ranking.find(r => r.alternative.id === a.id)!;
    append([a.name, result.leaving, result.entering, result.net]);
  });
  space();
  title('9. Hasil menu unggulan');
  header(['Peringkat', 'Menu', 'Leaving flow', 'Entering flow', 'Net flow']);
  ranking.forEach(r => {
    const rank = ranking.findIndex(item => item.net === r.net) + 1;
    append([rank, r.alternative.name, r.leaving, r.entering, r.net], rank === 1);
  });
  return workbook.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}
