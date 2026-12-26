/**
 * MY PASANG SURUT JUPEM — Syahmi Tides Data Pro
 * Halaman Utama + modul:
 *  - T CURVE — penjana graf bulanan, fasa bulan, laporan tahunan, ringkasan MSL
 *  - M TABLE — Jadual Ketinggian Sejam & Aras Laut Min Harian/Bulanan
 *  - Analisis / Pembukuan Aras Laut (Tertinggi, Terendah, Min Bulanan/Tahunan, Graf Variasi)
 *  - RLS → SH (data mentah RLS setiap minit → fail SH format SHD, semak spike & data sejam)
 *  - Perbandingan Cerapan & Ramalan (kawalan mutu, pembetulan graf, penerbitan JUPEM)
 *  - Pasut (tapis cerapan, analisis harmonik, ramalan & laporan daripada data tolok)
 *  - Editor Infografik Aras Pasang Surut (rajah A4 dengan tajuk boleh diseret)
 *  - Pembukuan Analisis Harmonik (fail .rpt Totis → halaman buku pemalar harmonik)
 *  - Ramalan STAP (jadual ramalan HLW → fail mypsgsurut, HLW portal & perbani)
 *
 * Setiap halaman ada alamat sendiri (#home, #tcurve, #rekod, #analisis, #rlssh, #perbandingan,
 * #pasut, #infografik, #harmonik, #ramalan) supaya butang Back/Forward pelayar dan pautan terus (cth. dari Blogger) berfungsi.
 * Setiap modul kekal dipasang (mounted) supaya data & tetapan tidak hilang apabila bertukar halaman.
 *
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Activity, ArrowRight, FileDown, BookMarked, BookOpen, BarChart3, CalendarClock, Database, GitCompareArrows, Home,
  ChevronDown, ChevronRight, Image as ImageIcon, LineChart, Waves, ChartSpline, X,
} from 'lucide-react';
import TcurveApp from './modules/tcurve/App.tsx';
import RekodApp from './modules/rekod/App.tsx';
import AnalisisApp from './modules/analisis/App.tsx';
import PerbandinganApp from './modules/perbandingan/App.tsx';
import RlsShApp from './modules/rlssh/App.tsx';
import InfografikApp from './modules/infografik/App.tsx';
import RamalanApp from './modules/ramalan/App.tsx';
import logoUrl from './assets/logo.png';

type ModuleKey = 'tcurve' | 'rekod' | 'analisis' | 'rlssh' | 'perbandingan' | 'pasut' | 'infografik' | 'harmonik' | 'ramalan';
type PageKey = 'home' | ModuleKey;

interface ModuleDef {
  key: ModuleKey;
  label: string;
  subtitle: string;
  features: string[];
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const MODULES: ModuleDef[] = [
  {
    key: 'tcurve',
    label: 'T CURVE',
    subtitle: 'Graf pasang surut bulanan, fasa bulan, laporan tahunan & ringkasan MSL',
    features: ['Laporan tahunan PDF (NHC)', 'Jadual aras laut min', 'Jadual data 24 jam', '22 stesen rasmi'],
    icon: LineChart,
    accent: 'from-sky-500 to-blue-700',
  },
  {
    key: 'rekod',
    label: 'M TABLE',
    subtitle: 'Jadual ketinggian sejam & aras laut min harian / bulanan',
    features: ['Table of Hourly Heights', 'Min harian & bulanan', 'Hidrograf', 'Pratonton buku & PDF'],
    icon: BookOpen,
    accent: 'from-emerald-500 to-teal-700',
  },
  {
    key: 'analisis',
    label: 'Analisis Aras Laut',
    subtitle: 'Pembukuan aras laut tertinggi, terendah, min & graf variasi',
    features: ['Tertinggi & terendah bulanan', 'Min bulanan & tahunan', 'Graf variasi', 'PDF A4 & CSV'],
    icon: BarChart3,
    accent: 'from-indigo-500 to-violet-700',
  },
  {
    key: 'rlssh',
    label: 'RLS → SH',
    subtitle: 'Tukar data mentah RLS (setiap minit) kepada fail SH format SHD sebelum diproses',
    features: ['Banyak fail RLS, satu SH setiap fail', 'Semak spike (beza ≤ 9 cm)', 'Bacaan sejam tepat HH:00', 'Sunting & betulkan data'],
    icon: FileDown,
    accent: 'from-lime-500 to-emerald-700',
  },
  {
    key: 'perbandingan',
    label: 'Cerapan vs Ramalan',
    subtitle: 'Kawalan mutu, pengesanan anomali, pembetulan graf & penerbitan JUPEM',
    features: ['Kawalan mutu (QC)', 'Pengesanan anomali', 'Penukar format', 'Penerbitan buku JUPEM'],
    icon: GitCompareArrows,
    accent: 'from-amber-500 to-orange-700',
  },
  {
    key: 'pasut',
    label: 'Pasut',
    subtitle: 'Tapis data tolok, analisis harmonik, ramalan & laporan pasang surut',
    features: ['Baca & tapis data tolok', 'MSL, LAT, HAT & ISLW', 'Sehingga 64 juzuk harmonik', 'Ramalan & laporan PDF'],
    icon: ChartSpline,
    accent: 'from-teal-500 to-cyan-800',
  },
  {
    key: 'infografik',
    label: 'Infografik Aras',
    subtitle: 'Editor rajah aras pasang surut A4 dengan tajuk boleh diseret',
    features: ['Nilai & nama aras', 'Aras tambahan', 'Seret tajuk', 'PDF A4 fon Calibri'],
    icon: ImageIcon,
    accent: 'from-rose-500 to-pink-700',
  },
  {
    key: 'harmonik',
    label: 'Analisis Harmonik',
    subtitle: 'Pembukuan pemalar harmonik daripada fail .rpt (Totis)',
    features: ['Muat naik banyak fail .rpt', 'Fasa κ dan g dikira', 'Halaman Aras Air / Datum', 'PDF buku & CSV'],
    icon: Activity,
    accent: 'from-cyan-500 to-sky-700',
  },
  {
    key: 'ramalan',
    label: 'Ramalan STAP',
    subtitle: 'Tukar jadual ramalan HLW (raw) kepada fail mypsgsurut, HLW portal (MSL) & perbani',
    features: ['Baca fail raw .xlsx', 'Jenis H/L automatik', 'Convert datum carta → MSL', 'CSV STAP & Excel'],
    icon: Waves,
    accent: 'from-blue-500 to-indigo-700',
  },
];

/** Kumpulan di halaman Home dan bar navigasi */
interface GroupDef {
  key: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  modules: ModuleKey[];
  /** Aplikasi yang dibuka terus (tanpa popup senarai) */
  direct?: ModuleKey;
}

