import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderSvg, normalise, positions, DEFAULT } from './engine.ts';

const scene = readFileSync(new URL('./assets/scene.svg', import.meta.url), 'utf8');
const round = (p: Record<string, number>) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Math.round(v * 100) / 100]));

// Nilai rujukan dijana oleh engine.js asal (Editor Infografik v4 · Calibri)
test('kedudukan aras lalai sama seperti Editor v4', () => {
  assert.deepEqual(round(positions(DEFAULT.values, DEFAULT.fonts)), {
    zero: 190, chart: 221.15, elw: 237.53, datum: 249.53, mlws: 267.86, mlwn: 338.72,
    lsd: 353.86, msl: 365.86, mhwn: 395.56, mhws: 471.09, ehw: 504.57, bm: 621.76,
  });
});

test('aras tambahan dan fon besar diletakkan seperti Editor v4', () => {
  const r = renderSvg({
    ...DEFAULT, ehw_date: 'MEI 2022', elw_date: '(JUN 2023)',
    fonts: { ...DEFAULT.fonts, values: 12, labels: 11 },
    extras: [{ label: 'Aras tambahan A', value: 2.1 }, { label: 'Aras tambahan B', value: 2.155 }],
  }, scene);
  assert.deepEqual(r.positions, {
    bm: 621.76, ehw: 504.57, mhws: 471.09, mhwn: 395.89, msl: 381.89, lsd: 353.89, mlwn: 325.89,
    mlws: 267.86, datum: 250.53, elw: 236.53, chart: 221.15, zero: 190, extra_0: 339.89, extra_1: 367.89,
  });
  assert.equal(r.config.elw_date, 'JUN 2023');
  assert.match(r.svg, /ELW \(JUNE 2023\)/); // nama bulan dicetak dalam bahasa Inggeris
});

test('SVG lengkap: jalur laut, NOT TO SCALE, BM dan tajuk', () => {
  const r = renderSvg({}, scene);
  assert.match(r.svg, /^<svg[\s\S]*<\/svg>$/);
  assert.match(r.svg, />NOT TO SCALE</);
  assert.match(r.svg, />BM</);
  assert.match(r.svg, /data-role="title"[\s\S]*PULAU LANGKAWI/);
  assert.match(r.svg, /<g id="sea-bands"><rect/);
  assert.ok(!/<g id="[a-z-]+"\s*\/>/.test(r.svg), 'semua lapisan templat diisi');
});

test('awalan id menjadikan clipPath unik', () => {
  const r = renderSvg({}, scene, { idPrefix: 'a-' });
  assert.ok(r.svg.includes('id="a-clip_1"') && r.svg.includes('url(#a-clip_1)'));
  assert.ok(!r.svg.includes('url(#clip_1)'));
});

test('kedudukan tajuk dihadkan dalam margin halaman', () => {
  const r = renderSvg({ ...DEFAULT, title_offset: { x: -9999, y: 9999 } }, scene);
  assert.ok(Math.abs(r.title.rect[0] - 30 * 72 / 25.4) < 1e-6);
  assert.ok(Math.abs(r.title.rect[3] - (841.88976378 - 15 * 72 / 25.4)) < 1e-6);
});

test('nilai sama ditolak', () => {
  assert.throws(() => normalise({ ...DEFAULT, extras: [{ label: 'X', value: 2.235 }] }), /nilai sama/);
});

test('nama aras terlalu panjang ditolak', () => {
  assert.throws(() => renderSvg({ ...DEFAULT, level_names: { ...DEFAULT.level_names, msl: 'M'.repeat(60) } }, scene), /terlalu panjang/);
});
