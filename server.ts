import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables (.env files)
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON payloads
  app.use(express.json());

  // Shared server-side Gemini AI client initialization
  const apiKey = process.env.GEMINI_API_KEY;
  let ai: GoogleGenAI | null = null;

  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  // --- API Routes FIRST ---

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Server-side secure Gemini AI tide analysis endpoint
  app.post('/api/analyze-tides', async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const {
        station,
        month,
        monthName,
        anomaliesCount,
        spikes,
        flatlines,
        outOfBounds,
        deviations,
        dataSample,
        lang
      } = req.body;

      if (!ai) {
        res.status(200).json({
          success: true,
          report: lang === 'ms' 
            ? "⚠️ KUNCI API TIDAK DISEDIAKAN\n\nKunci API Gemini (GEMINI_API_KEY) tidak dikonfigurasikan di dalam panel Secrets. Sila tambahkan kunci API anda di bahagian Settings > Secrets untuk mengaktifkan laporan AI penuh.\n\nHeuristik tempatan telah mengenalpasti beberapa perkara untuk disemak:\n- Lonjakan Aras (Spike): " + spikes + "\n- Sensor Pegun (Flatline): " + flatlines + "\n- Luar Had (Limit): " + outOfBounds + "\n- Sisihan Ramalan Besar: " + deviations
            : "⚠️ GEMINI API KEY MISSING\n\nPlease configure your GEMINI_API_KEY in the Secrets panel under Settings > Secrets to activate complete AI analyses.\n\nLocal heuristics detected:\n- Spikes: " + spikes + "\n- Flatlines: " + flatlines + "\n- Out of Bounds: " + outOfBounds + "\n- Prediction Deviations: " + deviations
        });
        return;
      }

      // Build a rich, highly contextualized hydrographical validation prompt
      const systemPrompt = lang === 'ms'
        ? "Anda adalah Pakar Hidrografi Kanan di Jawatankuasa Kawalan Mutu Pasang Surut JUPEM (Jabatan Ukur dan Pemetaan Malaysia). Sila bertindak profesional, berikan analisis yang jitu, rasional, dan berwibawa."
        : "You are a Senior Hydrographer at the Tidal Quality Control Division of JUPEM (Department of Survey and Mapping Malaysia). Act professionally and provide highly precise, authoritative hydrographical validation.";

      const userPrompt = lang === 'ms'
        ? `Sila sediakan LAPORAN VALIDASI & KAWALAN MUTU (QC) PASANG SURUT bagi stesen berikut:
STESEN: ${station.name}, ${station.state} (Lat: ${station.latitude}, Long: ${station.longitude})
BULAN: ${monthName} (Bulan #${month})
MINIMUM SURUT (Chart Datum): ${station.mllw} cm
MAKSIMUM PASANG (MHHW): ${station.mhhw} cm
PURATA ARAS LAUT (MSL): ${station.msl} cm

RINGKASAN RALAT DIKESAN:
- Jumlah Anomali: ${anomaliesCount} ralat disyaki
- Lonjakan Aras (Spikes): ${spikes} kali (perubahan > 50cm dalam sejam)
- Sensor Pegun (Flatlines): ${flatlines} kali (aras sama berulang >= 4 jam)
- Luar Had Selamat (Out of Bounds): ${outOfBounds} kali (aras di luar zon selamat stesen)
- Sisihan Ramalan Besar: ${deviations} kali (sisihan melebihi 85cm berbanding ramalan pasang astronomi)

CONTOH SAMPEL STRUKTUR DATA (JUPEM VERTICAL FORMAT):
\`\`\`
${dataSample}
\`\`\`

TUGASAN ANDA:
1. Tulis sijil pengesahan ringkas dan rasmi dengan pengenalan berstruktur.
2. Analisis ralat lonjakan (Spike) dan ralat pegun (Flatline). Terangkan kemungkinan punca fizikal/teknikal ralat tersebut (contohnya: gangguan elektrik pada gauge, kerosakan mekanikal pelampung, tersumbatnya paip giub, atau ombak besar).
3. Ulas tentang sisihan ramalan astronomi (jika ada). Terangkan perbezaan antara ramalan astronomi (tarikan graviti bulan/matahari) dengan cerapan sebenar yang boleh dipengaruhi faktor cuaca (monsoon wind stress, tekanan atmosfera rendah, storm surge).
4. Berikan nasihat praktikal cara membetulkan ralat-ralat tersebut menggunakan peralatan QC kami (Interpolasi Garis Lurus bagi flatline, Smoothing bagi lonjakan spike, atau Offset bagi perubahan datum).
5. Sahkan sama ada data ini sedia untuk diterbitkan selepas proses pembetulan selesai.

Pastikan gaya penulisan anda sangat formal, kemas, berstruktur, menggunakan bullet points, dan mudah dibaca oleh juruukur hidrografi.`
        : `Please prepare an official TIDAL QUALITY CONTROL (QC) & VALIDATION REPORT for the following station:
STATION: ${station.name}, ${station.state} (Lat: ${station.latitude}, Long: ${station.longitude})
MONTH: ${monthName} (Month #${month})
CHART DATUM LIMIT (MLLW): ${station.mllw} cm
MAX HIGH WATER (MHHW): ${station.mhhw} cm
MEAN SEA LEVEL (MSL): ${station.msl} cm

DETECTED SUSPECT ANOMALIES:
- Total Suspect Alarms: ${anomaliesCount}
- Spikes: ${spikes} occurrences (sudden water level change > 50cm/hour)
- Flatlines: ${flatlines} occurrences (sensor readings stuck for >= 4 hours)
- Out of Safe Bounds: ${outOfBounds} occurrences (readings exceeding safe channel limits)
- Large Astronomical Deviations: ${deviations} occurrences (deviation exceeding 85cm from prediction wave)

SAMPLE DATA SUBSET (JUPEM FORMAT):
\`\`\`
${dataSample}
\`\`\`

YOUR INSTRUCTIONS:
1. Write a formal JUPEM Tidal Validation Certification with clear section headers.
2. Analyze the Spike and Flatline occurrences. Explain the mechanical or electrical root causes (e.g., power fluctuations on telemetric loggers, stuck float wells, siltation in stilling wells, wave pounding).
3. Explain the Astronomical Prediction Deviations. Describe the difference between purely gravitational predictions and real-world meteorological forces (monsoon surges, barometric pressure drops, coastal flooding).
4. Give actionable guidance on how the technician should fix these errors using our QC software toolkit (e.g., using linear range interpolation for flatlines, running smoothing windows over spike backlashes, applying datum offset shifts).
5. Certify whether the dataset is recommended for official JUPEM publication once these corrections are applied.

Make sure the output is formal, well-structured, scannable, and uses professional hydrographic terminology.`;

      // Call Gemini 3.5 Flash server-side
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.2
        }
      });

      const reportText = response.text || "Gagal menjana jawapan.";
      res.json({ success: true, report: reportText });

    } catch (error: any) {
      console.error("Gemini server endpoint failed:", error);
      res.status(500).json({ success: false, error: error.message || "Ralat dalaman pelayan." });
    }
  });


  // --- Vite & Client Asset Serving ---

  if (process.env.NODE_ENV !== "production") {
    // Mount Vite dev server in middleware mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve built static files from 'dist'
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Tide QC Server] Running on http://localhost:${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});
