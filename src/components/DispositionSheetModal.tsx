import { useEffect, useState } from 'react';
import { FileDown, Printer, Trash2, X } from 'lucide-react';
import {
  DISPOSITION_INSTRUCTION_PRESETS,
  DISPOSITION_UNITS,
  FIELD_LIMITS,
  SIFAT_SURAT_OPTIONS,
  STATUS_DISPOSISI_OPTIONS,
  type DispositionUnit,
  type IncomingLetter,
  type SifatSurat,
  type StaffProfile,
  type StatusDisposisi,
  type UnitRouting,
} from '../types/correspondence';
import { formatIndonesianDate } from '../lib/numbering';
import {
  exportDispositionToDoc,
  exportDispositionToDocx,
} from '../lib/docxExport';
import { exportDispositionToPdf } from '../lib/pdfExport';
import {
  deleteIncomingLetter,
  updateIncomingLetterDisposition,
} from '../services/firestoreService';
import { SifatSuratLabel, StatusDisposisiLabel } from './StatusText';

interface DispositionSheetModalProps {
  letter: IncomingLetter | null;
  onClose: () => void;
  currentProfile: StaffProfile;
  routing: UnitRouting | null;
  onUpdated: (message: string) => void;
}

export function DispositionSheetModal({
  letter,
  onClose,
  currentProfile,
  routing,
  onUpdated,
}: DispositionSheetModalProps) {
  const [sifatSurat, setSifatSurat] = useState<SifatSurat>('Biasa');
  const [penerimaDisposisi, setPenerimaDisposisi] = useState<DispositionUnit[]>(
    []
  );
  const [isiDisposisi, setIsiDisposisi] = useState('');
  const [statusDisposisi, setStatusDisposisi] =
    useState<StatusDisposisi>('Menunggu Disposisi');
  const [catatanTindakLanjut, setCatatanTindakLanjut] = useState('');
  const [saving, setSaving] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<
    'pdf' | 'doc' | 'docx' | null
  >(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (letter) {
      setSifatSurat(letter.sifatSurat);
      setPenerimaDisposisi(letter.penerimaDisposisi);
      setIsiDisposisi(letter.isiDisposisi);
      setStatusDisposisi(letter.statusDisposisi);
      setCatatanTindakLanjut(letter.catatanTindakLanjut);
      setConfirmDelete(false);
      setError(null);
    }
  }, [letter]);

  if (!letter) return null;

  const isAdmin = currentProfile.role === 'admin';
  const canEdit =
    (isAdmin || currentProfile.role === 'authorized') &&
    (letter.statusDisposisi !== 'Selesai' || isAdmin);

  const toggleUnit = (unit: DispositionUnit) => {
    if (!canEdit) return;
    setPenerimaDisposisi((prev) => {
      const next = prev.includes(unit)
        ? prev.filter((u) => u !== unit)
        : [...prev, unit];
      if (next.length > 0 && statusDisposisi === 'Menunggu Disposisi') {
        setStatusDisposisi('Didisposisikan');
      }
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateIncomingLetterDisposition(
        letter,
        {
          penerimaDisposisi,
          isiDisposisi,
          statusDisposisi,
          catatanTindakLanjut,
          sifatSurat,
        },
        currentProfile,
        routing
      );
      onUpdated('Lembar disposisi berhasil diperbarui.');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui lembar disposisi.'
      );
    } finally {
      setSaving(false);
    }
  };

  const buildSnapshotLetter = (): IncomingLetter => ({
    ...letter,
    sifatSurat,
    penerimaDisposisi,
    isiDisposisi,
    statusDisposisi,
    catatanTindakLanjut,
  });

  const handleExport = async (format: 'pdf' | 'doc' | 'docx') => {
    setExportingFormat(format);
    setError(null);
    try {
      const snapshotLetter = buildSnapshotLetter();
      if (format === 'pdf') {
        const filename = exportDispositionToPdf(snapshotLetter);
        onUpdated(`Lembar Disposisi PDF diunduh: ${filename}`);
      } else if (format === 'doc') {
        const filename = exportDispositionToDoc(snapshotLetter);
        onUpdated(`Lembar Disposisi DOC diunduh: ${filename}`);
      } else {
        const filename = await exportDispositionToDocx(snapshotLetter);
        onUpdated(`Draft Lembar Disposisi DOCX diunduh: ${filename}`);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Gagal membuat file .${format}.`
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDelete = async () => {
    if (!isAdmin) return;
    setSaving(true);
    try {
      await deleteIncomingLetter(letter.id);
      onUpdated(`Surat agenda ${letter.nomorAgenda} telah dihapus.`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus surat.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="disposisi-sheet-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl my-6 overflow-hidden print-only-sheet">
        <div className="no-print px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <h2
              id="disposisi-sheet-title"
              className="font-display text-base font-semibold text-slate-900 truncate"
            >
              Lembar Disposisi Surat Masuk
            </h2>
            <span className="text-slate-300" aria-hidden="true">
              /
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-emerald-800 truncate">
              {letter.nomorAgenda}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleExport('pdf')}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <FileDown className="w-3.5 h-3.5" />
              {exportingFormat === 'pdf' ? 'Menyiapkan PDF...' : 'Unduh PDF'}
            </button>
            <button
              type="button"
              onClick={() => void handleExport('doc')}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-900 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <FileDown className="w-3.5 h-3.5" />
              {exportingFormat === 'doc' ? 'Menyiapkan DOC...' : 'Unduh DOC'}
            </button>
            <button
              type="button"
              onClick={() => void handleExport('docx')}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <FileDown className="w-3.5 h-3.5" />
              {exportingFormat === 'docx' ? 'Menyiapkan DOCX...' : 'Unduh DOCX'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors"
              aria-label="Tutup lembar disposisi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="p-6 sm:p-8 space-y-6">
          <div className="border-b-2 border-slate-900 pb-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                Pemerintah / Kementerian Pertanian
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                UPT PELATIHAN PERTANIAN
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Lembar Disposisi Resmi · Sistem Persuratan Daring
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Nomor Agenda Surat Masuk</p>
              <p className="font-mono tabular-nums text-base font-bold text-slate-900">
                {letter.nomorAgenda}
              </p>
            </div>
          </div>

          {error && (
            <div className="no-print p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="border border-slate-300 rounded-lg overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-300 border-b border-slate-300">
              <div className="p-3.5">
                <p className="text-xs text-slate-500">Instansi Pengirim</p>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {letter.instansiPengirim}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-xs text-slate-500">Nomor Surat Masuk</p>
                <p className="text-sm font-mono font-medium text-slate-900 mt-0.5">
                  {letter.nomorSuratMasuk}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 border-b border-slate-300">
              <div className="p-3.5">
                <p className="text-xs text-slate-500">Tanggal Surat</p>
                <p className="text-sm font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatIndonesianDate(letter.tanggalSurat)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-xs text-slate-500">Tanggal Surat Diterima</p>
                <p className="text-sm font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatIndonesianDate(letter.tanggalDiterima)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-xs text-slate-500 mb-1">Sifat Surat</p>
                {canEdit ? (
                  <select
                    value={sifatSurat}
                    onChange={(e) => setSifatSurat(e.target.value as SifatSurat)}
                    className="no-print w-full px-2.5 py-1 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md"
                  >
                    {SIFAT_SURAT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <SifatSuratLabel sifat={letter.sifatSurat} />
                )}
                <span className="hidden print:inline text-sm font-semibold text-slate-900">
                  {sifatSurat}
                </span>
              </div>
            </div>

            <div className="p-3.5 border-b border-slate-300">
              <p className="text-xs text-slate-500">Judul / Perihal Surat</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                {letter.judulSurat}
              </p>
              {letter.ringkasan && (
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {letter.ringkasan}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-300">
              <div className="p-4">
                <p className="text-xs font-semibold text-slate-800 mb-2.5">
                  Diteruskan / Penerima Disposisi:
                </p>
                <div className="space-y-2">
                  {DISPOSITION_UNITS.map((unit) => {
                    const checked = penerimaDisposisi.includes(unit);
                    return (
                      <label
                        key={unit}
                        className={`flex items-center gap-2.5 text-sm ${
                          canEdit ? 'cursor-pointer' : 'cursor-default'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!canEdit}
                          onChange={() => toggleUnit(unit)}
                          className="w-4 h-4 accent-emerald-800 rounded"
                        />
                        <span
                          className={
                            checked
                              ? 'font-semibold text-slate-900'
                              : 'text-slate-600'
                          }
                        >
                          {unit}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Isi / Arahan Disposisi:
                    </p>
                    {canEdit && (
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) setIsiDisposisi(e.target.value);
                        }}
                        className="no-print text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded px-2 py-0.5"
                      >
                        <option value="">Templat...</option>
                        {DISPOSITION_INSTRUCTION_PRESETS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {canEdit ? (
                    <textarea
                      rows={4}
                      maxLength={FIELD_LIMITS.isiDisposisiMax}
                      value={isiDisposisi}
                      onChange={(e) => setIsiDisposisi(e.target.value)}
                      placeholder="Tuliskan instruksi disposisi..."
                      className="no-print w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                    />
                  ) : null}
                  <p
                    className={`text-sm text-slate-800 leading-relaxed whitespace-pre-wrap ${
                      canEdit ? 'hidden print:block' : 'block'
                    }`}
                  >
                    {isiDisposisi || '-'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Dicatat: {letter.createdByName}
                    {letter.didisposisikanOleh
                      ? ` · Disposisi: ${letter.didisposisikanOleh}`
                      : ''}
                  </span>
                  <StatusDisposisiLabel status={statusDisposisi} />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Status Tindak Lanjut Disposisi
                </label>
                {!canEdit ? (
                  <div className="py-2">
                    <StatusDisposisiLabel status={statusDisposisi} />
                  </div>
                ) : (
                  <select
                    value={statusDisposisi}
                    onChange={(e) =>
                      setStatusDisposisi(e.target.value as StatusDisposisi)
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                  >
                    {STATUS_DISPOSISI_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Catatan Tindak Lanjut Disposisi
                </label>
                <input
                  type="text"
                  disabled={!canEdit}
                  maxLength={FIELD_LIMITS.catatanMax}
                  value={catatanTindakLanjut}
                  onChange={(e) => setCatatanTindakLanjut(e.target.value)}
                  placeholder="Contoh: Surat tugas sudah dibuat / Rapat telah dihadiri..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
            </div>

            {!canEdit && (
              <p className="text-xs text-slate-500">
                Disposisi berstatus Selesai telah dikunci. Hubungi Tenaga
                Administrasi Utama jika diperlukan perubahan.
              </p>
            )}
          </div>

          <div className="no-print pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              {isAdmin && (
                <>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Surat
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-700 font-medium">
                        Yakin hapus permanen?
                      </span>
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={saving}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md"
                      >
                        Ya, Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-md"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Tutup
              </button>
              {canEdit && (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Disposisi'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
