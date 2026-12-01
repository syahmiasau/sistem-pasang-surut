import { DEFAULT_SHD_DATA } from './sampleShd.ts';
import {
  PULAU_PINANG_SHD_2022,
  LUMUT_SHD_2022,
  PELABUHAN_KELANG_SHD_2022,
  TANJUNG_KELING_SHD_2022,
  KUKUP_SHD_2022,
  TANJUNG_SEDILI_SHD_2022,
  KOTA_KINABALU_SHD_2022,
  SANDAKAN_SHD_2022,
  LAHAD_DATU_SHD_2022,
  TAWAU_SHD_2022,
  LABUAN_SHD_2022,
} from './stations2022Shd.ts';
import { parseShdMultiStation } from '../utils/shdParser.ts';
import { StationYearData } from '../types/tide.ts';

export interface StationPresetDef {
  stationKey: string;
  id: string;
  name: string;
  year: number;
  rawShd: string;
}

export const INITIAL_PRESET_STATIONS: StationPresetDef[] = [
  {
    stationKey: '74061_2022',
    id: '74061',
    name: 'PULAU LANGKAWI',
    year: 2022,
    rawShd: DEFAULT_SHD_DATA,
  },
  {
    stationKey: '74066_PINANG_2022',
    id: '74066',
    name: 'PULAU PINANG',
    year: 2022,
    rawShd: PULAU_PINANG_SHD_2022,
  },
  {
    stationKey: '74063_2022',
    id: '74063',
    name: 'LUMUT',
    year: 2022,
    rawShd: LUMUT_SHD_2022,
  },
  {
    stationKey: '74006_2022',
    id: '74006',
    name: 'PELABUHAN KELANG',
    year: 2022,
    rawShd: PELABUHAN_KELANG_SHD_2022,
  },
  {
    stationKey: '74065_2022',
    id: '74065',
    name: 'TANJUNG KELING',
    year: 2022,
    rawShd: TANJUNG_KELING_SHD_2022,
  },
  {
    stationKey: '74066_KUKUP_2022',
    id: '74066',
    name: 'KUKUP',
    year: 2022,
    rawShd: KUKUP_SHD_2022,
  },
  {
    stationKey: '74068_2022',
    id: '74068',
    name: 'TANJUNG SEDILI',
    year: 2022,
    rawShd: TANJUNG_SEDILI_SHD_2022,
  },
  {
    stationKey: '74004_KK_2022',
    id: '74004',
    name: 'KOTA KINABALU',
    year: 2022,
    rawShd: KOTA_KINABALU_SHD_2022,
  },
  {
    stationKey: '74003_2022',
    id: '74003',
    name: 'SANDAKAN',
    year: 2022,
    rawShd: SANDAKAN_SHD_2022,
  },
  {
    stationKey: '74009_2022',
    id: '74009',
    name: 'LAHAD DATU',
    year: 2022,
    rawShd: LAHAD_DATU_SHD_2022,
  },
  {
    stationKey: '74004_TAWAU_2022',
    id: '74004',
    name: 'TAWAU',
    year: 2022,
    rawShd: TAWAU_SHD_2022,
  },
  {
    stationKey: '74010_2022',
    id: '74010',
    name: 'LABUAN',
    year: 2022,
    rawShd: LABUAN_SHD_2022,
  },
];

export function getInitialStationsList(): StationYearData[] {
  const result: StationYearData[] = [];
  for (const preset of INITIAL_PRESET_STATIONS) {
    const parsed = parseShdMultiStation(preset.rawShd, preset.name, preset.year);
    const stn = parsed.find((s) => s.year === preset.year) || parsed[0];
    if (stn) {
      stn.stationKey = preset.stationKey;
      stn.rawShdText = preset.rawShd;
      result.push(stn);
    }
  }
  return result;
}
