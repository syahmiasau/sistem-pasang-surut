/**
 * Registry of official JUPEM (Jabatan Ukur dan Pemetaan Malaysia)
 * Tide Gauge Stations / Tolok Air Pasang Surut (21 STAPS)
 */

export interface TideStationInfo {
  /** Nama rasmi seperti dicetak pada tajuk buku (cth. PULAU LANGKAWI) */
  name: string;
  /** Nama pendek untuk jadual (cth. LANGKAWI) */
  shortName: string;
  /** Kata / singkatan yang mungkin muncul dalam nama fail (huruf kecil, tanpa ruang) */
  aliases: string[];
}

/** Senarai 21 STAPS mengikut susunan senarai pemprosesan JUPEM */
export const JUPEM_STAPS: TideStationInfo[] = [
  { name: 'PULAU LANGKAWI', shortName: 'LANGKAWI', aliases: ['langkawi', 'lgk', 'lkw', 'pulaulangkawi'] },
  { name: 'PULAU PINANG', shortName: 'PULAU PINANG', aliases: ['penang', 'pinang', 'pulaupinang', 'png', 'ppg'] },
  { name: 'LUMUT', shortName: 'LUMUT', aliases: ['lumut', 'lmt'] },
  { name: 'PELABUHAN KELANG', shortName: 'PELABUHAN KELANG', aliases: ['kelang', 'klang', 'portkelang', 'portklang', 'pelabuhankelang', 'pkl', 'pkg'] },
  { name: 'TANJUNG KELING', shortName: 'TANJUNG KELING', aliases: ['keling', 'tgkeling', 'tanjungkeling', 'tkl'] },
  { name: 'KUKUP', shortName: 'KUKUP', aliases: ['kukup', 'kkp'] },
  { name: 'TANJUNG PENGELIH', shortName: 'TANJUNG PENGELIH', aliases: ['pengelih', 'tgpengelih', 'tanjungpengelih', 'tpg'] },
  { name: 'TANJUNG SEDILI', shortName: 'TANJUNG SEDILI', aliases: ['sedili', 'tgsedili', 'tanjungsedili', 'sdl'] },
  { name: 'PULAU TIOMAN', shortName: 'TIOMAN', aliases: ['tioman', 'pulautioman', 'tmn', 'tio'] },
  { name: 'TANJUNG GELANG', shortName: 'TANJUNG GELANG', aliases: ['gelang', 'tggelang', 'tanjunggelang', 'tgg'] },
  { name: 'CENDERING', shortName: 'CENDERING', aliases: ['cendering', 'chendering', 'cdg', 'chd'] },
  { name: 'GETING', shortName: 'GETING', aliases: ['geting', 'gtg'] },
  { name: 'SANTUBONG', shortName: 'SANTUBONG', aliases: ['santubong', 'stb', 'sbg'] },
  { name: 'BINTULU', shortName: 'BINTULU', aliases: ['bintulu', 'btu', 'btl'] },
  { name: 'MIRI', shortName: 'MIRI', aliases: ['miri', 'myy'] },
  { name: 'KOTA KINABALU', shortName: 'KOTA KINABALU', aliases: ['kinabalu', 'kotakinabalu', 'kk', 'kki', 'kkb'] },
  { name: 'KUDAT', shortName: 'KUDAT', aliases: ['kudat', 'kdt'] },
  { name: 'SANDAKAN', shortName: 'SANDAKAN', aliases: ['sandakan', 'sdk', 'sdn'] },
  { name: 'LAHAD DATU', shortName: 'LAHAD DATU', aliases: ['lahad', 'lahaddatu', 'ldu', 'lhd'] },
  { name: 'TAWAU', shortName: 'TAWAU', aliases: ['tawau', 'twu', 'tww'] },
  { name: 'LABUAN', shortName: 'LABUAN', aliases: ['labuan', 'lbn', 'lbu'] },
];

