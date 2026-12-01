/**
 * Sistem Pasang Surut Bersepadu (JUPEM)
 * Gabungan modul:
 *  - Graf Pasang Surut (T-Curve) — penjana graf bulanan, fasa bulan, laporan tahunan, ringkasan MSL
 *  - Buku Rekod Pasang Surut (Jadual Ketinggian Sejam & Aras Laut Min Harian/Bulanan)
 *  - Analisis / Pembukuan Aras Laut (Tertinggi, Terendah, Min Bulanan/Tahunan, Graf Variasi)
 *  - Perbandingan Cerapan & Ramalan (kawalan mutu, pembetulan graf, penerbitan JUPEM)
 *  - Editor Infografik Aras Pasang Surut (rajah A4 dengan tajuk boleh diseret)
 *
 * Setiap modul kekal dipasang (mounted) supaya data & tetapan tidak hilang
 * apabila pengguna bertukar tab.
 *
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BookOpen, BarChart3, GitCompareArrows, Image as ImageIcon, LineChart, Waves } from 'lucide-react';
import TcurveApp from './modules/tcurve/App.tsx';
import RekodApp from './modules/rekod/App.tsx';
import AnalisisApp from './modules/analisis/App.tsx';
import PerbandinganApp from './modules/perbandingan/App.tsx';
import InfografikApp from './modules/infografik/App.tsx';

type ModuleKey = 'tcurve' | 'rekod' | 'analisis' | 'perbandingan' | 'infografik';

interface ModuleDef {
  key: ModuleKey;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MODULES: ModuleDef[] = [
  {
    key: 'tcurve',
    label: 'Graf Pasang Surut',
    subtitle: 'Graf bulanan, fasa bulan, laporan tahunan & ringkasan MSL',
    icon: LineChart,
  },
  {
    key: 'rekod',
    label: 'Buku Rekod Pasang Surut',
    subtitle: 'Jadual sejam & aras laut min harian/bulanan',
    icon: BookOpen,
  },
  {
    key: 'analisis',
    label: 'Analisis Aras Laut',
    subtitle: 'Tertinggi, terendah, min & graf variasi',
    icon: BarChart3,
  },
  {
    key: 'perbandingan',
    label: 'Cerapan vs Ramalan',
    subtitle: 'Kawalan mutu, pembetulan graf & penerbitan JUPEM',
    icon: GitCompareArrows,
  },
  {
    key: 'infografik',
    label: 'Infografik Aras',
    subtitle: 'Editor rajah aras pasang surut A4 (tajuk boleh diseret)',
    icon: ImageIcon,
  },
];

const STORAGE_KEY = 'sistem-pasang-surut:modul-aktif';

function readInitialModule(): ModuleKey {
  try {
    const fromHash = window.location.hash.replace('#', '') as ModuleKey;
    if (MODULES.some((m) => m.key === fromHash)) return fromHash;
    const saved = window.localStorage.getItem(STORAGE_KEY) as ModuleKey | null;
    if (saved && MODULES.some((m) => m.key === saved)) return saved;
  } catch {
    /* abaikan */
  }
  return 'tcurve';
}

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleKey>(readInitialModule);

  // Ikut perubahan #modul pada alamat (cth. pautan dari Blogger atau butang Back)
  useEffect(() => {
    const onHashChange = () => {
      const key = window.location.hash.replace('#', '') as ModuleKey;
      if (MODULES.some((m) => m.key === key)) setActiveModule(key);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, activeModule);
      if (window.location.hash !== `#${activeModule}`) {
        window.history.replaceState(null, '', `#${activeModule}`);
      }
    } catch {
      /* abaikan */
    }
    window.scrollTo({ top: 0 });
  }, [activeModule]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Bar pemilih modul (tidak dicetak) */}
      <div className="suite-switcher no-print print:hidden bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 text-white border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
              <Waves className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-wide">Sistem Pasang Surut Bersepadu</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">JUPEM • Format SHD</div>
            </div>
          </div>

          <div role="tablist" aria-label="Pilih modul" className="flex gap-1 overflow-x-auto">
            {MODULES.map((m) => {
              const Icon = m.icon;
              const isActive = m.key === activeModule;
              return (
                <button
                  key={m.key}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveModule(m.key)}
                  title={m.subtitle}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors border ${
                    isActive
                      ? 'bg-white text-slate-900 border-white shadow'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modul — kekal dipasang, hanya yang aktif dipaparkan */}
      <div className="module-tcurve flex-1 flex flex-col" hidden={activeModule !== 'tcurve'}>
        <TcurveApp />
      </div>
      <div className="module-rekod flex-1 flex flex-col" hidden={activeModule !== 'rekod'}>
        <RekodApp />
      </div>
      <div className="module-analisis flex-1 flex flex-col" hidden={activeModule !== 'analisis'}>
        <AnalisisApp />
      </div>
      <div className="module-perbandingan flex-1 flex flex-col" hidden={activeModule !== 'perbandingan'}>
        <PerbandinganApp isActive={activeModule === 'perbandingan'} />
      </div>
      <div className="module-infografik flex-1 flex flex-col" hidden={activeModule !== 'infografik'}>
        <InfografikApp />
      </div>
    </div>
  );
}
