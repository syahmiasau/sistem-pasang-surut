import React, { useState } from 'react';
import { MoonPhaseImportSummary, CustomMoonPhaseRecord } from '../types';
import {
  parseMoonPhasesCsv,
  SAMPLE_JUPEM_2026_MOON_CSV,
  SAMPLE_JUPEM_2023_MOON_CSV,
  MOON_PHASE_CONFIGS,
} from '../utils/moonPhaseParser';
import {
  Moon,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2,
  Sparkles,
  Calendar,
  Clock,
  Info,
} from 'lucide-react';

interface MoonPhaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyMoonPhases: (records: CustomMoonPhaseRecord[], rawCsv?: string) => void;
  currentRecords: CustomMoonPhaseRecord[];
  activeYear: number;
}

export const MoonPhaseModal: React.FC<MoonPhaseModalProps> = ({
  isOpen,
  onClose,
  onApplyMoonPhases,
  currentRecords,
  activeYear,
}) => {
  const [csvText, setCsvText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<MoonPhaseImportSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  if (!isOpen) return null;

  const handleParseText = (text: string) => {
    setCsvText(text);
    setErrorMsg(null);
    if (!text.trim()) {
      setParsedPreview(null);
      return;
    }

    try {
      const summary = parseMoonPhasesCsv(text);
      if (summary.totalEvents === 0) {
        setErrorMsg('Tiada data fasa bulan yang sah dijumpai dalam format CSV ini. Sila semak format lajur atau tarikh.');
        setParsedPreview(null);
      } else {
        setParsedPreview(summary);
      }
    } catch (err: any) {
      setErrorMsg(`Ralat semasa memproses CSV: ${err.message || 'Format tidak sah'}`);
      setParsedPreview(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      handleParseText(content);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = event => {
        const content = event.target?.result as string;
        handleParseText(content);
      };
      reader.readAsText(file);
    }
  };

  const handleLoadSample2026 = () => {
    handleParseText(SAMPLE_JUPEM_2026_MOON_CSV);
  };

  const handleLoadSample2023 = () => {
    handleParseText(SAMPLE_JUPEM_2023_MOON_CSV);
  };

  const handleApply = () => {
    if (parsedPreview && parsedPreview.records.length > 0) {
      onApplyMoonPhases(parsedPreview.records, csvText);
      onClose();
    }
  };

  const handleClear = () => {
    onApplyMoonPhases([], '');
    setCsvText('');
    setParsedPreview(null);
    setErrorMsg(null);
  };

  const isCustomActive = currentRecords.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white border border-[#cbd5e1] rounded-xs shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#cbd5e1] flex items-center justify-between bg-[#f8fafc]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xs bg-[#0f172a] text-white flex items-center justify-center">
              <Moon className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-wider text-[#0f172a] font-mono flex items-center gap-2">
                PENGURUS DATA FASA BULAN (MOON PHASES CSV)
                {isCustomActive && (
                  <span className="text-[10px] font-sans font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-xs border border-emerald-300">
                    CSV Aktif ({currentRecords.length} fasa)
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#64748b] font-serif italic">
                Import data fasa bulan (Ijtimak, Suku Pertama, Bulan Penuh, Suku Ketiga) mengikut format rasmi JUPEM / AIMS untuk diletakkan pada graf pasang surut.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#64748b] hover:text-[#0f172a] p-1.5 rounded-xs hover:bg-[#e2e8f0] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick presets / template buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#f1f5f9] border border-[#cbd5e1] rounded-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0f172a] font-mono flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Contoh Rasmi JUPEM:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadSample2026}
                className="px-3 py-1 text-xs font-bold font-mono uppercase tracking-wider rounded-xs bg-white border border-[#cbd5e1] text-[#0f172a] hover:bg-[#e2e8f0] transition-colors flex items-center gap-1.5"
              >
                <Calendar className="w-3 h-3 text-sky-600" />
                Muat Fasa Bulan JUPEM 2026 (AIMS)
              </button>
              <button
                type="button"
                onClick={handleLoadSample2023}
                className="px-3 py-1 text-xs font-bold font-mono uppercase tracking-wider rounded-xs bg-white border border-[#cbd5e1] text-[#0f172a] hover:bg-[#e2e8f0] transition-colors flex items-center gap-1.5"
              >
                <Calendar className="w-3 h-3 text-sky-600" />
                Muat Fasa Bulan JUPEM 2023 (AIMS)
              </button>
            </div>
          </div>

          {/* Upload Drop Zone & Text Area */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* File Upload Box */}
            <div
              onDragOver={e => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xs p-6 flex flex-col items-center justify-center text-center transition-colors ${
                dragActive
                  ? 'border-[#0f172a] bg-sky-50'
                  : 'border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#f1f5f9]'
              }`}
            >
              <Upload className="w-8 h-8 text-[#64748b] mb-2" />
              <p className="text-xs font-bold uppercase tracking-wider text-[#0f172a] font-mono">
                Muat Naik Fail CSV Fasa Bulan
              </p>
              <p className="text-[11px] text-[#64748b] font-serif italic mt-1 mb-3">
                Seret dan lepas fail .csv / .txt di sini, atau klik untuk memilih fail
              </p>
              <label className="cursor-pointer px-4 py-1.5 bg-[#0f172a] text-white text-xs font-mono font-bold uppercase tracking-wider rounded-xs hover:bg-[#1e293b] transition-colors">
                Pilih Fail CSV
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Paste CSV Area */}
            <div className="flex flex-col">
              <label className="text-xs font-bold uppercase tracking-wider text-[#0f172a] font-mono mb-1.5 flex items-center justify-between">
                <span>Atau Tampal Teks CSV / JUPEM:</span>
                <span className="text-[10px] text-[#64748b] font-normal lowercase">
                  {csvText.length > 0 ? `${csvText.length} aksara` : 'kosong'}
                </span>
              </label>
              <textarea
                value={csvText}
                onChange={e => handleParseText(e.target.value)}
                placeholder="Tampal teks CSV fasa bulan di sini...&#10;Contoh:&#10;Fasa Pertama(Ijtimak),Fasa Kedua(Suku Pertama),Fasa Ketiga(Bulan Penuh),Fasa Keempat(Suku Ketiga)&#10;19/01/2026 (03:52),26/01/2026 (12:47),02/02/2026 (06:09),09/02/2026 (20:43)"
                className="flex-1 min-h-[140px] p-3 text-xs font-mono border border-[#cbd5e1] rounded-xs bg-[#f8fafc] text-[#0f172a] focus:bg-white focus:outline-hidden focus:border-[#0f172a]"
              />
            </div>
          </div>

          {/* Status / Error Message */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xs flex items-center gap-2 text-xs text-red-700 font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Preview Table */}
          {parsedPreview && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#cbd5e1] pb-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0f172a] font-mono">
                    Pratonton Data Fasa Bulan ({parsedPreview.totalEvents} Fasa Dijumpai • Tahun:{' '}
                    {parsedPreview.years.join(', ')})
                  </h4>
                </div>
                <span className="text-[11px] font-mono text-[#64748b]">
                  {parsedPreview.title}
                </span>
              </div>

              {/* Grid of parsed Moon Phase records */}
              <div className="max-h-64 overflow-y-auto border border-[#cbd5e1] rounded-xs bg-white">
                <table className="w-full text-xs text-left font-mono">
                  <thead className="bg-[#f8fafc] text-[#0f172a] border-b border-[#cbd5e1] sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Fasa / Simbol</th>
                      <th className="py-2 px-3">Nama Fasa</th>
                      <th className="py-2 px-3">Tarikh (DD/MM/YYYY)</th>
                      <th className="py-2 px-3">Masa (HH:mm)</th>
                      <th className="py-2 px-3">Bulan Terlibat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#cbd5e1]">
                    {parsedPreview.records.map((rec, idx) => {
                      const cfg = MOON_PHASE_CONFIGS[rec.phase];
                      const isSelectedYear = rec.year === activeYear;
                      return (
                        <tr
                          key={idx}
                          className={`hover:bg-[#f8fafc] ${
                            isSelectedYear ? 'bg-sky-50/40' : ''
                          }`}
                        >
                          <td className="py-2 px-3 font-bold flex items-center gap-2">
                            <span className="text-base leading-none">{cfg.symbol}</span>
                            <span className="capitalize text-[11px] text-[#64748b]">
                              {cfg.english}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-semibold text-[#0f172a]">
                            {rec.phaseLabel}
                          </td>
                          <td className="py-2 px-3 text-[#0f172a]">
                            {`${rec.day.toString().padStart(2, '0')}/${rec.month
                              .toString()
                              .padStart(2, '0')}/${rec.year}`}
                          </td>
                          <td className="py-2 px-3 text-sky-700 font-bold flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#64748b]" />
                            {rec.timeStr}
                          </td>
                          <td className="py-2 px-3 text-[#64748b] text-[11px]">
                            Bulan {rec.month} ({rec.year})
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Current Active Moon Phase Info */}
          {!parsedPreview && isCustomActive && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900 font-mono flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Data Fasa Bulan CSV Sedang Aktif ({currentRecords.length} Fasa)
                </span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-xs text-red-600 hover:text-red-800 font-mono font-bold flex items-center gap-1 underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Kembalikan Pengiraan Astronomi Automatik
                </button>
              </div>
              <p className="text-[11.5px] text-emerald-800 font-serif">
                Graf pasang surut kini memplotkan fasa bulan terus daripada fail CSV yang anda masukkan dengan kedudukan tepat mengikut jam & minit kejadian.
              </p>
            </div>
          )}

          {/* Information box */}
          <div className="p-3.5 bg-[#f8fafc] border border-[#cbd5e1] rounded-xs text-xs font-serif text-[#475569] space-y-1.5">
            <div className="font-bold text-[#0f172a] font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#0284c7]" />
              Panduan Format CSV Fasa Bulan:
            </div>
            <p>
              Sistem menyokong format eksport jadual 4-lajur <strong>Perisian AIMS JUPEM</strong>:
              <br />
              <code className="text-[11px] font-mono text-[#0f172a] bg-white px-1.5 py-0.5 border border-[#cbd5e1] rounded-xs mt-1 inline-block">
                Fasa Pertama(Ijtimak) 🌑, Fasa Kedua(Suku Pertama) 🌓, Fasa Ketiga(Bulan Penuh) 🌕, Fasa Keempat(Suku Ketiga) 🌗
              </code>
            </p>
            <p className="text-[11px] text-[#64748b]">
              Format tarikh dan masa: <code className="font-mono">DD/MM/YYYY (HH:mm)</code> cth: <code className="font-mono">19/01/2026 (03:52)</code>. Simbol fasa bulan akan diletakkan secara automatik pada paksi atas setiap graf bulanan dan eksport PDF.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#cbd5e1] bg-[#f8fafc] flex items-center justify-between">
          <div>
            {isCustomActive && (
              <button
                type="button"
                onClick={handleClear}
                className="px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider text-red-600 hover:bg-red-50 border border-red-200 rounded-xs transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset Ke Auto-Astronomi
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#0f172a] bg-white border border-[#cbd5e1] rounded-xs hover:bg-[#f1f5f9] transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={!parsedPreview || parsedPreview.totalEvents === 0}
              className={`px-5 py-1.5 text-xs font-mono font-bold uppercase tracking-wider rounded-xs flex items-center gap-1.5 border transition-colors ${
                parsedPreview && parsedPreview.totalEvents > 0
                  ? 'bg-[#0f172a] text-white border-[#0f172a] hover:bg-[#1e293b]'
                  : 'bg-[#cbd5e1] text-[#94a3b8] border-[#cbd5e1] cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Terapkan Ke Graf ({parsedPreview ? `${parsedPreview.totalEvents} Fasa` : '0'})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
