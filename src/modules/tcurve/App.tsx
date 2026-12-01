import React, { useState, useMemo } from 'react';
import { parseShdText } from './utils/shdParser';
import { LUMUT_2023_SHD } from './data/sampleShd';
import { ChartConfig, CustomMoonPhaseRecord } from './types';
import { parseMoonPhasesCsv, SAMPLE_JUPEM_2026_MOON_CSV, SAMPLE_JUPEM_2023_MOON_CSV } from './utils/moonPhaseParser';
import { YearlyTideReport } from './components/YearlyTideReport';
import { MonthDetailView } from './components/MonthDetailView';
import { DataTableView } from './components/DataTableView';
import { MslSummaryTable } from './components/MslSummaryTable';
import { ShdUploadModal } from './components/ShdUploadModal';
import { SettingsPanel } from './components/SettingsPanel';
import { StationDirectoryModal } from './components/StationDirectoryModal';
import { MoonPhaseModal } from './components/MoonPhaseModal';
import { StationRegistryItem, findStationByCodeOrName } from './data/stationsRegistry';
import {
  Waves,
  Upload,
  Download,
  Calendar,
  Layers,
  Table,
  SlidersHorizontal,
  Info,
  MapPin,
  TrendingUp,
  Building2,
  FileText,
  Moon,
} from 'lucide-react';

