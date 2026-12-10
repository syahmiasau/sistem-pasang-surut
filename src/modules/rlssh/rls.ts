/**
 * RLS → SH: logik pemprosesan (tanpa UI).
 *
 * Fail RLS mentah: satu baris bagi setiap bacaan, cth.
 *   2024.11.28;00:01:00;3.12      (pemisah ; atau , atau tab; nilai dalam meter)
 *   2025.01.09;23:58:00;---       (--- = tiada bacaan)
 *
 * Keluaran SH: format sama seperti SHD (kod stesen, "Y,M,D", 24 bacaan sejam dalam cm, "jumlah,min"),
 * tetapi satu fail SH bagi setiap fail RLS.
 *
 * Bacaan sejam = bacaan TEPAT pada HH:00:00. Tiada interpolasi automatik.
 */

export interface RlsReading {
  /** Tarikh YYYY-MM-DD */
  date: string;
  y: number;
  m: number;
  d: number;
  hh: number;
  mm: number;
  ss: number;
  /** Nilai asal dalam cm (null = tiada bacaan / ---) */
  cm: number | null;
  /** Nombor baris dalam fail (bermula 1) */
  line: number;
}

export type RlsUnit = 'auto' | 'm' | 'cm';

export interface RlsParseResult {
  readings: RlsReading[];
  /** Unit yang digunakan selepas pengesanan automatik */
  unit: 'm' | 'cm';
  /** Baris yang tidak dapat dibaca */
  badLines: { line: number; text: string }[];
}

const LINE_RE =
  /^\s*(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})\s*[;,\t ]\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*[;,\t ]\s*(\S*)\s*$/;

const pad2 = (n: number) => String(n).padStart(2, '0');
export const dateKey = (y: number, m: number, d: number) => `${y}-${pad2(m)}-${pad2(d)}`;

/** Baca fail RLS mentah. */
export function parseRls(text: string, unit: RlsUnit = 'auto'): RlsParseResult {
  const rows: { r: Omit<RlsReading, 'cm'>; raw: number | null }[] = [];
  const badLines: { line: number; text: string }[] = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i];
    if (!t.trim()) continue;
    const mt = LINE_RE.exec(t);
    if (!mt) {
      badLines.push({ line: i + 1, text: t.slice(0, 120) });
      continue;
    }
    const [y, m, d, hh, mm] = [mt[1], mt[2], mt[3], mt[4], mt[5]].map(Number);
    const ss = mt[6] ? Number(mt[6]) : 0;
    const vs = mt[7];
    let raw: number | null = null;
    if (vs && !/^-+$/.test(vs) && !/^(na|nan|null)$/i.test(vs)) {
      const v = Number(vs.replace(',', '.'));
      if (Number.isFinite(v)) raw = v;
      else {
        badLines.push({ line: i + 1, text: t.slice(0, 120) });
        continue;
      }
    }
    if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) {
      badLines.push({ line: i + 1, text: t.slice(0, 120) });
      continue;
    }
    rows.push({ r: { date: dateKey(y, m, d), y, m, d, hh, mm, ss, line: i + 1 }, raw });
  }

  // Pengesanan unit: nilai berpecahan dan kecil (< 30) → meter
  let used: 'm' | 'cm' = unit === 'cm' ? 'cm' : 'm';
  if (unit === 'auto') {
    const vals = rows.map((x) => x.raw).filter((v): v is number => v !== null);
    const maxAbs = vals.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    used = vals.length > 0 && maxAbs >= 30 ? 'cm' : 'm';
  }
  const readings: RlsReading[] = rows.map(({ r, raw }) => ({
    ...r,
    cm: raw === null ? null : used === 'm' ? Math.round(raw * 100) : Math.round(raw),
  }));
  return { readings, unit: used, badLines };
}

/** Nilai berkesan selepas pembetulan pengguna (indeks → nilai baharu, null = tandakan kosong). */
export function applyCorrections(
  readings: RlsReading[],
  corrections: ReadonlyMap<number, number | null>,
): (number | null)[] {
  return readings.map((r, i) => (corrections.has(i) ? (corrections.get(i) as number | null) : r.cm));
}

export type SpikeKind = 'spike' | 'lompatan';

export interface SpikeGroup {
  /** Indeks bacaan pertama yang disyaki */
  start: number;
  /** Indeks bacaan terakhir yang disyaki (inklusif) */
  end: number;
  kind: SpikeKind;
  /** Beza terbesar (cm) antara bacaan bersebelahan */
  maxDiff: number;
  /** Cadangan nilai (interpolasi linear) bagi start..end; null jika perlu disemak manual */
  suggestion: number[] | null;
}

/**
 * Kesan spike: beza antara dua bacaan bersebelahan (baris berturutan, kedua-duanya ada nilai)
 * mestilah TIDAK melebihi `thresholdCm`.
 * - spike: nilai melonjak kemudian kembali dalam ≤ `maxSpikeLen` bacaan → cadangan interpolasi.
 * - lompatan: nilai melonjak tetapi tidak kembali → perlu semakan manual.
 */
