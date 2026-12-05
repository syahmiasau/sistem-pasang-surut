import React from 'react';
import { StationMslData, JupemReportConfig, MONTH_CODES } from '../data/defaultJupemMslData';

interface JupemSvgPageProps {
  stations: StationMslData[];
  pageNumber: number;
  config: JupemReportConfig;
  svgId?: string;
  onSelectStation?: (stationId: string) => void;
  selectedStationId?: string;
}

export const JupemSvgPage: React.FC<JupemSvgPageProps> = ({
  stations,
  pageNumber,
  config,
  svgId,
  onSelectStation,
  selectedStationId,
}) => {
  // A4 SVG coordinate dimensions (800 x 1130 for high-DPI clarity)
  const SVG_WIDTH = 800;
  const SVG_HEIGHT = 1130;

  const PLOT_LEFT = 185;
  const PLOT_RIGHT = 715;
  const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT; // 530px

  const TOP_MARGIN = 135;
  const BOTTOM_MARGIN = 1000;
  const TOTAL_HEIGHT = BOTTOM_MARGIN - TOP_MARGIN;

  const maxSlots = config.stationsPerPage || 5;
  const slotHeight = TOTAL_HEIGHT / maxSlots;
  const subplotHeight = slotHeight * 0.70;

  // Month X positions
  const getX = (monthIdx: number) => {
    return PLOT_LEFT + (monthIdx / 11) * PLOT_WIDTH;
  };

  return (
    <div className="relative flex justify-center items-center bg-white shadow-xl rounded-sm overflow-hidden border border-stone-300 print:shadow-none print:border-none">
      <svg
        id={svgId}
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className="w-full h-auto max-w-[800px] select-none bg-white"
        style={{ fontFamily: "'ReportCalibri', Calibri, Carlito, sans-serif" }}
      >
        {/* Background Paper */}
        <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="#ffffff" />

        {/* 1. Official Header */}
        <g textAnchor="middle" className="font-bold">
          <text
            x={SVG_WIDTH / 2}
            y={50}
            fontSize="14.5"
            fontWeight="700"
            fill="#000000"
            letterSpacing="0.5px"
          >
            {config.titleMalay}
          </text>
          <text
            x={SVG_WIDTH / 2}
            y={72}
            fontSize="14.5"
            fontWeight="700"
            fill="#000000"
            letterSpacing="0.5px"
          >
            {config.titleEnglish}
          </text>
          <text
            x={SVG_WIDTH / 2}
            y={94}
            fontSize="14.5"
            fontWeight="700"
            fill="#000000"
            letterSpacing="1px"
          >
            YEAR : {config.year}
          </text>
        </g>

        {/* 2. Stacked Subplots */}
        {stations.map((station, sIdx) => {
          const slotTop = TOP_MARGIN + sIdx * slotHeight;
          const plotTop = slotTop + (slotHeight - subplotHeight) * 0.2;
          const plotBottom = plotTop + subplotHeight;

          // Compute Y min, max, step
          const validValues = station.months
            .map((m) => (m.isUnobtainable || m.value === null ? null : m.value))
            .filter((v): v is number => v !== null);

          if (station.yearlyMean !== null) {
            validValues.push(station.yearlyMean);
          }

          let yMin = station.yMin;
          let yMax = station.yMax;
          const yStep = station.yStep || 0.2;

          if (yMin === undefined || yMax === undefined) {
            if (validValues.length > 0) {
              const minVal = Math.min(...validValues);
              const maxVal = Math.max(...validValues);
              yMin = Math.floor(minVal * 5) / 5 - 0.2;
              yMax = Math.ceil(maxVal * 5) / 5 + 0.2;
            } else {
              yMin = 2.0;
              yMax = 3.0;
            }
          }

          // Generate Y ticks
          const yTicks: number[] = [];
          for (let y = yMin; y <= yMax + 0.0001; y += yStep) {
            yTicks.push(Number(y.toFixed(2)));
          }

          const getY = (val: number) => {
            const range = yMax - yMin;
            if (range === 0) return plotBottom;
            const norm = (val - yMin) / range;
            return plotBottom - norm * subplotHeight;
          };

          // Break lines into continuous segments where data is valid
          const lineSegments: Array<Array<{ x: number; y: number; monthIdx: number; isPartial: boolean; val: number }>> = [];
          let currentSegment: Array<{ x: number; y: number; monthIdx: number; isPartial: boolean; val: number }> = [];

          station.months.forEach((m) => {
            if (!m.isUnobtainable && m.value !== null) {
              const pt = {
                x: getX(m.monthIndex),
                y: getY(m.value),
                monthIdx: m.monthIndex,
                isPartial: m.isMissingLessThan10,
                val: m.value,
              };
              currentSegment.push(pt);
            } else {
              if (currentSegment.length > 0) {
                lineSegments.push(currentSegment);
                currentSegment = [];
              }
            }
          });
          if (currentSegment.length > 0) {
            lineSegments.push(currentSegment);
          }

          const isSelected = selectedStationId === station.id;

          return (
            <g
              key={station.id || sIdx}
              className={`cursor-pointer transition-opacity ${isSelected ? 'opacity-100' : 'hover:opacity-90'}`}
              onClick={() => onSelectStation?.(station.id)}
            >
              {/* Optional Highlight Box on hover/selection */}
              {isSelected && (
                <rect
                  x={PLOT_LEFT - 55}
                  y={plotTop - 18}
                  width={PLOT_WIDTH + 65}
                  height={subplotHeight + 48}
                  fill="#f0f9ff"
                  stroke="#38bdf8"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  rx={4}
                  className="transition-all"
                />
              )}

              {/* Station Name Header */}
              <text
                x={PLOT_LEFT + 40}
                y={plotTop + 14}
                fontSize="12.5"
                fontWeight="700"
                fill="#000000"
                letterSpacing="0.4px"
              >
                {station.name.toUpperCase()}
              </text>

              {/* Unit 'm' at the top of Y-axis */}
              <text
                x={PLOT_LEFT - 26}
                y={plotTop - 5}
                fontSize="10"
                fill="#000000"
                textAnchor="end"
              >
                m
              </text>

              {/* Left Y Axis Line */}
              <line
                x1={PLOT_LEFT}
                y1={plotTop}
                x2={PLOT_LEFT}
                y2={plotBottom}
                stroke="#000000"
                strokeWidth="1.1"
              />

              {/* Y Axis Ticks and Labels */}
              {yTicks.map((tickVal) => {
                const tickY = getY(tickVal);
                return (
                  <g key={tickVal}>
                    <line
                      x1={PLOT_LEFT - 7}
                      y1={tickY}
                      x2={PLOT_LEFT}
                      y2={tickY}
                      stroke="#000000"
                      strokeWidth="1.0"
                    />
                    <text
                      x={PLOT_LEFT - 12}
                      y={tickY + 3.5}
                      fontSize="10"
                      fill="#000000"
                      textAnchor="end"
                    >
                      {tickVal.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {/* Bottom X Axis Line */}
              <line
                x1={PLOT_LEFT}
                y1={plotBottom}
                x2={PLOT_RIGHT}
                y2={plotBottom}
                stroke="#000000"
                strokeWidth="1.1"
              />

              {/* X Axis Ticks and Labels (JAN - DEC) */}
              {MONTH_CODES.map((code, mIdx) => {
                const tickX = getX(mIdx);
                return (
                  <g key={code}>
                    <line
                      x1={tickX}
                      y1={plotBottom}
                      x2={tickX}
                      y2={plotBottom + 7}
                      stroke="#000000"
                      strokeWidth="1.0"
                    />
                    <text
                      x={tickX}
                      y={plotBottom + 19}
                      fontSize="9.5"
                      fill="#000000"
                      textAnchor="middle"
                    >
                      {code}
                    </text>
                  </g>
                );
              })}

              {/* Red Dashed Line for Yearly Mean Sea Level */}
              {station.yearlyMean !== null && !isNaN(station.yearlyMean) && (
                <line
                  x1={PLOT_LEFT}
                  y1={getY(station.yearlyMean)}
                  x2={PLOT_RIGHT}
                  y2={getY(station.yearlyMean)}
                  stroke="#d62728"
                  strokeWidth="1.2"
                  strokeDasharray="6 4"
                />
              )}

              {/* Solid Black Continuous Line Segments for Monthly MSL */}
              {lineSegments.map((segment, segIdx) => {
                if (segment.length > 1) {
                  const pointsStr = segment.map((p) => `${p.x},${p.y}`).join(' ');
                  return (
                    <polyline
                      key={`line-${segIdx}`}
                      points={pointsStr}
                      fill="none"
                      stroke="#000000"
                      strokeWidth="1.1"
                    />
                  );
                }
                return null;
              })}

              {/* Markers for Valid Months */}
              {station.months.map((m) => {
                if (m.isUnobtainable || m.value === null) return null;
                const ptX = getX(m.monthIndex);
                const ptY = getY(m.value);

                if (m.isMissingLessThan10) {
                  return (
                    <g key={`marker-${m.monthIndex}`}>
                      <circle
                        cx={ptX}
                        cy={ptY}
                        r={4.8}
                        fill="#ffffff"
                        stroke="#000000"
                        strokeWidth="1.4"
                      />
                    </g>
                  );
                }

                return (
                  <circle
                    key={`marker-${m.monthIndex}`}
                    cx={ptX}
                    cy={ptY}
                    r={3.2}
                    fill="#000000"
                    stroke="#000000"
                    strokeWidth="0.8"
                  />
                );
              })}
            </g>
          );
        })}

        {/* 3. Official Standard Footer Legends */}
        <g id="jupem-footer-legend" className="select-none">
          <g transform="translate(150, 1038)">
            <line x1="0" y1="0" x2="35" y2="0" stroke="#000000" strokeWidth="1.2" />
            <circle cx="17.5" cy="0" r="3.2" fill="#000000" stroke="#000000" />
            <text x="44" y="3.5" fontSize="10.5" fill="#000000">
              : Monthly mean sea level
            </text>
          </g>

          <g transform="translate(440, 1038)">
            <line
              x1="0"
              y1="0"
              x2="45"
              y2="0"
              stroke="#d62728"
              strokeWidth="1.3"
              strokeDasharray="6 4"
            />
            <text x="54" y="3.5" fontSize="10.5" fill="#000000">
              : Yearly mean sea level
            </text>
          </g>

          <g transform="translate(150, 1070)">
            <line x1="0" y1="0" x2="35" y2="0" stroke="#000000" strokeWidth="1.2" />
            <circle cx="17.5" cy="0" r="4.8" fill="#ffffff" stroke="#000000" strokeWidth="1.4" />
            <text x="44" y="0" fontSize="10" fill="#000000">
              : Monthly mean sea level with daily mean sea level missing
            </text>
            <text x="53" y="14" fontSize="10" fill="#000000">
              for less than 10 days
            </text>
          </g>

          <text
            x={SVG_WIDTH / 2}
            y={1108}
            fontSize="11.5"
            fill="#000000"
            textAnchor="middle"
          >
            {pageNumber}
          </text>
        </g>
      </svg>
    </div>
  );
};
