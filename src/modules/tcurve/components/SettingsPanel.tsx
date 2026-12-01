import React from 'react';
import { ChartConfig, MoonPhaseStyle } from '../types';
import { Settings, Moon, Compass, Sliders, Palette, MapPin, Activity, HelpCircle, Check, Image as ImageIcon } from 'lucide-react';
import { MALAYSIA_TIDE_STATIONS } from '../data/stationsRegistry';
import { MoonPhaseElement, MOON_PHASE_STYLE_OPTIONS } from './MoonPhaseIcon';

interface SettingsPanelProps {
  config: ChartConfig;
  onChangeConfig: (newConfig: ChartConfig) => void;
  stationName: string;
  onStationNameChange: (name: string) => void;
  onOpenMoonPhaseModal?: () => void;
  customMoonPhasesCount?: number;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  config,
  onChangeConfig,
  stationName,
  onStationNameChange,
  onOpenMoonPhaseModal,
  customMoonPhasesCount = 0,
}) => {
  const scalePresets = [
    { label: '0.0 — 3.5 m (Pantai Timur)', min: 0, max: 3.5, step: 0.5 },
    { label: '0.0 — 4.0 m (Standard Selat Melaka)', min: 0, max: 4.0, step: 1.0 },
    { label: '0.0 — 5.0 m (Pasang Tinggi / Sabah)', min: 0, max: 5.0, step: 1.0 },
    { label: '0.0 — 6.0 m (Sarawak Macro-tides)', min: 0, max: 6.0, step: 1.0 },
    { label: '-0.5 — 4.5 m (Surge & Wide Scale)', min: -0.5, max: 4.5, step: 0.5 },
  ];

  return (
    <div className="bg-white border border-[#cbd5e1] rounded-xs shadow-none p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-[#cbd5e1] pb-3">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-[#0f172a] rounded-xs flex items-center justify-center">
            <Sliders className="w-3 h-3 text-white" />
          </div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#0f172a] font-mono">
            Tetapan Skala Manual & Geometri Graf
          </h3>
        </div>
        <span className="text-[10px] font-mono bg-[#f8fafc] border border-[#cbd5e1] px-2 py-0.5 rounded-xs text-[#64748b]">
          NHC / JUPEM SPEC (22 STESEN)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Section 1: Manual Scale & Station Title */}
        <div className="space-y-4 p-4 rounded-xs border border-[#cbd5e1] bg-[#f8fafc]">
          <h4 className="text-xs font-bold text-[#0f172a] uppercase tracking-wider font-mono flex items-center gap-2 border-b border-[#cbd5e1] pb-2">
            <span className="w-1.5 h-1.5 bg-[#0f172a] rotate-45 inline-block"></span>
            1. Skala Manual Graf (Y-Axis Manual Scale)
          </h4>

          {/* Preset Buttons */}
          <div>
            <label className="block text-[11px] font-bold text-[#64748b] uppercase tracking-wider mb-1.5 font-mono">
              Pratetap Skala Pantas:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {scalePresets.map(preset => {
                const isActive = config.yMin === preset.min && config.yMax === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        yMin: preset.min,
                        yMax: preset.max,
                        yStep: preset.step,
                      })
                    }
                    className={`px-2.5 py-1.5 text-[11px] font-mono text-left rounded-xs border transition-all flex items-center justify-between ${
                      isActive
                        ? 'bg-[#0f172a] text-white border-[#0f172a] font-bold'
                        : 'bg-white text-[#0f172a] border-[#cbd5e1] hover:border-[#64748b]'
                    }`}
                  >
                    <span>{preset.label}</span>
                    {isActive && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Numeric Manual Scale Inputs */}
          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[#cbd5e1]">
            <div>
              <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1 font-mono">
                Y-Min (Meter)
              </label>
              <input
                type="number"
                step="0.1"
                value={config.yMin}
                onChange={e => onChangeConfig({ ...config, yMin: parseFloat(e.target.value) || 0 })}
                className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white text-[#0f172a]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1 font-mono">
                Y-Max (Meter)
              </label>
              <input
                type="number"
                step="0.1"
                value={config.yMax}
                onChange={e => onChangeConfig({ ...config, yMax: parseFloat(e.target.value) || 4 })}
                className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white text-[#0f172a]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#64748b] uppercase tracking-wider mb-1 font-mono">
                Selang Grid (Step)
              </label>
              <select
                value={config.yStep ?? 1.0}
                onChange={e => onChangeConfig({ ...config, yStep: parseFloat(e.target.value) || 1.0 })}
                className="w-full px-2 py-1.5 text-xs font-mono font-bold rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white text-[#0f172a]"
              >
                <option value={0.5}>0.5 m (Rapat)</option>
                <option value={1.0}>1.0 m (Standard)</option>
                <option value={2.0}>2.0 m (Luas)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#cbd5e1]">
            <label className="block text-[11px] font-bold text-[#64748b] uppercase tracking-wider mb-1 font-mono">
              Pilih Stesen Rasmi
            </label>
            <select
              value={stationName}
              onChange={e => onStationNameChange(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white text-[#0f172a] font-bold mb-2"
            >
              {MALAYSIA_TIDE_STATIONS.map(stn => (
                <option key={stn.no} value={stn.name}>
                  {stn.no.toString().padStart(2, '0')}. {stn.name} ({stn.negeri}) — Kod {stn.dft1} [{stn.staps}]
                </option>
              ))}
            </select>

            <label className="block text-[11px] font-bold text-[#64748b] uppercase tracking-wider mb-1 font-mono">
              Nama Tajuk Stesen (Manual Override)
            </label>
            <input
              type="text"
              value={stationName}
              onChange={e => onStationNameChange(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white uppercase tracking-wider font-bold"
            />
          </div>
        </div>

        {/* Section 2: Center MSL Line & Zero 0 SHD Handling */}
        <div className="space-y-4 p-4 rounded-xs border border-[#cbd5e1] bg-[#f8fafc]">
          <h4 className="text-xs font-bold text-[#0f172a] uppercase tracking-wider font-mono flex items-center gap-2 border-b border-[#cbd5e1] pb-2">
            <span className="w-1.5 h-1.5 bg-[#0f172a] rotate-45 inline-block"></span>
            2. Line Center MSL & Pengendalian Nilai 0 SHD
          </h4>

          {/* Center MSL Controls */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-mono text-[#0f172a] font-bold">
              <input
                type="checkbox"
                checked={config.showMslLine !== false}
                onChange={e => onChangeConfig({ ...config, showMslLine: e.target.checked })}
                className="w-4 h-4 rounded-xs border-[#cbd5e1] text-[#0f172a] accent-[#0f172a]"
              />
              <span>Papar Garisan Center MSL (Purata Aras Laut SHD)</span>
            </label>

            {config.showMslLine !== false && (
              <div className="pl-6 space-y-2 text-xs font-mono">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#64748b] uppercase mb-1">
                      Sumber Purata MSL:
                    </label>
                    <select
                      value={config.mslMode || 'monthly'}
                      onChange={e =>
                        onChangeConfig({
                          ...config,
                          mslMode: e.target.value as 'monthly' | 'yearly' | 'custom',
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono rounded-xs border border-[#cbd5e1] bg-white text-[#0f172a]"
                    >
                      <option value="monthly">Purata Bulanan SHD (Dinamik)</option>
                      <option value="custom">Nilai Manual (Custom MSL)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#64748b] uppercase mb-1">
                      Warna Garisan MSL:
                    </label>
                    <select
                      value={config.mslLineColor || '#0284c7'}
                      onChange={e => onChangeConfig({ ...config, mslLineColor: e.target.value })}
                      className="w-full px-2 py-1 text-xs font-mono rounded-xs border border-[#cbd5e1] bg-white text-[#0f172a]"
                    >
                      <option value="#0284c7">Biru Hidrografi (Sky Blue)</option>
                      <option value="#2563eb">Biru Royal (Royal Blue)</option>
                      <option value="#059669">Teal / Emerald</option>
                      <option value="#d97706">Amber / Emas</option>
                      <option value="#475569">Slate / Kelabu Gelap</option>
                    </select>
                  </div>
                </div>

                {config.mslMode === 'custom' && (
                  <div className="mt-1">
                    <label className="block text-[10px] text-[#64748b] uppercase mb-1">
                      Nilai Manual MSL (Meter):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={config.customMslValue ?? 2.14}
                      onChange={e =>
                        onChangeConfig({
                          ...config,
                          customMslValue: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-36 px-2 py-1 text-xs font-mono font-bold rounded-xs border border-[#cbd5e1] bg-white text-[#0f172a]"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zero Value 0 SHD Handling */}
          <div className="pt-3 border-t border-[#cbd5e1] space-y-2">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-mono text-[#0f172a] font-bold">
              <input
                type="checkbox"
                checked={config.ignoreZeroValues !== false}
                onChange={e => onChangeConfig({ ...config, ignoreZeroValues: e.target.checked })}
                className="w-4 h-4 rounded-xs border-[#cbd5e1] text-[#0f172a] accent-[#0f172a]"
              />
              <span>Abaikan Nilai 0 SHD (Jangan Masuk Graf)</span>
            </label>

            <div className="p-2.5 bg-[#f1f5f9] rounded-xs border border-[#e2e8f0] text-[11px] font-mono text-[#64748b] leading-relaxed">
              <strong className="text-[#0f172a] block mb-0.5">Nota Nilai 0 cm:</strong>
              Nilai 0 cm dalam fail format SHD menandakan ketiadaan bacaan cerapan atau penderia terputus. Apabila diabaikan, graf tidak akan melukis garisan terjunam ke paras 0.
            </div>
          </div>

          {/* Curve Palette & Astronomical Glyphs */}
          <div className="pt-3 border-t border-[#cbd5e1] space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-[#64748b] uppercase tracking-wider mb-1.5 font-mono flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#64748b]" />
                Warna Lengkung Pasang Surut
              </label>
              <div className="flex items-center gap-2">
                {[
                  { name: 'Red Standard (NHC)', color: '#dc2626' },
                  { name: 'Hydro Blue', color: '#2563eb' },
                  { name: 'Deep Emerald', color: '#059669' },
                  { name: 'Charcoal Black', color: '#0f172a' },
                ].map(c => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, lineColor: c.color })}
                    className={`w-7 h-7 rounded-xs border transition-transform ${
                      config.lineColor === c.color
                        ? 'scale-110 border-[#0f172a] ring-2 ring-[#0f172a]/20'
                        : 'border-[#cbd5e1]'
                    }`}
                    style={{ backgroundColor: c.color }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#cbd5e1]">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-mono text-[#0f172a] font-semibold">
                  <input
                    type="checkbox"
                    checked={config.showMoonPhases}
                    onChange={e => onChangeConfig({ ...config, showMoonPhases: e.target.checked })}
                    className="w-4 h-4 rounded-xs border-[#cbd5e1] text-[#0f172a] accent-[#0f172a]"
                  />
                  <Moon className="w-3.5 h-3.5 text-amber-500" />
                  <span>Papar Fasa Bulan pada Graf (🌑 🌓 🌕 🌗)</span>
                </label>
                {onOpenMoonPhaseModal && (
                  <button
                    type="button"
                    onClick={onOpenMoonPhaseModal}
                    className="px-2.5 py-1 text-xs font-mono font-bold uppercase tracking-wider bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#0f172a] rounded-xs border border-[#cbd5e1] flex items-center gap-1.5 transition-colors"
                  >
                    <span>Urus Fasa Bulan CSV</span>
                    {customMoonPhasesCount > 0 && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-xs font-bold">
                        {customMoonPhasesCount} Fasa
                      </span>
                    )}
                  </button>
                )}
              </div>

              {config.showMoonPhases && (
                <div className="pl-6 pt-1 space-y-4 bg-[#f8fafc] p-3.5 rounded-xs border border-[#cbd5e1]">
                  {/* Design Style Selection */}
                  <div className="space-y-2">
                    <label className="text-xs font-mono font-bold text-[#0f172a] flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-[#64748b]" />
                        Pilihan Reka Bentuk / Gaya Bulan:
                      </span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {MOON_PHASE_STYLE_OPTIONS.map(opt => {
                        const isSelected = (config.moonPhaseStyle || 'colored') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onChangeConfig({ ...config, moonPhaseStyle: opt.id })}
                            className={`p-2.5 rounded-xs border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                              isSelected
                                ? 'bg-white border-[#0f172a] shadow-xs ring-1 ring-[#0f172a]'
                                : 'bg-[#ffffff] border-[#cbd5e1] hover:border-[#94a3b8] hover:bg-[#f1f5f9]'
                            }`}
                          >
                            <div className="flex items-center gap-1 pt-0.5 shrink-0">
                              <MoonPhaseElement phase="full" size={16} style={opt.id} />
                              <MoonPhaseElement phase="first_quarter" size={16} style={opt.id} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className={`text-xs font-mono ${isSelected ? 'font-bold text-[#0f172a]' : 'text-[#334155]'}`}>
                                  {opt.label}
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                              </div>
                              <p className="text-[10px] text-[#64748b] leading-snug mt-0.5">
                                {opt.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Moon Phase Size Adjuster */}
                  <div className="space-y-2 pt-2 border-t border-[#cbd5e1]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-mono font-bold text-[#0f172a] flex items-center gap-1.5">
                        <span>Saiz Simbol Fasa Bulan:</span>
                        <span className="text-sky-600 bg-sky-50 px-1.5 py-0.5 rounded-xs border border-sky-200">
                          {(config.moonPhaseSize ?? 5.5).toFixed(1)} px
                        </span>
                      </label>

                      {/* Preview icons live in active style */}
                      <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xs border border-[#cbd5e1]">
                        <MoonPhaseElement phase="new" size={Math.round((config.moonPhaseSize ?? 5.5) * 2.2)} style={config.moonPhaseStyle || 'colored'} />
                        <MoonPhaseElement phase="first_quarter" size={Math.round((config.moonPhaseSize ?? 5.5) * 2.2)} style={config.moonPhaseStyle || 'colored'} />
                        <MoonPhaseElement phase="full" size={Math.round((config.moonPhaseSize ?? 5.5) * 2.2)} style={config.moonPhaseStyle || 'colored'} />
                        <MoonPhaseElement phase="last_quarter" size={Math.round((config.moonPhaseSize ?? 5.5) * 2.2)} style={config.moonPhaseStyle || 'colored'} />
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="3"
                        max="10"
                        step="0.5"
                        value={config.moonPhaseSize ?? 5.5}
                        onChange={e => onChangeConfig({ ...config, moonPhaseSize: parseFloat(e.target.value) })}
                        className="w-full h-1.5 bg-[#cbd5e1] rounded-lg appearance-none cursor-pointer accent-[#0f172a]"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      {[
                        { label: 'Kecil (4px)', size: 4.0 },
                        { label: 'Standard (5.5px)', size: 5.5 },
                        { label: 'Besar (7px)', size: 7.0 },
                        { label: 'Ekstra Besar (8.5px)', size: 8.5 },
                      ].map(p => (
                        <button
                          key={p.size}
                          type="button"
                          onClick={() => onChangeConfig({ ...config, moonPhaseSize: p.size })}
                          className={`px-2 py-0.5 text-[10px] font-mono rounded-xs border transition-colors cursor-pointer ${
                            (config.moonPhaseSize ?? 5.5) === p.size
                              ? 'bg-[#0f172a] text-white border-[#0f172a] font-bold'
                              : 'bg-white text-[#475569] border-[#cbd5e1] hover:bg-[#f1f5f9]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-mono text-[#0f172a]">
                <input
                  type="checkbox"
                  checked={config.showDeclination}
                  onChange={e => onChangeConfig({ ...config, showDeclination: e.target.checked })}
                  className="w-4 h-4 rounded-xs border-[#cbd5e1] text-[#0f172a] accent-[#0f172a]"
                />
                <Compass className="w-3.5 h-3.5 text-[#64748b]" />
                <span>Papar Deklinasi Bulan (N = North, S = South, E = Equator)</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
