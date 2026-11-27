import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  DATE_PATTERN,
  DISPOSITION_INSTRUCTION_PRESETS,
  DISPOSITION_UNITS,
  FIELD_LIMITS,
  SIFAT_SURAT_OPTIONS,
  type CounterDoc,
  type DispositionUnit,
  type SifatSurat,
  type StaffProfile,
  type UnitRouting,
} from '../types/correspondence';
import { formatAgendaNumber, getTodayISO, parseDateParts } from '../lib/numbering';
import { createIncomingLetterWithAgenda } from '../services/firestoreService';

interface IncomingLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: StaffProfile;
  routing: UnitRouting | null;
  incomingCounter: CounterDoc | null;
  onSuccess: (nomorAgenda: string) => void;
}

export function IncomingLetterModal({
  isOpen,
  onClose,
  currentProfile,
  routing,
  incomingCounter,
  onSuccess,
}: IncomingLetterModalProps) {
  const today = getTodayISO();
  const [instansiPengirim, setInstansiPengirim] = useState('');
  const [nomorSuratMasuk, setNomorSuratMasuk] = useState('');
  const [tanggalSurat, setTanggalSurat] = useState(today);
  const [tanggalDiterima, setTanggalDiterima] = useState(today);
  const [sifatSurat, setSifatSurat] = useState<SifatSurat>('Biasa');
  const [judulSurat, setJudulSurat] = useState('');
  const [ringkasan, setRingkasan] = useState('');
  const [penerimaDisposisi, setPenerimaDisposisi] = useState<DispositionUnit[]>(
    []
  );
  const [isiDisposisi, setIsiDisposisi] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewAgenda = useMemo(() => {
    const { year, month } = parseDateParts(
      DATE_PATTERN.test(tanggalDiterima) ? tanggalDiterima : today
    );
    const nextUrut =
      incomingCounter && incomingCounter.year === year
        ? incomingCounter.lastNumber + 1
        : 1;
    return formatAgendaNumber(nextUrut, month, year);
  }, [incomingCounter, tanggalDiterima, today]);

  if (!isOpen) return null;

  const toggleUnit = (unit: DispositionUnit) => {
    setPenerimaDisposisi((prev) =>
      prev.includes(unit) ? prev.filter((u) => u !== unit) : [...prev, unit]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (instansiPengirim.trim().length < 2) {
      setError('Instansi pengirim minimal 2 karakter.');
      return;
    }
    if (!nomorSuratMasuk.trim()) {
      setError('Nomor surat masuk wajib diisi.');
      return;
    }
    if (!DATE_PATTERN.test(tanggalSurat) || !DATE_PATTERN.test(tanggalDiterima)) {
      setError('Format tanggal surat dan tanggal diterima harus valid.');
      return;
    }
    if (judulSurat.trim().length < 3) {
      setError('Judul / perihal surat minimal 3 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createIncomingLetterWithAgenda(
        {
          instansiPengirim,
          nomorSuratMasuk,
          tanggalSurat,
          tanggalDiterima,
          sifatSurat,
          judulSurat,
          ringkasan,
          penerimaDisposisi,
          isiDisposisi,
        },
        currentProfile,
        routing
      );
      setInstansiPengirim('');
      setNomorSuratMasuk('');
      setJudulSurat('');
      setRingkasan('');
      setPenerimaDisposisi([]);
      setIsiDisposisi('');
      onSuccess(result.nomorAgenda);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan surat masuk.'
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
      aria-labelledby="modal-incoming-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="modal-incoming-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Catat Surat Masuk & Penomoran Agenda Otomatis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Nomor agenda diterbitkan secara otomatis & atomik agar bebas duplikasi saat WFH.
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
          <div className="p-4 rounded-lg bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-900">
                Pratinjau Nomor Agenda Surat Masuk Otomatis
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Nomor final ditetapkan secara berurutan oleh server saat disimpan.
              </p>
            </div>
            <span className="font-mono tabular-nums text-sm font-semibold text-emerald-950 bg-white px-3 py-1.5 rounded-md border border-emerald-200">
              {previewAgenda}
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Instansi Pengirim *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.instansiMax}
                value={instansiPengirim}
                onChange={(e) => setInstansiPengirim(e.target.value)}
                placeholder="Contoh: Dinas Pertanian Provinsi"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nomor Surat Masuk (dari Pengirim) *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.nomorSuratMax}
                value={nomorSuratMasuk}
                onChange={(e) => setNomorSuratMasuk(e.target.value)}
                placeholder="Contoh: 520/114/DISPERTA/2026"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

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
                Tanggal Surat Diterima *
              </label>
              <input
                type="date"
                required
                value={tanggalDiterima}
                onChange={(e) => setTanggalDiterima(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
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
              {sifatSurat === 'Rahasia' && (
                <p className="text-xs text-red-700 mt-1">
                  Surat ditandai Rahasia dan hanya dapat diakses oleh Tenaga
                  Administrasi serta pengguna yang diberi izin.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Judul / Perihal Surat *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.judulSuratMax}
                value={judulSurat}
                onChange={(e) => setJudulSurat(e.target.value)}
                placeholder="Ringkasan judul atau perihal surat"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Ringkasan Isi Surat (Opsional)
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.ringkasanMax}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              placeholder="Catatan singkat isi surat untuk memudahkan disposisi..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
            />
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-semibold text-slate-800">
                Penerima Disposisi (Opsional — Memicu Notifikasi Web Otomatis)
              </label>
              <span className="text-xs text-slate-500">
                Dapat diisi sekarang atau menyusul
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              {DISPOSITION_UNITS.map((unit) => {
                const checked = penerimaDisposisi.includes(unit);
                return (
                  <label
                    key={unit}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-50 border-emerald-700 text-emerald-950 font-medium'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleUnit(unit)}
                      className="w-4 h-4 accent-emerald-800 rounded"
                    />
                    <span className="truncate">{unit}</span>
                  </label>
                );
              })}
            </div>

            {penerimaDisposisi.length > 0 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-slate-700">
                    Instruksi / Isi Disposisi
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setIsiDisposisi(e.target.value);
                    }}
                    className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2 py-1"
                  >
                    <option value="">Pilih templat instruksi...</option>
                    {DISPOSITION_INSTRUCTION_PRESETS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.isiDisposisiMax}
                  value={isiDisposisi}
                  onChange={(e) => setIsiDisposisi(e.target.value)}
                  placeholder="Tuliskan arahan disposisi untuk penerima terkait..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                />
              </div>
            )}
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
                ? 'Menyimpan & Menerbitkan Nomor...'
                : 'Simpan & Terbitkan Nomor Agenda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
