import React, { useState } from 'react';
import { Search, MapPin, X, Building2, Calendar, Radio, Check } from 'lucide-react';
import { MALAYSIA_TIDE_STATIONS, StationRegistryItem } from '../data/stationsRegistry';

interface StationDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedStationName: string;
  onSelectStation: (station: StationRegistryItem) => void;
}

export const StationDirectoryModal: React.FC<StationDirectoryModalProps> = ({
  isOpen,
  onClose,
  selectedStationName,
  onSelectStation,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState<string>('ALL');

  if (!isOpen) return null;

  const states = ['ALL', ...Array.from(new Set(MALAYSIA_TIDE_STATIONS.map(s => s.negeri)))];

  const filteredStations = MALAYSIA_TIDE_STATIONS.filter(stn => {
    const matchState = selectedState === 'ALL' || stn.negeri === selectedState;
    const q = searchTerm.toLowerCase();
    const matchQuery =
      stn.name.toLowerCase().includes(q) ||
      stn.negeri.toLowerCase().includes(q) ||
      stn.staps.toLowerCase().includes(q) ||
      stn.dft1.toLowerCase().includes(q) ||
      (stn.tgNo1 && stn.tgNo1.toLowerCase().includes(q));
    return matchState && matchQuery;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-4xl bg-white rounded-xs border border-[#cbd5e1] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#cbd5e1] bg-[#0f172a] text-white">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-white transform rotate-45 flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-cyan-400"></div>
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider font-mono">
                Direktori Rasmi Stesen Tolok Pasang Surut Malaysia
              </h2>
              <p className="text-[10px] text-[#94a3b8] font-mono">
                Rangkaian Stesen Pasang Surut Kebangsaan (JUPEM / NHC) — 22 Stesen Berdaftar
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xs text-[#94a3b8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="p-4 border-b border-[#cbd5e1] bg-[#f8fafc] space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <input
                type="text"
                placeholder="Cari nama stesen, kod DFT-1, STAPS (cth: 74063, LUMUT, KUK, PTK)..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white"
              />
            </div>
            <div>
              <select
                value={selectedState}
                onChange={e => setSelectedState(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-white text-[#0f172a] font-bold"
              >
                {states.map(st => (
                  <option key={st} value={st}>
                    {st === 'ALL' ? 'SEMUA NEGERI (22 STESEN)' : st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748b] pt-1">
            <span>
              Menunjukkan <strong className="text-[#0f172a]">{filteredStations.length}</strong> daripada{' '}
              {MALAYSIA_TIDE_STATIONS.length} stesen berdaftar
            </span>
            <span className="italic text-[#64748b] hidden sm:inline">
              Klik mana-mana stesen untuk memilih stesen aktif bagi laporan & visualisasi
            </span>
          </div>
        </div>

        {/* Station Table List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredStations.map(stn => {
              const isSelected =
                stn.name.toUpperCase() === selectedStationName.toUpperCase() ||
                selectedStationName.toUpperCase().includes(stn.name.toUpperCase());

              return (
                <div
                  key={stn.no}
                  onClick={() => {
                    onSelectStation(stn);
                    onClose();
                  }}
                  className={`p-3.5 rounded-xs border transition-all cursor-pointer relative ${
                    isSelected
                      ? 'border-[#0f172a] bg-[#f8fafc] ring-1 ring-[#0f172a]'
                      : 'border-[#cbd5e1] hover:border-[#64748b] bg-white hover:bg-[#f8fafc]'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-xs bg-[#0f172a] text-white flex items-center justify-center font-mono font-bold text-[11px]">
                        {stn.no}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-bold text-[#0f172a] font-mono uppercase tracking-wider">
                            {stn.name}
                          </h4>
                          {isSelected && (
                            <span className="bg-emerald-100 text-emerald-800 text-[9px] font-mono px-1.5 py-0.2 rounded-xs font-bold flex items-center gap-0.5">
                              <Check className="w-2.5 h-2.5" /> AKTIF
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono font-semibold text-[#64748b]">
                          {stn.negeri}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-xs font-bold ${
                        stn.status === 'Aktif'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {stn.status}
                    </span>
                  </div>

                  {/* Codes & Location info */}
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono bg-[#f1f5f9] p-2 rounded-xs border border-[#e2e8f0] mb-2">
                    <div>
                      <span className="text-[#64748b] block text-[8px] uppercase">Kod STAPS</span>
                      <strong className="text-[#0f172a]">{stn.staps}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748b] block text-[8px] uppercase">DFT-1</span>
                      <strong className="text-red-600">{stn.dft1 || '-'}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748b] block text-[8px] uppercase">TG NO. 1</span>
                      <strong className="text-[#0f172a]">{stn.tgNo1 || '-'}</strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono text-[#64748b]">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#94a3b8]" />
                      <span>
                        {stn.lat}, {stn.long}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#94a3b8]" />
                      <span>Dipasang: {stn.tahunPasang || '-'}</span>
                    </div>
                  </div>

                  {stn.catatan && (
                    <div className="mt-1.5 pt-1.5 border-t border-dashed border-[#cbd5e1] text-[10px] text-rose-600 font-mono italic">
                      Catatan: {stn.catatan}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#cbd5e1] bg-[#f8fafc] flex items-center justify-between text-xs font-mono">
          <span className="text-[#64748b]">JUPEM Malaysia & Hydrographic Department Specifications</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold uppercase tracking-wider bg-[#0f172a] text-white rounded-xs hover:bg-[#1e293b] transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
