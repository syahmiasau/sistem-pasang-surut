/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { getInitialStationsList } from './data/stationPresets.ts';
import { MONTH_ABBR_PDF } from './utils/shdParser.ts';
import { BookSettings, PdfExportMode, StationYearData } from './types/tide.ts';
import { HeaderNavbar } from './components/HeaderNavbar.tsx';
import { DailyMonthlyMeanTable } from './components/DailyMonthlyMeanTable.tsx';
import { HourlyHeightsTable } from './components/HourlyHeightsTable.tsx';
import { TidalHydrograph } from './components/TidalHydrograph.tsx';
import { BookPrintView } from './components/BookPrintView.tsx';
import { useTableZoom } from './components/TableZoomControl.tsx';
import { ShdUploadModal } from './components/ShdUploadModal.tsx';
import { StationSettingsModal } from './components/StationSettingsModal.tsx';
import { StationManagerModal } from './components/StationManagerModal.tsx';
import { generateBookPdf, PdfExportProgress } from './utils/pdfGenerator.ts';
import { CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { readPageNumbering } from '../../lib/pageNumbering.tsx';

export default function App() {
  // Multi-station state
  const [stations, setStations] = useState<StationYearData[]>(() => {
    return getInitialStationsList();
  });

  const [activeStationKey, setActiveStationKey] = useState<string>('74061_2022');
  const [activeView, setActiveView] = useState<'hourly' | 'daily-monthly' | 'chart' | 'book-preview'>('hourly');
  const [tableZoom, setTableZoom] = useTableZoom();
  const [selectedMonth, setSelectedMonth] = useState<number>(1); // January as in reference PDF

  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isStationManagerOpen, setIsStationManagerOpen] = useState<boolean>(false);

  // PDF generation progress
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<PdfExportProgress | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  // Active station
  const activeStation = useMemo(() => {
    return stations.find((s) => s.stationKey === activeStationKey) || stations[0];
  }, [stations, activeStationKey]);

  // Settings for the active station book
  const [settings, setSettings] = useState<BookSettings>({
    stationId: '74061',
    stationName: 'PULAU LANGKAWI',
    year: 2022,
    unit: 'cm',
    datumNote: 'NOTE: All values are in centimeters above Zero of Tide Gauge\nUnderlined values denote High water or Low water',
    pageOffsetDailySummary: 20,
    pageOffsetHourly: 21,
    agencyName: 'JABATAN UKUR DAN PEMETAAN MALAYSIA (JUPEM)',
    showTidalCurve: true,
    highlightStyle: 'underline',
  });

  // Sync settings whenever active station changes
  useEffect(() => {
    if (activeStation) {
      setSettings((prev) => ({
        ...prev,
        stationId: activeStation.stationId,
        stationName: activeStation.stationName,
        year: activeStation.year,
      }));
    }
  }, [activeStation]);

  // Handle adding new stations (from single or multiple files)
  const handleAddStations = (newStations: StationYearData[]) => {
    setStations((prev) => {
      const existingKeys = new Set(prev.map((s) => s.stationKey));
      const updated = [...prev];

      for (const stn of newStations) {
        if (existingKeys.has(stn.stationKey)) {
          // Replace with newer upload
          const idx = updated.findIndex((s) => s.stationKey === stn.stationKey);
          if (idx >= 0) updated[idx] = stn;
        } else {
          updated.push(stn);
        }
      }
      return updated;
    });

    if (newStations.length > 0) {
      setActiveStationKey(newStations[0].stationKey);
      showToast(
        newStations.length === 1
          ? `Stesen ${newStations[0].stationName} (${newStations[0].stationId}) berjaya dimuatkan!`
          : `${newStations.length} stesen baharu berjaya dimuatkan!`
      );
    }
  };

  const handleDeleteStation = (stationKeyToDelete: string) => {
    if (stations.length <= 1) return;
    setStations((prev) => prev.filter((s) => s.stationKey !== stationKeyToDelete));
    if (activeStationKey === stationKeyToDelete) {
      const remaining = stations.filter((s) => s.stationKey !== stationKeyToDelete);
      if (remaining.length > 0) {
        setActiveStationKey(remaining[0].stationKey);
      }
    }
  };

  // Direct vector PDF download (Tables only)
  const handleDirectDownloadPdf = async (mode: PdfExportMode = 'tables-only') => {
    if (!activeStation || isGeneratingPdf) return;

    try {
      setIsGeneratingPdf(true);
      const initialTotal = mode === 'all-stations-tables' ? stations.length * 13 : 13;

      setPdfProgress({
        currentPage: 1,
        totalPages: initialTotal,
        status: 'Memulakan penjanaan fail PDF jadual...',
      });

      const targetData = mode === 'all-stations-tables' ? stations : activeStation;
      const pdfBlob = await generateBookPdf(
        targetData,
        settings,
        (prog) => setPdfProgress(prog),
        mode,
        readPageNumbering('rekod')
      );

      const safeStationName = activeStation.stationName
        .trim()
        .replace(/[^A-Za-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const fileName =
        mode === 'all-stations-tables'
          ? `Jadual_Pasang_Surut_Semua_${stations.length}Stesen_${settings.year}.pdf`
          : `Jadual_Pasang_Surut_${safeStationName}_${activeStation.stationId}_${activeStation.year}.pdf`;

      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(`Fail PDF [${fileName}] berjaya dimuat turun!`);
    } catch (err) {
      console.error('Ralat semasa menjana PDF:', err);
      showToast('Ralat semasa menjana PDF. Sila cuba lagi.', 'error');
    } finally {
      setIsGeneratingPdf(false);
      setPdfProgress(null);
    }
  };

  // CSV Export
  const handleExportCsv = () => {
    if (!activeStation) return;
    let csv = `Station,${settings.stationName}\nTide Gauge No,${settings.stationId}\nYear,${settings.year}\nUnit,cm\n\n`;
    csv += 'Month,Day,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,Mean\n';

    for (let m = 1; m <= 12; m++) {
      const mRec = activeStation.months[m];
      const mName = MONTH_ABBR_PDF[m - 1];
      if (!mRec) continue;

      for (const d of mRec.days) {
        const row = [
          mName,
          d.day,
          ...d.hours,
          d.mean !== null ? d.mean.toFixed(1) : '-.-',
        ];
        csv += row.join(',') + '\n';
      }
    }

    const safeStationName = activeStation.stationName
      .trim()
      .replace(/[^A-Za-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Tide_Record_${safeStationName}_${settings.stationId}_${settings.year}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Top Navbar */}
      <HeaderNavbar
        stations={stations}
        settings={settings}
        activeStationKey={activeStationKey}
        onSelectStation={setActiveStationKey}
        activeView={activeView}
        onViewChange={setActiveView}
        onOpenUpload={() => setIsUploadOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenStationManager={() => setIsStationManagerOpen(true)}
        onExportCsv={handleExportCsv}
        onDirectDownloadPdf={handleDirectDownloadPdf}
        onPrint={handlePrint}
        isGeneratingPdf={isGeneratingPdf}
      />

      {/* Generating PDF Floating Banner */}
      {isGeneratingPdf && pdfProgress && (
        <div className="no-print fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-4 rounded-xl shadow-2xl border border-slate-700 flex items-center space-x-3 max-w-sm">
          <Loader2 className="w-6 h-6 text-blue-400 animate-spin flex-shrink-0" />
          <div className="text-xs space-y-1">
            <div className="font-bold text-white flex items-center justify-between gap-4">
              <span>Menjana Buku PDF...</span>
              <span className="text-blue-400 font-mono">
                {pdfProgress.currentPage}/{pdfProgress.totalPages}
              </span>
            </div>
            <div className="text-slate-400 text-[11px]">{pdfProgress.status}</div>
          </div>
        </div>
      )}

      {/* Notification Toast */}
      {toast && (
        <div
          className={`no-print fixed bottom-6 right-6 z-50 text-white px-4 py-3 rounded-xl shadow-xl border flex items-center space-x-2 text-xs font-semibold ${
            toast.type === 'error'
              ? 'bg-rose-900 border-rose-700'
              : 'bg-emerald-900 border-emerald-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-300 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {activeView === 'daily-monthly' && (
          <DailyMonthlyMeanTable
            data={activeStation}
            settings={settings}
            zoom={tableZoom}
            onZoomChange={setTableZoom}
          />
        )}

        {activeView === 'hourly' && (
          <HourlyHeightsTable
            data={activeStation}
            settings={settings}
            selectedMonth={selectedMonth}
            onMonthChange={setSelectedMonth}
            zoom={tableZoom}
            onZoomChange={setTableZoom}
          />
        )}

        {activeView === 'chart' && (
          <TidalHydrograph data={activeStation} settings={settings} />
        )}

        {activeView === 'book-preview' && (
          <BookPrintView
            data={activeStation}
            settings={settings}
            onExit={() => setActiveView('hourly')}
            onPrint={handlePrint}
            onDownloadPdf={handleDirectDownloadPdf}
            isGeneratingPdf={isGeneratingPdf}
          />
        )}
      </main>

      {/* Modals */}
      <ShdUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onAddStations={handleAddStations}
      />

      <StationManagerModal
        isOpen={isStationManagerOpen}
        onClose={() => setIsStationManagerOpen(false)}
        stations={stations}
        activeStationKey={activeStationKey}
        onSelectStation={setActiveStationKey}
        onDeleteStation={handleDeleteStation}
        onOpenUpload={() => setIsUploadOpen(true)}
        onDownloadAllAnnualPdf={() => handleDirectDownloadPdf('all-stations-tables')}
        isGeneratingAnnualPdf={isGeneratingPdf}
        settings={settings}
      />

      <StationSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={setSettings}
      />

      {/* Footer in normal view */}
      <footer className="no-print bg-slate-900 border-t border-slate-800 text-slate-400 py-6 text-center text-xs mt-auto">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            Buku Rekod Pasang Surut • Berdasarkan Spesifikasi Hidrografi JUPEM (Format SHD)
          </p>
          <div className="flex items-center gap-3 text-slate-500">
            <span>{stations.length} Stesen Dimuatkan</span>
            <span>•</span>
            <span>Stesen Aktif: {settings.stationName} ({settings.stationId})</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
