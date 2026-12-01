import { jsPDF } from 'jspdf';

/**
 * Renders SVG element(s) to high-DPI canvas and exports an A4 PDF document.
 */
export async function exportJupemReportToPdf(
  svgElementIds: string[],
  filename: string = 'JUPEM_MSL_Report.pdf',
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;

  for (let i = 0; i < svgElementIds.length; i++) {
    if (onProgress) onProgress(i + 1, svgElementIds.length);
    const svgEl = document.getElementById(svgElementIds[i]) as unknown as SVGSVGElement | null;
    if (!svgEl) continue;

    const serializer = new XMLSerializer();
    let svgString = serializer.serializeToString(svgEl);
    if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
      svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = 3; // 300 DPI equivalent
        const canvas = document.createElement('canvas');
        canvas.width = 800 * scale;
        canvas.height = 1130 * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const imgData = canvas.toDataURL('image/png', 1.0);
          if (i > 0) pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, 0, pageWidthMm, pageHeightMm, undefined, 'FAST');
        }
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  pdf.save(filename);
}

/**
 * Downloads an SVG element by ID as a standalone .svg file.
 */
export function downloadSvgAsFile(svgElementId: string, filename: string = 'JUPEM_MSL_Page.svg') {
  const svgEl = document.getElementById(svgElementId);
  if (!svgEl) return;

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(svgEl);
  if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
    svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
