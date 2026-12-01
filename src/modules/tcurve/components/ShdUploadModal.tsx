import React, { useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, X, Trash2, MapPin } from 'lucide-react';
import { LUMUT_2023_SHD } from '../data/sampleShd';
import { MALAYSIA_TIDE_STATIONS, StationRegistryItem } from '../data/stationsRegistry';

interface ShdUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataLoaded: (rawText: string, customStationName?: string, appendMode?: boolean) => void;
  currentLoadedYears?: number[];
}

export const ShdUploadModal: React.FC<ShdUploadModalProps> = ({
  isOpen,
  onClose,
  onDataLoaded,
  currentLoadedYears = [],
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'presets'>('upload');
  const [pastedText, setPastedText] = useState<string>('');
  const [stationNameInput, setStationNameInput] = useState<string>('');
  const [selectedFiles, setSelectedFiles] = useState<{ name: string; content: string }[]>([]);
  const [appendMode, setAppendMode] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleMultipleFiles = (files: FileList | File[]) => {
    setError(null);
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    let readCount = 0;
    const newFiles: { name: string; content: string }[] = [];

    fileArray.forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        if (content) {
          newFiles.push({ name: file.name, content });
        }
        readCount++;
        if (readCount === fileArray.length) {
          setSelectedFiles(prev => [...prev, ...newFiles]);
        }
      };
      reader.onerror = () => {
        setError('Ralat membaca satu atau lebih fail. Sila cuba lagi.');
      };
      reader.readAsText(file);
    });
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleMultipleFiles(e.target.files);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      handleMultipleFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleProcessUploadedFiles = () => {
    if (selectedFiles.length === 0) {
      setError('Sila pilih sekurang-kurangnya satu fail .SHD terlebih dahulu.');
      return;
    }

    // Combine all contents
    const combinedContent = selectedFiles.map(f => f.content).join('\n');
    
    // Detect station name from first file if not specified
    let detectedName = '';
    const firstFileName = selectedFiles[0].name.toLowerCase();
    if (firstFileName.includes('lumut')) detectedName = 'LUMUT';
    else if (firstFileName.includes('klang')) detectedName = 'PORT KLANG';
    else if (firstFileName.includes('tioman')) detectedName = 'PULAU TIOMAN';
    else if (firstFileName.includes('pinang')) detectedName = 'PULAU PINANG';
    else if (firstFileName.includes('langkawi')) detectedName = 'PULAU LANGKAWI';
    else if (firstFileName.includes('kukup')) detectedName = 'KUKUP';
    else if (firstFileName.includes('sedili')) detectedName = 'TG. SEDILI';
    else if (firstFileName.includes('gelang')) detectedName = 'TG. GELANG';
    else if (firstFileName.includes('chendering')) detectedName = 'CHENDERING';
    else if (firstFileName.includes('geting')) detectedName = 'GETING';
    else if (firstFileName.includes('bintulu')) detectedName = 'BINTULU';
    else if (firstFileName.includes('miri')) detectedName = 'MIRI';
    else if (firstFileName.includes('kinabalu')) detectedName = 'KOTA KINABALU';
    else if (firstFileName.includes('kudat')) detectedName = 'KUDAT';
    else if (firstFileName.includes('sandakan')) detectedName = 'SANDAKAN';
    else if (firstFileName.includes('tawau')) detectedName = 'TAWAU';
    else if (firstFileName.includes('labuan')) detectedName = 'LABUAN';

    onDataLoaded(combinedContent, stationNameInput || detectedName || undefined, appendMode);
    onClose();
  };

  const handlePasteSubmit = () => {
    if (!pastedText.trim()) {
      setError('Sila masukkan atau tampal teks format SHD terlebih dahulu.');
      return;
    }
    onDataLoaded(pastedText, stationNameInput || undefined, appendMode);
    onClose();
  };

  const handleLoadPreset = (presetText: string, name: string) => {
    onDataLoaded(presetText, name, false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white rounded-xs border border-[#cbd5e1] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#cbd5e1] bg-[#0f172a] text-white">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-white transform rotate-45 flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-red-400"></div>
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider font-mono">
                Import Hydrographic Data (.SHD)
              </h2>
              <p className="text-[10px] text-[#94a3b8] font-mono">
                Sokongan Pelbagai Tahun & 22 Stesen Tolok Pasang Surut Malaysia
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xs text-[#94a3b8] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#cbd5e1] px-6 bg-[#f8fafc]">
          <button
            onClick={() => setActiveTab('upload')}
            className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 px-3 transition-colors font-mono ${
              activeTab === 'upload'
                ? 'border-[#0f172a] text-[#0f172a]'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            Muat Naik Fail (Multi-File)
          </button>
          <button
            onClick={() => setActiveTab('paste')}
            className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 px-3 transition-colors font-mono ${
              activeTab === 'paste'
                ? 'border-[#0f172a] text-[#0f172a]'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            Tampal Teks (Multi-Year)
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 px-3 transition-colors font-mono ${
              activeTab === 'presets'
                ? 'border-[#0f172a] text-[#0f172a]'
                : 'border-transparent text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            Contoh & 22 Stesen
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xs text-rose-700 text-xs font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Current Loaded Years Badge */}
          {currentLoadedYears.length > 0 && (
            <div className="flex items-center justify-between p-2.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs text-xs font-mono">
              <span className="text-[#64748b]">Tahun sedia ada dalam memori:</span>
              <div className="flex gap-1">
                {currentLoadedYears.map(yr => (
                  <span key={yr} className="bg-[#0f172a] text-white px-2 py-0.5 rounded-xs font-bold text-[10px]">
                    {yr}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Station Name input */}
          <div>
            <label className="block text-[11px] font-bold text-[#64748b] uppercase tracking-wider mb-1 font-mono">
              Nama Stesen (Pilihan / Override)
            </label>
            <input
              type="text"
              placeholder="cth: LUMUT, PORT KLANG, KUKUP"
              value={stationNameInput}
              onChange={e => setStationNameInput(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-[#f8fafc] uppercase tracking-wider"
            />
          </div>

          {/* Append Mode Checkbox */}
          {currentLoadedYears.length > 0 && (
            <div className="p-3 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-mono text-[#0f172a]">
                <input
                  type="checkbox"
                  checked={appendMode}
                  onChange={e => setAppendMode(e.target.checked)}
                  className="w-4 h-4 rounded-xs border-[#cbd5e1] text-[#0f172a] accent-[#0f172a]"
                />
                <span className="font-bold">
                  {appendMode
                    ? 'Mode: GABUNGKAN / TAMBAH data baharu dengan tahun sedia ada'
                    : 'Mode: GANTIKAN sepenuhnya semua data sedia ada'}
                </span>
              </label>
              <p className="text-[11px] text-[#64748b] font-serif italic mt-1 pl-6.5">
                Tandakan jika anda ingin menambah tahun baharu tanpa memadam tahun yang telah dimuatkan.
              </p>
            </div>
          )}

          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div
                onDragOver={e => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-[#cbd5e1] rounded-xs p-7 text-center bg-[#f8fafc] hover:border-[#0f172a] transition-colors"
              >
                <Upload className="w-8 h-8 text-[#94a3b8] mx-auto mb-2" />
                <p className="text-xs font-bold text-[#0f172a] mb-1 font-mono uppercase tracking-wider">
                  PILIH SATU ATAU BANYAK FAIL (.SHD / .TXT / .DAT)
                </p>
                <p className="text-[11px] text-[#64748b] mb-3">
                  Anda boleh memilih berbilang fail tahun (cth: 2021.shd, 2022.shd, 2023.shd, 2024.shd) serentak.
                </p>
                <label className="inline-block px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#0f172a] text-white rounded-xs cursor-pointer hover:bg-[#1e293b] transition-colors border border-[#0f172a]">
                  Pilih Fail (Boleh Banyak)
                  <input
                    type="file"
                    multiple
                    accept=".shd,.txt,.dat,.csv"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Selected Files List */}
              {selectedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono font-bold text-[#0f172a] border-b border-[#cbd5e1] pb-1">
                    <span>Fail Dipilih ({selectedFiles.length}):</span>
                    <button
                      onClick={() => setSelectedFiles([])}
                      className="text-rose-600 hover:underline text-[10px]"
                    >
                      Kosongkan Semua
                    </button>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1.5">
                    {selectedFiles.map((file, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs text-xs font-mono"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate font-semibold text-[#0f172a]">{file.name}</span>
                        </div>
                        <button
                          onClick={() => handleRemoveFile(idx)}
                          className="text-[#94a3b8] hover:text-rose-600 p-1"
                          title="Buang fail ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleProcessUploadedFiles}
                    className="w-full py-2.5 text-xs font-bold uppercase tracking-wider bg-[#0f172a] text-white rounded-xs hover:bg-[#1e293b] transition-colors border border-[#0f172a] mt-2 shadow-xs"
                  >
                    Proses & Masukkan Semua Fail ({selectedFiles.length} Fail)
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'paste' && (
            <div className="space-y-3">
              <p className="text-[11px] text-[#64748b] font-mono">
                Tampal data satu tahun atau berbilang tahun serentak. Format: <code className="bg-[#e2e8f0] px-1">YYYY,MM,DD</code> diikuti 24 baris data setiap hari.
              </p>
              <textarea
                rows={8}
                placeholder="74063&#10;2022,12,31&#10;229&#10;...&#10;2023,01,01&#10;307&#10;...&#10;2024,01,01&#10;..."
                value={pastedText}
                onChange={e => setPastedText(e.target.value)}
                className="w-full p-3 font-mono text-xs rounded-xs border border-[#cbd5e1] focus:outline-none focus:border-[#0f172a] bg-[#f8fafc]"
              />
              <button
                onClick={handlePasteSubmit}
                className="w-full py-2.5 text-xs font-bold uppercase tracking-wider bg-[#0f172a] text-white rounded-xs hover:bg-[#1e293b] transition-colors border border-[#0f172a]"
              >
                Proses & Jana Graf
              </button>
            </div>
          )}

          {activeTab === 'presets' && (
            <div className="space-y-3">
              <p className="text-xs text-[#64748b] font-serif italic">
                Set data contoh hidrografi rasmi (LUMUT multi-tahun) atau pilih stesen rasmi di bawah:
              </p>
              
              <button
                onClick={() => handleLoadPreset(LUMUT_2023_SHD, 'LUMUT')}
                className="w-full p-3 rounded-xs border border-[#0f172a] bg-[#f8fafc] hover:bg-white text-left transition-all flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-[#0f172a] font-mono">
                    STN 03: LUMUT (Kod 74063 / STAPS: LUM) — Multi-Tahun
                  </div>
                  <div className="text-[11px] text-[#64748b] font-serif italic">
                    Perak • 4° 14' 07" N, 100° 36' 45" E • Data lengkap multi-tahun
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-xs">
                  DEFAULT PRESET
                </span>
              </button>

              <div className="pt-2 border-t border-[#cbd5e1]">
                <div className="text-[11px] font-bold text-[#0f172a] font-mono uppercase tracking-wider mb-2">
                  Senarai Stesen Pasang Surut Kebangsaan (22 Stesen):
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-1 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs">
                  {MALAYSIA_TIDE_STATIONS.map(stn => (
                    <div
                      key={stn.no}
                      onClick={() => {
                        setStationNameInput(stn.name);
                        setActiveTab('upload');
                      }}
                      className="p-1.5 bg-white border border-[#cbd5e1] rounded-xs text-[11px] font-mono hover:border-[#0f172a] cursor-pointer flex items-center justify-between"
                      title="Klik untuk tetapkan nama stesen ini bagi import"
                    >
                      <div className="truncate">
                        <span className="font-bold text-[#0f172a] mr-1">{stn.no.toString().padStart(2, '0')}.</span>
                        <span className="font-semibold text-[#0f172a]">{stn.name}</span>
                      </div>
                      <span className="text-[9px] text-[#64748b] bg-[#f1f5f9] px-1 rounded-xs shrink-0 ml-1">
                        {stn.staps}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-6 py-3 border-t border-[#cbd5e1] bg-[#f8fafc] flex items-center justify-between text-[11px] font-mono text-[#64748b]">
          <span>Format SHD NHC / JUPEM</span>
          <span>22 Stesen Kebangsaan Auto-Detect</span>
        </div>
      </div>
    </div>
  );
};

