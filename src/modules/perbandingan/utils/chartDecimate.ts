import type { TidePoint } from '../types';

/**
 * Pilih indeks titik yang perlu dilukis bila bilangan titik jauh melebihi lebar piksel graf
 * (cth. paparan setahun 8,760 jam atau banyak tahun sekaligus).
 *
 * Bagi setiap baldi (≈ ½ piksel) indeks nilai MIN dan MAX cerapan & ramalan dikekalkan, jadi
 * puncak air pasang dan surut tidak pernah hilang. Sempadan jurang (null) juga dikekalkan
 * supaya garis tetap terputus di tempat yang betul.
 *
 * Pulangkan null jika tiada pengurangan diperlukan (lukis semua titik).
 */
export function decimateIndices(points: TidePoint[], plotWidthPx: number): number[] | null {
  const n = points.length;
  const bucket = Math.floor(n / Math.max(1, plotWidthPx * 2));
  if (bucket < 2) return null;

  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  const obsNull = (i: number) => points[i].val === null || points[i].val === undefined;
  const preNull = (i: number) => points[i].predVal === null || points[i].predVal === undefined;

  // Sempadan jurang: titik terakhir sebelum & pertama selepas setiap perubahan ada/tiada data
  for (let i = 1; i < n; i++) {
    if (obsNull(i) !== obsNull(i - 1) || preNull(i) !== preNull(i - 1)) {
      keep[i] = 1;
      keep[i - 1] = 1;
    }
  }

  for (let s = 0; s < n; s += bucket) {
    const e = Math.min(n, s + bucket);
    let oMin = -1, oMax = -1, pMin = -1, pMax = -1;
    for (let i = s; i < e; i++) {
      const v = points[i].val;
      if (v !== null && v !== undefined) {
        if (oMin < 0 || v < (points[oMin].val as number)) oMin = i;
        if (oMax < 0 || v > (points[oMax].val as number)) oMax = i;
      }
      const pv = points[i].predVal;
      if (pv !== null && pv !== undefined) {
        if (pMin < 0 || pv < (points[pMin].predVal as number)) pMin = i;
        if (pMax < 0 || pv > (points[pMax].predVal as number)) pMax = i;
      }
    }
    if (oMin >= 0) keep[oMin] = 1;
    if (oMax >= 0) keep[oMax] = 1;
    if (pMin >= 0) keep[pMin] = 1;
    if (pMax >= 0) keep[pMax] = 1;
  }

  const out: number[] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(i);
  return out;
}
