import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  DISPOSITION_UNITS,
  type IncomingLetter,
} from '../types/correspondence';
import { formatIndonesianDate } from './numbering';

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
};

function labelValueCell(
  label: string,
  value: string,
  opts?: { boldValue?: boolean; columnSpan?: number; widthPct?: number }
): TableCell {
  return new TableCell({
    borders: CELL_BORDERS,
    columnSpan: opts?.columnSpan,
    width: opts?.widthPct
      ? { size: opts.widthPct, type: WidthType.PERCENTAGE }
      : undefined,
    margins: { top: 100, bottom: 100, left: 140, right: 140 },
    children: [
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: label,
            size: 18,
            color: '475569',
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        children: [
          new TextRun({
            text: value || '-',
            size: 22,
            bold: opts?.boldValue ?? true,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

export async function exportDispositionToDocx(
  letter: IncomingLetter
): Promise<string> {
  const recipientParagraphs: Paragraph[] = [
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: 'Diteruskan / Penerima Disposisi:',
          size: 20,
          bold: true,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    }),
    ...DISPOSITION_UNITS.map((unit) => {
      const checked = letter.penerimaDisposisi.includes(unit);
      return new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: `${checked ? '☑' : '☐'}  ${unit}`,
            size: 21,
            bold: checked,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      });
    }),
  ];

  const instructionParagraphs: Paragraph[] = [
    new Paragraph({
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: 'Isi / Arahan Disposisi:',
          size: 20,
          bold: true,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: letter.isiDisposisi || '-',
          size: 21,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `Status: ${letter.statusDisposisi}`,
          size: 19,
          bold: true,
          color: '334155',
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Catatan Tindak Lanjut: ${letter.catatanTindakLanjut || '-'}`,
          size: 19,
          color: '475569',
          font: 'Calibri',
        }),
      ],
    }),
  ];

  const mainTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          labelValueCell('Instansi Pengirim', letter.instansiPengirim, {
            widthPct: 50,
          }),
          labelValueCell('Nomor Surat Masuk', letter.nomorSuratMasuk, {
            widthPct: 50,
          }),
        ],
      }),
      new TableRow({
        children: [
          labelValueCell(
            'Nomor Agenda Surat Masuk',
            letter.nomorAgenda,
            { widthPct: 50 }
          ),
          labelValueCell('Sifat Surat', letter.sifatSurat, { widthPct: 50 }),
        ],
      }),
      new TableRow({
        children: [
          labelValueCell(
            'Tanggal Surat',
            formatIndonesianDate(letter.tanggalSurat),
            { widthPct: 50 }
          ),
          labelValueCell(
            'Tanggal Surat Diterima',
            formatIndonesianDate(letter.tanggalDiterima),
            { widthPct: 50 }
          ),
        ],
      }),
      new TableRow({
        children: [
          labelValueCell(
            'Judul / Perihal Surat',
            letter.ringkasan
              ? `${letter.judulSurat}\n\nRingkasan: ${letter.ringkasan}`
              : letter.judulSurat,
            { columnSpan: 2 }
          ),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 50, type: WidthType.PERCENTAGE },
            margins: { top: 120, bottom: 120, left: 140, right: 140 },
            children: recipientParagraphs,
          }),
          new TableCell({
            borders: CELL_BORDERS,
            width: { size: 50, type: WidthType.PERCENTAGE },
            margins: { top: 120, bottom: 120, left: 140, right: 140 },
            children: instructionParagraphs,
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, bottom: 900, left: 1000, right: 1000 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: 'PEMERINTAH / KEMENTERIAN PERTANIAN',
                size: 20,
                bold: true,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: 'UPT PELATIHAN PERTANIAN',
                size: 28,
                bold: true,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
            border: {
              bottom: { style: BorderStyle.DOUBLE, size: 12, color: '0F172A' },
            },
            children: [
              new TextRun({
                text: 'LEMBAR DISPOSISI SURAT MASUK',
                size: 22,
                bold: true,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          }),
          mainTable,
          new Paragraph({
            spacing: { before: 360, after: 40 },
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: `Dicatat oleh: ${letter.createdByName}${
                  letter.didisposisikanOleh
                    ? ` · Disposisi oleh: ${letter.didisposisikanOleh}`
                    : ''
                }`,
                size: 18,
                color: '475569',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 160, after: 560 },
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: 'Kepala UPT Pelatihan Pertanian,',
                size: 21,
                bold: true,
                color: '0F172A',
                font: 'Calibri',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: '( ............................................ )',
                size: 20,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const safeAgenda = letter.nomorAgenda.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Lembar_Disposisi_${safeAgenda}.docx`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportDispositionToDoc(letter: IncomingLetter): string {
  const safeAgenda = letter.nomorAgenda.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Lembar_Disposisi_${safeAgenda}.doc`;

  const recipientsHtml = DISPOSITION_UNITS.map((unit) => {
    const checked = letter.penerimaDisposisi.includes(unit);
    return `<div style="margin-bottom:6px;font-weight:${
      checked ? 'bold' : 'normal'
    };">${checked ? '&#9745;' : '&#9744;'} ${escapeHtml(unit)}</div>`;
  }).join('');

  const ringkasanHtml = letter.ringkasan
    ? `<div style="margin-top:8px;font-weight:normal;font-size:10.5pt;color:#334155;">Ringkasan: ${escapeHtml(
        letter.ringkasan
      )}</div>`
    : '';

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>Lembar Disposisi ${escapeHtml(letter.nomorAgenda)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    body { font-family: Calibri, Arial, sans-serif; color: #0f172a; font-size: 11pt; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    td { border: 1px solid #334155; padding: 8px 10px; vertical-align: top; }
    .label { font-size: 9pt; color: #475569; margin-bottom: 4px; }
    .value { font-size: 11pt; font-weight: bold; color: #0f172a; }
  </style>
</head>
<body>
  <div style="text-align:center;border-bottom:3px double #0f172a;padding-bottom:10px;">
    <div style="font-size:10pt;font-weight:bold;color:#334155;">PEMERINTAH / KEMENTERIAN PERTANIAN</div>
    <div style="font-size:15pt;font-weight:bold;margin-top:2px;">UPT PELATIHAN PERTANIAN</div>
    <div style="font-size:11pt;font-weight:bold;margin-top:2px;">LEMBAR DISPOSISI SURAT MASUK</div>
  </div>

  <table>
    <tr>
      <td style="width:50%;">
        <div class="label">Instansi Pengirim</div>
        <div class="value">${escapeHtml(letter.instansiPengirim || '-')}</div>
      </td>
      <td style="width:50%;">
        <div class="label">Nomor Surat Masuk</div>
        <div class="value">${escapeHtml(letter.nomorSuratMasuk || '-')}</div>
      </td>
    </tr>
    <tr>
      <td>
        <div class="label">Nomor Agenda Surat Masuk</div>
        <div class="value">${escapeHtml(letter.nomorAgenda || '-')}</div>
      </td>
      <td>
        <div class="label">Sifat Surat</div>
        <div class="value">${escapeHtml(letter.sifatSurat || '-')}</div>
      </td>
    </tr>
    <tr>
      <td>
        <div class="label">Tanggal Surat</div>
        <div class="value">${escapeHtml(formatIndonesianDate(letter.tanggalSurat))}</div>
      </td>
      <td>
        <div class="label">Tanggal Surat Diterima</div>
        <div class="value">${escapeHtml(formatIndonesianDate(letter.tanggalDiterima))}</div>
      </td>
    </tr>
    <tr>
      <td colspan="2">
        <div class="label">Judul / Perihal Surat</div>
        <div class="value">${escapeHtml(letter.judulSurat || '-')}</div>
        ${ringkasanHtml}
      </td>
    </tr>
    <tr>
      <td>
        <div style="font-size:10pt;font-weight:bold;margin-bottom:8px;">Diteruskan / Penerima Disposisi:</div>
        ${recipientsHtml}
      </td>
      <td>
        <div style="font-size:10pt;font-weight:bold;margin-bottom:8px;">Isi / Arahan Disposisi:</div>
        <div style="margin-bottom:12px;white-space:pre-wrap;">${escapeHtml(
          letter.isiDisposisi || '-'
        )}</div>
        <div style="font-size:9.5pt;font-weight:bold;color:#334155;margin-bottom:4px;">Status: ${escapeHtml(
          letter.statusDisposisi
        )}</div>
        <div style="font-size:9.5pt;color:#475569;">Catatan Tindak Lanjut: ${escapeHtml(
          letter.catatanTindakLanjut || '-'
        )}</div>
      </td>
    </tr>
  </table>

  <div style="text-align:right;margin-top:20px;font-size:9pt;color:#475569;">
    Dicatat oleh: ${escapeHtml(letter.createdByName)}${
      letter.didisposisikanOleh
        ? ` &middot; Disposisi oleh: ${escapeHtml(letter.didisposisikanOleh)}`
        : ''
    }
  </div>

  <div style="text-align:right;margin-top:16px;font-size:10.5pt;font-weight:bold;">
    Kepala UPT Pelatihan Pertanian,
    <br /><br /><br /><br />
    <span style="font-weight:normal;color:#334155;">( ............................................ )</span>
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}
