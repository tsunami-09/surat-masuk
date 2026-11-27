import { useMemo, useState } from 'react';
import { FilePlus2, Inbox, Search, Sparkles } from 'lucide-react';
import {
  SIFAT_SURAT_OPTIONS,
  STATUS_DISPOSISI_OPTIONS,
  type IncomingLetter,
  type SifatSurat,
  type StaffProfile,
  type StatusDisposisi,
} from '../types/correspondence';
import { formatIndonesianDate } from '../lib/numbering';
import { SifatSuratLabel, StatusDisposisiLabel } from './StatusText';

interface IncomingLettersViewProps {
  letters: IncomingLetter[];
  loading: boolean;
  currentProfile: StaffProfile;
  onOpenNewModal: () => void;
  onSelectLetter: (letter: IncomingLetter) => void;
  onSeedSample?: () => void;
  seeding?: boolean;
}

export function IncomingLettersView({
  letters,
  loading,
  currentProfile,
  onOpenNewModal,
  onSelectLetter,
  onSeedSample,
  seeding,
}: IncomingLettersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StatusDisposisi>('ALL');
  const [sifatFilter, setSifatFilter] = useState<'ALL' | SifatSurat>('ALL');

  const canCreate =
    currentProfile.role === 'admin' || currentProfile.role === 'authorized';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return letters.filter((item) => {
      if (statusFilter !== 'ALL' && item.statusDisposisi !== statusFilter) {
        return false;
      }
      if (sifatFilter !== 'ALL' && item.sifatSurat !== sifatFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.nomorAgenda.toLowerCase().includes(q) ||
        item.nomorSuratMasuk.toLowerCase().includes(q) ||
        item.instansiPengirim.toLowerCase().includes(q) ||
        item.judulSurat.toLowerCase().includes(q) ||
        item.penerimaDisposisi.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [letters, search, statusFilter, sifatFilter]);

  return (
    <div className="space-y-5">
      {/* Toolbar & Segmented Status Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua ({letters.length})
          </button>
          {STATUS_DISPOSISI_OPTIONS.map((status) => {
            const count = letters.filter(
              (l) => l.statusDisposisi === status
            ).length;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari agenda, pengirim, perihal..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <select
            value={sifatFilter}
            onChange={(e) =>
              setSifatFilter(e.target.value as 'ALL' | SifatSurat)
            }
            aria-label="Filter sifat surat"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          >
            <option value="ALL">Semua Sifat</option>
            {SIFAT_SURAT_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Sifat: {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-12 bg-slate-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {letters.length === 0
                ? 'Belum ada surat masuk tercatat'
                : 'Tidak ada surat yang cocok dengan filter'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
              {letters.length === 0
                ? canCreate
                  ? 'Catat surat masuk pertama untuk menerbitkan nomor agenda otomatis dan menyalurkan lembar disposisi secara real-time.'
                  : 'Surat masuk yang didisposisikan ke unit jabatan Anda akan tampil otomatis di daftar ini.'
                : 'Ubah kata kunci pencarian atau pilih status disposisi lain.'}
            </p>
            {letters.length === 0 && canCreate && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenNewModal}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
                >
                  <FilePlus2 className="w-4 h-4" />
                  Catat Surat Masuk Pertama
                </button>
                {currentProfile.role === 'admin' && onSeedSample && (
                  <button
                    type="button"
                    onClick={onSeedSample}
                    disabled={seeding}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    {seeding ? 'Memuat Contoh...' : 'Muat Contoh Data Persuratan'}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Nomor Agenda</th>
                  <th className="py-3 px-4 whitespace-nowrap">
                    Tgl Diterima / Surat
                  </th>
                  <th className="py-3 px-4">Instansi Pengirim & Nomor Surat</th>
                  <th className="py-3 px-4">Judul / Perihal Surat</th>
                  <th className="py-3 px-4 whitespace-nowrap">Sifat</th>
                  <th className="py-3 px-4">Penerima Disposisi</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectLetter(item)}
                    className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span className="font-mono tabular-nums text-xs font-semibold text-emerald-900">
                        {item.nomorAgenda}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-mono tabular-nums text-xs text-slate-900">
                        {formatIndonesianDate(item.tanggalDiterima)}
                      </div>
                      <div className="font-mono tabular-nums text-xs text-slate-500 mt-0.5">
                        Srt: {formatIndonesianDate(item.tanggalSurat)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-[230px]">
                      <div className="font-medium text-slate-900 text-xs leading-snug">
                        {item.instansiPengirim}
                      </div>
                      <div className="font-mono text-xs text-slate-500 mt-0.5 truncate">
                        No: {item.nomorSuratMasuk}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-[280px]">
                      <div className="text-xs font-medium text-slate-900 leading-snug line-clamp-2">
                        {item.judulSurat}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <SifatSuratLabel sifat={item.sifatSurat} />
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-[220px]">
                      {item.penerimaDisposisi.length === 0 ? (
                        <span className="text-xs text-slate-400">
                          Belum ditentukan
                        </span>
                      ) : (
                        <span className="text-xs text-slate-700 leading-relaxed">
                          {item.penerimaDisposisi.join(' · ')}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <StatusDisposisiLabel status={item.statusDisposisi} />
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLetter(item);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-emerald-800 hover:text-emerald-950 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap"
                      >
                        Lembar Disposisi
                      </button>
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
