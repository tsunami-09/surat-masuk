import { useMemo, useState } from 'react';
import { CalendarClock, X } from 'lucide-react';
import {
  DATE_PATTERN,
  FIELD_LIMITS,
  KLASIFIKASI_SURAT_OPTIONS,
  SIFAT_SURAT_OPTIONS,
  type CounterDoc,
  type OutgoingLetter,
  type SifatSurat,
  type StaffProfile,
  type UnitRouting,
} from '../types/correspondence';
import {
  computeChronologicalOutgoingNumber,
  getTodayISO,
  parseDateParts,
} from '../lib/numbering';
import { createOutgoingLetterChronological } from '../services/firestoreService';

interface OutgoingLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: StaffProfile;
  routing: UnitRouting | null;
  outgoingLetters: OutgoingLetter[];
  outgoingCounter: CounterDoc | null;
  onSuccess: (nomorSuratKeluar: string) => void;
}

export function OutgoingLetterModal({
  isOpen,
  onClose,
  currentProfile,
  routing,
  outgoingLetters,
  outgoingCounter,
  onSuccess,
}: OutgoingLetterModalProps) {
  const today = getTodayISO();
  const [kodeKlasifikasi, setKodeKlasifikasi] = useState('421');
  const [customKode, setCustomKode] = useState('');
  const [tanggalSurat, setTanggalSurat] = useState(today);
  const [tujuanInstansi, setTujuanInstansi] = useState('');
  const [judulSurat, setJudulSurat] = useState('');
  const [sifatSurat, setSifatSurat] = useState<SifatSurat>('Biasa');
  const [penandatangan, setPenandatangan] = useState(
    'Kepala UPT Pelatihan Pertanian'
  );
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveKode =
    kodeKlasifikasi === 'CUSTOM' ? customKode.trim() || '000' : kodeKlasifikasi;

  const sequencePreview = useMemo(() => {
    const validDate = DATE_PATTERN.test(tanggalSurat) ? tanggalSurat : today;
    const { year } = parseDateParts(validDate);
    const counterForYear =
      outgoingCounter && outgoingCounter.year === year ? outgoingCounter : null;
    return computeChronologicalOutgoingNumber(
      validDate,
      effectiveKode,
      outgoingLetters,
      counterForYear?.lastNumber ?? 0,
      counterForYear?.lastDate ?? ''
    );
  }, [tanggalSurat, effectiveKode, outgoingLetters, outgoingCounter, today]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!effectiveKode) {
      setError('Kode klasifikasi wajib diisi.');
      return;
    }
    if (!DATE_PATTERN.test(tanggalSurat)) {
      setError('Format tanggal surat tidak valid.');
      return;
    }
    if (tujuanInstansi.trim().length < 2) {
      setError('Instansi / pihak tujuan minimal 2 karakter.');
      return;
    }
    if (judulSurat.trim().length < 3) {
      setError('Perihal / judul surat minimal 3 karakter.');
      return;
    }
    if (penandatangan.trim().length < 2) {
      setError('Nama/jabatan penandatangan wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createOutgoingLetterChronological(
        {
          kodeKlasifikasi: effectiveKode,
          tanggalSurat,
          tujuanInstansi,
          judulSurat,
          sifatSurat,
          penandatangan,
          keterangan,
        },
        outgoingLetters,
        currentProfile,
        routing
      );
      setTujuanInstansi('');
      setJudulSurat('');
      setKeterangan('');
      onSuccess(res.nomorSuratKeluar);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menerbitkan nomor surat keluar.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-outgoing-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="modal-outgoing-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Catat & Terbitkan Nomor Surat Keluar
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Nomor surat keluar otomatis disusun sesuai urutan tanggal penerbitan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div
            className={`p-4 rounded-lg border ${
              sequencePreview.isBackdatedInsertion
                ? 'bg-amber-50/70 border-amber-200'
                : 'bg-emerald-50/70 border-emerald-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarClock
                  className={`w-4 h-4 shrink-0 ${
                    sequencePreview.isBackdatedInsertion
                      ? 'text-amber-800'
                      : 'text-emerald-800'
                  }`}
                />
                <span
                  className={`text-xs font-semibold ${
                    sequencePreview.isBackdatedInsertion
                      ? 'text-amber-900'
                      : 'text-emerald-900'
                  }`}
                >
                  Pratinjau Nomor Surat Keluar Otomatis
                </span>
              </div>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-950 bg-white px-3 py-1.5 rounded-md border border-slate-200">
                {sequencePreview.formattedNumber}
              </span>
            </div>
            <p
              className={`text-xs mt-2 ${
                sequencePreview.isBackdatedInsertion
                  ? 'text-amber-800'
                  : 'text-emerald-800'
              }`}
            >
              {sequencePreview.explanation}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal Surat *
              </label>
              <input
                type="date"
                required
                value={tanggalSurat}
                onChange={(e) => setTanggalSurat(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kode Klasifikasi Surat *
              </label>
              <select
                value={kodeKlasifikasi}
                onChange={(e) => setKodeKlasifikasi(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              >
                {KLASIFIKASI_SURAT_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
                <option value="CUSTOM">Kode Klasifikasi Lainnya...</option>
              </select>
            </div>

            {kodeKlasifikasi === 'CUSTOM' && (
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Masukkan Kode Klasifikasi Kustom *
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.kodeKlasifikasiMax}
                  value={customKode}
                  onChange={(e) => setCustomKode(e.target.value)}
                  placeholder="Contoh: 521.1 atau B-400"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
            )}

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tujuan Instansi / Penerima *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.instansiMax}
                value={tujuanInstansi}
                onChange={(e) => setTujuanInstansi(e.target.value)}
                placeholder="Contoh: Kepala Balai Penyuluhan Pertanian Kecamatan"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Judul / Perihal Surat Keluar *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.judulSuratMax}
                value={judulSurat}
                onChange={(e) => setJudulSurat(e.target.value)}
                placeholder="Contoh: Undangan Pelatihan Teknis Budidaya Padi Organik"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Sifat Surat *
              </label>
              <select
                value={sifatSurat}
                onChange={(e) => setSifatSurat(e.target.value as SifatSurat)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              >
                {SIFAT_SURAT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Penandatangan *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.penandatanganMax}
                value={penandatangan}
                onChange={(e) => setPenandatangan(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Keterangan Tambahan (Opsional)
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.keteranganMax}
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Catatan pengiriman, lampiran, atau arsip..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {submitting
                ? 'Menerbitkan Nomor...'
                : 'Terbitkan & Simpan Nomor Surat'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
