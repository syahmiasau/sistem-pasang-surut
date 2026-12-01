import test from 'node:test';
import assert from 'node:assert/strict';
import { renderSvg, normalise, DEFAULT } from './engine.ts';

// Nilai rujukan dijana oleh renderer.py asal (Editor Infografik v3)
test('kedudukan aras lalai sama seperti renderer.py', () => {
  const r = renderSvg({}, 'city.png');
  assert.deepEqual(r.positions, { bm: 624, ehw: 530, mhws: 490, mhwn: 430, msl: 400, lsd: 375, mlwn: 350, mlws: 290, datum: 266, elw: 244, chart: 222, zero: 190 });
  assert.ok(Math.abs(r.title.source_x - 319.85757575746914) < 1e-6);
  assert.ok(Math.abs(r.title.source_y - 814.5612794612795) < 1e-6);
});

test('aras tambahan diletakkan seperti renderer.py', () => {
  const r = renderSvg({
    ...DEFAULT, ehw_date: 'MEI 2022', elw_date: '(JUN 2023)',
    fonts: { title: 27, subtitle: 14, english: 12, values: 12, labels: 11, note: 9.5 },
    extras: [{ label: 'Aras tambahan A', value: 2.1 }, { label: 'Aras tambahan B', value: 2.155 }],
  }, 'city.png');
  assert.deepEqual(r.positions, { bm: 624, ehw: 559.09, mhws: 526.54, mhwn: 480.75, msl: 448.82, lsd: 402.19, mlwn: 352.85, mlws: 308.53, datum: 280.52, elw: 255.21, chart: 227.81, zero: 190, extra_0: 379.51, extra_1: 424.85 });
  assert.equal(r.config.elw_date, 'JUN 2023');
});

test('nilai sama ditolak', () => {
  assert.throws(() => normalise({ ...DEFAULT, extras: [{ label: 'X', value: 2.235 }] }), /nilai sama/);
});
