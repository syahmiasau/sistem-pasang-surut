import type { Station, TidePoint } from '../types.ts';

export const MALAYSIA_STATIONS: Station[] = [
  {
    id: "pulau_langkawi",
    name: "Pulau Langkawi",
    state: "Kedah",
    latitude: 6.43028,
    longitude: 99.76306,
    mhhw: 280,
    mllw: 40,
    msl: 160,
    stationNo: 1,
    code: "LAN",
    dft1: "48530",
    dft3: "74061",
    dft4: "30026",
    latDMS: "6° 25' 49\" N",
    longDMS: "99° 45' 47\" E"
  },
  {
    id: "pulau_pinang",
    name: "Pulau Pinang",
    state: "Pulau Pinang",
    latitude: 5.42139,
    longitude: 100.34500,
    mhhw: 280,
    mllw: 40,
    msl: 160,
    stationNo: 2,
    code: "PEN",
    dft1: "48510",
    dft3: "74062",
    latDMS: "5° 25' 17\" N",
    longDMS: "100° 20' 42\" E"
  },
  {
    id: "lumut",
    name: "Lumut",
    state: "Perak",
    latitude: 4.23528,
    longitude: 100.61250,
    mhhw: 260,
    mllw: 30,
    msl: 145,
    stationNo: 3,
    code: "LUM",
    dft1: "48509",
    dft3: "74063",
    latDMS: "4° 14' 07\" N",
    longDMS: "100° 36' 45\" E"
  },
  {
    id: "pelabuhan_klang",
    name: "Port Klang",
    state: "Selangor",
    latitude: 3.05083,
    longitude: 101.35611,
    mhhw: 430,
    mllw: 60,
    msl: 245,
    stationNo: 4,
    code: "PTK",
    dft1: "48483",
    dft3: "74006",
    dft4: "30021",
    latDMS: "3° 03' 03\" N",
    longDMS: "101° 21' 22\" E"
  },
  {
    id: "tg_keling",
    name: "Tg. Keling",
    state: "Melaka",
    latitude: 2.21500,
    longitude: 102.15278,
    mhhw: 300,
    mllw: 40,
    msl: 170,
    stationNo: 5,
    code: "TGK",
    dft1: "48508",
    dft3: "74065",
    latDMS: "2° 12' 54\" N",
    longDMS: "102° 09' 10\" E"
  },
  {
    id: "kukup",
    name: "Kukup",
    state: "Johor",
    latitude: 1.32500,
    longitude: 103.44083,
    mhhw: 340,
    mllw: 40,
    msl: 190,
    stationNo: 6,
    code: "KUK",
    dft1: "48529",
    dft3: "74066",
    latDMS: "1° 19' 30\" N",
    longDMS: "103° 26' 27\" E"
  },
  {
    id: "johor_bahru",
    name: "Johor Bahru",
    state: "Johor",
    latitude: 1.46167,
    longitude: 103.79167,
    mhhw: 320,
    mllw: 50,
    msl: 185,
    stationNo: 7,
    code: "JBH",
    dft1: "48484",
    dft3: "74067",
    notes: "Ditutup Mei 2014",
    latDMS: "1° 27' 42\" N",
    longDMS: "103° 47' 30\" E"
  },
  {
    id: "tg_sedili",
    name: "Tg. Sedili",
    state: "Johor",
    latitude: 1.93056,
    longitude: 104.11306,
    mhhw: 220,
    mllw: 30,
    msl: 125,
    stationNo: 8,
    code: "SED",
    dft1: "48550",
    dft3: "74068",
    latDMS: "1° 55' 50\" N",
    longDMS: "104° 06' 47\" E"
  },
  {
    id: "pulau_tioman",
    name: "Pulau Tioman",
    state: "Pahang",
    latitude: 2.80722,
    longitude: 104.13833,
    mhhw: 200,
    mllw: 30,
    msl: 115,
    stationNo: 9,
    code: "TIO",
    dft1: "48528",
    dft3: "74069",
    latDMS: "2° 48' 26\" N",
    longDMS: "104° 08' 18\" E"
  },
  {
    id: "tg_gelang",
    name: "Tg. Gelang",
    state: "Pahang",
    latitude: 3.97528,
    longitude: 103.42778,
    mhhw: 290,
    mllw: 50,
    msl: 170,
    stationNo: 10,
    code: "NKP",
    dft1: "48485",
    dft3: "74070",
    latDMS: "3° 58' 31\" N",
    longDMS: "103° 25' 40\" E"
  },
  {
    id: "chendering",
    name: "Chendering",
    state: "Terengganu",
    latitude: 5.26389,
    longitude: 103.18417,
    mhhw: 210,
    mllw: 30,
    msl: 120,
    stationNo: 11,
    code: "CHD",
    dft1: "48507",
    dft3: "74071",
    dft4: "30022",
    latDMS: "5° 15' 50\" N",
    longDMS: "103° 11' 03\" E"
  },
  {
    id: "geting",
    name: "Geting",
    state: "Kelantan",
    latitude: 6.22611,
    longitude: 102.10528,
    mhhw: 160,
    mllw: 20,
    msl: 90,
    stationNo: 12,
    code: "GET",
    dft1: "48549",
    dft3: "74072",
    latDMS: "6° 13' 34\" N",
    longDMS: "102° 06' 19\" E"
  },
  {
    id: "pulau_lakei",
    name: "Pulau Lakei",
    state: "Sarawak",
    latitude: 1.75000,
    longitude: 110.50000,
    mhhw: 180,
    mllw: 30,
    msl: 100,
    stationNo: 13,
    code: "LAK",
    dft3: "74073",
    notes: "Ditutup Mac 2016",
    latDMS: "1° 45' 00\" N",
    longDMS: "110° 30' 00\" E"
  },
  {
    id: "sejingkat",
    name: "Sejingkat",
    state: "Sarawak",
    latitude: 1.58306,
    longitude: 110.42250,
    mhhw: 180,
    mllw: 30,
    msl: 100,
    stationNo: 14,
    code: "KCH",
    dft3: "74073",
    latDMS: "1° 34' 59\" N",
    longDMS: "110° 25' 21\" E"
  },
  {
    id: "bintulu",
    name: "Bintulu",
    state: "Sarawak",
    latitude: 3.26139,
    longitude: 113.06722,
    mhhw: 180,
    mllw: 30,
    msl: 100,
    stationNo: 15,
    code: "BTU",
    dft3: "74005",
    dft4: "30023",
    latDMS: "3° 15' 41\" N",
    longDMS: "113° 04' 02\" E"
  },
  {
    id: "miri",
    name: "Miri",
    state: "Sarawak",
    latitude: 4.40056,
    longitude: 113.97694,
    mhhw: 170,
    mllw: 30,
    msl: 100,
    stationNo: 16,
    code: "MYY",
    dft3: "74007",
    latDMS: "4° 24' 02\" N",
    longDMS: "113° 58' 37\" E"
  },
  {
    id: "kota_kinabalu",
    name: "Kota Kinabalu",
    state: "Sabah",
    latitude: 5.99556,
    longitude: 116.08056,
    mhhw: 190,
    mllw: 20,
    msl: 105,
    stationNo: 17,
    code: "KKB",
    dft3: "74074",
    latDMS: "5° 59' 44\" N",
    longDMS: "116° 04' 50\" E"
  },
  {
    id: "kudat",
    name: "Kudat",
    state: "Sabah",
    latitude: 6.87750,
    longitude: 116.84556,
    mhhw: 180,
    mllw: 20,
    msl: 100,
    stationNo: 18,
    code: "KUD",
    dft3: "74001",
    dft4: "30024",
    latDMS: "6° 52' 39\" N",
    longDMS: "116° 50' 44\" E"
  },
  {
    id: "sandakan",
    name: "Sandakan",
    state: "Sabah",
    latitude: 5.80889,
    longitude: 118.08111,
    mhhw: 190,
    mllw: 20,
    msl: 105,
    stationNo: 19,
    code: "SDK",
    dft3: "74003",
    dft4: "30027",
    latDMS: "5° 48' 32\" N",
    longDMS: "118° 04' 52\" E"
  },
  {
    id: "lahad_datu",
    name: "Lahad Datu",
    state: "Sabah",
    latitude: 5.01833,
    longitude: 118.34778,
    mhhw: 190,
    mllw: 25,
    msl: 105,
    stationNo: 20,
    code: "LDU",
    dft3: "74009",
    latDMS: "5° 01' 06\" N",
    longDMS: "118° 20' 52\" E"
  },
  {
    id: "tawau",
    name: "Tawau",
    state: "Sabah",
    latitude: 4.24444,
    longitude: 117.87806,
    mhhw: 220,
    mllw: 30,
    msl: 125,
    stationNo: 21,
    code: "TWU",
    dft3: "74004",
    latDMS: "4° 14' 40\" N",
    longDMS: "117° 52' 41\" E"
  },
  {
    id: "labuan",
    name: "Labuan",
    state: "Wilayah Persekutuan",
    latitude: 5.27417,
    longitude: 115.24333,
    mhhw: 190,
    mllw: 20,
    msl: 105,
    stationNo: 22,
    code: "LBU",
    dft3: "74010",
    dft4: "30025",
    latDMS: "5° 16' 27\" N",
    longDMS: "115° 14' 36\" E"
  }
];

