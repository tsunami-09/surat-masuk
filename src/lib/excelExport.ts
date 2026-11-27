import * as XLSX from 'xlsx';
import {
  DISPOSITION_UNITS,
  type IncomingLetter,
  type OutgoingLetter,
} from '../types/correspondence';
import { MONTH_NAMES_ID, formatIndonesianDate } from './numbering';

export interface MonthlyReportOptions {
  month: number; // 1..12, or 0 for full year
  year: number;
  incomingLetters: IncomingLetter[];
  outgoingLetters: OutgoingLetter[];
  generatedBy: string;
}

function fitColumnWidths(rows: Record<string, unknown>[]): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    const maxVal = rows.reduce((acc, row) => {
      const val = row[key] == null ? '' : String(row[key]);
      return Math.max(acc, val.length);
    }, key.length);
    return { wch: Math.min(Math.max(maxVal + 4, 12), 48) };
  });
}

export function exportMonthlyReportToExcel({
  month,
  year,
  incomingLetters,
  outgoingLetters,
  generatedBy,
}: MonthlyReportOptions): string {
  const periodLabel =
    month === 0
      ? `Tahun ${year}`
      : `${MONTH_NAMES_ID[month - 1]} ${year}`;

  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan Eksekutif
  const unitCounts = DISPOSITION_UNITS.map((unit) => ({
    unit,
    total: incomingLetters.filter((l) =>
      l.penerimaDisposisi.includes(unit)
    ).length,
    selesai: incomingLetters.filter(
      (l) => l.penerimaDisposisi.includes(unit) && l.statusDisposisi === 'Selesai'
    ).length,
  }));

  const summaryRows: (string | number)[][] = [
    ['LAPORAN BULANAN PERSURATAN & DISPOSISI'],
    ['UPT PELATIHAN PERTANIAN'],
    ['Periode Laporan', periodLabel],
    ['Tanggal Unduh', formatIndonesianDate(new Date().toISOString().slice(0, 10))],
    ['Diunduh Oleh', generatedBy],
    [],
    ['RINGKASAN STATISTIK', 'JUMLAH'],
    ['Total Surat Masuk', incomingLetters.length],
    ['Surat Masuk Menunggu Disposisi', incomingLetters.filter((l) => l.statusDisposisi === 'Menunggu Disposisi').length],
    ['Surat Masuk Didisposisikan / Diproses', incomingLetters.filter((l) => l.statusDisposisi === 'Didisposisikan' || l.statusDisposisi === 'Diproses').length],
    ['Surat Masuk Selesai Ditindaklanjuti', incomingLetters.filter((l) => l.statusDisposisi === 'Selesai').length],
    ['Total Surat Keluar', outgoingLetters.length],
    [],
    ['REKAP DISPOSISI PER UNIT PENERIMA', 'TOTAL DITERIMA', 'SELESAI'],
    ...unitCounts.map((u) => [u.unit, u.total, u.selesai]),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 42 }, { wch: 24 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  // Sheet 2: Surat Masuk & Disposisi
  const incomingRows = incomingLetters.map((item, idx) => ({
    'No.': idx + 1,
    'Nomor Agenda': item.nomorAgenda,
    'Tanggal Diterima': formatIndonesianDate(item.tanggalDiterima),
    'Tanggal Surat': formatIndonesianDate(item.tanggalSurat),
    'Nomor Surat Masuk': item.nomorSuratMasuk,
    'Instansi Pengirim': item.instansiPengirim,
    'Judul / Perihal Surat': item.judulSurat,
    'Sifat Surat': item.sifatSurat,
    'Penerima Disposisi':
      item.penerimaDisposisi.length > 0
        ? item.penerimaDisposisi.join('; ')
        : '-',
    'Isi Disposisi': item.isiDisposisi || '-',
    'Status Disposisi': item.statusDisposisi,
    'Catatan Tindak Lanjut': item.catatanTindakLanjut || '-',
    'Dicatat Oleh': item.createdByName,
  }));

  const wsIncoming =
    incomingRows.length > 0
      ? XLSX.utils.json_to_sheet(incomingRows)
      : XLSX.utils.aoa_to_sheet([
          [
            'No.',
            'Nomor Agenda',
            'Tanggal Diterima',
            'Tanggal Surat',
            'Nomor Surat Masuk',
            'Instansi Pengirim',
            'Judul / Perihal Surat',
            'Sifat Surat',
            'Penerima Disposisi',
            'Isi Disposisi',
            'Status Disposisi',
            'Catatan Tindak Lanjut',
            'Dicatat Oleh',
          ],
          ['Tidak ada data surat masuk pada periode ini.'],
        ]);
  if (incomingRows.length > 0) {
    wsIncoming['!cols'] = fitColumnWidths(incomingRows);
  }
  XLSX.utils.book_append_sheet(wb, wsIncoming, 'Surat Masuk & Disposisi');

  // Sheet 3: Surat Keluar
  const outgoingRows = outgoingLetters.map((item, idx) => ({
    'No.': idx + 1,
    'Nomor Surat Keluar': item.nomorSuratKeluar,
    'Tanggal Surat': formatIndonesianDate(item.tanggalSurat),
    'Kode Klasifikasi': item.kodeKlasifikasi,
    'Tujuan Instansi': item.tujuanInstansi,
    'Judul / Perihal Surat': item.judulSurat,
    'Sifat Surat': item.sifatSurat,
    Penandatangan: item.penandatangan,
    'Status Surat': item.statusSurat,
    Keterangan: item.keterangan || '-',
    'Dicatat Oleh': item.createdByName,
  }));

  const wsOutgoing =
    outgoingRows.length > 0
      ? XLSX.utils.json_to_sheet(outgoingRows)
      : XLSX.utils.aoa_to_sheet([
          [
            'No.',
            'Nomor Surat Keluar',
            'Tanggal Surat',
            'Kode Klasifikasi',
            'Tujuan Instansi',
            'Judul / Perihal Surat',
            'Sifat Surat',
            'Penandatangan',
            'Status Surat',
            'Keterangan',
            'Dicatat Oleh',
          ],
          ['Tidak ada data surat keluar pada periode ini.'],
        ]);
  if (outgoingRows.length > 0) {
    wsOutgoing['!cols'] = fitColumnWidths(outgoingRows);
  }
  XLSX.utils.book_append_sheet(wb, wsOutgoing, 'Surat Keluar');

  const safePeriod =
    month === 0
      ? `Tahun_${year}`
      : `${MONTH_NAMES_ID[month - 1]}_${year}`;
  const filename = `Laporan_Persuratan_UPT_PP_${safePeriod}.xlsx`;

  XLSX.writeFile(wb, filename);
  return filename;
}
