import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractShdDayBlocks, completeFullYearWithZeroAndDates } from './tideParser.ts';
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
