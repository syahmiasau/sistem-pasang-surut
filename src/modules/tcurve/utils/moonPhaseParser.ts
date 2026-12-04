import { CustomMoonPhaseRecord, LunarEvent, LunarPhase, MoonPhaseImportSummary } from '../types';

export const SAMPLE_JUPEM_2026_MOON_CSV = `﻿,JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM),,
,Bahagian Ukur Geodetik,,
,,,
,,,
FASA-FASA BULAN (GEOSENTRIK) BAGI TAHUN 2026,,,
Fasa Pertama(Ijtimak),Fasa Kedua(Suku Pertama),Fasa Ketiga(Bulan Penuh),Fasa Keempat(Suku Ketiga)
----,----,03/01/2026 (18:03),10/01/2026 (23:48)
19/01/2026 (03:52),26/01/2026 (12:47),02/02/2026 (06:09),09/02/2026 (20:43)
17/02/2026 (20:01),24/02/2026 (20:28),03/03/2026 (19:38),11/03/2026 (17:39)
19/03/2026 (09:23),26/03/2026 (03:18),02/04/2026 (10:12),10/04/2026 (12:52)
17/04/2026 (19:52),24/04/2026 (10:32),02/05/2026 (01:23),10/05/2026 (05:10)
17/05/2026 (04:01),23/05/2026 (19:11),31/05/2026 (16:45),08/06/2026 (18:00)
15/06/2026 (10:54),22/06/2026 (05:55),30/06/2026 (07:57),08/07/2026 (03:29)
14/07/2026 (17:43),21/07/2026 (19:06),29/07/2026 (22:36),06/08/2026 (10:21)
13/08/2026 (01:37),20/08/2026 (10:46),28/08/2026 (12:18),04/09/2026 (15:51)
11/09/2026 (11:27),19/09/2026 (04:44),27/09/2026 (00:49),03/10/2026 (21:25)
10/10/2026 (23:50),19/10/2026 (00:13),26/10/2026 (12:12),02/11/2026 (04:28)
09/11/2026 (15:02),17/11/2026 (19:48),24/11/2026 (22:53),01/12/2026 (14:09)
09/12/2026 (08:52),17/12/2026 (13:43),24/12/2026 (09:28),31/12/2026 (02:59)
----,----,----,----
Sumber : Perisian AIMS JUPEM,,,`;

export const SAMPLE_JUPEM_2023_MOON_CSV = `FASA-FASA BULAN (GEOSENTRIK) BAGI TAHUN 2023
Fasa Pertama(Ijtimak),Fasa Kedua(Suku Pertama),Fasa Ketiga(Bulan Penuh),Fasa Keempat(Suku Ketiga)
----,----,07/01/2023 (07:08),15/01/2023 (10:10)
22/01/2023 (04:53),29/01/2023 (02:19),06/02/2023 (02:29),14/02/2023 (00:01)
20/02/2023 (15:06),27/02/2023 (16:06),07/03/2023 (20:40),15/03/2023 (10:08)
22/03/2023 (01:23),29/03/2023 (10:26),06/04/2023 (12:34),13/04/2023 (17:11)
20/04/2023 (12:12),28/04/2023 (05:20),06/05/2023 (01:34),12/05/2023 (22:28)
19/05/2023 (23:53),27/05/2023 (23:22),04/06/2023 (11:42),10/06/2023 (23:31)
18/06/2023 (12:37),26/06/2023 (15:50),03/07/2023 (19:39),10/07/2023 (01:48)
18/07/2023 (02:32),26/07/2023 (06:07),02/08/2023 (02:31),08/08/2023 (18:28)
16/08/2023 (17:38),24/08/2023 (17:57),31/08/2023 (09:36),07/09/2023 (06:21)
15/09/2023 (09:40),23/09/2023 (03:32),29/09/2023 (17:58),06/10/2023 (21:48)
15/10/2023 (01:55),22/10/2023 (11:29),29/10/2023 (04:24),05/11/2023 (16:37)
13/11/2023 (17:27),20/11/2023 (18:50),27/11/2023 (17:16),05/12/2023 (13:49)
13/12/2023 (07:32),20/12/2023 (02:39),27/12/2023 (08:33),----
Sumber : Perisian AIMS JUPEM`;

