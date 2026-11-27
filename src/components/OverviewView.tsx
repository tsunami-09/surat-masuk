import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileSpreadsheet,
  Inbox,
} from 'lucide-react';
import {
  DISPOSITION_UNITS,
  type CounterDoc,
  type IncomingLetter,
  type StaffProfile,
} from '../types/correspondence';
import {
  formatAgendaNumber,
  formatIndonesianDate,
  getTodayISO,
  parseDateParts,
} from '../lib/numbering';
import { SifatSuratLabel, StatusDisposisiLabel } from './StatusText';

interface OverviewViewProps {
  currentProfile: StaffProfile;
  incomingLetters: IncomingLetter[];
  incomingCounter: CounterDoc | null;
  onNavigate: (tab: 'incoming' | 'reports') => void;
  onOpenNewIncoming: () => void;
  onSelectIncoming: (letter: IncomingLetter) => void;
}

export function OverviewView({
  currentProfile,
  incomingLetters,
  incomingCounter,
  onNavigate,
  onOpenNewIncoming,
  onSelectIncoming,
}: OverviewViewProps) {
  const canManageLetters =
    currentProfile.role === 'admin' || currentProfile.role === 'authorized';
  const today = getTodayISO();
  const { year, month } = parseDateParts(today);

  const nextAgendaPreview = formatAgendaNumber(
    (incomingCounter?.year === year ? incomingCounter.lastNumber : 0) + 1,
    month,
    year
  );

  const needDispositionCount = incomingLetters.filter(
    (l) => l.statusDisposisi === 'Menunggu Disposisi'
  ).length;
  const activeDispositionCount = incomingLetters.filter(
    (l) =>
      l.statusDisposisi === 'Didisposisikan' || l.statusDisposisi === 'Diproses'
  ).length;
  const completedDispositionCount = incomingLetters.filter(
    (l) => l.statusDisposisi === 'Selesai'
  ).length;

  return (
    <div className="space-y-6">
      {/* Operational Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-emerald-800">
            {currentProfile.unitLabel} · {formatIndonesianDate(today)}
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
            Selamat Datang, {currentProfile.displayName}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Kelola pencatatan surat masuk, penomoran agenda otomatis (
            <span className="font-mono">{nextAgendaPreview}</span>), serta
            lembar disposisi daring secara real-time.
          </p>
        </div>

        {canManageLetters && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenNewIncoming}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              Catat Surat Masuk
            </button>
          </div>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Surat Masuk</span>
            <Inbox className="w-4 h-4 text-slate-400" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-2">
            {incomingLetters.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums truncate">
            Berikutnya: {nextAgendaPreview}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Perlu Disposisi</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-2">
            {needDispositionCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Menunggu penentuan disposisi
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Sudah Didisposisi</span>
            <ArrowRight className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-sky-800 mt-2">
            {activeDispositionCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Didisposisikan / sedang diproses
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Disposisi Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-2">
            {completedDispositionCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Telah selesai ditindaklanjuti
          </p>
        </div>
      </div>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Surat Masuk & Disposisi Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('incoming')}
              className="text-xs font-medium text-emerald-800 hover:text-emerald-950 whitespace-nowrap"
            >
              Lihat Semua →
            </button>
          </div>

          {incomingLetters.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Belum ada surat masuk yang tercatat.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {incomingLetters.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectIncoming(item)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-semibold text-emerald-900">
                        {item.nomorAgenda}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.instansiPengirim}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatIndonesianDate(item.tanggalDiterima)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 mt-1 truncate">
                      {item.judulSurat}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <SifatSuratLabel sifat={item.sifatSurat} />
                    <StatusDisposisiLabel status={item.statusDisposisi} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
              Beban Disposisi per Unit
            </h3>
            <div className="space-y-3">
              {DISPOSITION_UNITS.map((unit) => {
                const total = incomingLetters.filter((l) =>
                  l.penerimaDisposisi.includes(unit)
                ).length;
                const active = incomingLetters.filter(
                  (l) =>
                    l.penerimaDisposisi.includes(unit) &&
                    l.statusDisposisi !== 'Selesai'
                ).length;
                return (
                  <div
                    key={unit}
                    className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-800 truncate">
                        {unit}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {active} aktif · {total - active} selesai
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 shrink-0">
                      {total}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Buka Laporan Bulanan Excel
          </button>
        </div>
      </div>
    </div>
  );
}
