import React, { useState, useRef } from 'react';
import {
  StationMslData,
  MonthData,
  MONTH_CODES,
  MONTH_NAMES_MY,
  DEFAULT_2017_STATIONS,
  SAMPLE_LUMUT_2023,
} from '../data/defaultJupemMslData';
import {
  parseJupemCsvOrText,
  parseExcelFile,
  exportStationsToJupemCsv,
} from '../utils/jupemMslParser';
import {
  Upload,
  Download,
  Plus,
  Trash2,
  RefreshCw,
  FileSpreadsheet,
  Check,
  AlertCircle,
  X,
  Info,
  Sliders,
  Clipboard,
  ArrowUp,
  ArrowDown,
  Copy,
} from 'lucide-react';

interface DataEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  stations: StationMslData[];
  onSaveStations: (updated: StationMslData[], newYear?: number) => void;
  year: number;
  onYearChange: (year: number) => void;
}

export const DataEditorModal: React.FC<DataEditorModalProps> = ({
  isOpen,
  onClose,
  stations,
  onSaveStations,
  year,
  onYearChange,
}) => {
  const [activeTab, setActiveTab] = useState<'paste' | 'manual' | 'import'>('paste');
  const [localStations, setLocalStations] = useState<StationMslData[]>(stations);
  const [localYear, setLocalYear] = useState<number>(year);
  const [selectedStationIndex, setSelectedStationIndex] = useState<number>(0);
  const [pasteText, setPasteText] = useState<string>('');
  const [importStatus, setImportStatus] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setLocalStations(stations);
      setLocalYear(year);
      setSelectedStationIndex(0);
    }
  }, [isOpen, stations, year]);

  if (!isOpen) return null;

  const currentStn = localStations[selectedStationIndex] || localStations[0];
  const parsePreview = pasteText.trim() ? parseJupemCsvOrText(pasteText, localYear) : null;

  const handleApplyPastedData = (replace: boolean, saveImmediately: boolean = false) => {
    if (!parsePreview || parsePreview.stations.length === 0) {
      setImportStatus({ text: 'Ralat: Tiada data stesen yang sah dijumpai dalam teks yang ditampal.', type: 'error' });
      return;
    }

    let finalStations: StationMslData[] = [];
    if (replace) {
      finalStations = parsePreview.stations;
      setLocalStations(finalStations);
      setSelectedStationIndex(0);
      setLocalYear(parsePreview.detectedYear);
      onYearChange(parsePreview.detectedYear);
      setImportStatus({
        text: `Berjaya menggantikan dengan ${parsePreview.stations.length} stesen (Tahun ${parsePreview.detectedYear})!`,
        type: 'success',
      });
    } else {
      finalStations = [...localStations, ...parsePreview.stations];
      setLocalStations(finalStations);
      setSelectedStationIndex(localStations.length);
      setImportStatus({
        text: `Berjaya menambah ${parsePreview.stations.length} stesen ke senarai sedia ada!`,
        type: 'success',
      });
    }

    if (saveImmediately) {
      onYearChange(parsePreview.detectedYear);
      onSaveStations(finalStations, parsePreview.detectedYear);
      onClose();
    } else {
      setActiveTab('manual');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportStatus({ text: 'Sedang membaca dan memproses fail...', type: 'info' });
      let result;

      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        result = parseExcelFile(buffer, localYear);
      } else {
        const text = await file.text();
        result = parseJupemCsvOrText(text, localYear);
      }

      if (result.stations.length > 0) {
        setLocalStations(result.stations);
        setSelectedStationIndex(0);
        setLocalYear(result.detectedYear);
        onYearChange(result.detectedYear);
        setImportStatus({
          text: `Berjaya mengimport ${result.stations.length} stesen daripada fail "${file.name}" (Tahun ${result.detectedYear})!`,
          type: 'success',
        });
        setActiveTab('manual');
      } else {
        setImportStatus({ text: 'Ralat: Tiada baris stesen yang sah dijumpai dalam fail.', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setImportStatus({ text: 'Ralat semasa memproses fail. Sila semak format fail.', type: 'error' });
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUpdateMonth = (monthIdx: number, field: keyof MonthData, value: any) => {
    if (!currentStn) return;

    const updatedMonths = [...currentStn.months];
    const targetMonth = { ...updatedMonths[monthIdx], [field]: value };

    if (field === 'isUnobtainable' && value === true) {
      targetMonth.value = null;
      targetMonth.isMissingLessThan10 = false;
      targetMonth.missingDays = Math.max(targetMonth.missingDays, 10);
    } else if (field === 'isMissingLessThan10' && value === true) {
      targetMonth.isUnobtainable = false;
      if (targetMonth.missingDays === 0 || targetMonth.missingDays >= 10) {
        targetMonth.missingDays = 5;
      }
    } else if (field === 'value') {
      if (value !== null && value !== '' && !isNaN(value)) {
        targetMonth.isUnobtainable = false;
      }
    }

    updatedMonths[monthIdx] = targetMonth;

    const validVals = updatedMonths
      .filter((m) => !m.isUnobtainable && m.value !== null)
      .map((m) => m.value as number);

    const missingCount = updatedMonths.filter((m) => m.isUnobtainable).length;
    const autoYearly =
      missingCount < 3 && validVals.length >= 6
        ? Number((validVals.reduce((a, b) => a + b, 0) / validVals.length).toFixed(3))
        : null;

    const updatedStations = [...localStations];
    updatedStations[selectedStationIndex] = {
      ...currentStn,
      months: updatedMonths,
      yearlyMean: currentStn.yearlyMean ?? autoYearly,
    };

    setLocalStations(updatedStations);
  };

  const handleStationNameChange = (name: string) => {
    if (!currentStn) return;
    const updated = [...localStations];
    updated[selectedStationIndex] = { ...currentStn, name: name.toUpperCase() };
    setLocalStations(updated);
  };

  const handleYearlyMeanChange = (valStr: string) => {
    if (!currentStn) return;
    const updated = [...localStations];
    const num = valStr.trim() === '' || valStr === '-' ? null : parseFloat(valStr);
    updated[selectedStationIndex] = { ...currentStn, yearlyMean: isNaN(num as number) ? null : num };
    setLocalStations(updated);
  };

  const handleRecalculateMean = () => {
    if (!currentStn) return;
    const validVals = currentStn.months
      .filter((m) => !m.isUnobtainable && m.value !== null)
      .map((m) => m.value as number);

    if (validVals.length > 0) {
      const avg = Number((validVals.reduce((a, b) => a + b, 0) / validVals.length).toFixed(3));
      handleYearlyMeanChange(avg.toString());
    }
  };

  const handleAutoFitYScale = () => {
    if (!currentStn) return;
    const validVals = currentStn.months
      .filter((m) => !m.isUnobtainable && m.value !== null)
      .map((m) => m.value as number);

    if (currentStn.yearlyMean !== null) {
      validVals.push(currentStn.yearlyMean);
    }

    if (validVals.length === 0) return;

    const minVal = Math.min(...validVals);
    const maxVal = Math.max(...validVals);
    const span = maxVal - minVal;
    const yStep = span > 1.2 ? 0.4 : 0.2;
    const yMin = Number((Math.floor(minVal / yStep) * yStep - yStep).toFixed(2));
    const yMax = Number((Math.ceil(maxVal / yStep) * yStep + yStep).toFixed(2));

    const updated = [...localStations];
    updated[selectedStationIndex] = {
      ...currentStn,
      yMin,
      yMax,
      yStep,
    };
    setLocalStations(updated);
  };

  const handleAddStation = () => {
    const newStn: StationMslData = {
      id: `stn-custom-${Date.now()}`,
      name: `STESEN BARU ${localStations.length + 1}`,
      year: localYear,
      yearlyMean: 2.25,
      yMin: 2.0,
      yMax: 2.6,
      yStep: 0.2,
      months: MONTH_CODES.map((code, idx) => ({
        monthIndex: idx,
        monthCode: code,
        monthName: MONTH_NAMES_MY[idx],
        value: 2.25,
        missingDays: 0,
        isMissingLessThan10: false,
        isUnobtainable: false,
      })),
    };
    const next = [...localStations, newStn];
    setLocalStations(next);
    setSelectedStationIndex(next.length - 1);
  };

  const handleDuplicateStation = (idx: number) => {
    const target = localStations[idx];
    if (!target) return;
    const clone: StationMslData = {
      ...target,
      id: `stn-clone-${Date.now()}`,
      name: `${target.name} (SALINAN)`,
      months: target.months.map((m) => ({ ...m })),
    };
    const next = [...localStations];
    next.splice(idx + 1, 0, clone);
    setLocalStations(next);
    setSelectedStationIndex(idx + 1);
  };

  const handleMoveStation = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= localStations.length) return;
    const next = [...localStations];
    const temp = next[idx];
    next[idx] = next[targetIdx];
    next[targetIdx] = temp;
    setLocalStations(next);
    setSelectedStationIndex(targetIdx);
  };

  const handleDeleteStation = (idx: number) => {
    if (localStations.length <= 1) return;
    const next = localStations.filter((_, i) => i !== idx);
    setLocalStations(next);
    if (selectedStationIndex >= next.length) {
      setSelectedStationIndex(next.length - 1);
    }
  };

  const handleDownloadCsv = () => {
    const csvContent = exportStationsToJupemCsv(localStations, localYear);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JUPEM_MSL_DATA_${localYear}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSaveAndApply = () => {
    onYearChange(localYear);
    onSaveStations(localStations, localYear);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-950/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white w-full max-w-6xl rounded-2xl shadow-2xl border border-stone-300 overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-stone-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight">
                Pengurus &amp; Editor Data Stesen JUPEM MSL
              </h2>
              <p className="text-xs text-stone-400">
                Tampal data mentah JUPEM, import fail CSV/Excel/.OBS, atau sunting nilai bulanan dan skala graf secara manual.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 bg-stone-100 border-b border-stone-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('paste')}
              className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'paste'
                  ? 'border-blue-600 text-blue-700 bg-white shadow-2xs'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              <Clipboard className="w-4 h-4 text-amber-500" />
              <span>Tampal Teks / Data Mentah</span>
              {parsePreview && parsePreview.stations.length > 0 && (
                <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] rounded-full font-bold">
                  {parsePreview.stations.length} Stesen Dikesan
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('manual')}
              className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'manual'
                  ? 'border-blue-600 text-blue-700 bg-white shadow-2xs'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sliders className="w-4 h-4 text-blue-500" />
              <span>Suntingan Manual ({localStations.length} Stesen)</span>
            </button>

            <button
              onClick={() => setActiveTab('import')}
              className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                activeTab === 'import'
                  ? 'border-blue-600 text-blue-700 bg-white shadow-2xs'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              <Upload className="w-4 h-4 text-indigo-500" />
              <span>Import Fail CSV / Excel / .OBS</span>
            </button>
          </div>

          <div className="flex items-center gap-2 py-2">
            <label className="text-xs font-bold text-stone-600">Tahun Laporan:</label>
            <input
              type="number"
              value={localYear}
              onChange={(e) => setLocalYear(parseInt(e.target.value, 10) || 2024)}
              className="w-20 px-2 py-1 bg-white border border-stone-300 rounded-md font-bold text-stone-800 text-xs focus:ring-1 focus:ring-blue-600"
            />
          </div>
        </div>

        {importStatus && (
          <div
            className={`px-6 py-2.5 text-xs flex items-center justify-between border-b ${
              importStatus.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : importStatus.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" />
              <span className="font-semibold">{importStatus.text}</span>
            </div>
            <button
              onClick={() => setImportStatus(null)}
              className="text-stone-500 hover:text-stone-800 font-bold cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {activeTab === 'paste' && (
          <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4 bg-stone-50/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-800">
                  Tampal Data Teks Format JUPEM / CSV / Ringkasan Bulanan / Cerapan .OBS
                </h3>
                <p className="text-xs text-stone-500">
                  Anda boleh menampal teks terus daripada fail laporan JUPEM, CSV, atau data menegak JUPEM.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-stone-500 mr-1">Muat Contoh:</span>
                <button
                  type="button"
                  onClick={() => {
                    const sampleText = `# ARAS LAUT MIN BULANAN DAN TAHUNAN (MONTHLY AND ANNUAL MEAN SEA LEVELS)
# STESEN / STATION: "LUMUT"
# TAHUN / YEAR: 2023
# UNIT: METER (METRES)
# PIAWAIAN / STANDARD: JUPEM / PUSAT HIDROGRAFI NEGARA (NHC)

Stesen / Station,JAN,FEB,MAC,APR,MEI,JUN,JUL,OGOS,SEP,OKT,NOV,DIS,MIN TAHUNAN
"LUMUT","2.248","-","-","2.184","2.335","2.319","2.310","2.269","2.250","-","-","-","-"

# PERINCIAN STATISTIK BULANAN / DETAILED MONTHLY BREAKDOWN
Bulan,Kod_Bulan,Nama_Bulan,Jumlah_Hari,Hari_Cerapan_Sah,Hari_Hilang,Purata_MSL_Meter,Nilai_Format_JUPEM,Status_Piawaian
1,"JAN","Januari / January",31,31,0,2.248,"2.248","complete"
2,"FEB","Februari / February",28,17,11,2.195,"-","unobtainable"
3,"MAC","Mac / March",31,1,30,2.068,"-","unobtainable"
4,"APR","April / April",30,30,0,2.184,"2.184","complete"
5,"MEI","Mei / May",31,31,0,2.335,"2.335","complete"
6,"JUN","Jun / June",30,30,0,2.319,"2.319","complete"
7,"JUL","Julai / July",31,31,0,2.310,"2.310","complete"
8,"OGOS","Ogos / August",31,31,0,2.269,"2.269","complete"
9,"SEP","September / September",30,30,0,2.250,"2.250","complete"
10,"OKT","Oktober / October",31,8,23,1.984,"-","unobtainable"
11,"NOV","November / November",30,6,24,2.141,"-","unobtainable"
12,"DIS","Disember / December",31,0,31,0.000,"-","unobtainable"`;
                    setPasteText(sampleText);
                  }}
                  className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-[11px] font-bold border border-blue-200 transition-colors cursor-pointer"
                >
                  Lumut 2023 (Format JUPEM)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sampleText = `STESEN: LUMUT
TAHUN: 2023
JAN: 2.248
FEB: -
MAC: -
APR: 2.184
MEI: 2.335
JUN: 2.319
JUL: 2.310
OGOS: 2.269
SEP: 2.250
OKT: -
NOV: -
DIS: -`;
                    setPasteText(sampleText);
                  }}
                  className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded text-[11px] font-bold border border-amber-200 transition-colors cursor-pointer"
                >
                  12 Bulan Menegak
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sampleText = `LUMUT, 2.248, -, -, 2.184, 2.335, 2.319, 2.310, 2.269, 2.250, -, -, -`;
                    setPasteText(sampleText);
                  }}
                  className="px-2 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded text-[11px] font-bold border border-stone-300 transition-colors cursor-pointer"
                >
                  1 Baris CSV Nilai
                </button>
              </div>
            </div>

            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Tampal sebarang data JUPEM di sini (cth: 1 baris nilai, 12 baris bulan, CSV rasmi, atau data menegak JUPEM)..."
              rows={9}
              className="w-full p-3 font-mono text-xs bg-white border border-stone-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden text-stone-800"
            />

            {parsePreview && parsePreview.stations.length > 0 ? (
              <div className="p-4 bg-emerald-50/90 rounded-xl border border-emerald-300 flex flex-col gap-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs font-extrabold text-emerald-900 uppercase">
                      Pengesanan Berjaya: {parsePreview.stations.length} Stesen Dijumpai (Tahun {parsePreview.detectedYear})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {parsePreview.stations.map((stn, sIdx) => {
                    const validCount = stn.months.filter((m) => !m.isUnobtainable && m.value !== null).length;
                    const missingCount = stn.months.filter((m) => m.isUnobtainable).length;
                    return (
                      <div key={sIdx} className="p-2.5 bg-white rounded-lg border border-emerald-200 text-xs shadow-2xs">
                        <div className="font-bold text-stone-900">{stn.name}</div>
                        <div className="text-[11px] text-stone-500 mt-1 flex justify-between">
                          <span>{validCount} Bulan Lengkap</span>
                          <span className="text-red-600 font-semibold">{missingCount} Bulan Hilang (-)</span>
                        </div>
                        <div className="text-[11px] text-stone-600 mt-0.5 font-mono">
                          Min Tahunan: {stn.yearlyMean !== null ? `${stn.yearlyMean.toFixed(3)} m` : 'Tiada (-)'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-1 pt-2 border-t border-emerald-200">
                  <button
                    onClick={() => handleApplyPastedData(true, true)}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Simpan &amp; Jana Graf Sekarang (Pantas)
                  </button>

                  <button
                    onClick={() => handleApplyPastedData(true, false)}
                    className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    Semak di Editor Manual Dahulu
                  </button>

                  <button
                    onClick={() => handleApplyPastedData(false, true)}
                    className="px-3.5 py-2 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    + Tambah ke Senarai Stesen
                  </button>
                </div>
              </div>
            ) : pasteText.trim() ? (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Format tidak dapat dikesan secara automatik.</div>
                  <div className="text-[11px] text-amber-800 mt-0.5">
                    Sila pastikan data mengandungi sekurang-kurangnya 12 nilai bulanan (cth: <code className="bg-amber-100 px-1 rounded font-mono">2.248, -, -, 2.184...</code>) atau format nama bulan (cth: <code className="bg-amber-100 px-1 rounded font-mono">JAN: 2.248</code>).
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {activeTab === 'manual' && (
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-stone-200">
            <div className="p-4 bg-stone-50/70 overflow-y-auto max-h-[58vh] flex flex-col gap-2">
              <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                <span className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                  Stesen ({localStations.length})
                </span>
                <button
                  onClick={handleAddStation}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah
                </button>
              </div>

              <div className="space-y-1">
                {localStations.map((stn, idx) => (
                  <div
                    key={stn.id || idx}
                    className={`group flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      selectedStationIndex === idx
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'hover:bg-stone-200 text-stone-700'
                    }`}
                    onClick={() => setSelectedStationIndex(idx)}
                  >
                    <span className="truncate pr-1">
                      {idx + 1}. {stn.name}
                    </span>

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveStation(idx, 'up');
                        }}
                        disabled={idx === 0}
                        className="p-1 hover:bg-black/20 rounded disabled:opacity-30 cursor-pointer"
                        title="Alih ke atas"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveStation(idx, 'down');
                        }}
                        disabled={idx === localStations.length - 1}
                        className="p-1 hover:bg-black/20 rounded disabled:opacity-30 cursor-pointer"
                        title="Alih ke bawah"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateStation(idx);
                        }}
                        className="p-1 hover:bg-black/20 rounded cursor-pointer"
                        title="Duplikasi Stesen"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {localStations.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteStation(idx);
                          }}
                          className="p-1 hover:bg-red-600 hover:text-white rounded cursor-pointer"
                          title="Padam Stesen"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-3 p-5 overflow-y-auto max-h-[58vh] flex flex-col gap-4">
              {currentStn ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-stone-50 rounded-xl border border-stone-200">
                    <div>
                      <label className="block text-xs font-bold text-stone-600 mb-1">
                        NAMA STESEN (HURUF BESAR)
                      </label>
                      <input
                        type="text"
                        value={currentStn.name}
                        onChange={(e) => handleStationNameChange(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-extrabold text-stone-900 uppercase focus:ring-1 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-600 mb-1">
                        PURATA TAHUNAN (m)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={currentStn.yearlyMean !== null ? currentStn.yearlyMean : '-'}
                          onChange={(e) => handleYearlyMeanChange(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-red-600 focus:ring-1 focus:ring-blue-600"
                        />
                        <button
                          onClick={handleRecalculateMean}
                          className="px-2.5 py-1.5 bg-stone-200 hover:bg-stone-300 rounded-lg text-xs font-semibold text-stone-700 shrink-0 cursor-pointer"
                          title="Kira automatik daripada purata bulan yang sah"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-stone-600">
                          SKALA PAKSI-Y (Min - Max - Step)
                        </label>
                        <button
                          onClick={handleAutoFitYScale}
                          className="text-[10px] text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
                        >
                          Auto-Skala
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          placeholder="Min"
                          value={currentStn.yMin ?? ''}
                          onChange={(e) => {
                            const updated = [...localStations];
                            updated[selectedStationIndex] = {
                              ...currentStn,
                              yMin: e.target.value === '' ? undefined : parseFloat(e.target.value),
                            };
                            setLocalStations(updated);
                          }}
                          className="px-2 py-1 bg-white border border-stone-300 rounded text-xs font-mono text-stone-800"
                        />
                        <input
                          type="number"
                          step="0.1"
                          placeholder="Max"
                          value={currentStn.yMax ?? ''}
                          onChange={(e) => {
                            const updated = [...localStations];
                            updated[selectedStationIndex] = {
                              ...currentStn,
                              yMax: e.target.value === '' ? undefined : parseFloat(e.target.value),
                            };
                            setLocalStations(updated);
                          }}
                          className="px-2 py-1 bg-white border border-stone-300 rounded text-xs font-mono text-stone-800"
                        />
                        <input
                          type="number"
                          step="0.1"
                          placeholder="Step (0.2)"
                          value={currentStn.yStep ?? 0.2}
                          onChange={(e) => {
                            const updated = [...localStations];
                            updated[selectedStationIndex] = {
                              ...currentStn,
                              yStep: e.target.value === '' ? 0.2 : parseFloat(e.target.value),
                            };
                            setLocalStations(updated);
                          }}
                          className="px-2 py-1 bg-white border border-stone-300 rounded text-xs font-mono text-stone-800"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-stone-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-100 text-stone-700 font-bold uppercase border-b border-stone-200">
                        <tr>
                          <th className="px-3 py-2 w-14">Bulan</th>
                          <th className="px-3 py-2 w-28">Nilai MSL (m)</th>
                          <th className="px-3 py-2 w-24">Hari Hilang</th>
                          <th className="px-3 py-2">Status Piawaian JUPEM</th>
                          <th className="px-3 py-2 text-center w-24">Marker</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 bg-white">
                        {currentStn.months.map((m, idx) => (
                          <tr
                            key={m.monthCode}
                            className={`hover:bg-stone-50 ${m.isUnobtainable ? 'bg-stone-50/70 text-stone-400' : ''}`}
                          >
                            <td className="px-3 py-2 font-bold font-mono text-stone-800">
                              {m.monthCode}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                step="0.001"
                                disabled={m.isUnobtainable}
                                value={m.value ?? ''}
                                onChange={(e) =>
                                  handleUpdateMonth(
                                    idx,
                                    'value',
                                    e.target.value === '' ? null : parseFloat(e.target.value)
                                  )
                                }
                                placeholder="-"
                                className="w-24 px-2 py-1 bg-white border border-stone-300 rounded font-mono text-xs font-bold text-stone-800 disabled:bg-stone-100 disabled:text-stone-400"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min="0"
                                max="31"
                                value={m.missingDays}
                                onChange={(e) => {
                                  const days = parseInt(e.target.value, 10) || 0;
                                  handleUpdateMonth(idx, 'missingDays', days);
                                  if (days >= 10) {
                                    handleUpdateMonth(idx, 'isUnobtainable', true);
                                  } else if (days > 0 && days < 10) {
                                    handleUpdateMonth(idx, 'isMissingLessThan10', true);
                                  } else {
                                    handleUpdateMonth(idx, 'isMissingLessThan10', false);
                                    handleUpdateMonth(idx, 'isUnobtainable', false);
                                  }
                                }}
                                className="w-16 px-2 py-1 bg-white border border-stone-300 rounded font-mono text-xs text-stone-800"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-3">
                                <label className="flex items-center gap-1.5 cursor-pointer text-stone-700">
                                  <input
                                    type="checkbox"
                                    checked={m.isMissingLessThan10}
                                    disabled={m.isUnobtainable}
                                    onChange={(e) =>
                                      handleUpdateMonth(idx, 'isMissingLessThan10', e.target.checked)
                                    }
                                    className="rounded text-blue-600"
                                  />
                                  <span className="text-[11px]">Hilang &lt; 10 Hari (◯)</span>
                                </label>

                                <label className="flex items-center gap-1.5 cursor-pointer text-red-700 font-semibold">
                                  <input
                                    type="checkbox"
                                    checked={m.isUnobtainable}
                                    onChange={(e) =>
                                      handleUpdateMonth(idx, 'isUnobtainable', e.target.checked)
                                    }
                                    className="rounded text-red-600"
                                  />
                                  <span className="text-[11px]">Tiada Data / Terputus (-)</span>
                                </label>
                              </div>
                            </td>
                            <td className="px-3 py-2 text-center">
                              {m.isUnobtainable ? (
                                <span className="font-mono font-bold text-stone-400">—</span>
                              ) : m.isMissingLessThan10 ? (
                                <span
                                  className="inline-block w-4 h-4 rounded-full border-2 border-black bg-white"
                                  title="Marker Bulatan Putih (< 10 hari hilang)"
                                />
                              ) : (
                                <span
                                  className="inline-block w-3.5 h-3.5 rounded-full bg-black"
                                  title="Marker Hitam Solid (Cerapan lengkap)"
                                />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        {activeTab === 'import' && (
          <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6 bg-stone-50/50">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-white rounded-2xl border-2 border-dashed border-stone-300 flex flex-col items-center justify-center text-center gap-3 hover:border-blue-500 transition-colors">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-stone-800">Muat Naik Fail CSV, Excel, atau .OBS JUPEM</h4>
                  <p className="text-xs text-stone-500 mt-1">
                    Sokongan format .csv, .xlsx, .xls, .obs, .sh, atau .txt mengikut piawaian JUPEM.
                  </p>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv,.xlsx,.xls,.txt,.obs,.OBS,.sh,.SH"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Pilih Fail dari Komputer
                </button>
              </div>

              <div className="p-6 bg-white rounded-2xl border border-stone-200 flex flex-col items-center justify-center text-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Download className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-stone-800">Muat Turun Dataset Semasa (CSV)</h4>
                  <p className="text-xs text-stone-500 mt-1">
                    Simpan semua {localStations.length} stesen dalam format rasmi JUPEM dengan header dan notasi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  Eksport ke CSV JUPEM
                </button>
              </div>
            </div>

            <div className="p-4 bg-stone-100 rounded-xl flex flex-col gap-2">
              <span className="text-xs font-bold text-stone-700">Dataset Contoh / Piawaian:</span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setLocalStations(DEFAULT_2017_STATIONS);
                    setSelectedStationIndex(0);
                    setLocalYear(2017);
                    onYearChange(2017);
                    setImportStatus({ text: 'Dimuatkan 18 stesen dataset rasmi 2017.', type: 'info' });
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-stone-200 border border-stone-300 rounded-lg text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
                >
                  Dataset Rasmi 2017 (18 Stesen Penuh)
                </button>
                <button
                  onClick={() => {
                    setLocalStations([SAMPLE_LUMUT_2023]);
                    setSelectedStationIndex(0);
                    setLocalYear(2023);
                    onYearChange(2023);
                    setImportStatus({ text: 'Dimuatkan stesen Lumut 2023.', type: 'info' });
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-stone-200 border border-stone-300 rounded-lg text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
                >
                  Stesen Lumut 2023
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="px-6 py-4 bg-stone-100 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-stone-500">
            Jumlah Stesen: <strong className="text-stone-800">{localStations.length}</strong> | Tahun: <strong className="text-stone-800">{localYear}</strong>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-stone-300 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              onClick={handleSaveAndApply}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Terapkan &amp; Jana Semula Graf
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