export const MOON_PHASE_CONFIGS: Record<LunarPhase, { name: string; english: string; symbol: string; color: string }> = {
  new: { name: 'Ijtimak / Anak Bulan', english: 'New Moon', symbol: '🌑', color: '#0f172a' },
  first_quarter: { name: 'Suku Pertama', english: 'First Quarter', symbol: '🌓', color: '#0284c7' },
  full: { name: 'Bulan Penuh', english: 'Full Moon', symbol: '🌕', color: '#eab308' },
  last_quarter: { name: 'Suku Ketiga', english: 'Third / Last Quarter', symbol: '🌗', color: '#64748b' },
};

/**
 * Parses date string in common formats:
 * - "03/01/2026 (18:03)"
 * - "19/01/2026 03:52"
 * - "2026-01-19 03:52"
 * - "19-01-2026 (03:52)"
 */
function parseDateTimeString(cell: string): { year: number; month: number; day: number; hour: number; minute: number; timeStr: string } | null {
  const cleaned = cell.trim();
  if (!cleaned || cleaned.startsWith('----') || cleaned === '-') return null;

  // Format: DD/MM/YYYY (HH:mm) or DD/MM/YYYY HH:mm
  const match1 = cleaned.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s*[\(\s]\s*(\d{1,2}):(\d{1,2})\s*[\)\s]?)?/);
  if (match1) {
    const day = parseInt(match1[1], 10);
    const month = parseInt(match1[2], 10);
    const year = parseInt(match1[3], 10);
    const hour = match1[4] !== undefined ? parseInt(match1[4], 10) : 12;
    const minute = match1[5] !== undefined ? parseInt(match1[5], 10) : 0;
    const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    return { year, month, day, hour, minute, timeStr };
  }

  // Format: YYYY-MM-DD (HH:mm) or YYYY/MM/DD HH:mm
  const match2 = cleaned.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:\s*[\(\s]\s*(\d{1,2}):(\d{1,2})\s*[\)\s]?)?/);
  if (match2) {
    const year = parseInt(match2[1], 10);
    const month = parseInt(match2[2], 10);
    const day = parseInt(match2[3], 10);
    const hour = match2[4] !== undefined ? parseInt(match2[4], 10) : 12;
    const minute = match2[5] !== undefined ? parseInt(match2[5], 10) : 0;
    const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    return { year, month, day, hour, minute, timeStr };
  }

  return null;
}

/**
 * Identify column phase from header name
 */
function identifyPhaseFromHeader(header: string): LunarPhase | null {
  const h = header.toLowerCase();
  if (h.includes('ijtimak') || h.includes('fasa pertama') || h.includes('fasa 1') || h.includes('anak bulan') || h.includes('new moon') || h.includes('new_moon')) {
    return 'new';
  }
  if (h.includes('suku pertama') || h.includes('fasa kedua') || h.includes('fasa 2') || h.includes('first quarter') || h.includes('first_quarter')) {
    return 'first_quarter';
  }
  if (h.includes('bulan penuh') || h.includes('fasa ketiga') || h.includes('fasa 3') || h.includes('purnama') || h.includes('full moon') || h.includes('full_moon')) {
    return 'full';
  }
  if (h.includes('suku ketiga') || h.includes('fasa keempat') || h.includes('fasa 4') || h.includes('suku akhir') || h.includes('last quarter') || h.includes('third quarter') || h.includes('last_quarter')) {
    return 'last_quarter';
  }
  return null;
}

/**
 * Main CSV Parser for Moon Phases
 */