const GROUPS: GroupDef[] = [
  {
    key: 'pemprosesan',
    title: 'Pemprosesan Data',
    description: 'Tukar data mentah RLS kepada SH, kemudian semak dan proses cerapan berbanding ramalan.',
    icon: Database,
    modules: ['rlssh', 'perbandingan'],
  },
  {
    key: 'buku-rekod',
    title: 'Buku Rekod',
    description: 'Penerbitan buku rekod pasang surut: graf, jadual, analisis, infografik dan pemalar harmonik.',
    icon: BookMarked,
    modules: ['tcurve', 'rekod', 'analisis', 'infografik', 'harmonik'],
  },
  {
    key: 'buku-ramalan',
    title: 'Buku Ramalan',
    description: 'Penerbitan buku ramalan pasang surut.',
    icon: CalendarClock,
    modules: ['ramalan'],
  },
  {
    key: 'pasut',
    title: 'Pasut',
    description: 'Tapis data tolok, analisis harmonik, ramalan dan laporan pasang surut dalam satu aplikasi.',
    icon: ChartSpline,
    modules: ['pasut'],
    direct: 'pasut',
  },
];

const moduleByKey = (k: ModuleKey) => MODULES.find((m) => m.key === k)!;

const PAGES: PageKey[] = ['home', ...MODULES.map((m) => m.key)];
const isPage = (k: string): k is PageKey => (PAGES as string[]).includes(k);
const pageFromHash = (): PageKey => {
  const k = window.location.hash.replace('#', '');
  return isPage(k) ? k : 'home';
};

const groupOfModule = (k: ModuleKey) => GROUPS.find((g) => g.modules.includes(k));

