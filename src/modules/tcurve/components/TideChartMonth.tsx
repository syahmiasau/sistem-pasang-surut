import React from 'react';
import { MonthlyTideDataset, ChartConfig } from '../types';
import { MoonPhaseSvgGraphic } from './MoonPhaseIcon';

interface TideChartMonthProps {
  data: MonthlyTideDataset;
  config: ChartConfig;
  stationName?: string;
  isDetailed?: boolean;
}

/**
 * Converts a sequence of (x, y) points into a smooth Catmull-Rom cubic Bezier SVG path.
 */
function buildSmoothSegmentPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  }
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)} L ${pts[1].x.toFixed(2)} ${pts[1].y.toFixed(2)}`;
  }

  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export const TideChartMonth: React.FC<TideChartMonthProps> = ({
  data,
  config,
  stationName,
  isDetailed = false,
}) => {
  // Dimensions matching official NHC / JUPEM hydrographic sheet
  const moonRadius = config.moonPhaseSize ?? 5.5;
  const width = 850;
  const height = isDetailed ? 265 : 210;
  const margin = {
    top: Math.max(58, 46 + moonRadius * 1.9),
    right: 22,
    bottom: 14,
    left: 42,
  };

  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  const configuredYMin = config.yMin ?? 0;
  const configuredYMax = config.yMax ?? 4;
  const yStep = config.yStep && config.yStep > 0 ? config.yStep : 1;

  // Auto-extend bottom scale only if valid readings actually dip below configured yMin
  const hasNegativeData = data.allHourlyPoints.some(p => p.isValid && p.heightM < configuredYMin);
  const yMin = hasNegativeData ? Math.min(configuredYMin, Math.floor(data.minM)) : configuredYMin;
  const yMax = configuredYMax;
  const yRange = yMax - yMin > 0 ? yMax - yMin : 4;

  const daysInMonth = data.daysCount;
  const totalHours = daysInMonth * 24;

  // Scales
  const getX = (totalHourIndex: number) => {
    return margin.left + (totalHourIndex / totalHours) * plotWidth;
  };

  const getY = (heightM: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, heightM));
    return margin.top + plotHeight - ((clamped - yMin) / yRange) * plotHeight;
  };

  // MSL (Mean Sea Level / Purata Aras Laut dari SHD)
  let mslValue: number | null = null;
  if (config.mslMode === 'custom' && config.customMslValue !== undefined) {
    mslValue = config.customMslValue;
  } else if (data.meanM && data.meanM > 0) {
    mslValue = data.meanM;
  } else {
    const validPts = data.allHourlyPoints.filter(p => p.isValid && p.heightCm > 0);
    if (validPts.length > 0) {
      mslValue = validPts.reduce((sum, p) => sum + p.heightM, 0) / validPts.length;
    }
  }

  const showMsl = config.showMslLine !== false && mslValue !== null && mslValue >= yMin && mslValue <= yMax;
  const mslY = showMsl && mslValue !== null ? getY(mslValue) : null;
  const mslColor = config.mslLineColor || '#0284c7';

  // Build contiguous segments of valid hourly points, skipping 0 cm / invalid gaps
  const segments: { x: number; y: number }[][] = [];
  let currentSeg: { x: number; y: number }[] = [];
  const ignoreZero = config.ignoreZeroValues !== false;

  data.allHourlyPoints.forEach((pt) => {
    const isVal = pt.isValid && (!ignoreZero || pt.heightCm > 0);
    const x = getX(pt.totalHourIndex);

    if (isVal) {
      currentSeg.push({ x, y: getY(pt.heightM) });
    } else if (config.zeroHandling === 'flat' && !ignoreZero) {
      currentSeg.push({ x, y: getY(0) });
    } else {
      if (currentSeg.length > 0) {
        segments.push(currentSeg);
        currentSeg = [];
      }
    }
  });
  if (currentSeg.length > 0) {
    segments.push(currentSeg);
  }

  const pathD = segments.map(buildSmoothSegmentPath).join(' ');

  // Calculate Y-axis ticks
  const yTicks: number[] = [];
  const precision = yStep < 1 ? 1 : 0;
  const tickCount = Math.round((yMax - yMin) / yStep);
  for (let i = 0; i <= tickCount; i++) {
    const val = Number((yMin + i * yStep).toFixed(2));
    if (val <= yMax + 0.001) {
      yTicks.push(val);
    }
  }

  // Days list for X-axis
  const dayIndices = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const activeMoonStyle = config.moonPhaseStyle || 'colored';

  return (
    <div className={isDetailed ? 'w-full select-none bg-white rounded-xs p-2' : 'w-full select-none bg-white'}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        style={{ fontFamily: "'Plus Jakarta Sans', Arial, Helvetica, sans-serif" }}
      >
        {/* Title / Month & Year positioned cleanly above moon icons */}
        <text
          x={margin.left + 32}
          y={15}
          fill="#0f172a"
          fontSize="12.5"
          fontWeight="700"
          textAnchor="start"
          letterSpacing="0.03em"
        >
          {data.monthName}
        </text>

        <text
          x={margin.left + 112}
          y={15}
          fill="#334155"
          fontSize="12.5"
          fontWeight="400"
          textAnchor="start"
        >
          {data.year}
        </text>

        {stationName && (
          <text
            x={width / 2}
            y={15}
            fill="#0f172a"
            fontSize="11.5"
            fontWeight="700"
            textAnchor="middle"
            letterSpacing="0.08em"
          >
            {stationName.toUpperCase()}
          </text>
        )}

        {/* Lunar Events & Declination Annotations above day numbers */}
        {data.lunarEvents.map((evt, evtIdx) => {
          const hourOffset = evt.exactHourOffset !== undefined ? evt.exactHourOffset : (evt.day - 0.5) * 24;
          const xPos = getX(hourOffset);
          const phaseTitle = evt.phaseLabel
            ? `${evt.phaseLabel}${evt.timeStr ? ` (${evt.timeStr})` : ''}`
            : `${evt.phase || ''} (Hari ${evt.day})`;

          return (
            <g key={`lunar-${evt.day}-${evtIdx}`} className="cursor-pointer group">
              <title>{`${phaseTitle} • ${data.monthName} ${evt.day}, Jam: ${evt.timeStr || '12:00'}`}</title>

              {evt.phase && config.showMoonPhases && (
                <g
                  transform={`translate(${xPos}, ${margin.top - 18 - moonRadius})`}
                  className="group-hover:scale-125 transition-transform origin-center"
                >
                  <MoonPhaseSvgGraphic
                    phase={evt.phase}
                    radius={moonRadius}
                    style={activeMoonStyle}
                  />
                </g>
              )}

              {evt.declination && config.showDeclination && (
                <text
                  x={xPos}
                  y={margin.top + 10}
                  fontSize="8.5"
                  fontWeight="700"
                  fill="#0f172a"
                  textAnchor="middle"
                >
                  {evt.declination}
                </text>
              )}
            </g>
          );
        })}

        {/* Top X-Axis line (at yMax) */}
        <line
          x1={margin.left}
          y1={margin.top}
          x2={margin.left + plotWidth}
          y2={margin.top}
          stroke="#1e293b"
          strokeWidth="1.15"
        />

        {/* Left Y-Axis extending to day tick height above top X-Axis */}
        <line
          x1={margin.left}
          y1={margin.top - 4}
          x2={margin.left}
          y2={margin.top + plotHeight}
          stroke="#1e293b"
          strokeWidth="1.15"
        />

        {/* 'M' (Meter) label aligned with Y-axis numbers and day numbers baseline */}
        <text
          x={margin.left - 8}
          y={margin.top - 5}
          fontSize="9.5"
          fontWeight="700"
          fill="#0f172a"
          textAnchor="end"
        >
          M
        </text>

        {/* Day Ticks and Numbers on TOP Axis */}
        {dayIndices.map((day) => {
          const dayMidHour = (day - 0.5) * 24;
          const dayStartHour = (day - 1) * 24;
          const dayEndHour = day * 24;
          const xMid = getX(dayMidHour);
          const xStart = getX(dayStartHour);
          const xEnd = getX(dayEndHour);

          return (
            <g key={`day-tick-${day}`}>
              {/* Vertical boundary tick above the top axis line */}
              <line
                x1={xStart}
                y1={margin.top}
                x2={xStart}
                y2={margin.top - 4}
                stroke="#1e293b"
                strokeWidth="0.9"
              />
              {day === daysInMonth && (
                <line
                  x1={xEnd}
                  y1={margin.top}
                  x2={xEnd}
                  y2={margin.top - 4}
                  stroke="#1e293b"
                  strokeWidth="0.9"
                />
              )}

              {/* Day Number centered above each day */}
              <text
                x={xMid}
                y={margin.top - 5}
                fontSize="8.5"
                fontWeight="500"
                fill="#0f172a"
                textAnchor="middle"
              >
                {day}
              </text>
            </g>
          );
        })}

        {/* Y-Axis Ticks, Labels, & Solid 0.00m Datum Line (No horizontal 1/2/3 gridlines matching official PDF) */}
        {yTicks.map((tickVal) => {
          const yPos = getY(tickVal);
          const isZero = Math.abs(tickVal) < 0.001;
          const displayStr = Number.isInteger(tickVal) ? tickVal.toString() : tickVal.toFixed(precision);

          return (
            <g key={`y-tick-${tickVal}`}>
              {/* Short tick mark to the left of Y-axis */}
              <line
                x1={margin.left - 4}
                y1={yPos}
                x2={margin.left}
                y2={yPos}
                stroke="#1e293b"
                strokeWidth="1"
              />
              {/* Y Value Label */}
              <text
                x={margin.left - 8}
                y={yPos + 3.2}
                fontSize="9"
                fontWeight="500"
                fill="#0f172a"
                textAnchor="end"
              >
                {displayStr}
              </text>
              {/* Solid Datum 0.00m horizontal baseline */}
              {isZero && (
                <line
                  x1={margin.left}
                  y1={yPos}
                  x2={margin.left + plotWidth}
                  y2={yPos}
                  stroke="#1e293b"
                  strokeWidth="1.15"
                />
              )}
            </g>
          );
        })}

        {/* Smooth Continuous Tidal Curve (Excludes 0 cm readings) */}
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke={config.lineColor || '#dc2626'}
            strokeWidth={config.lineWidth || 1.3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Line Center MSL (Mean Sea Level) — Dashed Blue Reference Line across full width, dilukis di atas lengkung supaya tidak terlindung */}
        {showMsl && mslY !== null && (
          <g className="msl-center-line">
            <line
              x1={margin.left}
              y1={mslY}
              x2={margin.left + plotWidth}
              y2={mslY}
              stroke={mslColor}
              strokeWidth="2"
              strokeDasharray="6 4"
              opacity="1"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