/**
 * Calculates theoretical astronomical tide prediction based on semi-diurnal (M2, S2) and diurnal (K1, O1) components.
 * Customized per station behavior:
 * - West Coast (Langkawi to Johor Bahru): Dominant semi-diurnal (2 high & 2 low tides per day, high amplitude)
 * - East Coast (Sedili to Geting) & East Malaysia (Borneo): Mixed tide mainly diurnal or diurnal.
 */
export function generateAstronomicalPrediction(
  stationId: string,
  year: number,
  month: number,
  day: number,
  hour: number
): number {
  const station = MALAYSIA_STATIONS.find(s => s.id === stationId) || MALAYSIA_STATIONS[0];
  const msl = station.msl;

  // Categorize tide type based on West Coast vs others
  const isWestCoast = [
    "pulau_langkawi",
    "pulau_pinang",
    "lumut",
    "pelabuhan_klang",
    "tg_keling",
    "kukup",
    "johor_bahru"
  ].includes(stationId);

  // Time in hours from a relative reference
  const t = (day * 24) + hour + (month * 30 * 24);

  let amplitudeM2 = 0; // Principal lunar semi-diurnal
  let amplitudeS2 = 0; // Principal solar semi-diurnal
  let amplitudeK1 = 0; // Luni-solar diurnal
  let amplitudeO1 = 0; // Principal lunar diurnal

  if (isWestCoast) {
    // Large semi-diurnal amplitude
    if (stationId === "pelabuhan_klang") {
      amplitudeM2 = 135;
      amplitudeS2 = 55;
      amplitudeK1 = 20;
      amplitudeO1 = 15;
    } else if (stationId === "pulau_pinang" || stationId === "pulau_langkawi") {
      amplitudeM2 = 85;
      amplitudeS2 = 35;
      amplitudeK1 = 15;
      amplitudeO1 = 10;
    } else {
      amplitudeM2 = 100;
      amplitudeS2 = 45;
      amplitudeK1 = 18;
      amplitudeO1 = 12;
    }
  } else {
    // East Coast Peninsular & Borneo (mostly diurnal or mixed mainly diurnal)
    const isEastCoast = ["tg_sedili", "pulau_tioman", "tg_gelang", "chendering", "geting"].includes(stationId);
    if (isEastCoast) {
      amplitudeM2 = 30;
      amplitudeS2 = 15;
      amplitudeK1 = 65;
      amplitudeO1 = 50;
    } else {
      // Sabah/Sarawak (mixed diurnal with some variations)
      amplitudeM2 = 25;
      amplitudeS2 = 12;
      amplitudeK1 = 55;
      amplitudeO1 = 40;
    }
  }

  // Harmonic equation simulation
  // Semi-diurnal frequencies (approx. 12.42h and 12h)
  const tideM2 = amplitudeM2 * Math.cos((2 * Math.PI * t / 12.42) - 1.2);
  const tideS2 = amplitudeS2 * Math.cos((2 * Math.PI * t / 12.00) - 2.1);

  // Diurnal frequencies (approx. 23.93h and 25.82h)
  const tideK1 = amplitudeK1 * Math.cos((2 * Math.PI * t / 23.93) - 0.5);
  const tideO1 = amplitudeO1 * Math.cos((2 * Math.PI * t / 25.82) - 0.9);

  // Spring-neap modulation (approx 14-day cycle)
  const springNeapFactor = 1.0 + 0.25 * Math.sin(2 * Math.PI * day / 14.77);

  const totalTide = (tideM2 + tideS2 + tideK1 + tideO1) * springNeapFactor;
  return Math.round(msl + totalTide);
}

