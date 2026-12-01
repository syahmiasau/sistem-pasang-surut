import React, { useState, useEffect } from 'react';
import { X, Settings, Check } from 'lucide-react';
import { BookSettings } from '../types/tide.ts';
import { JUPEM_STATION_NAMES } from '../utils/shdParser.ts';

interface StationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: BookSettings;
  onSaveSettings: (newSettings: BookSettings) => void;
}

export const StationSettingsModal: React.FC<StationSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<BookSettings>({ ...settings });

  useEffect(() => {
    if (isOpen) {
      setFormData({ ...settings });
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleStationIdChange = (id: string) => {
    const defaultName = JUPEM_STATION_NAMES[id] || formData.stationName;
    setFormData({
      ...formData,
      stationId: id,
      stationName: defaultName,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm no-print">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-2">
            <Settings className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-800">
              Tetapan Stesen & Format Buku
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4">
          {/* Station ID selection or manual */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Nombor Tolok Pasang Surut (Tide Gauge No)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={formData.stationId}
                onChange={(e) => handleStationIdChange(e.target.value)}
                placeholder="cth: 74061"
                className="w-1/3 text-xs font-mono p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={formData.stationId in JUPEM_STATION_NAMES ? formData.stationId : ''}
                onChange={(e) => {
                  if (e.target.value) handleStationIdChange(e.target.value);
                }}
                aria-label="Senarai Stesen JUPEM"
                className="w-2/3 text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-700"
              >
                <option value="">-- Pilih Stesen JUPEM Rasmi --</option>
                {Object.entries(JUPEM_STATION_NAMES).map(([id, name]) => (
                  <option key={id} value={id}>
                    {id} - {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Station Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Nama Lokasi / Tempat (Place)
            </label>
            <input
              type="text"
              value={formData.stationName}
              onChange={(e) => setFormData({ ...formData, stationName: e.target.value })}
              placeholder="PULAU LANGKAWI"
              className="w-full text-xs uppercase font-medium p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Year and Unit */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Tahun (Year)
              </label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Unit Pengukuran
              </label>
              <input
                type="text"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Pagination Offsets */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                No. Halaman Jadual Tahunan
              </label>
              <input
                type="number"
                value={formData.pageOffsetDailySummary}
                onChange={(e) => setFormData({ ...formData, pageOffsetDailySummary: Number(e.target.value) })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                No. Halaman Mula Jam (Jan)
              </label>
              <input
                type="number"
                value={formData.pageOffsetHourly}
                onChange={(e) => setFormData({ ...formData, pageOffsetHourly: Number(e.target.value) })}
                className="w-full text-xs font-mono p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Agency */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Agensi Penerbitan
            </label>
            <input
              type="text"
              value={formData.agencyName}
              onChange={(e) => setFormData({ ...formData, agencyName: e.target.value })}
              className="w-full text-xs font-medium p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 shadow transition flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              Simpan Tetapan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
