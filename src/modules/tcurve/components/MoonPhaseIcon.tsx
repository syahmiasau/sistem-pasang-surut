import React from 'react';
import { MoonPhaseStyle } from '../types';

interface MoonPhaseIconProps {
  phase: 'new' | 'first_quarter' | 'full' | 'last_quarter' | string;
  size?: number; // Radius for SVG or width/height in px for HTML
  style?: MoonPhaseStyle;
  className?: string;
}

export const MOON_PHASE_STYLE_OPTIONS: { id: MoonPhaseStyle; label: string; description: string }[] = [
  {
    id: 'realistic',
    label: 'Gambar Realistik Bulan',
    description: 'Imej kawah, tekstur 3D dan bayang pencahayaan realistik',
  },
  {
    id: 'hydrographic',
    label: 'Simbol Vektor Rasmi',
    description: 'Piawaian kartografi hidrografi JUPEM / Carta Nautika',
  },
  {
    id: 'colored',
    label: 'Astronomi Emas & Perak',
    description: 'Gaya visual astronomi bercahaya kontras tinggi',
  },
  {
    id: 'emoji',
    label: 'Emoji Tradisional',
    description: 'Simbol emoji universal (🌑 🌓 🌕 🌗)',
  },
];

/**
 * Render Moon Phase inside HTML (span/div)
 */
