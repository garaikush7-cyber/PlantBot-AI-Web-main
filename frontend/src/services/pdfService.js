import { jsPDF } from 'jspdf';

const loadImageAsDataUrl = (url) =>
  new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.9),
          natW: canvas.width,
          natH: canvas.height,
        });
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

const toArray = (value) => {
  if (value == null) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') return [value];
  return [value];
};

const formatScanDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`;
};

export const generateDiagnosticPDF = async (result, options = {}) => {
  if (!result) return;

  const {
    imageUrl = null,
    scanDate = result.created_at || null,
    scanId = result.id != null ? result.id : null,
  } = options;

  const ai = result.ai_analysis || {};
  const symptoms = toArray(ai.symptoms);
  const causes = toArray(ai.causes);
  const treatment = toArray(ai.treatment);
  const prevention = toArray(ai.prevention);
  const careTips = toArray(ai.care_tips);

  let image = null;
  if (imageUrl) image = await loadImageAsDataUrl(imageUrl);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = 20;

  const primaryGreen = '#059669';
  const darkSlate = '#0f172a';
  const lightBg = '#f8fafc';
  const textGray = '#475569';

  doc.setFillColor(primaryGreen);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor('#ffffff');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('PlantBot AI', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Agricultural Plant Disease Diagnostic Report', margin, 21);

  const formattedScanDate = formatScanDate(scanDate)
    || `${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`;
  doc.text(`Scan Date: ${formattedScanDate}`, pageWidth - margin - 56, 21);
  if (scanId != null) {
    doc.setFontSize(8);
    doc.text(`Scan ID: ${scanId}`, pageWidth - margin - 56, 25);
    doc.setFontSize(10);
  }

  y = 38;

  if (image) {
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
    const maxImgW = 90;
    const maxImgH = 95;
    let w = maxImgW;
    let h = w * (image.natH / image.natW);
    if (h > maxImgH) {
      h = maxImgH;
      w = h * (image.natW / image.natH);
    }
    const x = (pageWidth - w) / 2;
    doc.addImage(image.dataUrl, 'JPEG', x, y, w, h);
    y += h + 4;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor('#94a3b8');
    doc.text('Original scanned leaf image', pageWidth / 2, y, { align: 'center' });
    doc.setTextColor(textGray);
    y += 8;
  }

  if (y > 250) {
    doc.addPage();
    y = 20;
  }

  doc.setFillColor(lightBg);
  doc.setDrawColor('#cbd5e1');
  doc.roundedRect(margin, y, pageWidth - (margin * 2), 40, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(darkSlate);
  doc.text('TensorFlow Computer Vision Classification Summary', margin + 5, y + 8);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textGray);
  doc.text('Plant Species:', margin + 5, y + 18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(darkSlate);
  doc.text(`${result.plant}`, margin + 35, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textGray);
  doc.text('Diagnosis:', margin + 5, y + 26);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(primaryGreen);
  doc.text(`${result.disease}`, margin + 35, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textGray);
  doc.text('Health Status:', margin + 110, y + 18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(result.status === 'Healthy' ? '#10b981' : '#e11d48');
  doc.text(`${result.status}`, margin + 140, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(textGray);
  doc.text('AI Confidence:', margin + 110, y + 26);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(darkSlate);
  doc.text(`${result.confidence}%`, margin + 140, y + 26);

  y += 50;

  if (Object.keys(ai).length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(darkSlate);
    doc.text('Gemma 3 AI Agronomic Analysis', margin, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(textGray);

    const descLines = doc.splitTextToSize(ai.description || '', pageWidth - (margin * 2));
    doc.text(descLines, margin, y);
    y += (descLines.length * 4.5) + 6;

    const renderSection = (title, items) => {
      const list = toArray(items);
      if (list.length === 0) return;

      if (y > 260) {
        doc.addPage();
        y = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(darkSlate);
      doc.text(title, margin, y);
      y += 5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(textGray);

      list.forEach((item) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        const lines = doc.splitTextToSize(`• ${item}`, pageWidth - (margin * 2) - 5);
        doc.text(lines, margin + 3, y);
        y += (lines.length * 4) + 1.5;
      });

      y += 4;
    };

    renderSection('Key Symptoms', symptoms);
    renderSection('Primary Causes', causes);
    renderSection('Recommended Treatments (Organic & Chemical)', treatment);
    renderSection('Prevention Best Practices', prevention);
    renderSection('Plant Care Tips', careTips);
  }

  if (y > 265) {
    doc.addPage();
    y = 20;
  } else {
    y = Math.max(y + 10, 260);
  }

  doc.setDrawColor('#e2e8f0');
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor('#94a3b8');
  doc.text(
    'Disclaimer: PlantBot AI combines computer vision with local LLM reasoning. For severe outbreaks, consult a local agricultural extension officer.',
    margin,
    y
  );

  const fileName = scanId != null
    ? `${result.plant}_${result.disease.replace(/\s+/g, '_')}_Scan_${scanId}.pdf`
    : `${result.plant}_${result.disease.replace(/\s+/g, '_')}_Report.pdf`;
  doc.save(fileName);
};

export const fetchImageAsDataUrl = async (url) => {
  if (!url) return null;
  const image = await loadImageAsDataUrl(url);
  return image ? image.dataUrl : null;
};