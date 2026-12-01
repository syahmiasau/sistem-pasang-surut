import React, { useMemo } from 'react';
import { MonthSummary } from '../types/tide';

interface MonthlyVariationChartProps {
  stationName: string;
  monthlySummaries: MonthSummary[];
  annualMeanM: number | null;
  year: number;
}

export const MonthlyVariationChart: React.FC<MonthlyVariationChartProps> = ({
  stationName,
  monthlySummaries,
  annualMeanM,
  year: _year
}) => {
  // Extract values
  const dataPoints = useMemo(() => {
    return monthlySummaries.map((m) => ({
      month: m.month,
      label: m.monthNameMs,
      value: m.meanM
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
      return { minY: 2.0, maxY: 2.6, ticks: [2.0, 2.2, 2.4, 2.6] };
    }
    const minVal = Math.min(...validValues);
    const maxVal = Math.max(...validValues);

    // Nice round ticks step (0.2)
    const step = 0.2;
    let min = Math.floor(minVal * 5) / 5;
    let max = Math.ceil(maxVal * 5) / 5;

    // Add breathing room if point sits directly on min or max boundary
    if (minVal - min < 0.03) {
      min = Number((min - 0.2).toFixed(2));
    }
    if (max - maxVal < 0.03) {
      max = Number((max + 0.2).toFixed(2));
    }

    if (max - min < 0.4) {
      min = Math.max(0, Number((min - 0.2).toFixed(2)));
      max = Number((max + 0.2).toFixed(2));
    }

    const tickList: number[] = [];
    for (let t = min; t <= max + 0.001; t = Number((t + step).toFixed(2))) {
      tickList.push(t);
    }

    return { minY: min, maxY: max, ticks: tickList };
  }, [validValues]);

  // Chart dimensions
  const width = 760;
  const height = 225;
  const paddingLeft = 65;
  const paddingRight = 35;
  const paddingTop = 32;
  const paddingBottom = 36;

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
        className="w-full h-auto max-w-[760px] font-calibri"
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
          m
        </text>

        {/* Station Name label inside top-left of chart */}
        <text
          x={paddingLeft + 26}
          y={paddingTop + 18}
          fontSize="12.5"
          fontWeight="700"
          fill="#0f172a"
          letterSpacing="0.03em"
          style={{ textTransform: 'uppercase' }}
        >
          {stationName}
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
                {tick.toFixed(1)}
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

        {/* Annual Mean Sea Level Reference Line (Red Dashed Line) */}
        {annualMeanY !== null && (
          <line
            x1={paddingLeft}
            y1={annualMeanY}
            x2={width - paddingRight}
            y2={annualMeanY}
            stroke="#8b1d1d"
            strokeWidth="1.8"
            strokeDasharray="6 4"
          >
            <title>{`Min Tahunan: ${annualMeanM?.toFixed(3)} m`}</title>
          </line>
        )}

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
                <title>{`${pt.label}: ${pt.value?.toFixed(3)} m`}</title>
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
                {pt.value?.toFixed(3)}m
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