export function parseMoonPhasesCsv(csvText: string): MoonPhaseImportSummary {
  const lines = csvText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  const records: CustomMoonPhaseRecord[] = [];
  let headerColumns: (LunarPhase | null)[] = [];
  let docTitle = '';

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // Check title line
    if (rawLine.includes('FASA-FASA BULAN') || rawLine.includes('FASA BULAN')) {
      docTitle = rawLine.replace(/,+/g, ' ').trim();
      continue;
    }

    // Split CSV cells
    const cells = rawLine.split(',').map(c => c.trim().replace(/^"|"$/g, ''));

    // Check if this line is header for 4 phases
    const detectedPhases = cells.map(identifyPhaseFromHeader);
    const validDetected = detectedPhases.filter(p => p !== null);

    if (validDetected.length >= 2) {
      headerColumns = detectedPhases;
      continue;
    }

    // If we have header columns defined (e.g. 4-column matrix format from JUPEM)
    if (headerColumns.length > 0) {
      cells.forEach((cell, colIdx) => {
        const phase = headerColumns[colIdx];
        if (!phase || !cell) return;

        const dt = parseDateTimeString(cell);
        if (dt) {
          records.push({
            year: dt.year,
            month: dt.month,
            day: dt.day,
            hour: dt.hour,
            minute: dt.minute,
            phase,
            phaseLabel: MOON_PHASE_CONFIGS[phase].name,
            timeStr: dt.timeStr,
            rawDateStr: cell,
          });
        }
      });
      continue;
    }

    // Fallback: Check if line is vertical format e.g. "Date, Phase, Time" or "2026-01-03, Bulan Penuh, 18:03"
    if (cells.length >= 2) {
      let foundPhase: LunarPhase | null = null;
      let dateCell = '';
      let timeCell = '';

      for (const c of cells) {
        const p = identifyPhaseFromHeader(c);
        if (p) foundPhase = p;
        else if (c.match(/\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}/) || c.match(/\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}/)) {
          dateCell = c;
        } else if (c.match(/\d{1,2}:\d{1,2}/)) {
          timeCell = c;
        }
      }

      if (foundPhase && dateCell) {
        const combo = timeCell ? `${dateCell} (${timeCell})` : dateCell;
        const dt = parseDateTimeString(combo);
        if (dt) {
          records.push({
            year: dt.year,
            month: dt.month,
            day: dt.day,
            hour: dt.hour,
            minute: dt.minute,
            phase: foundPhase,
            phaseLabel: MOON_PHASE_CONFIGS[foundPhase].name,
            timeStr: dt.timeStr,
            rawDateStr: combo,
          });
        }
      }
    }
  }

  // Sort records chronologically
  records.sort((a, b) => {
    const timeA = new Date(a.year, a.month - 1, a.day, a.hour, a.minute).getTime();
    const timeB = new Date(b.year, b.month - 1, b.day, b.hour, b.minute).getTime();
    return timeA - timeB;
  });

  const uniqueYears = Array.from(new Set(records.map(r => r.year))).sort((a, b) => a - b);

  return {
    title: docTitle || 'Fasa-Fasa Bulan Rasmi (JUPEM AIMS)',
    totalEvents: records.length,
    years: uniqueYears,
    records,
    rawText: csvText,
  };
}

/**
 * Convert custom moon phase records into chart LunarEvent[] for a specific month
 */
export function getCustomLunarEventsForMonth(
  year: number,
  month: number,
  allRecords: CustomMoonPhaseRecord[]
): LunarEvent[] {
  const filtered = allRecords.filter(r => r.year === year && r.month === month);

  return filtered.map(r => {
    const exactHourOffset = (r.day - 1) * 24 + r.hour + r.minute / 60;
    return {
      day: r.day,
      hour: r.hour,
      minute: r.minute,
      exactHourOffset,
      phase: r.phase,
      phaseLabel: r.phaseLabel,
      timeStr: r.timeStr,
      rawDateStr: r.rawDateStr,
      description: `${MOON_PHASE_CONFIGS[r.phase].symbol} ${r.phaseLabel} (${r.timeStr})`,
      source: 'jupem_csv',
    };
  });
}
