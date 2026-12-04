/**
 * Senarai stesen tersimpan untuk Infografik Aras (disimpan dalam pelayar).
 * Setiap entri ialah tetapan infografik lengkap bagi satu stesen.
 */

export interface SavedStation {
  name: string;
  savedAt: string; // ISO
  config: any;
}

export const STATIONS_KEY = 'tide-editor-stations-v1';
const MAX_STATIONS = 100;

interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void }

const LEVEL_KEYS = ['bm', 'ehw', 'mhws', 'mhwn', 'msl', 'lsd', 'mlwn', 'mlws', 'datum', 'elw', 'chart', 'zero'];

/** Stesen sah: ada nama, semua 12 nilai aras ialah nombor, dan extras (jika ada) senarai ≤ 6. */
const valid = (s: any): s is SavedStation =>
  !!s && typeof s.name === 'string' && s.name.trim() !== '' &&
  !!s.config && typeof s.config === 'object' && !!s.config.values && typeof s.config.values === 'object' &&
  LEVEL_KEYS.every((k) => Number.isFinite(Number(s.config.values[k]))) &&
  (s.config.extras === undefined || (Array.isArray(s.config.extras) && s.config.extras.length <= 6));

const sortByName = (list: SavedStation[]) => [...list].sort((a, b) => a.name.localeCompare(b.name, 'ms'));

export function loadStations(store: KV): SavedStation[] {
  try {
    const raw = JSON.parse(store.getItem(STATIONS_KEY) || '[]');
    return Array.isArray(raw) ? sortByName(raw.filter(valid)) : [];
  } catch {
    return [];
  }
}

function persist(store: KV, list: SavedStation[]) {
  store.setItem(STATIONS_KEY, JSON.stringify(list));
}

/** Simpan atau ganti stesen dengan nama yang sama (tidak peka huruf besar/kecil). */
export function upsertStation(store: KV, name: string, config: any, now = new Date()): SavedStation[] {
  const clean = name.trim().replace(/\s+/g, ' ');
  if (!clean) throw new Error('Isi nama stesen.');
  if (clean.length > 60) throw new Error('Nama stesen terlalu panjang (maksimum 60 aksara).');
  const list = loadStations(store).filter((s) => s.name.toLowerCase() !== clean.toLowerCase());
  if (list.length >= MAX_STATIONS) throw new Error(`Maksimum ${MAX_STATIONS} stesen.`);
  list.push({ name: clean, savedAt: now.toISOString(), config: structuredClone(config) });
  const sorted = sortByName(list);
  persist(store, sorted);
  return sorted;
}

export function deleteStation(store: KV, name: string): SavedStation[] {
  const list = loadStations(store).filter((s) => s.name !== name);
  persist(store, list);
  return list;
}

/** Fail JSON untuk sandaran / pindah ke komputer lain. */
export function exportStations(list: SavedStation[]): string {
  return JSON.stringify({ type: 'infografik-stesen', version: 1, stations: list }, null, 2);
}

/** Gabungkan fail sandaran; stesen dengan nama sama diganti. Pulangkan bilangan diimport. */
export function importStations(store: KV, text: string): { list: SavedStation[]; count: number } {
  let data: any;
  try { data = JSON.parse(text); } catch { throw new Error('Fail bukan JSON yang sah.'); }
  const incoming: any[] = Array.isArray(data) ? data : data?.stations;
  if (!Array.isArray(incoming)) throw new Error('Fail tidak mengandungi senarai stesen.');
  const good = incoming.filter(valid);
  if (!good.length) throw new Error('Tiada stesen sah dalam fail.');
  const map = new Map(loadStations(store).map((s) => [s.name.toLowerCase(), s]));
  for (const s of good) map.set(s.name.trim().toLowerCase(), { name: s.name.trim(), savedAt: s.savedAt || new Date().toISOString(), config: s.config });
  const list = sortByName([...map.values()]).slice(0, MAX_STATIONS);
  persist(store, list);
  return { list, count: good.length };
}
