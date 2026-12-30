/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { parseShdContent } from './utils/shdParser';
import { findStationFromFileName } from './utils/tideStations';
import { ParsedShdResult, YearDataset } from './types/tide';
import { TideBookletDocument } from './components/TideBookletDocument';
import { Header } from './components/Header';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { HourlyInspectorModal } from './components/HourlyInspectorModal';
import { DataImportModal } from './components/DataImportModal';
import { TideEditorModal } from './components/TideEditorModal';
import { exportDocumentToPdf, exportSummaryToCsv } from './utils/pdfExport';
import { readPageNumbering } from '../../lib/pageNumbering.tsx';
import { CheckCircle2, AlertCircle, FileText, Info } from 'lucide-react';

export default function App() {
  const [parsedResult, setParsedResult] = useState<ParsedShdResult | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(2022);
  const [customStationName, setCustomStationName] = useState<string>('PULAU LANGKAWI');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Modals state
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [isInspectorModalOpen, setIsInspectorModalOpen] = useState<boolean>(false);
  const [isEditorModalOpen, setIsEditorModalOpen] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  const documentRef = useRef<HTMLDivElement>(null);

  // Auto-hide toast after 4s
  useEffect(() => {
    if (feedbackToast) {
      const timer = setTimeout(() => setFeedbackToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackToast]);

  // Load default sample SHD22 file on start
  const loadDefaultShd = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}assets/SHD22_Langkawi.TXT`);
      if (!res.ok) {
        throw new Error('Gagal memuat turun fail SHD22.');
      }
      const text = await res.text();
      const parsed = parseShdContent(text, { fileName: 'SHD22_Langkawi.TXT' });
      setError(null);
      setParsedResult(parsed);

      // Prefer year 2022 if available as it contains full 12 months data
      if (parsed.availableYears.includes(2022)) {
        setSelectedYear(2022);
      } else if (parsed.availableYears.length > 0) {
        setSelectedYear(parsed.availableYears[0]);
      }

      setCustomStationName(parsed.stationName);
      setFeedbackToast({
        message: 'Data SHD22 Pulau Langkawi berjaya dimuatkan.',
        type: 'success'
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Ralat semasa memproses fail SHD.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDefaultShd();
  }, []);

  // Handle new raw content imported via upload or paste (fileName boleh "a.txt; b.txt" bagi banyak fail)
  const handleImportContent = (content: string, fileName?: string) => {
    try {
      const names = (fileName || '').split(';').map(s => s.trim()).filter(Boolean);
      // Semak semua fail daripada stesen yang sama (ikut nama fail)
      const stationsInFiles = Array.from(
        new Set(names.map(n => findStationFromFileName(n)?.name).filter((s): s is string => Boolean(s)))
      );
      if (stationsInFiles.length > 1) {
        throw new Error(
          `Fail yang dipilih datang dari stesen berbeza (${stationsInFiles.join(', ')}). Sila masukkan fail satu stesen pada satu masa.`
        );
      }
      const parsed = parseShdContent(content, { fileName: names[0] });
      setError(null);
      setParsedResult(parsed);
      if (parsed.availableYears.length > 0) {
        // Buka tahun yang paling banyak hari sah (bukan tahun 2022 / tahun terkini secara membuta)
        const bestYear = [...parsed.availableYears].sort(
          (a, b) =>
            parsed.yearsData[b].totalValidDays - parsed.yearsData[a].totalValidDays || b - a
        )[0];
        setSelectedYear(bestYear);
      }
      setCustomStationName(parsed.stationName);
      const label = names.length > 1 ? `${names.length} fail` : `Fail ${names[0] || 'SHD'}`;
      const notes: string[] = [];
      if (parsed.duplicateDays) notes.push(`${parsed.duplicateDays} hari bertindih digabung sekali sahaja`);
      if (parsed.conflictHours) notes.push(`${parsed.conflictHours} jam bertindih berbeza nilai (bacaan pertama dikekalkan)`);
      if (parsed.stationSource === 'unknown') {
        setFeedbackToast({
          message: `${label} diproses (${parsed.rawDayCount} hari), tetapi stesen tidak dapat dikenal pasti dari nama fail. Sila pilih stesen dalam senarai di atas.`,
          type: 'info'
        });
      } else {
        setFeedbackToast({
          message: `${label} berjaya diproses: ${parsed.stationName}, ${parsed.rawDayCount} hari${notes.length ? ` (${notes.join('; ')})` : ''}.`,
          type: parsed.conflictHours ? 'info' : 'success'
        });
      }
    } catch (err: any) {
      setError(err.message || 'Gagal memproses kandungan fail SHD.');
      setFeedbackToast({
        message: err.message || 'Gagal memproses fail SHD.',
        type: 'error'
      });
    }
  };

  // Pilih stesen dari senarai: nama tajuk & jadual buku bertukar serta-merta
  const handleSelectStation = (name: string) => {
    setCustomStationName(name);
    if (parsedResult) {
      const yearsData = Object.fromEntries(
        Object.entries(parsedResult.yearsData as Record<number, YearDataset>).map(([y, d]) => [y, { ...d, stationName: name }])
      ) as typeof parsedResult.yearsData;
      setParsedResult({ ...parsedResult, stationName: name, stationSource: 'file-name', yearsData });
    }
    setFeedbackToast({ message: `Stesen ditukar kepada ${name}.`, type: 'success' });
  };

  // Handle manual adjustments from Editor modal
  const handleSaveAdjustments = (updatedYearData: YearDataset, updatedStationName: string) => {
    if (!parsedResult) return;
    setCustomStationName(updatedStationName);
    setParsedResult({
      ...parsedResult,
      stationName: updatedStationName,
      yearsData: {
        ...parsedResult.yearsData,
        [updatedYearData.year]: updatedYearData
      }
    });
    setFeedbackToast({
      message: 'Perubahan data dan penentukuran berjaya disimpan.',
      type: 'success'
    });
  };

  // PDF Export
  const handleDownloadPdf = async () => {
    if (!parsedResult || !currentYearData) return;
    setIsExportingPdf(true);
    setFeedbackToast({
      message: 'Menjana dokumen PDF beresolusi tinggi...',
      type: 'info'
    });

    try {
      const cleanStation = customStationName.replace(/\s+/g, '_');
      const filename = `Pembukuan_Tides_${cleanStation}_${currentYearData.year}.pdf`;
      const pn = readPageNumbering('analisis');
      await exportDocumentToPdf('tide-publication-document', filename, pn.enabled ? pn.start : null);
      setFeedbackToast({
        message: `PDF ${filename} berjaya dimuat turun!`,
        type: 'success'
      });
    } catch (err: any) {
      console.error('PDF generation error:', err);
      setFeedbackToast({
        message: 'Ralat semasa menjana PDF. Anda juga boleh menggunakan fungsi Cetak (Print).',
        type: 'error'
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Print Dialog
  const handlePrint = () => {
    window.print();
  };

  // CSV Export
  const handleExportCsv = () => {
    if (!currentYearData) return;
    exportSummaryToCsv(currentYearData, customStationName);
    setFeedbackToast({
      message: 'Fail ringkasan CSV berjaya dimuat turun.',
      type: 'success'
    });
  };

  const currentYearData: YearDataset | null =
    parsedResult && parsedResult.yearsData[selectedYear]
      ? parsedResult.yearsData[selectedYear]
      : null;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900">
      {/* Top Bar Header */}
      <Header
        onOpenImport={() => setIsImportModalOpen(true)}
        onOpenInspector={() => setIsInspectorModalOpen(true)}
        onOpenEditor={() => setIsEditorModalOpen(true)}
        onPrint={handlePrint}
        onDownloadPdf={handleDownloadPdf}
        isExportingPdf={isExportingPdf}
      />

      {/* Main Workspace Body */}
      {currentYearData && parsedResult && (
        <WorkspaceToolbar
          yearData={currentYearData}
          availableYears={parsedResult.availableYears}
          selectedYear={selectedYear}
          onSelectYear={(yr) => setSelectedYear(yr)}
          stationDisplayName={customStationName}
          onOpenStationEditor={() => setIsEditorModalOpen(true)}
          onSelectStation={handleSelectStation}
          stationUnknown={parsedResult.stationSource === 'unknown' && customStationName === parsedResult.stationName}
          onOpenImport={() => setIsImportModalOpen(true)}
          onOpenInspector={() => setIsInspectorModalOpen(true)}
          onExportCsv={handleExportCsv}
          onDownloadPdf={handleDownloadPdf}
          isExportingPdf={isExportingPdf}
        />
      )}

      {/* Feedback Toast Notification */}
      {feedbackToast && (
        <aside
          aria-label="Pemberitahuan Sistem"
          className="fixed bottom-5 right-5 z-50 print:hidden animate-in slide-in-from-bottom-3 duration-200"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-lg border text-xs font-semibold ${
              feedbackToast.type === 'success'
                ? 'bg-emerald-900 text-white border-emerald-700'
                : feedbackToast.type === 'error'
                ? 'bg-rose-900 text-white border-rose-700'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {feedbackToast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {feedbackToast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            {feedbackToast.type === 'info' && <Info className="w-4 h-4 text-cyan-400 shrink-0" />}
            <span>{feedbackToast.message}</span>
          </div>
        </aside>
      )}

      {/* Main Document Viewer Container */}
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 flex flex-col items-center print:p-0 print:m-0">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-20 space-y-4">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-semibold text-slate-600">
              Memproses fail data pasang surut SHD...
            </p>
          </div>
        ) : error ? (
          <div className="max-w-md w-full p-6 bg-white rounded-xl shadow-md border border-rose-200 text-center space-y-3">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Ralat Memuat Data</h3>
            <p className="text-xs text-slate-500">{error}</p>
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              Masukkan Fail SHD Lain
            </button>
          </div>
        ) : currentYearData ? (
          <div className="w-full flex flex-col items-center space-y-4">
            {/* Quick Helper Ribbon for the User */}
            <div className="w-full max-w-[920px] print:hidden bg-blue-50/80 border border-blue-200/90 rounded-lg px-4 py-2.5 flex items-center justify-between text-xs text-blue-950">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                <span>
                  Format rasmi pembukuan aras laut JUPEM: <strong>Tertinggi & Terendah</strong>, <strong>Min Bulanan & Tahunan</strong>, dan <strong>Graf Variasi</strong>.
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-3">
                <button
                  onClick={() => setIsInspectorModalOpen(true)}
                  className="font-semibold text-blue-800 hover:text-blue-950 underline"
                >
                  Lihat Bacaan 24 Jam
                </button>
                <span className="text-blue-300">|</span>
                <button
                  onClick={() => setIsEditorModalOpen(true)}
                  className="font-semibold text-blue-800 hover:text-blue-950 underline"
                >
                  Edit Data
                </button>
              </div>
            </div>

            {/* The Exact Replicated Document */}
            <TideBookletDocument
              yearData={currentYearData}
              customStationName={customStationName}
              documentRef={documentRef}
            />
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500">
            Tiada data bagi tahun yang dipilih.
          </div>
        )}
      </main>

      {/* Modals */}
      <DataImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImportContent={handleImportContent}
        onLoadSample={loadDefaultShd}
        isLoadingSample={isLoading}
      />

      {currentYearData && (
        <HourlyInspectorModal
          isOpen={isInspectorModalOpen}
          onClose={() => setIsInspectorModalOpen(false)}
          yearData={currentYearData}
        />
      )}

      {currentYearData && (
        <TideEditorModal
          isOpen={isEditorModalOpen}
          onClose={() => setIsEditorModalOpen(false)}
          yearData={currentYearData}
          stationName={customStationName}
          onSaveAdjustments={handleSaveAdjustments}
        />
      )}
    </div>
  );
}
