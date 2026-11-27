import { jsPDF } from 'jspdf';
import {
  DISPOSITION_UNITS,
  type IncomingLetter,
} from '../types/correspondence';
import { formatIndonesianDate } from './numbering';

function drawLabeledCell(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  valueLines: string[],
  opts?: { boldValue?: boolean; fontSize?: number }
) {
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.35);
  doc.rect(x, y, w, h);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(label, x + 3, y + 5.2);

  doc.setFont('helvetica', opts?.boldValue === false ? 'normal' : 'bold');
  doc.setFontSize(opts?.fontSize ?? 10);
  doc.setTextColor(15, 23, 42);
  doc.text(valueLines, x + 3, y + 10.5);
}

export function exportDispositionToPdf(letter: IncomingLetter): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  const halfWidth = contentWidth / 2;
  let y = 16;

  // Kop / Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text('PEMERINTAH / KEMENTERIAN PERTANIAN', pageWidth / 2, y, {
    align: 'center',
  });

  y += 5.5;
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('UPT PELATIHAN PERTANIAN', pageWidth / 2, y, {
    align: 'center',
  });

  y += 5.5;
  doc.setFontSize(10.5);
  doc.text('LEMBAR DISPOSISI SURAT MASUK', pageWidth / 2, y, {
    align: 'center',
  });

  y += 3;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.3);
  doc.line(margin, y + 1.1, pageWidth - margin, y + 1.1);

  y += 6;

  // Row 1: Instansi Pengirim & Nomor Surat Masuk
  doc.setFontSize(10);
  const instansiLines = doc.splitTextToSize(
    letter.instansiPengirim || '-',
    halfWidth - 6
  ) as string[];
  const nomorMasukLines = doc.splitTextToSize(
    letter.nomorSuratMasuk || '-',
    halfWidth - 6
  ) as string[];
  const row1Height = Math.max(
    16,
    12 + Math.max(instansiLines.length, nomorMasukLines.length) * 4.5
  );

  drawLabeledCell(
    doc,
    margin,
    y,
    halfWidth,
    row1Height,
    'Instansi Pengirim',
    instansiLines
  );
  drawLabeledCell(
    doc,
    margin + halfWidth,
    y,
    halfWidth,
    row1Height,
    'Nomor Surat Masuk',
    nomorMasukLines
  );
  y += row1Height;

  // Row 2: Nomor Agenda & Sifat Surat
  const row2Height = 16;
  drawLabeledCell(
    doc,
    margin,
    y,
    halfWidth,
    row2Height,
    'Nomor Agenda Surat Masuk',
    [letter.nomorAgenda || '-']
  );
  drawLabeledCell(
    doc,
    margin + halfWidth,
    y,
    halfWidth,
    row2Height,
    'Sifat Surat',
    [letter.sifatSurat || '-']
  );
  y += row2Height;

  // Row 3: Tanggal Surat & Tanggal Surat Diterima
  const row3Height = 16;
  drawLabeledCell(
    doc,
    margin,
    y,
    halfWidth,
    row3Height,
    'Tanggal Surat',
    [formatIndonesianDate(letter.tanggalSurat)]
  );
  drawLabeledCell(
    doc,
    margin + halfWidth,
    y,
    halfWidth,
    row3Height,
    'Tanggal Surat Diterima',
    [formatIndonesianDate(letter.tanggalDiterima)]
  );
  y += row3Height;

  // Row 4: Judul / Perihal Surat (+ Ringkasan)
  const subjectText = letter.ringkasan
    ? `${letter.judulSurat}\n\nRingkasan: ${letter.ringkasan}`
    : letter.judulSurat;
  const subjectLines = doc.splitTextToSize(
    subjectText || '-',
    contentWidth - 6
  ) as string[];
  const row4Height = Math.max(18, 12 + subjectLines.length * 4.5);

  drawLabeledCell(
    doc,
    margin,
    y,
    contentWidth,
    row4Height,
    'Judul / Perihal Surat',
    subjectLines
  );
  y += row4Height;

  // Row 5: Penerima Disposisi (Left) & Isi Disposisi (Right)
  const instructionLines = doc.splitTextToSize(
    letter.isiDisposisi || '-',
    halfWidth - 6
  ) as string[];
  const followupLines = doc.splitTextToSize(
    `Catatan Tindak Lanjut: ${letter.catatanTindakLanjut || '-'}`,
    halfWidth - 6
  ) as string[];

  const leftMinHeight = 14 + DISPOSITION_UNITS.length * 8.5 + 4;
  const rightMinHeight =
    14 + instructionLines.length * 4.5 + 10 + followupLines.length * 4.2 + 4;
  const row5Height = Math.max(leftMinHeight, rightMinHeight, 56);

  // Draw outer cells for Row 5
  doc.setDrawColor(51, 65, 85);
  doc.setLineWidth(0.35);
  doc.rect(margin, y, halfWidth, row5Height);
  doc.rect(margin + halfWidth, y, halfWidth, row5Height);

  // Left column: Checkboxes for Penerima Disposisi
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Diteruskan / Penerima Disposisi:', margin + 3, y + 6.5);

  let unitY = y + 13;
  for (const unit of DISPOSITION_UNITS) {
    const checked = letter.penerimaDisposisi.includes(unit);
    // Draw checkbox square
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.35);
    doc.rect(margin + 3.5, unitY - 3.3, 3.8, 3.8);
    if (checked) {
      doc.setLineWidth(0.5);
      doc.line(margin + 4.2, unitY - 1.4, margin + 5.1, unitY - 0.3);
      doc.line(margin + 5.1, unitY - 0.3, margin + 6.8, unitY - 2.6);
    }

    doc.setFont('helvetica', checked ? 'bold' : 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(unit, margin + 9.5, unitY - 0.2);
    unitY += 8.2;
  }

  // Right column: Isi / Arahan Disposisi + Status + Catatan
  const rightX = margin + halfWidth + 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Isi / Arahan Disposisi:', rightX, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(instructionLines, rightX, y + 12.5);

  const statusY = y + 12.5 + instructionLines.length * 4.5 + 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Status: ${letter.statusDisposisi}`, rightX, statusY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(followupLines, rightX, statusY + 5);

  y += row5Height + 8;

  // Footer Metadata & Signature
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const recorderText = `Dicatat oleh: ${letter.createdByName}${
    letter.didisposisikanOleh
      ? ` · Disposisi oleh: ${letter.didisposisikanOleh}`
      : ''
  }`;
  doc.text(recorderText, pageWidth - margin, y, { align: 'right' });

  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Kepala UPT Pelatihan Pertanian,', pageWidth - margin, y, {
    align: 'right',
  });

  y += 22;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text('( ............................................ )', pageWidth - margin, y, {
    align: 'right',
  });

  const safeAgenda = letter.nomorAgenda.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Lembar_Disposisi_${safeAgenda}.pdf`;
  doc.save(filename);
  return filename;
}
