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
