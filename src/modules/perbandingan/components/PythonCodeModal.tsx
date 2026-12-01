import React, { useState } from 'react';
import { StationMslData, JupemReportConfig } from '../data/defaultJupemMslData';
import { generatePythonMatplotlibScript } from '../utils/pythonScriptGenerator';
import { Copy, Check, Download, Terminal, X, FileCode } from 'lucide-react';

interface PythonCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  stations: StationMslData[];
  config: JupemReportConfig;
}

export const PythonCodeModal: React.FC<PythonCodeModalProps> = ({
  isOpen,
  onClose,
  stations,
  config,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const pythonScript = generatePythonMatplotlibScript(stations, config);

  const handleCopy = () => {
    navigator.clipboard.writeText(pythonScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownload = () => {
    const blob = new Blob([pythonScript], { type: 'text/x-python;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jupem_msl_plot_${config.year}.py`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-stone-900 text-stone-100 w-full max-w-4xl rounded-xl shadow-2xl border border-stone-800 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-stone-950 border-b border-stone-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Skrip Python Matplotlib Rasmi JUPEM</h2>
              <p className="text-xs text-stone-400">
                Skrip sedia dijalankan untuk menghasilkan carta dan dokumen PDF berformat rasmi JUPEM.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Tersalin!' : 'Salin Kod'}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Muat Turun .py
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors ml-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-6 py-3 bg-stone-900/80 border-b border-stone-800 text-xs text-stone-300 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Cara menjalankan di terminal tempatan anda:
            <code className="ml-2 px-2 py-0.5 bg-stone-950 rounded text-amber-300 font-mono">
              pip install matplotlib numpy pandas &amp;&amp; python jupem_msl_plot_{config.year}.py
            </code>
          </span>
        </div>

        <div className="flex-1 p-4 overflow-y-auto bg-stone-950 font-mono text-xs leading-relaxed text-stone-300">
          <pre className="whitespace-pre overflow-x-auto selection:bg-blue-900 selection:text-white">
            {pythonScript}
          </pre>
        </div>

        <div className="px-6 py-3 bg-stone-950 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
          <span>Format: Python 3 + Matplotlib PdfPages (Spesifikasi JUPEM / NHC)</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 rounded text-xs font-medium transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