export function detectSpikes(
  values: (number | null)[],
  thresholdCm = 9,
  maxSpikeLen = 5,
): SpikeGroup[] {
  const n = values.length;
  const jumpAt = (i: number) => {
    // lonjakan antara i-1 dan i
    if (i <= 0 || i >= n) return 0;
    const a = values[i - 1];
    const b = values[i];
    if (a === null || b === null) return 0;
    const diff = b - a;
    return Math.abs(diff) > thresholdCm ? diff : 0;
  };
  const groups: SpikeGroup[] = [];
  let i = 1;
  while (i < n) {
    const j0 = jumpAt(i);
    if (!j0) {
      i++;
      continue;
    }
    const before = values[i - 1] as number;
    // Cari bacaan yang kembali hampir ke paras sebelum lonjakan
    let back = -1;
    for (let k = i + 1; k <= Math.min(n - 1, i + maxSpikeLen); k++) {
      const v = values[k];
      if (v === null) break;
      if (Math.abs(v - before) <= thresholdCm && Math.sign(v - (values[k - 1] as number)) === -Math.sign(j0)) {
        back = k;
        break;
      }
    }
    if (back > 0) {
      const after = values[back] as number;
      const len = back - i;
      const suggestion = Array.from({ length: len }, (_, t) =>
        Math.round(before + ((after - before) * (t + 1)) / (len + 1)),
      );
      let maxDiff = 0;
      for (let k = i; k <= back; k++) maxDiff = Math.max(maxDiff, Math.abs(jumpAt(k)));
      groups.push({ start: i, end: back - 1, kind: 'spike', maxDiff, suggestion });
      i = back + 1;
    } else {
      groups.push({ start: i, end: i, kind: 'lompatan', maxDiff: Math.abs(j0), suggestion: null });
      i++;
    }
  }
  return groups;
}

export interface HourlyDay {
  date: string;
  y: number;
  m: number;
  d: number;
  /** 24 nilai sejam (cm) atau null jika tiada bacaan tepat HH:00:00 */
  hours: (number | null)[];
  /** Indeks bacaan RLS bagi setiap jam (untuk rujukan), -1 jika tiada baris */
  source: number[];
}

/** Ambil bacaan TEPAT pada HH:00:00 bagi setiap hari dalam julat fail. */
export function buildHourly(readings: RlsReading[], values: (number | null)[]): HourlyDay[] {
  if (readings.length === 0) return [];
  const byDate = new Map<string, HourlyDay>();
  // Julat tarikh penuh dari bacaan pertama hingga terakhir
  const first = readings[0];
  const last = readings[readings.length - 1];
  const start = Date.UTC(first.y, first.m - 1, first.d);
  const end = Date.UTC(last.y, last.m - 1, last.d);
  for (let t = start; t <= end; t += 86400000) {
    const dt = new Date(t);
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const d = dt.getUTCDate();
    byDate.set(dateKey(y, m, d), {
      date: dateKey(y, m, d),
      y,
      m,
      d,
      hours: Array(24).fill(null),
      source: Array(24).fill(-1),
    });
  }
  readings.forEach((r, i) => {
    if (r.mm !== 0 || r.ss !== 0) return;
    const day = byDate.get(r.date);
    if (!day) return;
    day.hours[r.hh] = values[i];
    day.source[r.hh] = i;
  });
  return Array.from(byDate.values());
}

/**
 * Cadangan untuk jam kosong: purata bacaan terdekat sebelum & selepas HH:00:00 dalam ±`windowMin` minit.
 * Hanya digunakan apabila pengguna menekan butang "Isi jam kosong".
 */
export function suggestHourFill(
  readings: RlsReading[],
  values: (number | null)[],
  y: number,
  m: number,
  d: number,
  hh: number,
  windowMin = 5,
): number | null {
  const target = Date.UTC(y, m - 1, d, hh, 0, 0);
  let lo = 0;
  let hi = readings.length - 1;
  const tOf = (r: RlsReading) => Date.UTC(r.y, r.m - 1, r.d, r.hh, r.mm, r.ss);
  // carian binari: indeks pertama dengan masa >= target
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (tOf(readings[mid]) < target) lo = mid + 1;
    else hi = mid;
  }
  const lim = windowMin * 60000;
  let before: number | null = null;
  for (let k = lo - 1; k >= 0 && target - tOf(readings[k]) <= lim; k--) {
    if (values[k] !== null) {
      before = values[k];
      break;
    }
  }
  let after: number | null = null;
  for (let k = lo; k < readings.length && tOf(readings[k]) - target <= lim; k++) {
    if (tOf(readings[k]) === target && values[k] !== null) return values[k];
    if (tOf(readings[k]) > target && values[k] !== null) {
      after = values[k];
      break;
    }
  }
  if (before !== null && after !== null) return Math.round((before + after) / 2);
  return before ?? after;
}

export const isCompleteDay = (day: { hours: (number | null)[] }) => day.hours.every((v) => v !== null);

/**
 * Jana teks SH (format SHD JUPEM): kod stesen, kemudian bagi setiap hari "Y,M,D", 24 bacaan, "jumlah,min".
 * Jam kosong ditulis 0 dan ringkasan hari tidak lengkap ditulis "0,0" (konvensyen sama dengan Cerapan vs Ramalan).
 */
export function toShText(days: { y: number; m: number; d: number; hours: (number | null)[] }[], stationId: string): string {
  const out: string[] = [];
  if (stationId.trim()) out.push(stationId.trim());
  for (const day of days) {
    out.push(`${day.y},${day.m},${day.d}`);
    for (const v of day.hours) out.push(String(v === null ? 0 : Math.round(v)));
    if (isCompleteDay(day)) {
      const sum = day.hours.reduce<number>((a, v) => a + Math.round(v as number), 0);
      out.push(`${sum},${(sum / 24).toFixed(3)}`);
    } else {
      out.push('0,0');
    }
  }
  return out.join('\r\n') + '\r\n';
}

/** Nama fail SH daripada nama fail RLS. */
export const shFileName = (rlsName: string) => rlsName.replace(/\.[^.]+$/, '') + '.SH';