/**
 * Generates a full month of hourly tide data.
 * If injectErrors is true, it intentionally injects:
 * 1. A heavy "spike" (electrical error) on day 12.
 * 2. A "flatline" sensor error on day 18.
 * 3. A temporary "datum shift" / deviation on day 24-25.
 */
export function generateMonthData(
  stationId: string,
  year: number,
  month: number,
  injectErrors: boolean = false
): { points: TidePoint[]; textJupem: string } {
  const points: TidePoint[] = [];
  const daysInMonth = new Date(year, month, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    for (let h = 0; h < 24; h++) {
      let predVal = generateAstronomicalPrediction(stationId, year, month, d, h);
      let val = predVal; // Start clean

      // Add small natural random variations (waves, wind noise: +/- 3cm)
      const noise = Math.sin(d + h) * 3;
      val = Math.round(val + noise);

      if (injectErrors) {
        // 1. Inject a massive electrical SPIKE (day 12 at 14:00 and 15:00)
        if (d === 12) {
          if (h === 14) {
            val = predVal + 180; // +180 cm spike!
          } else if (h === 15) {
            val = predVal - 110; // -110 cm backlash!
          }
        }

        // 2. Inject a sensor FLATLINE (day 18 from 04:00 to 11:00)
        if (d === 18 && h >= 4 && h <= 11) {
          // Stuck at the reading of 04:00
          val = Math.round(generateAstronomicalPrediction(stationId, year, month, d, 4) + Math.sin(d + 4) * 3);
        }

        // 3. Inject a Storm Surge meteorological deviation (day 24 and 25, water level is +90cm higher than normal)
        if (d === 24 || d === 25) {
          val += 90; 
        }

        // 4. Inject some out of bound low values (day 6 at 02:00)
        if (d === 6 && h === 2) {
          val = -15; // below chart datum chart limits
        }
      }

      points.push({
        y: year,
        m: month,
        d,
        h,
        val,
        predVal,
        label: `${String(d).padStart(2, '0')}/${String(month).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`
      });
    }
  }

  // Format into standard text
  const textJupem = formatToJupemText(points);
  return { points, textJupem };
}

// Internal formatting helper for generator
function formatToJupemText(points: TidePoint[]): string {
  const groups: { [key: string]: TidePoint[] } = {};
  points.forEach(p => {
    const key = `${p.y},${p.m},${p.d}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });

  let output = "";
  const sortedKeys = Object.keys(groups).sort((a, b) => {
    const [y1, m1, d1] = a.split(',').map(Number);
    const [y2, m2, d2] = b.split(',').map(Number);
    if (y1 !== y2) return y1 - y2;
    if (m1 !== m2) return m1 - m2;
    return d1 - d2;
  });

  sortedKeys.forEach((key, idx) => {
    const dayPoints = groups[key].sort((a, b) => a.h - b.h);
    output += `${key}\n`;
    dayPoints.forEach(p => {
      output += `${p.val}\n`;
    });
    const sum = dayPoints.reduce((acc, p) => acc + (p.val ?? 0), 0);
    const avg = sum / 24;
    output += `${sum},${avg.toFixed(3)}`;
    if (idx < sortedKeys.length - 1) {
      output += "\n";
    }
  });

  return output;
}
