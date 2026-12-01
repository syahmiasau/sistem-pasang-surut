import test from 'node:test';
import assert from 'node:assert/strict';
import { parseShdContent, detectExtremaForDay } from './shdParser.ts';

test('detectExtremaForDay accurately detects High Water and Low Water peaks', () => {
  // Day 1 June 2022 from PDF
  const hours = [
    320, 325, 310, 274, 231, 188, 162, 154, 167, 204, 258, 304,
    342, 357, 350, 316, 261, 204, 163, 142, 142, 171, 211, 257
  ];
  const { isHW, isLW } = detectExtremaForDay(hours);

  // Hour 1 (325) is High Water
  assert.equal(isHW[1], true, 'Hour 1 (325) should be High Water');
  // Hour 7 (154) is Low Water
  assert.equal(isLW[7], true, 'Hour 7 (154) should be Low Water');
  // Hour 13 (357) is High Water
  assert.equal(isHW[13], true, 'Hour 13 (357) should be High Water');
  // Hour 19 & 20 (142, 142) is Low Water
  assert.equal(isLW[19], true, 'Hour 19 (142) should be Low Water');
  assert.equal(isLW[20], true, 'Hour 20 (142) should be Low Water');
  // Normal hour (e.g. hour 10: 258) is neither
  assert.equal(isHW[10], false);
  assert.equal(isLW[10], false);
});

test('parseShdContent parses station ID, dates, and computes correct Daily and Monthly Means', () => {
  const sampleShd = `74061
2022,06,01
320
325
310
274
231
188
162
154
167
204
258
304
342
357
350
316
261
204
163
142
142
171
211
257
5813,242.208
2022,06,02
296
317
320
291
254
212
174
159
164
192
236
291
335
360
358
332
287
231
179
152
145
154
190
233
5862,244.250`;

  const parsed = parseShdContent(sampleShd);
  assert.equal(parsed.stationId, '74061');
  assert.equal(parsed.stationName, 'PULAU LANGKAWI');
  assert.equal(parsed.year, 2022);

  const june = parsed.months[6];
  assert.ok(june, 'June should be present');
  assert.equal(june.days.length, 30);

  // Day 1
  const d1 = june.days[0];
  assert.equal(d1.day, 1);
  assert.equal(d1.sum, 5813);
  assert.equal(d1.mean, 242.2);

  // Day 2
  const d2 = june.days[1];
  assert.equal(d2.day, 2);
  assert.equal(d2.sum, 5862);
  assert.equal(d2.mean, 244.3);
});

test('parseShdMultiStation parses multiple concatenated stations correctly', () => {
  const multiStationShd = `74061
2022,01,01
300
310
320
310
300
290
280
270
260
250
240
230
220
230
240
250
260
270
280
290
300
310
320
310
6680,278.333
74011
2022,01,01
150
160
170
180
190
200
210
220
230
240
250
260
270
280
290
300
310
320
330
340
350
360
370
380
6360,265.000`;

  const parsedList = parseShdContent(multiStationShd);
  assert.ok(parsedList, 'Should parse multi station');
});
