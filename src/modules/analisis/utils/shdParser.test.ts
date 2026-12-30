import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseShdContent } from './shdParser.ts';

test('parseShdContent correctly parses SHD22 file and extracts station, years, and statistics', () => {
  const filePath = path.join(process.cwd(), 'public/assets/SHD22_Langkawi.TXT');
  const rawContent = fs.readFileSync(filePath, 'utf-8');

  const result = parseShdContent(rawContent);

  // Assert station ID and Name
  assert.equal(result.stationId, '74061');
  assert.equal(result.stationName, 'PULAU LANGKAWI');

  // Assert available years (contains 2021, 2022, 2023)
  assert.ok(result.availableYears.includes(2022));
  assert.ok(result.availableYears.includes(2021));
  assert.ok(result.availableYears.includes(2023));

  // Check Year 2022 statistics
  const year2022 = result.yearsData[2022];
  assert.ok(year2022, 'Year 2022 dataset should exist');
  assert.equal(year2022.monthlySummaries.length, 12);

  // Check Month 1 (Jan 2022)
  const jan = year2022.monthlySummaries[0];
  assert.equal(jan.month, 1);
  assert.equal(jan.monthNameMs, 'JAN');
  assert.ok(jan.highestM !== null && jan.highestM > 3.0, 'Jan highest tide level should be > 3m');
  assert.ok(jan.lowestM !== null && jan.lowestM < 1.0, 'Jan lowest tide level should be < 1m');
  assert.ok(jan.meanM !== null && jan.meanM > 2.0, 'Jan mean sea level should be > 2m');

  // In 2022, September (month 9) had sensor downtime between days 4-26, so it should be marked as incomplete
  const sep = year2022.monthlySummaries[8];
  assert.equal(sep.month, 9);
  assert.equal(sep.isIncomplete, true, 'September 2022 should be marked incomplete due to missing sensor days');

  // Check annual statistics
  assert.ok(year2022.annualMeanM !== null && year2022.annualMeanM > 2.2);
  assert.ok(year2022.annualHighestM !== null && year2022.annualHighestM >= 4.0);
  assert.ok(year2022.annualHighestMonth !== null);
});

import { findStationFromFileName, resolveStation, getTableStationName, findStationByName } from './tideStations.ts';

test('nilai buku Langkawi 2022 tepat seperti laporan (tertinggi/terendah/purata, cm)', () => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'public/assets/SHD22_Langkawi.TXT'), 'utf-8');
  const y = parseShdContent(raw, { fileName: 'SHD22_Langkawi.TXT' }).yearsData[2022];
  const hi = y.monthlySummaries.map((m) => Math.round(m.highestM! * 100));
  const lo = y.monthlySummaries.map((m) => Math.round(m.lowestM! * 100));
  const mean = y.monthlySummaries.map((m) => (m.meanM! * 100).toFixed(1));
  assert.deepEqual(hi, [377, 375, 379, 391, 410, 383, 392, 405, 389, 401, 401, 388]);
  assert.deepEqual(lo, [85, 68, 67, 87, 112, 104, 102, 102, 105, 91, 106, 96]);
  assert.deepEqual(mean, ['218.5', '220.2', '226.8', '232.7', '245.9', '239.8', '240.7', '242.6', '242.1', '245.9', '240.5', '237.4']);
  assert.equal((y.annualMeanM! * 100).toFixed(1), '236.1');
});

test('#N/A, 0 dan hari "0,0": jam kekal di kedudukan betul & diabaikan dalam pengiraan', () => {
  const h = (b: number) => Array.from({ length: 24 }, (_, i) => b + i);
  const day1 = h(200); // jam 0..23 = 200..223
  const txt = [
    '74005',
    '2025,05,01', ...Array(3).fill('#N/A'), ...day1.slice(3).map(String), '#N/A',
    '2025,05,02', ...Array(5).fill('0'), ...day1.slice(5).map(String), '0,0',
  ].join('\n');
  const r = parseShdContent(txt, { fileName: 'sh_sdk_010525-020525.txt' });
  const d = r.yearsData[2025].days;
  assert.equal(d[0].hourlyLevelsCm.length, 24);
  assert.equal(d[0].hourlyLevelsCm[3], 203, 'jam 03:00 kekal 203 (dahulu beranjak ke jam 00)');
  assert.equal(d[0].validHoursCount, 21);
  assert.equal(d[1].validHoursCount, 19);
  const may = r.yearsData[2025].monthlySummaries[4];
  assert.equal(Math.round(may.lowestM! * 100), 203, 'terendah bukan 0');
  assert.equal(may.highestHour, 23);
  const all = [...day1.slice(3), ...day1.slice(5)];
  assert.equal(may.meanM, Number((all.reduce((a, b) => a + b, 0) / all.length / 100).toFixed(3)));
});

test('banyak fail / hari bertindih digabung sekali sahaja (tidak dikira dua kali)', () => {
  const day = Array.from({ length: 24 }, (_, i) => String(250 + i));
  const a = ['74005', '2025,10,21', ...day, '6276,261.500'].join('\n');
  const b = ['28838', '2025,10,21', ...day, '6276,261.500', '2025,10,22', ...day, '6276,261.500'].join('\n');
  const r = parseShdContent(a + '\n' + b, { fileName: 'sh_sdk_211025-261025.txt' });
  assert.equal(r.yearsData[2025].days.length, 2);
  assert.equal(r.duplicateDays, 1);
  assert.equal(r.conflictHours, 0);
  assert.equal(r.yearsData[2025].monthlySummaries[9].validDays, 2);
});

test('stesen dikenal pasti daripada nama fail (21 STAPS)', () => {
  assert.equal(findStationFromFileName('sh_sdk_010525-270525.txt')?.name, 'SANDAKAN');
  assert.equal(findStationFromFileName('SHD22_Langkawi.TXT')?.name, 'PULAU LANGKAWI');
  assert.equal(findStationFromFileName('SHD24_Tg Gelang.txt')?.name, 'TANJUNG GELANG');
  assert.equal(findStationFromFileName('shd_kotakinabalu_2024.txt')?.name, 'KOTA KINABALU');
  assert.equal(findStationFromFileName('SHD2024_PortKelang.TXT')?.name, 'PELABUHAN KELANG');
  assert.equal(findStationFromFileName('data_2025.txt'), null);
  assert.equal(resolveStation('74005', 'data.txt').source, 'unknown');
  assert.equal(resolveStation('74061', 'data.txt').name, 'PULAU LANGKAWI');
  assert.equal(parseShdContent('74005\n2025,05,01\n' + Array(24).fill('250').join('\n'), { fileName: 'x_sdk.txt' }).stationName, 'SANDAKAN');
  assert.equal(getTableStationName('PULAU LANGKAWI'), 'LANGKAWI');
  assert.equal(findStationByName('Tg. Pengelih')?.name, 'TANJUNG PENGELIH');
});