export const MoonPhaseElement: React.FC<MoonPhaseIconProps> = ({
  phase,
  size = 14,
  style = 'realistic',
  className = '',
}) => {
  if (style === 'emoji') {
    let emoji = '🌑';
    if (phase === 'first_quarter') emoji = '🌓';
    else if (phase === 'full') emoji = '🌕';
    else if (phase === 'last_quarter') emoji = '🌗';
    return (
      <span
        style={{ fontSize: `${size}px`, lineHeight: 1 }}
        className={`inline-flex items-center justify-center select-none ${className}`}
      >
        {emoji}
      </span>
    );
  }

  const radius = size / 2;
  const viewBox = `-${radius} -${radius} ${size} ${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={`inline-block shrink-0 overflow-visible ${className}`}
    >
      <MoonPhaseSvgGraphic phase={phase} radius={radius} style={style} />
    </svg>
  );
};

/**
 * Render Moon Phase directly inside an existing SVG <g>
 */
export const MoonPhaseSvgGraphic: React.FC<{
  phase: string;
  radius: number;
  style?: MoonPhaseStyle;
}> = ({ phase, radius, style = 'realistic' }) => {
  const r = radius;

  // 1. Hydrographic Standard (Official JUPEM / Nautical charts)
  if (style === 'hydrographic') {
    if (phase === 'new') {
      return <circle r={r} fill="#0f172a" stroke="#0f172a" strokeWidth="1" />;
    }
    if (phase === 'full') {
      return <circle r={r} fill="#ffffff" stroke="#0f172a" strokeWidth="1.3" />;
    }
    if (phase === 'first_quarter') {
      return (
        <g>
          <circle r={r} fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
          <path d={`M 0 -${r} A ${r} ${r} 0 0 0 0 ${r} Z`} fill="#0f172a" stroke="none" />
        </g>
      );
    }
    if (phase === 'last_quarter') {
      return (
        <g>
          <circle r={r} fill="#ffffff" stroke="#0f172a" strokeWidth="1.2" />
          <path d={`M 0 -${r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#0f172a" stroke="none" />
        </g>
      );
    }
    return <circle r={r} fill="#94a3b8" />;
  }

  // 2. Colored / Astronomy Glow (Gold & Dark Navy — Official Output Style)
  if (style === 'colored') {
    if (phase === 'full') {
      return (
        <g>
          <circle r={r} fill="#facc15" stroke="#eab308" strokeWidth="0.7" />
        </g>
      );
    }

    if (phase === 'new') {
      return (
        <g>
          <circle r={r} fill="#1e293b" stroke="#0f172a" strokeWidth="0.7" />
        </g>
      );
    }

    if (phase === 'first_quarter') {
      return (
        <g>
          {/* Dark side (Left) */}
          <circle r={r} fill="#1e293b" stroke="#475569" strokeWidth="0.6" />
          {/* Illuminated side (Right) */}
          <path d={`M 0 -${r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#facc15" stroke="#ca8a04" strokeWidth="0.5" />
          <circle r={r} fill="none" stroke="#475569" strokeWidth="0.6" />
        </g>
      );
    }

    if (phase === 'last_quarter') {
      return (
        <g>
          {/* Dark side (Right) */}
          <circle r={r} fill="#1e293b" stroke="#475569" strokeWidth="0.6" />
          {/* Illuminated side (Left) */}
          <path d={`M 0 -${r} A ${r} ${r} 0 0 0 0 ${r} Z`} fill="#facc15" stroke="#ca8a04" strokeWidth="0.5" />
          <circle r={r} fill="none" stroke="#475569" strokeWidth="0.6" />
        </g>
      );
    }
  }

  // 3. Realistic Photo Moon (Detailed Craters, Lunar Maria, 3D Spherical Shading)
  if (phase === 'full') {
    return (
      <g>
        {/* Soft Lunar Atmosphere Halo */}
        <circle r={r + 1.2} fill="#94a3b8" opacity="0.25" />
        {/* Base Moon Sphere */}
        <circle r={r} fill="#f1f5f9" stroke="#64748b" strokeWidth="0.6" />
        
        {/* Lunar Maria (Dark basaltic plains) */}
        {/* Oceanus Procellarum & Mare Imbrium */}
        <path
          d={`M -${r * 0.6} -${r * 0.3} Q -${r * 0.2} -${r * 0.7} 0 -${r * 0.5} Q -${r * 0.1} -${r * 0.1} -${r * 0.5} 0 Z`}
          fill="#94a3b8"
          opacity="0.65"
        />
        {/* Mare Serenitatis & Mare Tranquillitatis */}
        <circle cx={r * 0.28} cy={-r * 0.25} r={r * 0.28} fill="#94a3b8" opacity="0.7" />
        <circle cx={r * 0.35} cy={0} r={r * 0.32} fill="#94a3b8" opacity="0.65" />
        {/* Mare Crisium */}
        <circle cx={r * 0.62} cy={-r * 0.22} r={r * 0.15} fill="#64748b" opacity="0.75" />
        {/* Mare Nubium & Humorum (South) */}
        <circle cx={-r * 0.25} cy={r * 0.35} r={r * 0.25} fill="#94a3b8" opacity="0.6" />
        {/* Tycho Crater Ray Center */}
        <circle cx={-r * 0.05} cy={r * 0.58} r={r * 0.08} fill="#ffffff" stroke="#64748b" strokeWidth="0.4" />
        {/* Copernicus Crater */}
        <circle cx={-r * 0.22} cy={-r * 0.05} r={r * 0.07} fill="#ffffff" stroke="#64748b" strokeWidth="0.4" />
      </g>
    );
  }

  if (phase === 'new') {
    return (
      <g>
        {/* Base dark space background */}
        <circle r={r} fill="#0b0f19" stroke="#334155" strokeWidth="0.7" />
        {/* Dark subtle craters and earthshine texture */}
        <circle cx={-r * 0.3} cy={-r * 0.2} r={r * 0.3} fill="#020617" opacity="0.9" />
        <circle cx={r * 0.2} cy={r * 0.2} r={r * 0.4} fill="#020617" opacity="0.9" />
        {/* Subtle crescent rim highlight (Earthshine reflection) */}
        <path
          d={`M -${r * 0.85} 0 A ${r} ${r} 0 0 1 0 -${r * 0.85}`}
          stroke="#475569"
          strokeWidth="0.6"
          fill="none"
          opacity="0.6"
        />
      </g>
    );
  }

  if (phase === 'first_quarter') {
    return (
      <g>
        {/* Dark hemisphere (Left) with earthshine */}
        <circle r={r} fill="#0b0f19" stroke="#334155" strokeWidth="0.6" />
        <path
          d={`M 0 -${r} A ${r} ${r} 0 0 0 0 ${r} Z`}
          fill="#0f172a"
          opacity="0.95"
        />

        {/* Illuminated hemisphere (Right) */}
        <path
          d={`M 0 -${r} A ${r} ${r} 0 0 1 0 ${r} Z`}
          fill="#f1f5f9"
          stroke="#64748b"
          strokeWidth="0.6"
        />

        {/* Mare Serenitatis / Tranquillitatis on right side */}
        <circle cx={r * 0.35} cy={-r * 0.25} r={r * 0.26} fill="#94a3b8" opacity="0.7" />
        <circle cx={r * 0.4} cy={0.05 * r} r={r * 0.3} fill="#94a3b8" opacity="0.65" />
        <circle cx={r * 0.65} cy={-r * 0.2} r={r * 0.14} fill="#64748b" opacity="0.75" />
        {/* Tycho bright spot in south */}
        <circle cx={r * 0.1} cy={r * 0.55} r={r * 0.08} fill="#ffffff" stroke="#64748b" strokeWidth="0.4" />
        
        {/* Terminator line shading */}
        <line x1={0} y1={-r} x2={0} y2={r} stroke="#64748b" strokeWidth="0.5" opacity="0.5" />
      </g>
    );
  }

  if (phase === 'last_quarter') {
    return (
      <g>
        {/* Dark hemisphere (Right) with earthshine */}
        <circle r={r} fill="#0b0f19" stroke="#334155" strokeWidth="0.6" />
        <path
          d={`M 0 -${r} A ${r} ${r} 0 0 1 0 ${r} Z`}
          fill="#0f172a"
          opacity="0.95"
        />

        {/* Illuminated hemisphere (Left) */}
        <path
          d={`M 0 -${r} A ${r} ${r} 0 0 0 0 ${r} Z`}
          fill="#f1f5f9"
          stroke="#64748b"
          strokeWidth="0.6"
        />

        {/* Oceanus Procellarum on left side */}
        <path
          d={`M -${r * 0.65} -${r * 0.3} Q -${r * 0.2} -${r * 0.65} 0 -${r * 0.45} Q -${r * 0.1} -${r * 0.05} -${r * 0.55} 0.05 Z`}
          fill="#94a3b8"
          opacity="0.65"
        />
        {/* Copernicus Crater */}
        <circle cx={-r * 0.25} cy={-r * 0.05} r={r * 0.08} fill="#ffffff" stroke="#64748b" strokeWidth="0.4" />
        {/* Mare Nubium in South */}
        <circle cx={-r * 0.3} cy={r * 0.35} r={r * 0.24} fill="#94a3b8" opacity="0.6" />

        {/* Terminator line shading */}
        <line x1={0} y1={-r} x2={0} y2={r} stroke="#64748b" strokeWidth="0.5" opacity="0.5" />
      </g>
    );
  }

  return <circle r={r} fill="#94a3b8" />;
};
