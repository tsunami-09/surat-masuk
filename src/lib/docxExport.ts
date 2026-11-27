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
