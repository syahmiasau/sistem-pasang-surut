import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRls, detectSpikes, buildHourly, applyCorrections, toShText, suggestHourFill, shFileName } from './rls.ts';

test('baca format RLS (; dan ,) dan tukar meter → cm', () => {
  const a = parseRls('2024.11.28;00:00:00;3.12\r\n2024.11.28;00:01:00;---\r\n');
  assert.equal(a.unit, 'm');
  assert.deepEqual(a.readings.map((r) => r.cm), [312, null]);
  const b = parseRls('2026.02.04,12:26:00,2.91\nrosak\n');
  assert.equal(b.readings[0].cm, 291);
  assert.equal(b.readings[0].hh, 12);
  assert.equal(b.badLines.length, 1);
});

test('spike: beza bersebelahan > 9 cm dikesan, dengan cadangan interpolasi', () => {
  const v = [370, 372, 374, 395, 376, 378];
  const g = detectSpikes(v, 9);
  assert.equal(g.length, 1);
  assert.equal(g[0].kind, 'spike');
  assert.equal(g[0].start, 3);
  assert.equal(g[0].end, 3);
  assert.deepEqual(g[0].suggestion, [375]);
  // tepat 9 cm dibenarkan
  assert.equal(detectSpikes([100, 109, 100], 9).length, 0);
});

test('spike berbilang bacaan dan lompatan tanpa kembali', () => {
  const g = detectSpikes([100, 101, 130, 131, 102, 103], 9);
  assert.equal(g.length, 1);
  assert.equal(g[0].kind, 'spike');
  assert.deepEqual([g[0].start, g[0].end], [2, 3]);
  const s = detectSpikes([100, 101, 140, 141, 142, 143, 144, 145, 146], 9);
  assert.equal(s[0].kind, 'lompatan');
  assert.equal(s[0].suggestion, null);
  // jurang (null) tidak dikira sebagai lonjakan
  assert.equal(detectSpikes([100, null, 150], 9).length, 0);
});

test('bacaan sejam diambil TEPAT pada HH:00:00 dan pembetulan digunakan', () => {
  const txt = [
    '2025.01.01;00:00:00;1.00',
    '2025.01.01;00:30:00;1.50',
    '2025.01.01;01:00:00;---',
    '2025.01.01;01:01:00;1.10',
    '2025.01.02;00:00:00;2.00',
  ].join('\n');
  const p = parseRls(txt);
  let vals = applyCorrections(p.readings, new Map());
  const days = buildHourly(p.readings, vals);
  assert.equal(days.length, 2);
  assert.equal(days[0].hours[0], 100);
  assert.equal(days[0].hours[1], null);
  assert.equal(days[1].hours[0], 200);
  assert.equal(suggestHourFill(p.readings, vals, 2025, 1, 1, 1), 110);
  vals = applyCorrections(p.readings, new Map([[0, 99]]));
  assert.equal(buildHourly(p.readings, vals)[0].hours[0], 99);
});

test('teks SH sama format SHD: stesen, Y,M,D, 24 bacaan, jumlah,min', () => {
  const hours = Array.from({ length: 24 }, (_, h) => 200 + h);
  const txt = toShText([{ y: 2025, m: 1, d: 5, hours }], '74061');
  const lines = txt.trimEnd().split('\r\n');
  assert.equal(lines.length, 1 + 1 + 24 + 1);
  assert.equal(lines[0], '74061');
  assert.equal(lines[1], '2025,1,5');
  assert.equal(lines[2], '200');
  assert.equal(lines[26], '5076,211.500');
  const partial = toShText([{ y: 2025, m: 1, d: 6, hours: [null, ...hours.slice(1)] }], '');
  const pl = partial.trimEnd().split('\r\n');
  assert.equal(pl[1], '0');
  assert.equal(pl[pl.length - 1], '0,0');
  assert.equal(shFileName('1.rls sdk 281124-090125.CSV'), '1.rls sdk 281124-090125.SH');
});
