import { StationMslData, JupemReportConfig, MONTH_CODES } from '../data/defaultJupemMslData';

export function generatePythonMatplotlibScript(
  stations: StationMslData[],
  config: JupemReportConfig
): string {
  const stationsJson = JSON.stringify(
    stations.map((s) => ({
      name: s.name,
      yearly_mean: s.yearlyMean,
      y_min: s.yMin ?? null,
      y_max: s.yMax ?? null,
      y_step: s.yStep ?? 0.2,
      values: s.months.map((m) => (m.isUnobtainable ? null : m.value)),
      partial_flags: s.months.map((m) => m.isMissingLessThan10),
    })),
    null,
    2
  )
    .replace(/null/g, 'None')
    .replace(/true/g, 'True')
    .replace(/false/g, 'False');

  return `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
JANA CARTA RASMI PERUBAHAN-PERUBAHAN ARAS LAUT MIN BULANAN (JUPEM / PHN)
Tahun Laporan: ${config.year}
Jumlah Stesen: ${stations.length}
"""

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages

YEAR = ${config.year}
START_PAGE = ${config.startPageNumber}
STATIONS_PER_PAGE = ${config.stationsPerPage || 5}
MONTHS = ${JSON.stringify(MONTH_CODES)}

STATIONS_DATA = ${stationsJson}

def generate_jupem_pdf(output_filename="JUPEM_MSL_${config.year}.pdf"):
    total_pages = max(1, (len(STATIONS_DATA) + STATIONS_PER_PAGE - 1) // STATIONS_PER_PAGE)
    x = np.arange(12)

    with PdfPages(output_filename) as pdf:
        for page_idx in range(total_pages):
            fig = plt.figure(figsize=(8.27, 11.69), dpi=300)  # Saiz A4
            fig.suptitle(
                "${config.titleMalay}\\n${config.titleEnglish}\\nYEAR : " + str(YEAR),
                fontsize=11,
                fontweight="bold",
                y=0.95
            )

            start = page_idx * STATIONS_PER_PAGE
            page_stations = STATIONS_DATA[start : start + STATIONS_PER_PAGE]

            for s_idx, stn in enumerate(page_stations):
                ax = fig.add_axes([0.22, 0.76 - s_idx * 0.145, 0.66, 0.105])
                vals = [np.nan if v is None else float(v) for v in stn["values"]]
                partials = stn["partial_flags"]

                # Plot garis hitam utama
                ax.plot(x, vals, color="black", linewidth=1.1, zorder=2)

                # Plot marker lengkap (hitam penuh) & separa <10 hari hilang (bulatan putih)
                for m_i in range(12):
                    if not np.isnan(vals[m_i]):
                        if partials[m_i]:
                            ax.plot(
                                x[m_i], vals[m_i],
                                marker="o", markersize=6,
                                markerfacecolor="white", markeredgecolor="black",
                                markeredgewidth=1.2, zorder=4
                            )
                        else:
                            ax.plot(
                                x[m_i], vals[m_i],
                                marker="o", markersize=4.5,
                                markerfacecolor="black", markeredgecolor="black",
                                zorder=3
                            )

                # Garis Purata Tahunan (Merah Putus-Putus)
                if stn["yearly_mean"] is not None:
                    ax.axhline(
                        stn["yearly_mean"],
                        color="#d62728", linestyle="--", linewidth=1.1, zorder=1
                    )

                ax.set_title(stn["name"], loc="left", fontsize=10, fontweight="bold", x=0.05, y=0.82)
                ax.set_xticks(x)
                ax.set_xticklabels(MONTHS, fontsize=8)
                if stn["y_min"] is not None and stn["y_max"] is not None:
                    ax.set_ylim(stn["y_min"], stn["y_max"])
                ax.spines["top"].set_visible(False)
                ax.spines["right"].set_visible(False)
                ax.set_ylabel("m", loc="top", rotation=0, labelpad=-15, fontsize=8)

            # Nombor halaman
            fig.text(0.5, 0.03, str(START_PAGE + page_idx), ha="center", fontsize=9)
            pdf.savefig(fig)
            plt.close(fig)

    print(f"Selesai! Fail PDF disimpan sebagai: {output_filename}")

if __name__ == "__main__":
    generate_jupem_pdf()
`;
}
