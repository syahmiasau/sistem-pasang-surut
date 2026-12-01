import React, { useState } from 'react';
import { AnomalyInfo, Language, TRANSLATIONS, Station } from '../types';
import { AlertTriangle, CheckCircle2, ShieldAlert, FileText, Send, Loader2, Sparkles, AlertCircle } from 'lucide-react';

interface QCPanelProps {
  anomalies: AnomalyInfo[];
  lang: Language;
  selectedStation: Station;
  selectedMonth: number;
  pointsCount: number;
  onSelectAnomalyPoint: (day: number, hour: number) => void;
  observationDataString: string;
}

export default function QCPanel({
  anomalies,
  lang,
  selectedStation,
  selectedMonth,
  pointsCount,
  onSelectAnomalyPoint,
  observationDataString
}: QCPanelProps) {
  const t = TRANSLATIONS[lang];
  const [aiReport, setAiReport] = useState<string>("");
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [errorAi, setErrorAi] = useState<string>("");

  const spikeCount = anomalies.filter(a => a.type === 'spike').length;
  const flatlineCount = anomalies.filter(a => a.type === 'flatline').length;
  const oobCount = anomalies.filter(a => a.type === 'outOfBounds').length;
  const devCount = anomalies.filter(a => a.type === 'deviation').length;
  const missingCount = anomalies.filter(a => a.type === 'missing').length;

  const monthNamesMs = [
    "Januari", "Februari", "Mac", "April", "Mei", "Jun",
    "Julai", "Ogos", "September", "Oktober", "November", "Disember"
  ];
  const monthNamesEn = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const currentMonthName = lang === 'ms' ? monthNamesMs[selectedMonth - 1] : monthNamesEn[selectedMonth - 1];

  const buildLocalReport = () =>
    lang === 'ms'
      ? "ℹ️ LAPORAN AI TIDAK TERSEDIA DALAM VERSI WEB\n\nVersi ini berjalan tanpa pelayan (GitHub Pages / Blogger), jadi analisis AI Gemini tidak dapat dijalankan. Untuk laporan AI penuh, jalankan aplikasi secara lokal bersama pelayan (npm run dev:server) dan tetapkan GEMINI_API_KEY.\n\nHeuristik tempatan bagi " + selectedStation.name + " (" + currentMonthName + ") telah mengenal pasti perkara berikut untuk disemak:\n- Jumlah anomali: " + anomalies.length + "\n- Lonjakan Aras (Spike): " + spikeCount + "\n- Sensor Pegun (Flatline): " + flatlineCount + "\n- Luar Had (Limit): " + oobCount + "\n- Sisihan Ramalan Besar: " + devCount
      : "ℹ️ AI REPORT NOT AVAILABLE IN THE WEB VERSION\n\nThis version runs without a server (GitHub Pages / Blogger), so the Gemini AI analysis cannot run. For full AI reports, run the app locally with the server (npm run dev:server) and set GEMINI_API_KEY.\n\nLocal heuristics for " + selectedStation.name + " (" + currentMonthName + ") detected:\n- Total anomalies: " + anomalies.length + "\n- Spikes: " + spikeCount + "\n- Flatlines: " + flatlineCount + "\n- Out of Bounds: " + oobCount + "\n- Prediction Deviations: " + devCount;

  const handleGenerateAiReport = async () => {
    setLoadingAi(true);
    setErrorAi("");
    setAiReport("");

    try {
      // Build a light dataset snippet for Gemini to save tokens but preserve accurate analytical resolution
      const dataSample = observationDataString.split('\n').slice(0, 100).join('\n') + "\n... (data seterusnya dikurangkan untuk kecekapan)";

      const response = await fetch('/api/analyze-tides', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          station: selectedStation,
          month: selectedMonth,
          monthName: currentMonthName,
          anomaliesCount: anomalies.length,
          spikes: spikeCount,
          flatlines: flatlineCount,
          outOfBounds: oobCount,
          deviations: devCount,
          dataSample: dataSample,
          lang: lang
        })
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('application/json')) {
        // Versi web statik (cth. GitHub Pages / Blogger) tiada pelayan AI —
        // paparkan ringkasan heuristik tempatan sebagai ganti.
        setAiReport(buildLocalReport());
        return;
      }

      const data = await response.json();
      if (data.success && data.report) {
        setAiReport(data.report);
      } else {
        throw new Error(data.error || "Ralat tidak diketahui daripada Gemini.");
      }
    } catch (err: any) {
      if (err instanceof TypeError) {
        // Tiada sambungan ke pelayan AI — guna ringkasan heuristik tempatan
        setAiReport(buildLocalReport());
        return;
      }
      setErrorAi(err.message || "Gagal menghasilkan laporan AI. Sila semak sambungan rangkaian atau kunci API.");
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Rule-Based Anomalies List */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col text-slate-700">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
          <ShieldAlert className="w-5 h-5 text-blue-600" />
          <span className="font-sans font-semibold text-slate-800 tracking-wide text-base">
            {t.autoDetect}
          </span>
          <span className="bg-slate-100 text-[10px] text-slate-500 font-mono px-2 py-0.5 rounded ml-auto font-medium">
            {pointsCount} data points analyzed
          </span>
        </div>

        {/* Breakdown Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
          <div className="bg-purple-50 border border-purple-200 rounded p-2 text-center col-span-2 sm:col-span-1">
            <p className="text-[10px] text-purple-600 font-mono font-bold">TAK CUKUP</p>
            <p className="text-xl font-mono font-bold text-purple-700">{missingCount}</p>
          </div>
          <div className="bg-rose-50 border border-rose-100 rounded p-2 text-center">
            <p className="text-[10px] text-rose-500 font-mono">SPIKE</p>
            <p className="text-xl font-mono font-bold text-rose-600">{spikeCount}</p>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded p-2 text-center">
            <p className="text-[10px] text-amber-500 font-mono">STUCK</p>
            <p className="text-xl font-mono font-bold text-amber-600">{flatlineCount}</p>
          </div>
          <div className="bg-red-50 border border-red-100 rounded p-2 text-center">
            <p className="text-[10px] text-red-500 font-mono">LIMIT</p>
            <p className="text-xl font-mono font-bold text-red-600">{oobCount}</p>
          </div>
          <div className="bg-indigo-50 border border-indigo-100 rounded p-2 text-center">
            <p className="text-[10px] text-indigo-500 font-mono">DEVIATION</p>
            <p className="text-xl font-mono font-bold text-indigo-600">{devCount}</p>
          </div>
        </div>

        {/* Anomaly Alerts List */}
        <div className="flex-grow max-h-[290px] overflow-y-auto pr-2 space-y-2.5 custom-scrollbar">
          {anomalies.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-lg border border-slate-200 border-dashed">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-2" />
              <p className="text-emerald-700 font-semibold text-sm">{t.noAnomalies}</p>
              <p className="text-slate-400 text-[11px] mt-1 font-medium">Data lengkap tanpa sebarang ralat atau data tak cukup.</p>
            </div>
          ) : (
            anomalies.map((item, idx) => {
              const isMissing = item.type === 'missing';
              const colorClass = isMissing 
                ? 'bg-purple-50/70 hover:bg-purple-100/50 border-purple-200'
                : item.severity === 'high' 
                  ? 'bg-rose-50/50 hover:bg-rose-100/30 border-rose-100' 
                  : 'bg-amber-50/50 hover:bg-amber-100/30 border-amber-100';
              const textClass = isMissing 
                ? 'text-purple-700'
                : item.severity === 'high' 
                  ? 'text-rose-600' 
                  : 'text-amber-600';
              
              return (
                <div 
                  key={`anomaly-item-${idx}`}
                  onClick={() => onSelectAnomalyPoint(item.point.d, item.point.h)}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg border ${colorClass} transition cursor-pointer`}
                  title="Klik untuk kesan titik pada graf & jadual"
                >
                  <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${textClass}`} />
                  <div className="flex-grow">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-bold tracking-wider uppercase ${textClass}`}>
                        Hari {item.point.d} • {String(item.point.h).padStart(2, '0')}:00 {isMissing ? '[DATA TAK CUKUP]' : ''}
                      </span>
                      <span className="text-[9px] bg-white border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-mono font-medium">
                        {item.point.val !== null ? `${item.point.val}cm` : 'N/A (Kosong)'}{item.point.predVal !== null ? ` / ${item.point.predVal}cm` : ''}
                      </span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-tight mt-0.5 font-sans">
                      {item.message}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. AI Gemini Report Module */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col text-slate-700">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
          <Sparkles className="w-5 h-5 text-blue-600" />
          <span className="font-sans font-semibold text-slate-800 tracking-wide text-base">
            {t.aiReport}
          </span>
          <span className="bg-blue-50 text-[9px] font-mono text-blue-600 px-1.5 py-0.5 rounded border border-blue-100 ml-auto font-bold">
            PRO QC ENGINE
          </span>
        </div>

        {/* AI Action Box */}
        {aiReport === "" && !loadingAi && (
          <div className="flex-grow flex flex-col items-center justify-center text-center p-6 bg-slate-50 border border-slate-200 border-dashed rounded-lg">
            <FileText className="w-12 h-12 text-slate-300 mb-3" />
            <p className="text-sm font-semibold text-slate-700 mb-1">Dapatkan Laporan Analisis Rasmi JUPEM</p>
            <p className="text-xs text-slate-400 max-w-sm mb-4 leading-relaxed font-medium">
              Kecerdasan Buatan Gemini akan menganalisis data stesen {selectedStation.name} bagi bulan {currentMonthName} {selectedStation.state} dan merumuskan kualiti data mengikut panduan hidrografi.
            </p>
            <button
              onClick={handleGenerateAiReport}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-lg shadow-xs cursor-pointer transition duration-150"
            >
              <Send className="w-3.5 h-3.5" />
              {t.generateAI}
            </button>
          </div>
        )}

        {/* Loading Spinner */}
        {loadingAi && (
          <div className="flex-grow flex flex-col items-center justify-center text-center p-8 bg-slate-50 rounded-lg">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
            <p className="text-blue-600 font-mono text-xs animate-pulse font-bold">{t.aiAnalyzing}</p>
            <p className="text-slate-400 text-[10px] mt-1 font-mono font-medium">Memformat sijil analisis hidrografi...</p>
          </div>
        )}

        {/* Error box */}
        {errorAi && (
          <div className="flex-grow flex flex-col items-center justify-center text-center p-6 bg-rose-50 border border-rose-100 rounded-lg">
            <AlertCircle className="w-10 h-10 text-rose-500 mb-2" />
            <p className="text-rose-600 font-semibold text-xs">{errorAi}</p>
            <button
              onClick={handleGenerateAiReport}
              className="mt-3 text-slate-700 hover:text-slate-900 bg-white px-3 py-1 text-xs font-semibold rounded border border-slate-200 hover:border-slate-300 transition cursor-pointer"
            >
              Cuba Lagi
            </button>
          </div>
        )}

        {/* Render Generated AI Report in beautiful retro doc frame */}
        {aiReport !== "" && !loadingAi && (
          <div className="flex-col flex-grow">
            <div className="h-[250px] overflow-y-auto bg-slate-50 rounded-lg p-3 text-xs text-slate-700 font-sans border border-slate-200 leading-relaxed custom-scrollbar whitespace-pre-wrap select-text shadow-inner">
              {aiReport}
            </div>
            
            {/* Generate again button */}
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
              <span className="text-[10px] text-slate-400 font-mono font-medium">Sijil disahkan oleh Gemini AI • JUPEM AI Module</span>
              <button
                onClick={handleGenerateAiReport}
                className="text-xs text-blue-600 hover:underline font-bold cursor-pointer hover:text-blue-700"
              >
                Penjana Semula Laporan
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