export default function App() {
  // Raw SHD text state, initialized with user's Lumut 2023 sample data
  const [rawShd, setRawShd] = useState<string>(LUMUT_2023_SHD);
  const [customStationName, setCustomStationName] = useState<string>('LUMUT');
  const [selectedYear, setSelectedYear] = useState<number>(2023);
  const [activeTab, setActiveTab] = useState<'yearly' | 'msl-table' | 'monthly' | 'table' | 'settings'>('yearly');
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [isStationDirectoryOpen, setIsStationDirectoryOpen] = useState<boolean>(false);
  const [isMoonPhaseModalOpen, setIsMoonPhaseModalOpen] = useState<boolean>(false);

  // Custom Moon Phases CSV state (pre-populated with JUPEM 2023 & 2026 official records)
  const [customMoonPhases, setCustomMoonPhases] = useState<CustomMoonPhaseRecord[]>(() => {
    const p2026 = parseMoonPhasesCsv(SAMPLE_JUPEM_2026_MOON_CSV).records;
    const p2023 = parseMoonPhasesCsv(SAMPLE_JUPEM_2023_MOON_CSV).records;
    return [...p2023, ...p2026];
  });

  // Configuration options
  const [chartConfig, setChartConfig] = useState<ChartConfig>({
    yMin: 0,
    yMax: 4,
    yStep: 1,
    lineColor: '#dc2626',
    lineWidth: 1.3,
    showMoonPhases: true, // Default true so moon phases from CSV are plotted on graph
    moonPhaseSize: 5.5, // Default moon icon radius in px
    moonPhaseStyle: 'colored', // Default design: 'colored' (Gold & Dark Navy matching official output)
    showDeclination: false,
    zeroHandling: 'gap',
    ignoreZeroValues: true,
    showMslLine: true,
    mslMode: 'monthly',
    mslLineColor: '#0284c7',
    stationName: 'LUMUT',
  });

  // Parse SHD data with custom moon phases
  const stationData = useMemo(() => {
    return parseShdText(rawShd, customStationName || 'LUMUT', customMoonPhases);
  }, [rawShd, customStationName, customMoonPhases]);

  // Adjust selected year if parsed years don't include it
  const availableYears = stationData.years.length > 0 ? stationData.years : [2023];
  const activeYear = availableYears.includes(selectedYear) ? selectedYear : availableYears[0];

  const currentStationInfo = useMemo(() => {
    return findStationByCodeOrName(customStationName || stationData.stationName || stationData.stationCode);
  }, [customStationName, stationData]);

  const handleDataLoaded = (newRawText: string, newStationName?: string, appendMode: boolean = false) => {
    if (appendMode) {
      setRawShd(prev => prev.trim() + '\n' + newRawText.trim());
    } else {
      setRawShd(newRawText);
    }
    if (newStationName) {
      setCustomStationName(newStationName);
      setChartConfig(prev => ({ ...prev, stationName: newStationName }));
    }
  };

  const handleStationNameChange = (newName: string) => {
    setCustomStationName(newName);
    setChartConfig(prev => ({ ...prev, stationName: newName }));
  };

  const handleSelectStationFromDirectory = (station: StationRegistryItem) => {
    setCustomStationName(station.name);
    setChartConfig(prev => ({ ...prev, stationName: station.name }));
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-[#1e293b] font-sans flex flex-col antialiased">
      {/* Top Navbar in Geometric Balance theme */}
      <header className="bg-white border-b border-[#cbd5e1] sticky top-0 z-30 shadow-none print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Geometric diamond logo */}
            <div className="w-10 h-10 bg-[#0f172a] flex items-center justify-center rounded-xs shadow-xs">
              <div className="w-5 h-5 border-2 border-white transform rotate-45 flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-red-400"></div>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#0f172a] uppercase">
                  SHD Tide Terminal <span className="font-normal text-[#64748b] text-xs lowercase ml-1">v4.2</span>
                </h1>
                <span className="bg-[#0f172a] text-white text-[9px] font-mono font-semibold px-2 py-0.5 uppercase tracking-widest rounded-xs">
                  NHC • JUPEM
                </span>
              </div>
              <div className="text-xs text-[#64748b] flex items-center gap-1.5 font-mono">
                <MapPin className="w-3 h-3 text-red-500 shrink-0" />
                <span>
                  STN: <strong className="text-[#0f172a]">{customStationName || stationData.stationName}</strong>
                </span>
                {currentStationInfo && (
                  <span className="text-[#64748b]">({currentStationInfo.negeri} • {currentStationInfo.staps})</span>
                )}
                <span className="text-[#cbd5e1]">|</span>
                <span>ID: {stationData.stationCode}</span>
                <button
                  onClick={() => setIsStationDirectoryOpen(true)}
                  className="ml-1 text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded-xs font-bold hover:bg-blue-100 transition-colors"
                  title="Buka direktori 22 stesen tolok pasang surut Malaysia"
                >
                  22 STESEN RASMI
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Live Feed Status Pill */}
            <div className="hidden lg:flex flex-col items-end">
              <span className="text-[9px] text-[#94a3b8] uppercase tracking-widest font-mono">Status</span>
              <span className="text-[#10b981] text-xs font-semibold flex items-center gap-1.5 font-mono">
                <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse"></span>
                LIVE READY
              </span>
            </div>

            {/* Station Directory Button */}
            <button
              onClick={() => setIsStationDirectoryOpen(true)}
              className="hidden sm:flex px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-[#f8fafc] text-[#0f172a] hover:bg-[#e2e8f0] transition-all items-center gap-1.5 rounded-xs border border-[#cbd5e1] font-mono"
            >
              <Building2 className="w-3.5 h-3.5 text-[#64748b]" />
              <span>Direktori Stesen</span>
            </button>

            {/* Moon Phase CSV Manager Button */}
            <button
              onClick={() => setIsMoonPhaseModalOpen(true)}
              className="hidden md:flex px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider bg-[#f8fafc] text-[#0f172a] hover:bg-[#e2e8f0] transition-all items-center gap-1.5 rounded-xs border border-[#cbd5e1] font-mono relative"
              title="Import & urus data fasa bulan daripada CSV (JUPEM / AIMS)"
            >
              <Moon className="w-3.5 h-3.5 text-amber-500" />
              <span>Fasa Bulan CSV</span>
              {customMoonPhases.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              )}
            </button>

            {/* Year Selector */}
            <div className="flex items-center gap-1 bg-[#f8fafc] border border-[#cbd5e1] p-1 rounded-xs">
              <span className="text-[10px] uppercase font-bold text-[#64748b] px-1.5 font-mono">Tahun:</span>
              <div className="flex items-center gap-1">
                {availableYears.map(yr => (
                  <button
                    key={yr}
                    onClick={() => setSelectedYear(yr)}
                    className={`px-2.5 py-1 text-xs font-mono font-bold transition-all rounded-xs ${
                      activeYear === yr
                        ? 'bg-[#0f172a] text-white shadow-xs'
                        : 'text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setIsUploadOpen(true)}
              className="px-3.5 py-2 text-xs font-bold uppercase tracking-wider bg-[#0f172a] text-white hover:bg-[#1e293b] transition-all flex items-center gap-2 rounded-xs border border-[#0f172a]"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import SHD</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Quick Station Hydrographic Stats Bar in Geometric Balance styling */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:hidden">
          <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs relative overflow-hidden flex flex-col justify-between">
            <div className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
              Location Registry
            </div>
            <div className="text-base sm:text-lg font-bold text-[#0f172a] mt-1 truncate">
              {customStationName || stationData.stationName}
            </div>
            <div className="text-[11px] text-[#64748b] font-mono mt-1 flex justify-between border-t border-dashed border-[#cbd5e1] pt-1.5">
              <span>Code: {stationData.stationCode}</span>
              <span className="text-[#10b981]">● Valid</span>
            </div>
          </div>

          <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
                Highest Tide (HAT/Spring)
              </span>
              <span className="text-xs text-emerald-600 font-mono">▲ MAX</span>
            </div>
            <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1">
              {stationData.stats.maxHeightM.toFixed(2)} <span className="text-sm font-normal text-[#64748b]">m</span>
            </div>
            <div className="text-[11px] text-[#64748b] italic font-serif border-t border-dashed border-[#cbd5e1] pt-1.5">
              Peak water level recorded
            </div>
          </div>

          <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
                Lowest Tide (LAT/Low)
              </span>
              <span className="text-xs text-rose-600 font-mono">▼ MIN</span>
            </div>
            <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1">
              {stationData.stats.minHeightM.toFixed(2)} <span className="text-sm font-normal text-[#64748b]">m</span>
            </div>
            <div className="text-[11px] text-[#64748b] italic font-serif border-t border-dashed border-[#cbd5e1] pt-1.5">
              Lowest water level recorded
            </div>
          </div>

          <div className="bg-white p-4 border border-[#cbd5e1] rounded-xs relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
                Mean Sea Level (MSL)
              </span>
              <span className="text-xs text-sky-600 font-mono">◈ DATUM</span>
            </div>
            <div className="text-2xl font-bold font-mono text-[#0f172a] mt-1">
              {stationData.stats.meanSeaLevelM > 0 ? `${stationData.stats.meanSeaLevelM.toFixed(3)}` : '-'} <span className="text-sm font-normal text-[#64748b]">m</span>
            </div>
            <div className="text-[11px] text-[#64748b] italic font-serif border-t border-dashed border-[#cbd5e1] pt-1.5">
              Purata Aras Laut Tahunan (MSL)
            </div>
          </div>
        </div>

        {/* View Mode Navigation Tabs in Sharp Geometric style */}
        <div className="flex flex-wrap border-b border-[#cbd5e1] gap-1 print:hidden">
          <button
            onClick={() => setActiveTab('yearly')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'yearly'
                ? 'border-[#0f172a] bg-white text-[#0f172a] rounded-t-xs shadow-none'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a] hover:bg-white/50'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-red-500" />
            Laporan Tahunan PDF (NHC Standard)
          </button>

          <button
            onClick={() => setActiveTab('msl-table')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'msl-table'
                ? 'border-[#0f172a] bg-white text-[#0f172a] rounded-t-xs shadow-none'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a] hover:bg-white/50'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            Jadual Aras Laut Min (MSL)
          </button>

          <button
            onClick={() => setActiveTab('monthly')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'monthly'
                ? 'border-[#0f172a] bg-white text-[#0f172a] rounded-t-xs shadow-none'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a] hover:bg-white/50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-sky-600" />
            Perincian Bulanan & Jam
          </button>

          <button
            onClick={() => setActiveTab('table')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'table'
                ? 'border-[#0f172a] bg-white text-[#0f172a] rounded-t-xs shadow-none'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a] hover:bg-white/50'
            }`}
          >
            <Table className="w-3.5 h-3.5 text-emerald-600" />
            Jadual Data 24 Jam
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'settings'
                ? 'border-[#0f172a] bg-white text-[#0f172a] rounded-t-xs shadow-none'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a] hover:bg-white/50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#0f172a]" />
            Parameter & Skala
          </button>
        </div>

        {/* Tab Contents */}
        <div>
          {activeTab === 'yearly' && (
            <YearlyTideReport
              stationData={stationData}
              selectedYear={activeYear}
              config={chartConfig}
              onChangeConfig={setChartConfig}
            />
          )}

          {activeTab === 'msl-table' && (
            <MslSummaryTable
              stationData={stationData}
              selectedYear={activeYear}
              customStationName={customStationName || stationData.stationName}
              config={chartConfig}
            />
          )}

          {activeTab === 'monthly' && (
            <MonthDetailView
              monthlyDatasets={stationData.monthlyData}
              selectedYear={activeYear}
              config={chartConfig}
              stationName={customStationName || stationData.stationName}
              onChangeConfig={setChartConfig}
            />
          )}

          {activeTab === 'table' && (
            <DataTableView
              monthlyDatasets={stationData.monthlyData}
              selectedYear={activeYear}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel
              config={chartConfig}
              onChangeConfig={setChartConfig}
              stationName={customStationName || stationData.stationName}
              onStationNameChange={handleStationNameChange}
              onOpenMoonPhaseModal={() => setIsMoonPhaseModalOpen(true)}
              customMoonPhasesCount={customMoonPhases.length}
            />
          )}
        </div>
      </main>

      {/* SHD Upload Modal */}
      <ShdUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onDataLoaded={handleDataLoaded}
        currentLoadedYears={availableYears}
      />

      {/* 22 Official Malaysian Tide Stations Directory Modal */}
      <StationDirectoryModal
        isOpen={isStationDirectoryOpen}
        onClose={() => setIsStationDirectoryOpen(false)}
        selectedStationName={customStationName || stationData.stationName}
        onSelectStation={handleSelectStationFromDirectory}
      />

      {/* Moon Phases CSV Manager Modal */}
      <MoonPhaseModal
        isOpen={isMoonPhaseModalOpen}
        onClose={() => setIsMoonPhaseModalOpen(false)}
        currentRecords={customMoonPhases}
        activeYear={activeYear}
        onApplyMoonPhases={(newRecords) => {
          setCustomMoonPhases(newRecords);
          setChartConfig(prev => ({ ...prev, showMoonPhases: true }));
        }}
      />

      {/* Footer in Geometric Balance style */}
      <footer className="bg-white border-t border-[#cbd5e1] py-5 mt-auto print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#64748b] gap-2">
          <div className="flex items-center gap-2 font-mono">
            <span className="w-2 h-2 bg-[#0f172a] rotate-45 inline-block"></span>
            <span className="font-bold text-[#0f172a]">SHD CONTINUOUS TIDAL GRAPH SYSTEM</span>
            <span>•</span>
            <span>Standard NHC / JUPEM</span>
          </div>
          <div className="text-[11px] font-mono">
            Station Reference Datum: Chart Datum (CD) / Tide Gauge Zero
          </div>
        </div>
      </footer>
    </div>
  );
}
