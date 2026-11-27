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

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
