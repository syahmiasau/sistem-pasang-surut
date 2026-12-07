import React, { useMemo } from 'react';
import { MonthSummary } from '../types/tide';

interface MonthlyVariationChartProps {
  stationName?: string;
  monthlySummaries: MonthSummary[];
  annualMeanM: number | null;
  year: number;
}

export const MonthlyVariationChart: React.FC<MonthlyVariationChartProps> = ({
  monthlySummaries,
  annualMeanM: annualMeanMetres,
  year: _year
}) => {
  // Semua nilai graf dalam sentimeter
  const annualMeanM = annualMeanMetres !== null && !isNaN(annualMeanMetres) ? annualMeanMetres * 100 : null;
  const MSL_BLUE = '#1d4ed8';
  // Extract values
  const dataPoints = useMemo(() => {
    return monthlySummaries.map((m) => ({
      month: m.month,
      label: m.monthNameEn,
      // Paparan dalam sentimeter
      value: m.meanM !== null && !isNaN(m.meanM) ? m.meanM * 100 : null
    }));
  }, [monthlySummaries]);

  // Compute Y-axis scale (including annualMeanM so reference line stays in bounds)
  const validValues = useMemo(() => {
    const vals = dataPoints
      .map((d) => d.value)
      .filter((v): v is number => v !== null && !isNaN(v));
    if (annualMeanM !== null && !isNaN(annualMeanM)) {
      vals.push(annualMeanM);
    }
    return vals;
  }, [dataPoints, annualMeanM]);

  const { minY, maxY, ticks } = useMemo(() => {
    if (validValues.length === 0) {
      return { minY: 200, maxY: 260, ticks: [200, 220, 240, 260] };
    }
    const minVal = Math.min(...validValues);
    const maxVal = Math.max(...validValues);

    // Sela tanda 20 cm
    const step = 20;
    let min = Math.floor(minVal / step) * step;
    let max = Math.ceil(maxVal / step) * step;

    // Ruang jika titik terlalu hampir dengan sempadan
    if (minVal - min < 3) min -= step;
    if (max - maxVal < 3) max += step;
    if (max - min < 40) {
      min = Math.max(0, min - step);
      max += step;
    }

    const tickList: number[] = [];
    for (let t = min; t <= max + 0.001; t += step) {
      tickList.push(t);
    }

    return { minY: min, maxY: max, ticks: tickList };
  }, [validValues]);

  // Chart dimensions
  const width = 660;
  const height = 280; // termasuk ruang petunjuk di bawah paksi
  const paddingLeft = 65;
  const paddingRight = 35;
  const paddingTop = 32;
  const paddingBottom = 73;

  const chartInnerWidth = width - paddingLeft - paddingRight;
  const chartInnerHeight = height - paddingTop - paddingBottom;

  const getX = (index: number) => {
    return paddingLeft + (index / (dataPoints.length - 1)) * chartInnerWidth;
  };

  const getY = (val: number | null) => {
    if (val === null || isNaN(val)) return null;
    const ratio = (val - minY) / (maxY - minY || 1);
    return height - paddingBottom - ratio * chartInnerHeight;
  };

  // Generate SVG path for line
  const pathD = useMemo(() => {
    let d = '';
    dataPoints.forEach((pt, idx) => {
      const y = getY(pt.value);
      if (y !== null) {
        const x = getX(idx);
        if (d === '') {
          d += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        } else {
          d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
      }
    });
    return d;
  }, [dataPoints, minY, maxY]);

  const annualMeanY = getY(annualMeanM);

  return (
    <div className="w-full flex flex-col items-center select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-w-[660px] font-calibri"
        style={{ overflow: 'visible' }}
      >
        {/* Unit label 'm' above top of Y-axis */}
        <text
          x={paddingLeft - 18}
          y={paddingTop - 12}
          fontSize="12"
          fill="#0f172a"
          fontWeight="400"
          textAnchor="middle"
        >
          cm
        </text>

        {/* Y Axis line (exactly from maxY tick to minY tick) */}
        <line
          x1={paddingLeft}
          y1={paddingTop}
          x2={paddingLeft}
          y2={height - paddingBottom}
          stroke="#0f172a"
          strokeWidth="1.25"
        />

        {/* Y Axis Ticks and Labels */}
        {ticks.map((tick) => {
          const y = getY(tick);
          if (y === null) return null;
          return (
            <g key={tick}>
              <line
                x1={paddingLeft - 5}
                y1={y}
                x2={paddingLeft}
                y2={y}
                stroke="#0f172a"
                strokeWidth="1.25"
              />
              <text
                x={paddingLeft - 10}
                y={y + 4}
                fontSize="11.5"
                fill="#0f172a"
                fontWeight="400"
                style={{ fontVariantNumeric: 'tabular-nums' }}
                textAnchor="end"
              >
                {tick.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* X Axis line */}
        <line
          x1={paddingLeft}
          y1={height - paddingBottom}
          x2={width - paddingRight}
          y2={height - paddingBottom}
          stroke="#0f172a"
          strokeWidth="1.25"
        />

        {/* X Axis Labels (clean labels without protruding tick lines) */}
        {dataPoints.map((pt, idx) => {
          const x = getX(idx);
          return (
            <text
              key={pt.month}
              x={x}
              y={height - paddingBottom + 18}
              fontSize="11"
              fill="#0f172a"
              fontWeight="400"
              letterSpacing="0.02em"
              style={{ textTransform: 'uppercase' }}
              textAnchor="middle"
            >
              {pt.label}
            </text>
          );
        })}

        {/* Connecting Data Line */}
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Annual Mean Sea Level (MSL) — garis putus-putus biru tebal, di atas garis data
            (titik bulat sifar-panjang sebelum ini hilang dalam tangkapan PDF) */}
        {annualMeanY !== null && (
          <line
            x1={paddingLeft}
            y1={annualMeanY}
            x2={width - paddingRight}
            y2={annualMeanY}
            stroke={MSL_BLUE}
            strokeWidth="2.5"
            strokeDasharray="8 5"
          >
            <title>{`MSL: ${annualMeanM?.toFixed(1)} cm`}</title>
          </line>
        )}

        {/* Data Points (Solid Dark Navy/Black Circles) with values on hover */}
        {dataPoints.map((pt, idx) => {
          const y = getY(pt.value);
          if (y === null) return null;
          const x = getX(idx);

          return (
            <g key={pt.month} className="group">
              <circle
                cx={x}
                cy={y}
                r="3.8"
                fill="#0f172a"
                className="transition-all duration-150 cursor-pointer"
              >
                <title>{`${pt.label}: ${pt.value?.toFixed(1)} cm`}</title>
              </circle>
              {/* Quiet value text above point on hover only */}
              <text
                x={x}
                y={y - 9}
                fontSize="10"
                fill="#0f172a"
                fontWeight="600"
                style={{ fontVariantNumeric: 'tabular-nums' }}
                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                textAnchor="middle"
              >
                {pt.value?.toFixed(1)} cm
              </text>
            </g>
          );
        })}
        {/* Petunjuk / Legend */}
        {(() => {
          const ly = height - 18;
          const cx = width / 2;
          return (
            <g fontSize="11.5" fill="#0f172a">
              <line x1={cx - 300} y1={ly} x2={cx - 270} y2={ly} stroke="#0f172a" strokeWidth="1.75" />
              <circle cx={cx - 285} cy={ly} r="3.8" fill="#0f172a" />
              <text x={cx - 262} y={ly + 4}>Monthly mean sea level (each point represents one month)</text>
              <line
                x1={cx + 82}
                y1={ly}
                x2={cx + 118}
                y2={ly}
                stroke={MSL_BLUE}
                strokeWidth="2.5"
                strokeDasharray="8 5"
              />
              <text x={cx + 126} y={ly + 4} fill={MSL_BLUE}>
                {`MSL (annual mean${annualMeanM !== null ? ` = ${annualMeanM.toFixed(1)} cm` : ''})`}
              </text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
};
