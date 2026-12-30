import React, { useState, useRef } from 'react';
import { Upload, FileText, Check, X, Sparkles, AlertCircle } from 'lucide-react';

interface DataImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportContent: (content: string, fileName?: string) => void;
  onLoadSample: () => void;
  isLoadingSample?: boolean;
}

export const DataImportModal: React.FC<DataImportModalProps> = ({
  isOpen,
  onClose,
  onImportContent,
  onLoadSample,
  isLoadingSample = false
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
    }
    e.target.value = '';
  };

  // Boleh pilih banyak fail sekaligus (cth. fail bulanan SH/SHD satu tahun): semua digabung, hari
  // bertindih digabung sekali sahaja, dan nama stesen dikenal pasti daripada nama fail.
  const processFiles = async (files: File[]) => {
    setErrorMsg(null);
    try {
      const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name));
      const texts = await Promise.all(sorted.map(f => f.text()));
      const nonEmpty = sorted.filter((_, i) => texts[i] && texts[i].trim().length > 0);
      if (nonEmpty.length === 0) {
        setErrorMsg('Fail yang dimuat naik kosong atau tidak sah.');
        return;
      }
      onImportContent(texts.filter(t => t && t.trim().length > 0).join('\n'), nonEmpty.map(f => f.name).join('; '));
      onClose();
    } catch {
      setErrorMsg('Ralat semasa membaca fail.');
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handlePasteSubmit = () => {
    setErrorMsg(null);
    if (!pastedText.trim()) {
      setErrorMsg('Sila tampal teks data mentah SHD terlebih dahulu.');
      return;
    }
    onImportContent(pastedText, 'Data_Tampalan.txt');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Masukkan Data Mentah SHD
              </h2>
              <p className="text-xs text-slate-500">
                Format tolok air JUPEM (kod stesen, YYYY,MM,DD, 24 jam paras cm)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-slate-200 bg-slate-100/70 p-1 gap-1">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-2 ${
              activeTab === 'upload'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-4 h-4" />
            Muat Naik Fail (.TXT / .SHD)
          </button>
          <button
            onClick={() => setActiveTab('paste')}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-all flex items-center justify-center gap-2 ${
              activeTab === 'paste'
                ? 'bg-white text-blue-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            Tampal Teks Mentah
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'upload' ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-blue-500 bg-blue-50/60'
                  : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 mx-auto flex items-center justify-center mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                Pilih atau seret fail SHD ke sini
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Fail teks SHD / SH tolok air (cth: SHD22_Langkawi.TXT, sh_sdk_010525-270525.txt).
                Boleh pilih <strong>banyak fail sekaligus</strong> (cth. 12 fail bulanan).
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Nama stesen dikenal pasti sendiri daripada nama fail; boleh ditukar dalam senarai stesen.
              </p>
              <button
                type="button"
                className="mt-4 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
              >
                Pilih Dari Komputer
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Kandungan Format SHD:
              </label>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={`74061\n2022,01,01\n309\n264\n...\n5198,216.583\n2022,01,02\n...`}
                rows={9}
                className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-[11px] text-slate-500">
                Pastikan baris pertama mengandungi kod stesen (cth: 74061), diikuti oleh tarikh dan 24 jam bacaan.
              </p>
            </div>
          )}

          {/* Preset Sample Button */}
          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Ingin mencuba dengan data contoh pembukuan?
            </span>
            <button
              onClick={() => {
                onLoadSample();
                onClose();
              }}
              disabled={isLoadingSample}
              className="px-3 py-1.5 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              {isLoadingSample ? 'Memuatkan...' : 'Muat Contoh SHD22 (Langkawi)'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Batal
          </button>
          {activeTab === 'paste' && (
            <button
              onClick={handlePasteSubmit}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              Proses Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
