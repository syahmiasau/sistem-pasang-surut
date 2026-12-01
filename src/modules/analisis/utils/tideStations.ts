/**
 * Registry of official JUPEM (Jabatan Ukur dan Pemetaan Malaysia)
 * Tide Gauge Stations / Tolok Air Pasang Surut
 */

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
