import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractShdDayBlocks, completeFullYearWithZeroAndDates, detectAnomalies, buildYearFromObsAndPre } from './tideParser.ts';
import type { TidePoint } from '../types.ts';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const block = (y: number, m: number, d: number, vals: number[]) =>
  [String(y), String(m), String(d), ...vals.map(String), String(sum(vals)), (sum(vals) / 24).toFixed(3)];

test('bacaan jam rendah (65, 8, 10) tidak disalah anggap tajuk tarikh 3 baris', () => {
  const day1 = [120, 100, 80, 65, 8, 10, 30, 60, 90, 120, 140, 150, 145, 130, 110, 90, 70, 50, 40, 45, 60, 80, 100, 115];
  const day2 = Array.from({ length: 24 }, (_, h) => 100 + h);
  const txt = ['74061', ...block(2022, 1, 1, day1), ...block(2022, 1, 2, day2)].join('\n');
  const blocks = extractShdDayBlocks(txt);
  assert.equal(blocks.length, 2);
  assert.deepEqual([blocks[0].year, blocks[0].month, blocks[0].day], [2022, 1, 1]);
  assert.deepEqual(blocks[0].readings, day1);
  assert.equal(blocks[0].statedSum, sum(day1));
  assert.deepEqual([blocks[1].year, blocks[1].month, blocks[1].day], [2022, 1, 2]);
  assert.deepEqual(blocks[1].readings, day2);
});

test('tajuk tarikh 3 baris tahun 2 digit masih diterima di antara hari', () => {
  const v = Array.from({ length: 24 }, () => 200);
  const txt = ['95', '7', '1', ...v.map(String), '4800', '200.000', '95', '7', '2', ...v.map(String)].join('\n');
  const blocks = extractShdDayBlocks(txt);
  assert.deepEqual(blocks.map((b) => [b.year, b.month, b.day, b.readings.length]), [
    [1995, 7, 1, 24],
    [1995, 7, 2, 24],
  ]);
});

test('lengkapkan setahun tidak mencipta ramalan sintetik', () => {
  const pts: TidePoint[] = [{ y: 2022, m: 1, d: 1, h: 0, val: 150, predVal: null, label: '' }];
  const res = completeFullYearWithZeroAndDates(pts, 2022, 'zero_pad');
  assert.equal(res.points.length, 365 * 24);
  assert.ok(res.points.every((p) => p.predVal === null), 'predVal mesti kekal null tanpa fail ramalan');
  assert.equal(res.points[0].val, 150);
});

test('hari bertanda "0,0" dan #N/A: jam kosong menjadi null, bukan 0 cm', () => {
  const zeros = Array(11).fill('0');
  const good = [269, 287, 301, 308, 305, 296, 275, 251, 231, 232, 253, 288, 322];
  const txt = ['74005', '2025,02,02', ...zeros, ...good.map(String), '0,0',
    '2025,03,02', ...Array(12).fill('#N/A'), ...good.slice(0, 12).map(String), '#N/A'].join('\n');
  const blocks = extractShdDayBlocks(txt);
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0].readings.slice(0, 11), Array(11).fill(null));
  assert.deepEqual(blocks[0].readings.slice(11), good);
  assert.deepEqual(blocks[1].readings.slice(0, 12), Array(12).fill(null));
  assert.equal(blocks[1].readings[12], 269);
});

test('lengkapkan setahun mod zero_pad: jam kosong kekal null (eksport tetap tulis 0)', () => {
  const pts: TidePoint[] = [{ y: 2024, m: 12, d: 1, h: 0, val: 376, predVal: null, label: '' }];
  const res = completeFullYearWithZeroAndDates(pts, 2024, 'zero_pad');
  assert.equal(res.points.length, 366 * 24);
  assert.equal(res.points.filter((p) => p.val !== null).length, 1);
  assert.ok(!res.points.some((p) => p.val === 0), 'tiada 0 cm palsu dalam ruang kerja');
});


test('spike: air pasang besar yang licin (>50 cm/jam) bukan ralat; lonjakan sebenar dikesan', () => {
  const mk = (vals: number[]): TidePoint[] => vals.map((v, h) => ({ y: 2025, m: 4, d: 29, h, val: v, predVal: null, label: '' }));
  // Sandakan 29/04/2025 jam 13-19: turun 52 cm/jam secara licin
  const smooth = detectAnomalies(mk([400, 380, 341, 289, 237, 186, 157, 159]));
  assert.equal(smooth.filter((a) => a.type === 'spike').length, 0);
  const spiky = detectAnomalies(mk([300, 305, 310, 390, 315, 320, 322, 325]));
  assert.equal(spiky.filter((a) => a.type === 'spike').length, 1);
});

test('gabung tahun: jam kosong null, data tahun lain tidak dipinjam, fail bercanggah dilaporkan', () => {
  const v = (b: number) => Array.from({ length: 24 }, (_, h) => b + h);
  const res = buildYearFromObsAndPre([], [
    { year: 2024, month: 12, day: 5, readings: v(200), srcName: 'a.txt' },
    { year: 2025, month: 12, day: 6, readings: [...v(250).slice(0, 12), ...Array(12).fill(null)], srcName: 'a.txt' },
    { year: 2025, month: 12, day: 6, readings: v(260), srcName: 'b.txt' },
  ], 2025);
  assert.equal(res.points.length, 365 * 24);
  assert.ok(!res.points.some((p) => p.val === 0), 'tiada 0 cm palsu');
  assert.equal(res.points.filter((p) => p.m === 12 && p.d === 5 && p.val !== null).length, 0, 'Dis 2024 tidak mengisi Dis 2025');
  const d6 = res.points.filter((p) => p.m === 12 && p.d === 6);
  assert.equal(d6[0].val, 250, 'bacaan fail pertama dikekalkan');
  assert.equal(d6[23].val, 283, 'jam kosong fail pertama diisi oleh fail kedua');
  assert.equal(res.conflictPairs.get('a.txt ↔ b.txt'), 12);
  assert.equal(res.otherYearDays.get(2024), 1);
});

test('graf: pengurangan titik kekalkan puncak, lembah & sempadan jurang', async () => {
  const { decimateIndices } = await import('./chartDecimate.ts');
  const pts: TidePoint[] = [];
  for (let i = 0; i < 3 * 8760; i++) {
    const gap = i >= 5000 && i < 5400; // jurang 400 jam
    pts.push({ y: 2023 + Math.floor(i / 8760), m: 1, d: 1, h: i % 24, label: '',
      val: gap ? null : Math.round(280 + 120 * Math.sin((2 * Math.PI * i) / 12.42)), predVal: null });
  }
  const idx = decimateIndices(pts, 1000)!;
  assert.ok(idx.length < pts.length / 5, `dikurangkan (${idx.length})`);
  const vals = pts.filter((p) => p.val !== null).map((p) => p.val as number);
  const kept = idx.map((i) => pts[i].val).filter((v): v is number => v !== null);
  assert.equal(Math.max(...kept), Math.max(...vals));
  assert.equal(Math.min(...kept), Math.min(...vals));
  assert.ok(idx.includes(4999) && idx.includes(5000) && idx.includes(5399) && idx.includes(5400), 'sempadan jurang dikekalkan');
  assert.equal(decimateIndices(pts.slice(0, 744), 1000), null, 'sebulan: lukis semua titik');
});
