import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Files,
  PlusCircle,
} from 'lucide-react';
import { DEFAULT_SHD_DATA } from '../data/sampleShd.ts';
import { parseShdMultiStation, createEmptyStation } from '../utils/shdParser.ts';
import type { StationYearData } from '../types/tide.ts';

interface ShdUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddStations: (newStations: StationYearData[]) => void;
}

export const ShdUploadModal: React.FC<ShdUploadModalProps> = ({
  isOpen,
  onClose,
  onAddStations,
}) => {
  const [activeTab, setActiveTab] = useState<'batch-shd' | 'custom-station'>('batch-shd');

  // Batch Upload / Paste SHD State
  const [textInput, setTextInput] = useState<string>('');
  const [uploadedFilesSummary, setUploadedFilesSummary] = useState<string>('');
  const [parsedStationsPreview, setParsedStationsPreview] = useState<StationYearData[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Custom Station State
  const [stationName, setStationName] = useState<string>('');
  const [stationId, setStationId] = useState<string>('');
  const [year, setYear] = useState<number>(2022);
  const [singleShdText, setSingleShdText] = useState<string>('');
  const [singleShdFilename, setSingleShdFilename] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleMultipleFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErrorMsg('');
    const allParsed: StationYearData[] = [];
    const fileNames: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      fileNames.push(file.name);
      try {
        const text = await file.text();
        const parsedList = parseShdMultiStation(text);
        for (const stn of parsedList) {
          if (stn.validDays > 0 || stn.totalDays > 0) {
            stn.rawShdText = text;
            allParsed.push(stn);
          }
        }
      } catch (err) {
        console.error(`Gagal membaca ${file.name}:`, err);
      }
    }

    if (allParsed.length > 0) {
      setUploadedFilesSummary(`${files.length} fail dipilih (${fileNames.join(', ')})`);
      setParsedStationsPreview(allParsed);
    } else {
      setErrorMsg('Tiada data pasang surut sah ditemui dalam fail yang dipilih.');
    }
  };

  const handleTextChange = (text: string) => {
    setTextInput(text);
    setErrorMsg('');
    if (text.trim().length > 50) {
      try {
        const parsed = parseShdMultiStation(text);
        if (parsed.length > 0) {
          setParsedStationsPreview(parsed);
        }
      } catch {
        // ignore partial paste
      }
    } else {
      setParsedStationsPreview([]);
    }
  };

  const handleLoadSample = () => {
    setTextInput(DEFAULT_SHD_DATA);
    setUploadedFilesSummary('Langkawi_74061_2022.shd');
    const parsed = parseShdMultiStation(DEFAULT_SHD_DATA, 'PULAU LANGKAWI', 2022);
    setParsedStationsPreview(parsed);
    setErrorMsg('');
  };

  const handleUpdatePreviewStation = (
    idx: number,
    field: 'stationName' | 'stationId',
    val: string
  ) => {
    setParsedStationsPreview((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const nextName = field === 'stationName' ? val.toUpperCase() : item.stationName;
        const nextId = field === 'stationId' ? val.trim() : item.stationId;
        const slug = nextName
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
        return {
          ...item,
          stationName: nextName,
          stationId: nextId,
          stationKey: `${nextId}_${slug}_${item.year}`,
        };
      })
    );
  };

  const handleApplyBatch = () => {
    if (parsedStationsPreview.length === 0) {
      if (!textInput.trim()) {
        setErrorMsg('Sila muat naik sekurang-kurangnya satu fail SHD atau tampal data teks.');
        return;
      }
      try {
        const parsed = parseShdMultiStation(textInput);
        if (parsed.length === 0) {
          setErrorMsg('Format data tidak sah. Tiada rekod pasang surut ditemui.');
          return;
        }
        onAddStations(parsed);
        onClose();
      } catch {
        setErrorMsg('Ralat semasa membaca data SHD.');
      }
      return;
    }

    onAddStations(parsedStationsPreview);
    onClose();
  };

  const handleSingleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      setSingleShdText(txt);
      setSingleShdFilename(file.name);
      setErrorMsg('');
    } catch {
      setErrorMsg(`Gagal membaca fail ${file.name}.`);
    }
  };

  const handleCreateCustomStation = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = stationName.trim().toUpperCase();
    const cleanId = stationId.trim().toUpperCase() || '74000';
    const targetYear = Number(year) || 2022;

    if (!cleanName) {
      setErrorMsg('Sila masukkan Nama Stesen.');
      return;
    }

    const slug = cleanName.replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
    const customKey = `${cleanId}_${slug}_${targetYear}`;

    let stationObj: StationYearData;
    if (singleShdText.trim().length > 20) {
      const parsed = parseShdMultiStation(singleShdText, cleanName, targetYear);
      stationObj =
        parsed.find((s) => s.year === targetYear) ||
        parsed[0] ||
        createEmptyStation(cleanId, cleanName, targetYear);
      stationObj.stationId = cleanId;
      stationObj.stationName = cleanName;
      stationObj.stationKey = customKey;
      stationObj.rawShdText = singleShdText;
    } else {
      stationObj = createEmptyStation(cleanId, cleanName, targetYear);
      stationObj.stationKey = customKey;
    }

    onAddStations([stationObj]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm no-print">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Muat Naik Data SHD / Tambah Stesen
              </h2>
              <p className="text-xs text-slate-500">
                Muat naik fail format Standard Hourly Data (SHD) untuk menjana jadual
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-6 pt-3 pb-2 bg-slate-100/70 border-b border-slate-200 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('batch-shd');
              setErrorMsg('');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'batch-shd'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Muat Naik / Tampal SHD
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('custom-station');
              setErrorMsg('');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'custom-station'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Daftar Stesen Tersuai
          </button>
        </div>

        {activeTab === 'batch-shd' ? (
          <>
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Pilihan 1: Muat Naik Fail SHD (Satu atau Pelbagai Fail)
                </label>
                <div className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-5 text-center bg-slate-50/50 hover:bg-blue-50/30 transition cursor-pointer relative">
                  <input
                    type="file"
                    multiple
                    accept=".shd,.txt,.dat"
                    onChange={handleMultipleFilesUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center space-y-1.5">
                    <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                      <Files className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">
                      {uploadedFilesSummary ? (
                        <span className="text-blue-600 font-bold">{uploadedFilesSummary}</span>
                      ) : (
                        'Pilih satu atau banyak fail SHD daripada komputer anda'
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      Format Standard Hourly Data (SHD) JUPEM (*.shd, *.txt, *.dat)
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Atau muatkan data contoh:</span>
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Muat Semula Pulau Langkawi (74061)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Pilihan 2: Tampal Teks Data SHD
                </label>
                <textarea
                  rows={5}
                  value={textInput}
                  onChange={(e) => handleTextChange(e.target.value)}
                  placeholder={`Contoh:\n74061\n2022,01,01\n309\n264\n...`}
                  className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {parsedStationsPreview.length > 0 && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-2">
                  <div className="font-bold flex items-center gap-2 text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    {parsedStationsPreview.length} Stesen Berjaya Dikenal Pasti (boleh sunting nama/kod)
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {parsedStationsPreview.map((stn, idx) => (
                      <div
                        key={`${stn.stationKey}_${idx}`}
                        className="p-2 bg-white/90 rounded border border-emerald-200 flex flex-wrap items-center justify-between gap-2 font-mono"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                          <input
                            type="text"
                            value={stn.stationId}
                            onChange={(e) =>
                              handleUpdatePreviewStation(idx, 'stationId', e.target.value)
                            }
                            className="w-20 px-1.5 py-1 text-xs border border-slate-300 rounded bg-slate-50 font-bold"
                            title="No. Tolok"
                          />
                          <input
                            type="text"
                            value={stn.stationName}
                            onChange={(e) =>
                              handleUpdatePreviewStation(idx, 'stationName', e.target.value)
                            }
                            className="flex-1 px-2 py-1 text-xs border border-slate-300 rounded bg-slate-50 font-bold uppercase font-sans"
                            title="Nama Stesen"
                          />
                          <span className="text-slate-500">({stn.year})</span>
                        </div>
                        <div className="text-[11px] text-emerald-700 font-semibold">
                          {stn.validDays} hari sah • YMSL{' '}
                          {stn.ymsl !== null ? `${stn.ymsl} cm` : '---'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end px-6 py-3.5 border-t border-slate-200 bg-slate-50 space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyBatch}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 shadow transition flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Masukkan {parsedStationsPreview.length > 1 ? `${parsedStationsPreview.length} Stesen` : 'Stesen'}
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleCreateCustomStation} className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Stesen *
                </label>
                <input
                  type="text"
                  required
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                  placeholder="cth: PULAU TIOMAN"
                  className="w-full text-xs uppercase font-semibold p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  No. Tolok *
                </label>
                <input
                  type="text"
                  required
                  value={stationId}
                  onChange={(e) => setStationId(e.target.value)}
                  placeholder="cth: 74069"
                  className="w-full text-xs font-mono font-bold p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Tahun *
                </label>
                <input
                  type="number"
                  min={1980}
                  max={2100}
                  required
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-800">
                    Data Cerapan SHD (Pilihan)
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Muat naik fail atau tampal teks SHD untuk mengisi jadual stesen ini.
                  </p>
                </div>
                <label className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-blue-600" />
                  <span>{singleShdFilename || 'Pilih Fail SHD'}</span>
                  <input
                    type="file"
                    accept=".shd,.txt,.dat"
                    onChange={handleSingleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <textarea
                rows={4}
                value={singleShdText}
                onChange={(e) => setSingleShdText(e.target.value)}
                placeholder="Pilihan: Tampal kandungan SHD di sini..."
                className="w-full text-xs font-mono p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-700">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 shadow transition flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Simpan &amp; Tambah Stesen
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
