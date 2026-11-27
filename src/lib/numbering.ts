import type { OutgoingLetter } from '../types/correspondence';

const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

export const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function toRomanMonth(month: number): string {
  return ROMAN_MONTHS[Math.max(0, Math.min(11, month - 1))];
}

export function pad3(num: number): string {
  return String(num).padStart(3, '0');
}

export function parseDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  return {
    year: Number.isFinite(y) ? y : new Date().getFullYear(),
    month: Number.isFinite(m) ? m : new Date().getMonth() + 1,
    day: Number.isFinite(d) ? d : new Date().getDate(),
  };
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '-';
  const { year, month, day } = parseDateParts(dateStr);
  const monthName = MONTH_NAMES_ID[month - 1] ?? String(month);
  return `${String(day).padStart(2, '0')} ${monthName} ${year}`;
}

/**
 * Format Nomor Agenda Surat Masuk:
 * 000.5.8.1/xxx/110.66/2026
 */
export function formatAgendaNumber(
  nomorUrut: number,
  _bulan: number,
  tahun: number
): string {
  return `000.5.8.1/${pad3(nomorUrut)}/110.66/${tahun}`;
}

export function formatOutgoingNumber(
  kodeKlasifikasi: string,
  nomorUrut: number,
  subNomor: string,
  bulan: number,
  tahun: number
): string {
  const cleanCode = kodeKlasifikasi.trim() || '000';
  const seqPart = subNomor ? `${pad3(nomorUrut)}.${subNomor}` : pad3(nomorUrut);
  return `${cleanCode}/${seqPart}/UPT-PP/${toRomanMonth(bulan)}/${tahun}`;
}

export interface OutgoingSequenceResult {
  nomorUrut: number;
  subNomor: string;
  isBackdatedInsertion: boolean;
  formattedNumber: string;
  explanation: string;
}

export function computeChronologicalOutgoingNumber(
  tanggalSurat: string,
  kodeKlasifikasi: string,
  existingLettersInYear: OutgoingLetter[],
  counterLastNumber: number,
  counterLastDate: string
): OutgoingSequenceResult {
  const { year, month } = parseDateParts(tanggalSurat);
  const sameYearLetters = existingLettersInYear.filter((l) => l.tahun === year);

  const highestFromList = sameYearLetters.reduce(
    (max, l) => (l.nomorUrut > max ? l.nomorUrut : max),
    0
  );
  const effectiveLastNumber = Math.max(counterLastNumber, highestFromList);

  const latestSequentialDate = sameYearLetters
    .filter((l) => !l.subNomor)
    .reduce((maxDate, l) => (l.tanggalSurat > maxDate ? l.tanggalSurat : maxDate), '');

  const effectiveLastDate =
    counterLastDate && counterLastDate > latestSequentialDate
      ? counterLastDate
      : latestSequentialDate;

  const isBackdated =
    effectiveLastNumber > 0 &&
    Boolean(effectiveLastDate) &&
    tanggalSurat < effectiveLastDate;

  if (!isBackdated) {
    const nextUrut = effectiveLastNumber + 1;
    return {
      nomorUrut: nextUrut,
      subNomor: '',
      isBackdatedInsertion: false,
      formattedNumber: formatOutgoingNumber(
        kodeKlasifikasi,
        nextUrut,
        '',
        month,
        year
      ),
      explanation: `Nomor urut terbaru berikutnya (${pad3(nextUrut)}) untuk tanggal ${formatIndonesianDate(tanggalSurat)}.`,
    };
  }

  const lettersOnOrBefore = sameYearLetters.filter(
    (l) => l.tanggalSurat <= tanggalSurat
  );
  const anchorUrut =
    lettersOnOrBefore.length > 0
      ? Math.max(...lettersOnOrBefore.map((l) => l.nomorUrut))
      : 1;

  const existingSubs = new Set(
    sameYearLetters
      .filter((l) => l.nomorUrut === anchorUrut && l.subNomor)
      .map((l) => l.subNomor.toLowerCase())
  );

  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let subNomor = 'a';
  for (const ch of alphabet) {
    if (!existingSubs.has(ch)) {
      subNomor = ch;
      break;
    }
  }

  return {
    nomorUrut: anchorUrut,
    subNomor,
    isBackdatedInsertion: true,
    formattedNumber: formatOutgoingNumber(
      kodeKlasifikasi,
      anchorUrut,
      subNomor,
      month,
      year
    ),
    explanation: `Sisipan urutan tanggal sebelum ${formatIndonesianDate(effectiveLastDate)} menggunakan nomor ${pad3(anchorUrut)}.${subNomor} agar nomor surat yang sudah terbit tidak berubah.`,
  };
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
