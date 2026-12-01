import React from 'react';
import { Waves, FileDown, Upload, Eye, Settings2, Printer } from 'lucide-react';

interface HeaderProps {
  onOpenImport: () => void;
  onOpenInspector: () => void;
  onOpenEditor: () => void;
  onPrint: () => void;
  onDownloadPdf: () => void;
  isExportingPdf: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenImport,
  onOpenInspector,
  onOpenEditor,
  onPrint,
  onDownloadPdf,
  isExportingPdf
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 print:hidden shadow-xs">
      {/* Zone 1, 2, 3 Top Bar Contract */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark with logo */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-[#0f3460] text-white flex items-center justify-center shadow-xs">
            <Waves className="w-5 h-5 text-cyan-300" />
          </div>
          <span className="text-sm sm:text-base font-bold text-[#0f3460] tracking-tight truncate max-w-[200px] sm:max-w-none">
            Sistem Pembukuan Aras Laut Pasang Surut
          </span>
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-slate-600">
          <button
            onClick={onOpenImport}
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4 text-blue-600" />
            Muat Data SHD
          </button>
          <button
            onClick={onOpenInspector}
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4 text-blue-600" />
            Semakan 24 Jam
          </button>
          <button
            onClick={onOpenEditor}
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Settings2 className="w-4 h-4 text-blue-600" />
            Ubah Suai Data
          </button>
          <button
            onClick={onPrint}
            className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4 text-blue-600" />
            Cetak Dokumen
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onDownloadPdf}
            disabled={isExportingPdf}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0f3460] hover:bg-[#16447c] rounded-lg transition-all shadow-xs flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <FileDown className="w-4 h-4 text-cyan-300" />
            <span>{isExportingPdf ? 'Menjana PDF...' : 'Muat Turun PDF'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
