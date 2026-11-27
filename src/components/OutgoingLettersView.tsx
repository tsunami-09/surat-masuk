import { useMemo, useState } from 'react';
import { FilePlus2, Search, Send, Trash2 } from 'lucide-react';
import {
  STATUS_SURAT_KELUAR_OPTIONS,
  type OutgoingLetter,
  type StaffProfile,
  type StatusSuratKeluar,
} from '../types/correspondence';
import { formatIndonesianDate } from '../lib/numbering';
import {
  deleteOutgoingLetter,
  updateOutgoingLetterStatus,
} from '../services/firestoreService';
import { SifatSuratLabel, StatusKeluarLabel } from './StatusText';

interface OutgoingLettersViewProps {
  letters: OutgoingLetter[];
  loading: boolean;
  currentProfile: StaffProfile;
  onOpenNewModal: () => void;
  onFeedback: (msg: string) => void;
}

export function OutgoingLettersView({
  letters,
  loading,
  currentProfile,
  onOpenNewModal,
  onFeedback,
}: OutgoingLettersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StatusSuratKeluar>(
    'ALL'
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isAdmin = currentProfile.role === 'admin';
  const canCreate = isAdmin || currentProfile.role === 'authorized';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return letters.filter((item) => {
      if (statusFilter !== 'ALL' && item.statusSurat !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.nomorSuratKeluar.toLowerCase().includes(q) ||
        item.tujuanInstansi.toLowerCase().includes(q) ||
        item.judulSurat.toLowerCase().includes(q) ||
        item.kodeKlasifikasi.toLowerCase().includes(q)
      );
    });
  }, [letters, search, statusFilter]);

  const handleStatusChange = async (
    letter: OutgoingLetter,
    newStatus: StatusSuratKeluar
  ) => {
    await updateOutgoingLetterStatus(letter.id, newStatus);
    onFeedback(
      `Status surat ${letter.nomorSuratKeluar} diubah menjadi ${newStatus}.`
    );
  };

  const handleDelete = async (letter: OutgoingLetter) => {
    await deleteOutgoingLetter(letter.id);
    setDeletingId(null);
    onFeedback(`Surat keluar ${letter.nomorSuratKeluar} dihapus.`);
  };

  return (
    <div className="space-y-5">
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
          {STATUS_SURAT_KELUAR_OPTIONS.map((st) => {
            const count = letters.filter((l) => l.statusSurat === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor surat, tujuan, perihal..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-12 bg-slate-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Send className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {letters.length === 0
                ? 'Belum ada register surat keluar'
                : 'Tidak ada surat keluar yang sesuai'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
              {letters.length === 0
                ? 'Terbitkan nomor surat keluar otomatis sesuai urutan tanggal untuk mencegah bentrok penomoran saat staf bekerja daring.'
                : 'Coba ubah kata kunci pencarian atau filter status.'}
            </p>
            {letters.length === 0 && canCreate && (
              <button
                type="button"
                onClick={onOpenNewModal}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
              >
                <FilePlus2 className="w-4 h-4" />
                Ambil Nomor Surat Keluar
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">
                    Nomor Surat Keluar
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Tanggal Surat</th>
                  <th className="py-3 px-4">Tujuan Instansi</th>
                  <th className="py-3 px-4">Judul / Perihal</th>
                  <th className="py-3 px-4 whitespace-nowrap">Sifat</th>
                  <th className="py-3 px-4">Penandatangan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  {isAdmin && (
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const locked = item.statusSurat === 'Arsip' && !isAdmin;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <div className="font-mono tabular-nums text-xs font-semibold text-emerald-900">
                          {item.nomorSuratKeluar}
                        </div>
                        {item.subNomor && (
                          <div className="text-xs text-amber-700 mt-0.5">
                            Sisipan Urutan Tanggal
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <span className="font-mono tabular-nums text-xs text-slate-800">
                          {formatIndonesianDate(item.tanggalSurat)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top max-w-[220px]">
                        <span className="text-xs font-medium text-slate-900 leading-snug">
                          {item.tujuanInstansi}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top max-w-[280px]">
                        <div className="text-xs font-medium text-slate-900 leading-snug">
                          {item.judulSurat}
                        </div>
                        {item.keterangan && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {item.keterangan}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        <SifatSuratLabel sifat={item.sifatSurat} />
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <span className="text-xs text-slate-700">
                          {item.penandatangan}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top whitespace-nowrap">
                        {canCreate && !locked ? (
                          <select
                            value={item.statusSurat}
                            onChange={(e) =>
                              void handleStatusChange(
                                item,
                                e.target.value as StatusSuratKeluar
                              )
                            }
                            className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                          >
                            {STATUS_SURAT_KELUAR_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusKeluarLabel status={item.statusSurat} />
                        )}
                      </td>
                      {isAdmin && (
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          {deletingId === item.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDelete(item)}
                                className="px-2 py-1 text-xs font-semibold text-white bg-red-700 rounded"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingId(null)}
                                className="px-2 py-1 text-xs text-slate-600 bg-slate-100 rounded"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeletingId(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                              aria-label="Hapus surat keluar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
