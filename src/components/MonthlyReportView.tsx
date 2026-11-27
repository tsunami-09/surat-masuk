import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  DISPOSITION_UNITS,
  type IncomingLetter,
  type OutgoingLetter,
  type StaffProfile,
} from '../types/correspondence';
import { exportMonthlyReportToExcel } from '../lib/excelExport';
import {
  MONTH_NAMES_ID,
  formatIndonesianDate,
  parseDateParts,
} from '../lib/numbering';
import { StatusDisposisiLabel } from './StatusText';

interface MonthlyReportViewProps {
  incomingLetters: IncomingLetter[];
  outgoingLetters: OutgoingLetter[];
  currentProfile: StaffProfile;
  onDownloaded: (filename: string) => void;
}

export function MonthlyReportView({
  incomingLetters,
  outgoingLetters,
  currentProfile,
  onDownloaded,
}: MonthlyReportViewProps) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(
    now.getMonth() + 1
  );
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear()]);
    incomingLetters.forEach((l) => years.add(l.tahun));
    outgoingLetters.forEach((l) => years.add(l.tahun));
    return Array.from(years).sort((a, b) => b - a);
  }, [incomingLetters, outgoingLetters, now]);

  const filteredIncoming = useMemo(() => {
    return incomingLetters.filter((l) => {
      const { year, month } = parseDateParts(l.tanggalDiterima);
      if (year !== selectedYear) return false;
      if (selectedMonth !== 0 && month !== selectedMonth) return false;
      return true;
    });
  }, [incomingLetters, selectedMonth, selectedYear]);

  const filteredOutgoing = useMemo(() => {
    return outgoingLetters.filter((l) => {
      const { year, month } = parseDateParts(l.tanggalSurat);
      if (year !== selectedYear) return false;
      if (selectedMonth !== 0 && month !== selectedMonth) return false;
      return true;
    });
  }, [outgoingLetters, selectedMonth, selectedYear]);

  const unitSummary = useMemo(() => {
    return DISPOSITION_UNITS.map((unit) => {
      const unitLetters = filteredIncoming.filter((l) =>
        l.penerimaDisposisi.includes(unit)
      );
      return {
        unit,
        total: unitLetters.length,
        diproses: unitLetters.filter(
          (l) =>
            l.statusDisposisi === 'Didisposisikan' ||
            l.statusDisposisi === 'Diproses'
        ).length,
        selesai: unitLetters.filter((l) => l.statusDisposisi === 'Selesai')
          .length,
      };
    });
  }, [filteredIncoming]);

  const handleDownloadExcel = () => {
    const filename = exportMonthlyReportToExcel({
      month: selectedMonth,
      year: selectedYear,
      incomingLetters: filteredIncoming,
      outgoingLetters: filteredOutgoing,
      generatedBy: currentProfile.displayName,
    });
    onDownloaded(`Laporan Excel berhasil diunduh: ${filename}`);
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Bulan Periode
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            >
              <option value={0}>Semua Bulan (Rekap Tahunan)</option>
              {MONTH_NAMES_ID.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Tahun
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3 py-2 text-sm font-mono tabular-nums font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadExcel}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Unduh Laporan Excel (.xlsx)
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Surat Masuk</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {filteredIncoming.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Disposisi Selesai
          </p>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
            {
              filteredIncoming.filter((l) => l.statusDisposisi === 'Selesai')
                .length
            }
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Menunggu / Diproses
          </p>
          <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-1">
            {
              filteredIncoming.filter((l) => l.statusDisposisi !== 'Selesai')
                .length
            }
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Total Surat Keluar
          </p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {filteredOutgoing.length}
          </p>
        </div>
      </div>

      {/* Rekap Disposisi Per Unit */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-emerald-800" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Rekapitulasi Disposisi per Unit Penerima
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            {selectedMonth === 0
              ? `Tahun ${selectedYear}`
              : `${MONTH_NAMES_ID[selectedMonth - 1]} ${selectedYear}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Unit Penerima Disposisi</th>
                <th className="py-3 px-5 text-right">Total Diterima</th>
                <th className="py-3 px-5 text-right">Dalam Proses</th>
                <th className="py-3 px-5 text-right">Selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {unitSummary.map((row) => (
                <tr key={row.unit}>
                  <td className="py-3 px-5 font-medium text-slate-900">
                    {row.unit}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-900">
                    {row.total}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-amber-700">
                    {row.diproses}
                  </td>
                  <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                    {row.selesai}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pratinjau Data Periode Terpilih */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Pratinjau Agenda Surat Masuk & Disposisi ({filteredIncoming.length})
          </h3>
        </div>
        {filteredIncoming.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Tidak ada surat masuk pada periode ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">No. Agenda</th>
                  <th className="py-2.5 px-4">Tgl Diterima</th>
                  <th className="py-2.5 px-4">Instansi Pengirim</th>
                  <th className="py-2.5 px-4">Judul Surat</th>
                  <th className="py-2.5 px-4">Penerima Disposisi</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredIncoming.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {l.nomorAgenda}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatIndonesianDate(l.tanggalDiterima)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800">
                      {l.instansiPengirim}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800">
                      {l.judulSurat}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {l.penerimaDisposisi.join(', ') || '-'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <StatusDisposisiLabel status={l.statusDisposisi} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
