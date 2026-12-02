/**
 * MY PASANG SURUT JUPEM — Syahmi Tides Data Pro
 * Halaman Utama + modul:
 *  - T CURVE — penjana graf bulanan, fasa bulan, laporan tahunan, ringkasan MSL
 *  - M TABLE — Jadual Ketinggian Sejam & Aras Laut Min Harian/Bulanan
 *  - Analisis / Pembukuan Aras Laut (Tertinggi, Terendah, Min Bulanan/Tahunan, Graf Variasi)
 *  - Perbandingan Cerapan & Ramalan (kawalan mutu, pembetulan graf, penerbitan JUPEM)
 *  - Editor Infografik Aras Pasang Surut (rajah A4 dengan tajuk boleh diseret)
 *  - Pembukuan Analisis Harmonik (fail .rpt Totis → halaman buku pemalar harmonik)
 *
 * Setiap halaman ada alamat sendiri (#home, #tcurve, #rekod, #analisis, #perbandingan,
 * #infografik, #harmonik) supaya butang Back/Forward pelayar dan pautan terus (cth. dari Blogger) berfungsi.
 * Setiap modul kekal dipasang (mounted) supaya data & tetapan tidak hilang apabila bertukar halaman.
 *
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Activity, ArrowRight, BookMarked, BookOpen, BarChart3, CalendarClock, Database, GitCompareArrows, Home,
  Image as ImageIcon, LineChart,
} from 'lucide-react';
import TcurveApp from './modules/tcurve/App.tsx';
import RekodApp from './modules/rekod/App.tsx';
import AnalisisApp from './modules/analisis/App.tsx';
import PerbandinganApp from './modules/perbandingan/App.tsx';
import InfografikApp from './modules/infografik/App.tsx';
import logoUrl from './assets/logo.png';

type ModuleKey = 'tcurve' | 'rekod' | 'analisis' | 'perbandingan' | 'infografik' | 'harmonik';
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
    key: 'perbandingan',
    label: 'Cerapan vs Ramalan',
    subtitle: 'Kawalan mutu, pengesanan anomali, pembetulan graf & penerbitan JUPEM',
    features: ['Kawalan mutu (QC)', 'Pengesanan anomali', 'Penukar format', 'Penerbitan buku JUPEM'],
    icon: GitCompareArrows,
    accent: 'from-amber-500 to-orange-700',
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
];

/** Kumpulan di halaman Home dan bar navigasi */
interface GroupDef {
  key: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  modules: ModuleKey[];
}

const GROUPS: GroupDef[] = [
  {
    key: 'pemprosesan',
    title: 'Pemprosesan Data',
    description: 'Semakan dan pemprosesan data cerapan berbanding ramalan.',
    icon: Database,
    modules: ['perbandingan'],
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
    modules: [],
  },
];

const moduleByKey = (k: ModuleKey) => MODULES.find((m) => m.key === k)!;

const PAGES: PageKey[] = ['home', ...MODULES.map((m) => m.key)];
const isPage = (k: string): k is PageKey => (PAGES as string[]).includes(k);
const pageFromHash = (): PageKey => {
  const k = window.location.hash.replace('#', '');
  return isPage(k) ? k : 'home';
};

function HomePage() {
  return (
    <div className="flex-1 bg-gradient-to-b from-slate-100 to-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center mb-10">
          <img src={logoUrl} alt="Logo MY Pasang Surut JUPEM" className="w-28 h-28 mx-auto mb-4 drop-shadow-md" />
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">MY PASANG SURUT JUPEM</h1>
          <div className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-[0.2em] mt-1">Syahmi Tides Data Pro</div>
          <p className="text-slate-600 mt-2 text-sm sm:text-base max-w-2xl mx-auto">
            Alat pemprosesan dan penerbitan data pasang surut format SHD (JUPEM). Pilih modul untuk bermula.
          </p>
        </div>

        <div className="space-y-12">
          {GROUPS.map((g, gi) => {
            const GIcon = g.icon;
            return (
              <section key={g.key} aria-labelledby={`grp-${g.key}`}>
                <div className="flex items-start gap-3 mb-5 pb-3 border-b border-slate-200">
                  <div className="w-11 h-11 rounded-xl bg-blue-950 text-cyan-300 flex items-center justify-center shrink-0 shadow-sm">
                    <GIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 id={`grp-${g.key}`} className="text-lg sm:text-xl font-bold text-slate-900 uppercase tracking-wide">
                      {gi + 1}. {g.title}
                    </h2>
                    <p className="text-sm text-slate-500">{g.description}</p>
                  </div>
                </div>
                {g.modules.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white/60 p-8 text-center">
                    <CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-500">Belum ada aplikasi</p>
                    <p className="text-xs text-slate-400 mt-1">Aplikasi Buku Ramalan akan ditambah di sini.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {g.modules.map(moduleByKey).map((m) => {
            const Icon = m.icon;
                return (
                  <a
                    key={m.key}
                    href={`#${m.key}`}
                    className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all overflow-hidden flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <div className={`h-1.5 bg-gradient-to-r ${m.accent}`} />
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${m.accent} text-white flex items-center justify-center shadow-sm`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{m.label}</h3>
                      </div>
                      <p className="text-sm text-slate-600 mb-4">{m.subtitle}</p>
                      <ul className="text-xs text-slate-500 space-y-1 mb-5 flex-1">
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
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <p className="text-center text-xs text-slate-400 mt-10">
          Data yang dimuatkan dalam setiap modul kekal semasa anda bertukar halaman.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<PageKey>(pageFromHash);
  // Modul Harmonik (halaman HTML berasingan) hanya dimuatkan apabila mula-mula dibuka
  const [harmonikLoaded, setHarmonikLoaded] = useState(false);
  useEffect(() => {
    if (page === 'harmonik') setHarmonikLoaded(true);
  }, [page]);

  // Ikut #alamat (klik tab, pautan dari Blogger, butang Back/Forward)
  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash());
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

          <div className="flex flex-wrap gap-1">
            <a href="#home" aria-current={page === 'home' ? 'page' : undefined} className={navBtn(page === 'home')}>
              <Home className={`w-4 h-4 ${page === 'home' ? 'text-blue-700' : 'text-slate-400'}`} />
              <span>Home</span>
            </a>
            {GROUPS.filter((g) => g.modules.length > 0).map((g) => (
              <React.Fragment key={g.key}>
                <span className="w-px bg-white/15 mx-1 my-1" aria-hidden="true" />
                <span className="self-center text-[9px] font-bold uppercase tracking-wider text-cyan-300/80 px-1 whitespace-nowrap">
                  {g.title}
                </span>
                {g.modules.map(moduleByKey).map((m) => {
              const Icon = m.icon;
                  const active = m.key === page;
                  return (
                    <a
                      key={m.key}
                      href={`#${m.key}`}
                      aria-current={active ? 'page' : undefined}
                      title={m.subtitle}
                      className={navBtn(active)}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                      <span>{m.label}</span>
                    </a>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </nav>

      {page === 'home' && <HomePage />}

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
      <div className="module-perbandingan flex-1 flex flex-col" hidden={page !== 'perbandingan'}>
        <PerbandinganApp isActive={page === 'perbandingan'} />
      </div>
      <div className="module-infografik flex-1 flex flex-col" hidden={page !== 'infografik'}>
        <InfografikApp />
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