/** Kad aplikasi (dalam popup kumpulan) */
function ModuleCard({ m, onPick }: { m: ModuleDef; onPick: () => void }) {
  const Icon = m.icon;
  return (
    <a
      href={`#${m.key}`}
      onClick={onPick}
      className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all overflow-hidden flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <div className={`h-1.5 bg-gradient-to-r ${m.accent}`} />
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-3 mb-2">
          <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${m.accent} text-white flex items-center justify-center shadow-sm shrink-0`}>
            <Icon className="w-4 h-4" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{m.label}</h3>
        </div>
        <p className="text-xs text-slate-600 mb-3">{m.subtitle}</p>
        <ul className="text-[11px] text-slate-500 space-y-0.5 mb-3 flex-1">
          {m.features.map((f) => (
            <li key={f} className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 group-hover:gap-2.5 transition-all">
          Buka {m.label} <ArrowRight className="w-4 h-4" />
        </span>
      </div>
    </a>
  );
}

/** Popup senarai aplikasi bagi satu kumpulan */
function GroupPopup({ group, onClose }: { group: GroupDef; onClose: () => void }) {
  const GIcon = group.icon;
  const idx = GROUPS.indexOf(group) + 1;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto no-print print:hidden"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-popup-title"
        className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 text-white px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center shrink-0">
            <GIcon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="group-popup-title" className="text-lg font-bold uppercase tracking-wide">
              {idx}. {group.title}
            </h2>
            <p className="text-xs text-slate-300">{group.description}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">
          {group.modules.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-10 text-center">
              <CalendarClock className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-500">Belum ada aplikasi</p>
              <p className="text-xs text-slate-400 mt-1">Aplikasi {group.title} akan ditambah di sini.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {group.modules.map(moduleByKey).map((m) => (
                <ModuleCard key={m.key} m={m} onPick={onClose} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function HomePage({ onOpenGroup }: { onOpenGroup: (key: string) => void }) {
  return (
    <div className="flex-1 bg-gradient-to-b from-slate-100 to-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center mb-10">
          <img src={logoUrl} alt="Logo MY Pasang Surut JUPEM" className="w-28 h-28 mx-auto mb-4 drop-shadow-md" />
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">MY PASANG SURUT JUPEM</h1>
          <div className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-[0.2em] mt-1">Syahmi Tides Data Pro</div>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl mx-auto">
            Alat pemprosesan dan penerbitan data pasang surut format SHD (JUPEM). Pilih bahagian untuk bermula.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {GROUPS.map((g, gi) => {
            const GIcon = g.icon;
            const n = g.modules.length;
            return (
              <button
                key={g.key}
                onClick={() => onOpenGroup(g.key)}
                className="group text-left bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-blue-300 transition-all p-6 flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="w-14 h-14 rounded-2xl bg-blue-950 text-cyan-300 flex items-center justify-center shadow mb-4 group-hover:scale-105 transition-transform">
                  <GIcon className="w-7 h-7" />
                </div>
                <div className="text-xs font-bold text-slate-400 mb-1">{gi + 1}</div>
                <h2 className="text-xl font-bold text-slate-900 uppercase tracking-wide mb-2">{g.title}</h2>
                <p className="text-sm text-slate-500 flex-1">{g.description}</p>
                <div className="mt-5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {n > 0 ? `${n} aplikasi` : 'Akan datang'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 group-hover:gap-2.5 transition-all">
                    Buka <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-slate-400 mt-10">
          Data yang dimuatkan dalam setiap aplikasi kekal semasa anda bertukar halaman.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<PageKey>(pageFromHash);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  // Modul Harmonik & Pasut (halaman HTML berasingan) hanya dimuatkan apabila mula-mula dibuka
  const [harmonikLoaded, setHarmonikLoaded] = useState(false);
  const [pasutLoaded, setPasutLoaded] = useState(false);
  useEffect(() => {
    if (page === 'harmonik') setHarmonikLoaded(true);
    if (page === 'pasut') setPasutLoaded(true);
  }, [page]);

  // Ikut #alamat (klik aplikasi, pautan dari Blogger, butang Back/Forward)
  useEffect(() => {
    const onHashChange = () => {
      setPage(pageFromHash());
      setOpenGroup(null);
    };
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) window.history.replaceState(null, '', '#home');
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const m = MODULES.find((x) => x.key === page);
    document.title = m ? `${m.label} — MY PASANG SURUT JUPEM` : 'MY PASANG SURUT JUPEM — Syahmi Tides Data Pro';
    window.scrollTo({ top: 0 });
  }, [page]);

  const navBtn = (active: boolean) =>
    `flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors border ${
      active
        ? 'bg-white text-slate-900 border-white shadow'
        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
    }`;

  const currentModule = page === 'home' ? undefined : moduleByKey(page);
  const currentGroup = currentModule ? groupOfModule(currentModule.key) : undefined;
  const onGroup = (key: string) => {
    const g = GROUPS.find((x) => x.key === key);
    if (g?.direct) {
      setOpenGroup(null);
      window.location.hash = g.direct;
    } else {
      setOpenGroup(key);
    }
  };
  const popupGroup = GROUPS.find((g) => g.key === openGroup);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Bar navigasi (tidak dicetak) */}
      <nav
        aria-label="Navigasi utama"
        className="suite-switcher no-print print:hidden bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 text-white border-b border-slate-700"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
          <a href="#home" className="flex items-center gap-2 shrink-0" title="Halaman Utama">
            <img src={logoUrl} alt="Logo MY Pasang Surut JUPEM" className="w-10 h-10 shrink-0" />
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-wide">MY PASANG SURUT JUPEM</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Syahmi Tides Data Pro</div>
            </div>
          </a>

          <div className="flex flex-wrap items-center gap-1">
            <a href="#home" aria-current={page === 'home' ? 'page' : undefined} className={navBtn(page === 'home')}>
              <Home className={`w-4 h-4 ${page === 'home' ? 'text-blue-700' : 'text-slate-400'}`} />
              <span>Home</span>
            </a>
            <span className="w-px h-6 bg-white/15 mx-1" aria-hidden="true" />
            {GROUPS.map((g, gi) => {
              const GIcon = g.icon;
              const active = currentGroup?.key === g.key;
              return (
                <button
                  key={g.key}
                  onClick={() => onGroup(g.key)}
                  aria-haspopup={g.direct ? undefined : 'dialog'}
                  title={g.description}
                  className={navBtn(active)}
                >
                  <GIcon className={`w-4 h-4 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                  <span>{gi + 1}. {g.title}</span>
                  {!g.direct && <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
                </button>
              );
            })}
            {currentModule && currentGroup && !currentGroup.direct && (
              <span className="flex items-center gap-1.5 text-xs text-slate-300 ml-2 whitespace-nowrap">
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-slate-400">{currentGroup.title}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                <span className="font-semibold text-white">{currentModule.label}</span>
              </span>
            )}
          </div>
        </div>
      </nav>

      {popupGroup && <GroupPopup group={popupGroup} onClose={() => setOpenGroup(null)} />}

      {page === 'home' && <HomePage onOpenGroup={onGroup} />}

      {/* Modul — kekal dipasang, hanya halaman aktif dipaparkan */}
      <div className="module-tcurve flex-1 flex flex-col" hidden={page !== 'tcurve'}>
        <TcurveApp />
      </div>
      <div className="module-rekod flex-1 flex flex-col" hidden={page !== 'rekod'}>
        <RekodApp />
      </div>
      <div className="module-analisis flex-1 flex flex-col" hidden={page !== 'analisis'}>
        <AnalisisApp />
      </div>
      <div className="module-rlssh flex-1 flex flex-col" hidden={page !== 'rlssh'}>
        <RlsShApp />
      </div>
      <div className="module-perbandingan flex-1 flex flex-col" hidden={page !== 'perbandingan'}>
        <PerbandinganApp isActive={page === 'perbandingan'} />
      </div>
      <div className="module-pasut flex-1 flex flex-col" hidden={page !== 'pasut'}>
        {pasutLoaded && (
          <iframe
            src={`${import.meta.env.BASE_URL}pasut/index.html`}
            title="Pasut: pemprosesan data pasang surut"
            className="w-full flex-1 border-0 bg-white min-h-[calc(100vh-120px)]"
          />
        )}
      </div>
      <div className="module-infografik flex-1 flex flex-col" hidden={page !== 'infografik'}>
        <InfografikApp />
      </div>
      <div className="module-ramalan flex-1 flex flex-col" hidden={page !== 'ramalan'}>
        <RamalanApp />
      </div>
      <div className="module-harmonik flex-1 flex flex-col" hidden={page !== 'harmonik'}>
        {harmonikLoaded && (
          <iframe
            src={`${import.meta.env.BASE_URL}harmonik/index.html`}
            title="Pembukuan Analisis Harmonik"
            className="w-full flex-1 border-0 bg-white min-h-[calc(100vh-120px)]"
          />
        )}
      </div>
    </div>
  );
}

