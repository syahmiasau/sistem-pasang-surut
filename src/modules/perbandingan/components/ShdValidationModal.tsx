import React, { useState } from 'react';
import {
  FileCheck2,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  HelpCircle,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Calculator,
  Calendar,
  Clock,
  Layers,
  FileText,
  Upload
} from 'lucide-react';
import { TidePoint, ShdFormatReport, ShdValidationIssue } from '../types';
import { validateShdFormat, formatToJupem } from '../utils/tideParser';

interface ShdValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: ShdFormatReport;
  rawText: string;
  points: TidePoint[];
  selectedMonth: number;
  selectedYear: number | 'ALL';
  onCompleteFullYear: (mode: 'zero_pad' | 'tidal_interpolate') => void;
  onImportVerifiedText: (text: string) => void;
  onFocusIssuePoint?: (day: number, hour: number, message: string) => void;
}

export const ShdValidationModal: React.FC<ShdValidationModalProps> = ({
  isOpen,
  onClose,
  report,
  rawText,
  points,
  selectedMonth,
  selectedYear,
  onCompleteFullYear,
  onImportVerifiedText,
  onFocusIssuePoint
}) => {
  const [activeTab, setActiveTab] = useState<'status' | 'tester' | 'spec'>('status');
  const [filterType, setFilterType] = useState<string>('all');
  const [copied, setCopied] = useState<boolean>(false);

  // Live validator state
  const sample1992 = `1992
1
16
356
356
368
393
434
474
504
515
512
488
452
414
382
358
335
326
326
342
367
398
414
417
408
392
9731
405.458`;

  const [testInputText, setTestInputText] = useState<string>(sample1992);
  const [liveReport, setLiveReport] = useState<ShdFormatReport>(() => validateShdFormat(sample1992));

  if (!isOpen) return null;

  const handleValidateTestText = () => {
    const rep = validateShdFormat(testInputText);
    setLiveReport(rep);
  };

  const handleLoadSample = (sampleType: 'perfect' | 'incomplete' | 'sum_error') => {
    if (sampleType === 'perfect') {
      setTestInputText(sample1992);
      setLiveReport(validateShdFormat(sample1992));
    } else if (sampleType === 'incomplete') {
      // Missing hours (only 18 hours instead of 24)
      const inc = `1992\n1\n16\n356\n356\n368\n393\n434\n474\n504\n515\n512\n488\n452\n414\n382\n358\n335\n326\n326\n342\n7245\n402.500`;
      setTestInputText(inc);
      setLiveReport(validateShdFormat(inc));
    } else if (sampleType === 'sum_error') {
      // Sum mismatch (stated 9500 instead of 9731)
      const err = sample1992.replace('9731', '9500').replace('405.458', '395.833');
      setTestInputText(err);
      setLiveReport(validateShdFormat(err));
    }
  };

  const handleCopyShdFormatted = () => {
    const formatted = formatToJupem(points, 'SHD_VERTICAL');
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const filteredIssues = report.issues.filter(issue => {
    if (filterType === 'all') return true;
    if (filterType === 'incomplete') return issue.type === 'incomplete_hours';
    if (filterType === 'sum_mean') return issue.type === 'sum_mismatch' || issue.type === 'mean_mismatch';
    if (filterType === 'date') return issue.type === 'invalid_date' || issue.type === 'missing_date';
    return true;
  });

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${report.isShdCompliant ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold leading-none">Pemeriksa &amp; Pengesah Format SHD JUPEM</h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                  report.isShdCompliant 
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' 
                    : 'bg-rose-950 text-rose-300 border border-rose-700'
                }`}>
                  {report.isShdCompliant ? '✓ 100% Mematuhi Format SHD' : `⚠️ ${report.issues.length} Ralat Format / Tak Cukup`}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Kesan data tak ikut spesifikasi SHD (Tahun, Bulan, Hari, 24 Jam, Sum, Mean) dan notifikasi data tak cukup
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            title="Tutup"
          >
            ✕
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`pb-2.5 px-3 text-xs font-bold font-mono transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'status'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Status Data Semasa ({report.issues.length} Ralat/Amaran)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tester')}
            className={`pb-2.5 px-3 text-xs font-bold font-mono transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'tester'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Penguji &amp; Pengesah Teks SHD (Ujian Langsung)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('spec')}
            className={`pb-2.5 px-3 text-xs font-bold font-mono transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'spec'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Spesifikasi Rasmi Format SHD (29 Baris)</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-grow">

          {/* TAB 1: STATUS DATA SEMASA */}
          {activeTab === 'status' && (
            <div className="space-y-6">
              
              {/* Summary Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                  report.isShdCompliant ? 'bg-emerald-50/80 border-emerald-200' : 'bg-rose-50/80 border-rose-200'
                }`}>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">Keakuran Format</span>
                  <div className="flex items-center gap-1.5 mt-2">
                    {report.isShdCompliant ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600" />
                    )}
                    <span className={`text-sm font-bold font-mono ${report.isShdCompliant ? 'text-emerald-800' : 'text-rose-800'}`}>
                      {report.isShdCompliant ? 'Mematuhi SHD' : 'Tak Ikut SHD'}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between shadow-2xs">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">Hari Tak Cukup (&lt; 24J)</span>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span className={`text-base font-bold font-mono ${report.incompleteDaysCount > 0 ? 'text-amber-700' : 'text-slate-800'}`}>
                      {report.incompleteDaysCount} <span className="text-xs font-normal text-slate-500">hari</span>
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between shadow-2xs">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">Jam Kosong / Tiada</span>
                  <div className="flex items-center gap-1.5 mt-2">
                    <AlertTriangle className="w-4 h-4 text-purple-500" />
                    <span className={`text-base font-bold font-mono ${report.missingHoursCount > 0 ? 'text-purple-700' : 'text-slate-800'}`}>
                      {report.missingHoursCount} <span className="text-xs font-normal text-slate-500">jam</span>
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col justify-between shadow-2xs">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">Ralat Sum / Mean</span>
                  <div className="flex items-center gap-1.5 mt-2">
                    <Calculator className="w-4 h-4 text-rose-500" />
                    <span className={`text-base font-bold font-mono ${(report.sumMismatchDaysCount + report.meanMismatchDaysCount) > 0 ? 'text-rose-700' : 'text-slate-800'}`}>
                      {report.sumMismatchDaysCount + report.meanMismatchDaysCount} <span className="text-xs font-normal text-slate-500">hari</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Banner for Auto-Fixes */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    Tindakan Pantas: Cukupkan Data Mengikut Format SHD
                  </h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Sistem boleh mencukupkan data bagi tarikh/jam yang tak cukup (menjadikan genap 24 jam sehari) serta mengira semula Sum dan Mean mengikut formula piawaian JUPEM.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteFullYear('zero_pad');
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold font-mono transition cursor-pointer shadow-xs flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Cukupkan Nilai 0 (Piawaian JUPEM)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteFullYear('tidal_interpolate');
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold font-mono transition cursor-pointer shadow-xs flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Interpolasi Pasang Surut</span>
                  </button>
                </div>
              </div>

              {/* Issues List with Filter Tabs */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <h3 className="text-xs font-bold text-slate-800 font-mono flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    Senarai Terperinci Masalah &amp; Ralat Format ({filteredIssues.length})
                  </h3>

                  <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10.5px] font-mono">
                    <button
                      type="button"
                      onClick={() => setFilterType('all')}
                      className={`px-2 py-0.5 rounded transition cursor-pointer ${
                        filterType === 'all' ? 'bg-white font-bold text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Semua ({report.issues.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterType('incomplete')}
                      className={`px-2 py-0.5 rounded transition cursor-pointer ${
                        filterType === 'incomplete' ? 'bg-white font-bold text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Tak Cukup 24J ({report.incompleteDaysCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterType('sum_mean')}
                      className={`px-2 py-0.5 rounded transition cursor-pointer ${
                        filterType === 'sum_mean' ? 'bg-white font-bold text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Sum/Mean ({report.sumMismatchDaysCount + report.meanMismatchDaysCount})
                    </button>
                  </div>
                </div>

                {filteredIssues.length === 0 ? (
                  <div className="p-8 text-center bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <h4 className="text-xs font-bold text-emerald-900 font-mono">Tiada Ralat Format Dikesan!</h4>
                    <p className="text-[11px] text-emerald-700">Data mematuhi format SHD sepenuhnya. Setiap hari mempunyai 24 bacaan jam yang lengkap.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                    {filteredIssues.map((issue) => (
                      <div
                        key={issue.id}
                        className={`p-3 rounded-xl border text-xs font-mono flex items-start justify-between gap-3 ${
                          issue.severity === 'error'
                            ? 'bg-rose-50/80 border-rose-200 text-rose-950'
                            : 'bg-amber-50/80 border-amber-200 text-amber-950'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-wider shrink-0 mt-0.5 ${
                            issue.severity === 'error' ? 'bg-rose-200 text-rose-800' : 'bg-amber-200 text-amber-800'
                          }`}>
                            {issue.type === 'incomplete_hours' ? 'Tak Cukup 24 Jam' : issue.type === 'sum_mismatch' ? 'Sum Tidak Sepadan' : issue.type === 'mean_mismatch' ? 'Mean Tidak Sepadan' : 'Ralat Format'}
                          </span>
                          <div>
                            <div className="font-bold flex items-center gap-2">
                              <span>📅 {issue.dateString}</span>
                              {issue.expected !== undefined && issue.actual !== undefined && (
                                <span className="text-[10px] font-normal text-slate-500">
                                  (Sebenar: <strong>{issue.expected}</strong>, Fail: <strong>{issue.actual}</strong>)
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                              {issue.message}
                            </p>
                            {issue.suggestedFix && (
                              <p className="text-[10px] text-blue-700 mt-1 flex items-center gap-1 font-sans">
                                <span>💡 Cadangan Pembaikan: {issue.suggestedFix}</span>
                              </p>
                            )}
                          </div>
                        </div>

                        {onFocusIssuePoint && issue.day && (
                          <button
                            type="button"
                            onClick={() => {
                              onFocusIssuePoint(issue.day, issue.hour || 0, issue.message);
                              onClose();
                            }}
                            className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-[10px] font-bold shrink-0 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            title="Fokus ke graf hari ini"
                          >
                            <span>Fokus Graf</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Copy Valid 29-Line SHD Format */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-mono">
                  Ingin eksport data yang disahkan ke format SHD 29-baris?
                </span>
                <button
                  type="button"
                  onClick={handleCopyShdFormatted}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold font-mono transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Disalin ke Papan Klip!' : 'Salin Format SHD 29 Baris'}</span>
                </button>
              </div>

            </div>
          )}

          {/* TAB 2: PENGUJI TEKS SHD LANGSUNG */}
          {activeTab === 'tester' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 font-mono">
                    Pengesah Teks SHD (Ujian Langsung Format)
                  </h3>
                  <p className="text-[10.5px] text-slate-500 font-mono">
                    Tampal teks data SHD anda di bawah untuk menyemak struktur, bilangan jam, nilai Sum, dan Purata:
                  </p>
                </div>
                
                {/* Preset sample buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-mono">Contoh:</span>
                  <button
                    type="button"
                    onClick={() => handleLoadSample('perfect')}
                    className="px-2 py-0.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded text-[10px] font-mono font-bold transition cursor-pointer"
                  >
                    1. Format SHD Tepat (1992)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSample('incomplete')}
                    className="px-2 py-0.5 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 rounded text-[10px] font-mono font-bold transition cursor-pointer"
                  >
                    2. Data Tak Cukup (&lt; 24J)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSample('sum_error')}
                    className="px-2 py-0.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded text-[10px] font-mono font-bold transition cursor-pointer"
                  >
                    3. Ralat Sum/Mean
                  </button>
                </div>
              </div>

              {/* Text Area */}
              <div className="relative">
                <textarea
                  rows={10}
                  value={testInputText}
                  onChange={(e) => {
                    setTestInputText(e.target.value);
                    setLiveReport(validateShdFormat(e.target.value));
                  }}
                  placeholder="Tampal teks SHD di sini..."
                  className="w-full font-mono text-xs p-3 bg-slate-900 text-emerald-300 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed shadow-inner"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleValidateTestText}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold font-mono transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Sahkan &amp; Semak Format Sekarang</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onImportVerifiedText(testInputText);
                    onClose();
                  }}
                  disabled={!liveReport.isShdCompliant && liveReport.dayReports.length === 0}
                  className={`px-4 py-2 rounded-lg text-xs font-bold font-mono transition cursor-pointer flex items-center gap-1.5 shadow-sm ${
                    liveReport.dayReports.length > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Muatkan Data Ini ke Ruang Kerja Graf</span>
                </button>
              </div>

              {/* Live Test Diagnostic Output */}
              <div className={`p-4 rounded-xl border font-mono text-xs space-y-3 ${
                liveReport.isShdCompliant
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    {liveReport.isShdCompliant ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600" />
                    )}
                    Keputusan Analisis Format: {liveReport.isShdCompliant ? '100% Mematuhi Piawaian SHD' : 'Format Tak Ikut SHD / Ada Ralat'}
                  </span>
                  <span className="text-[10.5px] px-2 py-0.5 rounded bg-white/80 border border-current font-bold">
                    {liveReport.totalDays} Blok Hari Dikesan
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-current/20 text-[11px]">
                  <div>
                    <span className="text-slate-500 block text-[9.5px]">Bilangan Hari:</span>
                    <strong>{liveReport.totalDays} hari</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9.5px]">Hari Tak Cukup:</span>
                    <strong>{liveReport.incompleteDaysCount} hari</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9.5px]">Ralat Sum:</span>
                    <strong>{liveReport.sumMismatchDaysCount} hari</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9.5px]">Ralat Mean:</span>
                    <strong>{liveReport.meanMismatchDaysCount} hari</strong>
                  </div>
                </div>

                {liveReport.issues.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-current/20">
                    <span className="font-bold text-[11px] block">Ralat Dikesan dalam Teks:</span>
                    {liveReport.issues.map((iss, i) => (
                      <div key={i} className="text-[10.5px] bg-white/70 p-2 rounded border border-current/30 text-rose-900 leading-snug">
                        • {iss.message} {iss.suggestedFix && <span className="text-blue-700 block mt-0.5 font-sans">↳ {iss.suggestedFix}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

          {/* TAB 3: SPESIFIKASI FORMAT SHD */}
          {activeTab === 'spec' && (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-800 font-mono flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Struktur Piawaian Format Menegak SHD (29 Baris Setiap Hari)
                </h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Format SHD (Standard Hydrographic Data) merupakan format pertukaran data pasang surut piawai JUPEM di mana setiap rekod harian mengandungi tepat <strong>29 baris nilai menegak</strong> mengikut susunan rasmi:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="bg-slate-900 text-emerald-300 p-3 rounded-lg font-mono text-[11px] leading-relaxed overflow-x-auto shadow-inner">
                    <div className="text-slate-500">// Contoh Blok Harian SHD:</div>
                    <div>1992    <span className="text-slate-400">// Baris 1: Tahun (YYYY)</span></div>
                    <div>1       <span className="text-slate-400">// Baris 2: Bulan (M: 1 - 12)</span></div>
                    <div>16      <span className="text-slate-400">// Baris 3: Hari (D: 1 - 31)</span></div>
                    <div>356     <span className="text-slate-400">// Baris 4: Jam 00:00 (cm)</span></div>
                    <div>356     <span className="text-slate-400">// Baris 5: Jam 01:00 (cm)</span></div>
                    <div>368     <span className="text-slate-400">// Baris 6: Jam 02:00 (cm)</span></div>
                    <div>...     <span className="text-slate-400">// Baris 7 - 26: Jam 03:00 - 22:00</span></div>
                    <div>392     <span className="text-slate-400">// Baris 27: Jam 23:00 (cm)</span></div>
                    <div>9731    <span className="text-amber-400 font-bold">// Baris 28: Jumlah (Sum 24 jam)</span></div>
                    <div>405.458 <span className="text-amber-400 font-bold">// Baris 29: Purata (Sum / 24)</span></div>
                  </div>

                  <div className="space-y-2.5 text-xs text-slate-600">
                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg shadow-2xs">
                      <strong className="text-slate-900 block font-mono">1. Header Tarikh (3 Baris Pertama):</strong>
                      <span>Tahun (cth 1992), Bulan (cth 1), dan Hari (cth 16) diletakkan pada 3 baris berturut-turut.</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg shadow-2xs">
                      <strong className="text-slate-900 block font-mono">2. 24 Jam Bacaan Cerapan:</strong>
                      <span>Wajib mempunyai 24 bacaan integer berturut-turut bagi jam 00:00 hingga 23:00. Jika kurang daripada 24, sistem akan mengesan sebagai <em>Data Tak Cukup</em>.</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg shadow-2xs">
                      <strong className="text-slate-900 block font-mono">3. Jumlah Harian (Sum):</strong>
                      <span>Baris ke-28 adalah hasil tambah (sum) bagi 24 bacaan jam. Cth: <code>356 + 356 + ... + 392 = 9731</code>.</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-200 rounded-lg shadow-2xs">
                      <strong className="text-slate-900 block font-mono">4. Purata Harian (Mean):</strong>
                      <span>Baris ke-29 ialah nilai <code>Jumlah / 24</code> dibundarkan kepada 3 tempat perpuluhan (cth: <code>9731 / 24 = 405.458</code>).</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] font-mono text-slate-500">
            Pemeriksa Piawaian SHD JUPEM Malaysia
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-mono text-xs font-bold rounded-lg transition cursor-pointer shadow-2xs"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
