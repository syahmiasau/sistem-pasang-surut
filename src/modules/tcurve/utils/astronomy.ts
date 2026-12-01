import { LunarEvent, LunarPhase, LunarDeclination } from '../types';

// Approximate astronomical lunar calculations for chart annotations
export function getLunarEventsForMonth(year: number, month: number): LunarEvent[] {
  const events: Map<number, { phase?: LunarPhase; declination?: LunarDeclination }> = new Map();
  const daysInMonth = new Date(year, month, 0).getDate();

  // Known reference: 2023-01-06 full moon (approx cycle 29.530588 days)
  const refDate = new Date(Date.UTC(2023, 0, 6, 23, 8, 0)).getTime();
  const synodicMonth = 29.530588 * 86400 * 1000;
  const quarterMonth = synodicMonth / 4;

  // Tropical month for declination (27.321582 days)
  // Ref: 2023-01-06 Moon at Max North (N)
  const refTropical = new Date(Date.UTC(2023, 0, 7, 0, 0, 0)).getTime();
  const tropicalMonth = 27.321582 * 86400 * 1000;

  for (let day = 1; day <= daysInMonth; day++) {
    const currentMidDay = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getTime();
    
    // Check Moon Phases
    const phaseOffset = (currentMidDay - refDate) % synodicMonth;
    const normPhase = (phaseOffset + synodicMonth) % synodicMonth;
    
    let phase: LunarPhase | undefined = undefined;
    if (Math.abs(normPhase) < 43200000 || Math.abs(normPhase - synodicMonth) < 43200000) {
      phase = 'full';
    } else if (Math.abs(normPhase - quarterMonth) < 43200000) {
      phase = 'last_quarter';
    } else if (Math.abs(normPhase - 2 * quarterMonth) < 43200000) {
      phase = 'new';
    } else if (Math.abs(normPhase - 3 * quarterMonth) < 43200000) {
      phase = 'first_quarter';
    }

    // Check Declination (N, S, E)
    const tropOffset = (currentMidDay - refTropical) % tropicalMonth;
    const normTrop = (tropOffset + tropicalMonth) % tropicalMonth;
    const quarterTrop = tropicalMonth / 4;

    let declination: LunarDeclination | undefined = undefined;
    if (Math.abs(normTrop) < 43200000 || Math.abs(normTrop - tropicalMonth) < 43200000) {
      declination = 'N';
    } else if (Math.abs(normTrop - quarterTrop) < 43200000) {
      declination = 'E';
    } else if (Math.abs(normTrop - 2 * quarterTrop) < 43200000) {
      declination = 'S';
    } else if (Math.abs(normTrop - 3 * quarterTrop) < 43200000) {
      declination = 'E';
    }

    if (phase || declination) {
      const existing = events.get(day) || {};
      if (phase) existing.phase = phase;
      if (declination) existing.declination = declination;
      events.set(day, existing);
    }
  }

  const result: LunarEvent[] = [];
  events.forEach((val, day) => {
    result.push({ day, phase: val.phase, declination: val.declination });
  });

  return result.sort((a, b) => a.day - b.day);
}
