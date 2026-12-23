/** Ujian modul Pasut (public/pasut/index.html) dengan pasang surut sintetik; tiada data luar. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MALAYSIA_TIDE_STATIONS } from '../tcurve/data/stationsRegistry.ts';

const html = readFileSync(new URL('../../../public/pasut/index.html', import.meta.url), 'utf8');
const engine = html.match(/<script id="eng">([\s\S]*?)<\/script>/)![1];
const E = new Function(`${engine};return {analyse,predict,highLow,parseTide,detectOutliers,speedOf}`)();

const TRUE = ([['M2', 1.4, 284], ['S2', 0.7, 326], ['N2', 0.27, 276], ['K2', 0.19, 322], ['K1', 0.19, 265], ['O1', 0.035, 45], ['P1', 0.063, 265], ['M4', 0.06, 81]] as const)
  .map(([name, amp, g]) => ({ name, amp, g }));
const t0 = Date.UTC(2024, 0, 1);
const hours = (days: number) => Array.from({ length: days * 24 }, (_, i) => t0 + i * 36e5);

test('laju juzuk utama sepadan dengan nilai terbitan', () => {
  for (const [n, v] of [['M2', 28.9841042], ['K1', 15.0410686], ['O1', 13.9430356], ['N2', 28.4397295], ['M4', 57.9682085]] as const) {
    assert.ok(Math.abs(E.speedOf(n) - v) < 1e-6, n);
  }
});

test('analisis setahun mendapatkan semula juzuk dan MSL', () => {
  const t = hours(366);
  const r = E.analyse(t, Array.from(E.predict(TRUE, 3.6, t)));
  assert.ok(Math.abs(r.z0 - 3.6) < 1e-6);
  for (const c of TRUE) {
    const f = r.con.find((x: { name: string }) => x.name === c.name);
    assert.ok(Math.abs(f.amp - c.amp) < 1e-6 && Math.abs(f.g - c.g) < 1e-3, c.name);
  }
});

test('rekod pendek ditolak', () => {
  const t = hours(10);
  assert.throws(() => E.analyse(t, t.map(() => 1)), /15 hari/);
});

test('bacaan rosak dikesan', () => {
  const t = hours(60);
  const h = Array.from(E.predict(TRUE, 3.6, t)) as number[];
  h[100] = -9.99;
  h[700] += 1;
  const q = E.detectOutliers(t, h, 3);
  assert.equal(q.ok[100], 0);
  assert.equal(q.ok[700], 0);
});

test('air pasang dan surut berselang-seli', () => {
  const e = E.highLow(TRUE, 0, t0, t0 + 30 * 864e5);
  assert.ok(e.length > 110);
  for (let i = 1; i < e.length; i++) assert.notEqual(e[i].hi, e[i - 1].hi);
});

test('format fail cerapan dikenali', () => {
  for (const [s, h] of [['2009,2,12,12,0,2.178', 2.178], ['24/04/2019 08:00:00  1.234', 1.234], ['2019.04.24;08:00:00;1.9', 1.9], ['$PVTM0,01,24042019,080000,1.77,3', 1.77]] as const) {
    assert.equal(E.parseTide(s).h[0], h, s);
  }
});

test('senarai stesen sama dengan daftar stesen T CURVE', () => {
  const list = JSON.parse(html.match(/^const ST=(.*);$/m)![1]) as [string, string, number, number][];
  const deg = (s: string) => {
    const [, d, m, sec, dir] = s.match(/(\d+)° (\d+)' (\d+)" ([NSEW])/)!;
    return Number(((+d + +m / 60 + +sec / 3600) * (/[SW]/.test(dir) ? -1 : 1)).toFixed(5));
  };
  assert.deepEqual(
    list.map(([n, l, lat, lon]) => [n.toUpperCase(), l.toUpperCase(), lat, lon]),
    MALAYSIA_TIDE_STATIONS.map((s) => [s.name, s.negeri, deg(s.lat), deg(s.long)]),
  );
});