/** Kod stesen dalam baris pertama fail SHD yang diketahui (kekal untuk keserasian fail lama) */
export const JUPEM_TIDE_STATIONS: Record<string, string> = {
  '74061': 'PULAU LANGKAWI',
  '74062': 'PULAU PINANG',
  '74063': 'LUMUT',
  '74064': 'PELABUHAN KELANG',
  '74065': 'TANJUNG KELING',
  '74066': 'KUKUP',
  '74067': 'JOHOR BAHRU',
  '74068': 'TANJUNG SEDILI',
  '74069': 'PULAU TIOMAN',
  '74070': 'TANJUNG GELANG',
  '74071': 'CENDERING',
  '74072': 'GETING',
  '74073': 'PULAU LAKEI',
  '74074': 'SEJINGKAT',
  '74075': 'BINTULU',
  '74076': 'MIRI',
  '74077': 'KOTA KINABALU',
  '74078': 'KUDAT',
  '74079': 'SANDAKAN',
  '74080': 'LAHAD DATU',
  '74081': 'TAWAU',
};

export const MALAY_MONTH_NAMES = [
  'JAN', 'FEB', 'MAC', 'APR', 'MEI', 'JUN',
  'JUL', 'OGOS', 'SEP', 'OKT', 'NOV', 'DIS'
];

export const ENGLISH_MONTH_NAMES = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
];

export function getStationName(stationId: string): string {
  const cleanId = stationId.trim();
  if (JUPEM_TIDE_STATIONS[cleanId]) {
    return JUPEM_TIDE_STATIONS[cleanId];
  }
  return `STESEN ${cleanId || 'TOLOK AIR'}`;
}

/** Cari stesen daripada nama fail, cth. "sh_sdk_010525-270525.txt" → SANDAKAN, "SHD22_Langkawi.TXT" → PULAU LANGKAWI */
export function findStationFromFileName(fileName: string | undefined | null): TideStationInfo | null {
  if (!fileName) return null;
  const base = fileName.replace(/\.[^.]+$/, '').toLowerCase();
  // Token: pecah pada bukan huruf, buang digit (shd22 → shd)
  const tokens = base.split(/[^a-z0-9]+/).map(t => t.replace(/\d+/g, '')).filter(Boolean);
  const joined = base.replace(/[^a-z]/g, '');
  // 1) padanan token tepat (termasuk singkatan pendek seperti sdk / kk)
  for (const st of JUPEM_STAPS) {
    if (tokens.some(t => st.aliases.includes(t))) return st;
  }
  // 2) nama penuh muncul di mana-mana dalam nama fail (≥ 5 huruf untuk elak padanan palsu)
  for (const st of JUPEM_STAPS) {
    if (st.aliases.some(a => a.length >= 5 && joined.includes(a))) return st;
  }
  return null;
}

/** Cari stesen daripada nama yang ditaip pengguna (tidak peka huruf besar / ruang / "Tg." / "Pulau") */
export function findStationByName(name: string | undefined | null): TideStationInfo | null {
  if (!name) return null;
  const n = name.toLowerCase().replace(/\btg\b\.?/g, 'tanjung').replace(/[^a-z]/g, '');
  if (!n) return null;
  return (
    JUPEM_STAPS.find(st => st.name.toLowerCase().replace(/[^a-z]/g, '') === n || st.aliases.includes(n)) ||
    null
  );
}

export type StationSource = 'file-name' | 'station-code' | 'unknown';

/**
 * Tentukan nama stesen secara automatik.
 * Keutamaan: nama fail → kod stesen baris pertama → "STESEN <kod>" (pengguna diminta memilih).
 * Nama fail didahulukan kerana baris pertama fail SHD tidak selalu kod stesen yang unik.
 */
export function resolveStation(stationId: string, fileName?: string | null): { name: string; source: StationSource } {
  const fromFile = findStationFromFileName(fileName);
  if (fromFile) return { name: fromFile.name, source: 'file-name' };
  const cleanId = (stationId || '').trim();
  if (JUPEM_TIDE_STATIONS[cleanId]) return { name: JUPEM_TIDE_STATIONS[cleanId], source: 'station-code' };
  return { name: `STESEN ${cleanId || 'TOLOK AIR'}`, source: 'unknown' };
}

/** Nama pendek untuk jadual buku (cth. PULAU LANGKAWI → LANGKAWI) */
export function getTableStationName(displayName: string): string {
  const st = findStationByName(displayName);
  return st ? st.shortName : displayName.trim().toUpperCase();
}
