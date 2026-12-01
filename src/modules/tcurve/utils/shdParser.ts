import { DailyTideRecord, HourlyTidePoint, MonthlyTideDataset, StationTideData, CustomMoonPhaseRecord } from '../types';
import { getLunarEventsForMonth } from './astronomy';
import { getCustomLunarEventsForMonth } from './moonPhaseParser';
import { findStationByCodeOrName } from '../data/stationsRegistry';

const MONTH_NAMES = [
  'JAN.', 'FEB.', 'MAR.', 'APR.', 'MAY.', 'JUNE', 
  'JULY', 'AUG.', 'SEP.', 'OCT.', 'NOV.', 'DEC.'
];

const MONTH_FULL_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'
];

export function parseShdText(
  rawText: string,
  defaultStationName: string = 'LUMUT',
  customMoonPhases?: CustomMoonPhaseRecord[]
): StationTideData {
  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  let stationCode = '74063';
  let stationName = defaultStationName;

  // Check if first line is station code
  let lineIdx = 0;
  if (lines.length > 0 && !lines[0].includes(',')) {
    stationCode = lines[0];
    lineIdx = 1;
    
    // Look up in official 22 stations registry
    const matched = findStationByCodeOrName(stationCode);
    if (matched) {
      stationName = matched.name;
    }
  } else {
    const matched = findStationByCodeOrName(defaultStationName);
    if (matched) {
      stationName = matched.name;
      stationCode = matched.dft1;
    }
  }

  const dailyRecords: DailyTideRecord[] = [];

  while (lineIdx < lines.length) {
    const currentLine = lines[lineIdx];
    
    // Check for Date Header format: YYYY,MM,DD
    const dateMatch = currentLine.match(/^(\d{4})\s*,\s*(\d{1,2})\s*,\s*(\d{1,2})$/);
    if (dateMatch) {
      const year = parseInt(dateMatch[1], 10);
      const month = parseInt(dateMatch[2], 10);
      const day = parseInt(dateMatch[3], 10);
      lineIdx++;

      const hourlyPoints: HourlyTidePoint[] = [];
      // Read up to 24 numbers
      for (let h = 0; h < 24 && lineIdx < lines.length; h++) {
        const valLine = lines[lineIdx];
        // If line has comma, it might be the sum/mean line
        if (valLine.includes(',')) {
          break;
        }
        const valCm = parseFloat(valLine);
        if (!isNaN(valCm)) {
          hourlyPoints.push({
            hour: h,
            heightCm: valCm,
            heightM: valCm / 100,
            isValid: valCm > 0
          });
        }
        lineIdx++;
      }

      // Check for sum/mean line
      let sumCm = 0;
      let meanCm = 0;
      if (lineIdx < lines.length && lines[lineIdx].includes(',')) {
        const parts = lines[lineIdx].split(',');
        sumCm = parseFloat(parts[0]) || 0;
        meanCm = parseFloat(parts[1]) || 0;
        lineIdx++;
      } else {
        sumCm = hourlyPoints.reduce((acc, p) => acc + p.heightCm, 0);
        meanCm = hourlyPoints.length > 0 ? sumCm / hourlyPoints.length : 0;
      }

      // Compute stats
      const validPoints = hourlyPoints.filter(p => p.isValid);
      const minM = validPoints.length > 0 ? Math.min(...validPoints.map(p => p.heightM)) : 0;
      const maxM = validPoints.length > 0 ? Math.max(...validPoints.map(p => p.heightM)) : 0;

      // Identify high and low tides
      const highTides: { hour: number; heightM: number }[] = [];
      const lowTides: { hour: number; heightM: number }[] = [];
      for (let i = 1; i < hourlyPoints.length - 1; i++) {
        const prev = hourlyPoints[i - 1].heightM;
        const curr = hourlyPoints[i].heightM;
        const next = hourlyPoints[i + 1].heightM;
        if (curr > 0 && curr >= prev && curr >= next && (curr > prev || curr > next)) {
          highTides.push({ hour: hourlyPoints[i].hour, heightM: curr });
        } else if (curr > 0 && curr <= prev && curr <= next && (curr < prev || curr < next)) {
          lowTides.push({ hour: hourlyPoints[i].hour, heightM: curr });
        }
      }

      dailyRecords.push({
        year,
        month,
        day,
        dateStr: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        hourlyValues: hourlyPoints,
        sumCm,
        meanCm,
        meanM: meanCm / 100,
        minM,
        maxM,
        rangeM: maxM - minM,
        highTides,
        lowTides
      });
    } else {
      lineIdx++;
    }
  }

  // Group by Year and Month
  const yearMonthMap = new Map<string, DailyTideRecord[]>();
  const yearsSet = new Set<number>();

  dailyRecords.forEach(rec => {
    yearsSet.add(rec.year);
    const key = `${rec.year}-${rec.month}`;
    if (!yearMonthMap.has(key)) {
      yearMonthMap.set(key, []);
    }
    yearMonthMap.get(key)!.push(rec);
  });

  const sortedYears = Array.from(yearsSet).sort((a, b) => a - b);
  const monthlyData: MonthlyTideDataset[] = [];

  // Generate 12 months for each detected year
  sortedYears.forEach(year => {
    for (let m = 1; m <= 12; m++) {
      const key = `${year}-${m}`;
      const recs = yearMonthMap.get(key) || [];
      const daysInMonth = new Date(year, m, 0).getDate();
      const recordsArray: (DailyTideRecord | null)[] = new Array(daysInMonth + 1).fill(null);

      recs.forEach(r => {
        if (r.day >= 1 && r.day <= daysInMonth) {
          recordsArray[r.day] = r;
        }
      });

      const allHourly: MonthlyTideDataset['allHourlyPoints'] = [];
      let totalHour = 0;
      let monthMin = 999;
      let monthMax = -999;
      let totalVal = 0;
      let countVal = 0;

      for (let d = 1; d <= daysInMonth; d++) {
        const dayRec = recordsArray[d];
        for (let h = 0; h < 24; h++) {
          const pt = dayRec && dayRec.hourlyValues[h];
          const heightCm = pt ? pt.heightCm : 0;
          const heightM = pt ? pt.heightM : 0;
          const isValid = pt ? pt.isValid : false;

          if (isValid) {
            if (heightM < monthMin) monthMin = heightM;
            if (heightM > monthMax) monthMax = heightM;
            totalVal += heightM;
            countVal++;
          }

          allHourly.push({
            day: d,
            hour: h,
            totalHourIndex: totalHour++,
            heightM,
            heightCm,
            isValid
          });
        }
      }

      let monthLunarEvents = customMoonPhases && customMoonPhases.length > 0
        ? getCustomLunarEventsForMonth(year, m, customMoonPhases)
        : [];

      // If no custom moon phases recorded for this specific month, fall back to astronomical calculation
      if (monthLunarEvents.length === 0) {
        monthLunarEvents = getLunarEventsForMonth(year, m);
      }

      monthlyData.push({
        year,
        month: m,
        monthName: MONTH_NAMES[m - 1],
        monthFullName: MONTH_FULL_NAMES[m - 1],
        daysCount: daysInMonth,
        records: recordsArray,
        allHourlyPoints: allHourly,
        minM: monthMin === 999 ? 0 : monthMin,
        maxM: monthMax === -999 ? 0 : monthMax,
        meanM: countVal > 0 ? totalVal / countVal : 0,
        lunarEvents: monthLunarEvents
      });
    }
  });

  const allValidPoints = dailyRecords.flatMap(r => r.hourlyValues.filter(p => p.isValid));
  const overallMax = allValidPoints.length > 0 ? Math.max(...allValidPoints.map(p => p.heightM)) : 0;
  const overallMin = allValidPoints.length > 0 ? Math.min(...allValidPoints.map(p => p.heightM)) : 0;
  const overallMean = allValidPoints.length > 0 ? allValidPoints.reduce((acc, p) => acc + p.heightM, 0) / allValidPoints.length : 0;

  return {
    stationCode,
    stationName,
    years: sortedYears,
    monthlyData,
    rawText,
    stats: {
      totalDays: dailyRecords.length,
      maxHeightM: overallMax,
      minHeightM: overallMin,
      meanSeaLevelM: overallMean,
      dataCoveragePercent: (dailyRecords.filter(r => r.hourlyValues.some(p => p.isValid)).length / (dailyRecords.length || 1)) * 100
    }
  };
}
