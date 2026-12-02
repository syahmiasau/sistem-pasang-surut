import React, { useState } from 'react';
import { X, Building2, Plus, Trash2, FileText, Eye, Library } from 'lucide-react';
import { StationYearData, BookSettings } from '../types/tide.ts';
import { generateBookPdf } from '../utils/pdfGenerator.ts';
import { readPageNumbering } from '../../../lib/pageNumbering.tsx';

interface StationManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  stations: StationYearData[];
  activeStationKey: string;
  onSelectStation: (stationKey: string) => void;
  onDeleteStation: (stationKey: string) => void;
  onOpenUpload: () => void;
  onDownloadAllAnnualPdf?: () => void;
  isGeneratingAnnualPdf?: boolean;
  settings: BookSettings;
}

export const StationManagerModal: React.FC<StationManagerModalProps> = ({
  isOpen,
  onClose,
  stations,
  activeStationKey,
  onSelectStation,
  onDeleteStation,
  onOpenUpload,
  onDownloadAllAnnualPdf,
  isGeneratingAnnualPdf = false,
  settings,
}) => {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownloadPdf = async (stn: StationYearData) => {
    try {
      setDownloadingKey(stn.stationKey);
      const stnSettings: BookSettings = {
        ...settings,
        stationId: stn.stationId,
        stationName: stn.stationName,
        year: stn.year,
      };

      const pdfBlob = await generateBookPdf(stn, stnSettings, undefined, 'tables-only', readPageNumbering('rekod'));
      const safeName = stn.stationName
        .trim()
        .replace(/[^A-Za-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Jadual_Pasang_Surut_${safeName}_${stn.stationId}_${stn.year}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm no-print">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pengurus Stesen Pasang Surut ({stations.length} Stesen)
              </h2>
              <p className="text-xs text-slate-500">
                Pilih stesen atau muat turun fail PDF Jadual Ketinggian Jam &amp; Aras Laut Min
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

        {/* Action Header */}
        <div className="px-6 py-3 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-600">
            Stesen aktif:{' '}
            <span className="font-bold text-blue-700">
              {stations.find((s) => s.stationKey === activeStationKey)?.stationName}
            </span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {onDownloadAllAnnualPdf && (
              <button
                onClick={onDownloadAllAnnualPdf}
                disabled={isGeneratingAnnualPdf}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Library className="w-4 h-4 text-amber-400" />
                {isGeneratingAnnualPdf
                  ? 'Menjana PDF...'
                  : `Muat Turun Semua ${stations.length} Stesen (Jadual)`}
              </button>
            )}
            <button
              onClick={() => {
                onClose();
                onOpenUpload();
              }}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah / Muat Naik SHD
            </button>
          </div>
        </div>

        {/* Station Cards Grid */}
        <div className="p-6 overflow-y-auto space-y-3">
          {stations.map((stn) => {
            const isActive = stn.stationKey === activeStationKey;
            const validPercent = ((stn.validDays / (stn.totalDays || 1)) * 100).toFixed(1);

            return (
              <div
                key={stn.stationKey}
                className={`p-4 rounded-xl border transition-all ${
                  isActive
                    ? 'border-blue-500 bg-blue-50/40 ring-1 ring-blue-500/50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left Info */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-white text-xs font-mono font-bold">
                        {stn.stationId}
                      </span>
                      <h3 className="font-bold text-sm sm:text-base text-slate-900">
                        {stn.stationName}
                      </h3>
                      <span className="text-xs font-semibold text-slate-500">
                        • {stn.year}
                      </span>
                      {isActive && (
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                          [Aktif]
                        </span>
                      )}
                    </div>

                    {/* Stats row */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 pt-1 font-mono">
                      <div>
                        <span className="text-slate-400">YMSL:</span>{' '}
                        <span className="font-bold text-slate-800">
                          {stn.ymsl !== null ? `${stn.ymsl.toFixed(1)} cm` : '---'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">HAT:</span>{' '}
                        <span className="font-bold text-rose-600">
                          {stn.maxHeight ? `${stn.maxHeight.value} cm` : '---'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">LAT:</span>{' '}
                        <span className="font-bold text-teal-600">
                          {stn.minHeight ? `${stn.minHeight.value} cm` : '---'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Hari Sah:</span>{' '}
                        <span className="font-semibold text-slate-800">
                          {stn.validDays}/{stn.totalDays} ({validPercent}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    {!isActive && (
                      <button
                        onClick={() => {
                          onSelectStation(stn.stationKey);
                          onClose();
                        }}
                        className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-300 transition flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        Pilih
                      </button>
                    )}

                    <button
                      onClick={() => handleDownloadPdf(stn)}
                      disabled={downloadingKey === stn.stationKey}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      title="Muat turun 13 Halaman Jadual Jam & Min Harian/Bulanan"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {downloadingKey === stn.stationKey
                        ? 'Menjana...'
                        : 'PDF Jadual (13H)'}
                    </button>

                    {stations.length > 1 && (
                      <button
                        onClick={() => onDeleteStation(stn.stationKey)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Padam stesen ini dari senarai"
                        aria-label="Padam stesen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-200 bg-slate-50">
          <span className="text-xs text-slate-500">
            Kesemua 12 stesen tolok aktif 2022 tersedia untuk janaan jadual rasmi.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
