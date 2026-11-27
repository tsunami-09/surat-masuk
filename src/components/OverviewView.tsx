import {
  ArrowRight,
  Bell,
  FilePlus2,
  FileSpreadsheet,
  Inbox,
  Send,
} from 'lucide-react';
import {
  DISPOSITION_UNITS,
  type CounterDoc,
  type DispositionNotification,
  type IncomingLetter,
  type OutgoingLetter,
  type StaffProfile,
} from '../types/correspondence';
import {
  formatAgendaNumber,
  formatIndonesianDate,
  formatOutgoingNumber,
  getTodayISO,
  parseDateParts,
} from '../lib/numbering';
import { SifatSuratLabel, StatusDisposisiLabel } from './StatusText';

interface OverviewViewProps {
  currentProfile: StaffProfile;
  incomingLetters: IncomingLetter[];
  outgoingLetters: OutgoingLetter[];
  notifications: DispositionNotification[];
  incomingCounter: CounterDoc | null;
  outgoingCounter: CounterDoc | null;
  onNavigate: (tab: 'incoming' | 'outgoing' | 'reports') => void;
  onOpenNewIncoming: () => void;
  onOpenNewOutgoing: () => void;
  onSelectIncoming: (letter: IncomingLetter) => void;
}

export function OverviewView({
  currentProfile,
  incomingLetters,
  outgoingLetters,
  notifications,
  incomingCounter,
  outgoingCounter,
  onNavigate,
  onOpenNewIncoming,
  onOpenNewOutgoing,
  onSelectIncoming,
}: OverviewViewProps) {
  const isTuOrAdmin =
    currentProfile.role === 'admin' || currentProfile.role === 'authorized';
  const today = getTodayISO();
  const { year, month } = parseDateParts(today);

  const nextAgendaPreview = formatAgendaNumber(
    (incomingCounter?.year === year ? incomingCounter.lastNumber : 0) + 1,
    month,
    year
  );

  const nextOutgoingPreview = formatOutgoingNumber(
    '421',
    (outgoingCounter?.year === year ? outgoingCounter.lastNumber : 0) + 1,
    '',
    month,
    year
  );

  const pendingDispositionCount = incomingLetters.filter(
    (l) => l.statusDisposisi !== 'Selesai'
  ).length;
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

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
            {isTuOrAdmin
              ? 'Kelola penomoran agenda surat masuk, penomoran surat keluar sesuai urutan tanggal, serta disposisi daring secara real-time.'
              : 'Pantau surat masuk yang didisposisikan ke unit Anda, perbarui catatan tindak lanjut, dan terima notifikasi web otomatis.'}
          </p>
        </div>

        {isTuOrAdmin && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenNewIncoming}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4" />
              Catat Surat Masuk
            </button>
            <button
              type="button"
              onClick={onOpenNewOutgoing}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4 text-emerald-800" />
              Nomor Surat Keluar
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
          {isTuOrAdmin && (
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums truncate">
              Berikutnya: {nextAgendaPreview}
            </p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Disposisi Aktif</span>
            <ArrowRight className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-2">
            {pendingDispositionCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Menunggu / sedang ditindaklanjuti
          </p>
        </div>

        {isTuOrAdmin ? (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Register Surat Keluar</span>
              <Send className="w-4 h-4 text-slate-400" />
            </div>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-2">
              {outgoingLetters.length}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums truncate">
              Berikutnya: {nextOutgoingPreview}
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Disposisi Selesai</span>
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-2">
              {
                incomingLetters.filter((l) => l.statusDisposisi === 'Selesai')
                  .length
              }
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Telah selesai ditindaklanjuti
            </p>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Notifikasi Disposisi Web</span>
            <Bell className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-bold text-emerald-800 mt-2">
            {unreadNotifications}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Belum dibaca ({notifications.length} total)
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
              Belum ada surat masuk yang tersedia untuk akun Anda.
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
