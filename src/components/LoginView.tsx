import {
  AlertCircle,
  ArrowRight,
  Clock,
  FileSpreadsheet,
  FileText,
  Lock,
} from 'lucide-react';

interface LoginViewProps {
  onSignIn: () => void;
  loading: boolean;
  error: string | null;
}

export function LoginView({ onSignIn, loading, error }: LoginViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <svg
              viewBox="0 0 36 36"
              className="w-8 h-8 text-emerald-800 shrink-0"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1.5"
                y="1.5"
                width="33"
                height="33"
                rx="7"
                stroke="currentColor"
                strokeWidth="2"
                fill="#ECFDF5"
              />
              <path
                d="M18 8C13.5 11.2 11.5 15.8 13.2 20.8C14.3 24 16.5 26 18 27.5C19.5 26 21.7 24 22.8 20.8C24.5 15.8 22.5 11.2 18 8Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M18 12.5V27.5M18 18L21.5 15M18 21.5L14.5 18.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              SI-PERSURATAN UPT Pelatihan Pertanian
            </span>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium text-emerald-800 mb-3">
            Sistem Administrasi Persuratan Daring · UPT Pelatihan Pertanian
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight mb-5 text-balance">
            Penomoran Agenda Otomatis, Disposisi Real-Time, dan Ekspor Dokumen Terpadu.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl mb-8">
            Dirancang untuk tenaga administrasi UPT Pelatihan Pertanian agar
            penomoran agenda surat masuk (<span className="font-mono">000.5.8.1/xxx/110.66/2026</span>)
            dan penomoran surat keluar sesuai urutan tanggal tetap berjalan lancar
            secara daring maupun saat WFH.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 border-t border-slate-200">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Format Agenda & Surat Keluar Otomatis
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Nomor agenda 000.5.8.1/xxx/110.66/2026 dan surat keluar sesuai
                  urutan tanggal terbentuk otomatis bebas duplikasi.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Cetak & Draft Lembar Disposisi (.docx)
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Lembar disposisi dapat dicetak langsung atau diunduh sebagai
                  draft dokumen Word (.docx), disertai notifikasi web otomatis.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Akses Terbatas Admin & User Terdaftar
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Hanya dapat diakses oleh 1 tenaga administrasi utama dan
                  pengguna yang telah diberikan izin akses.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileSpreadsheet className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Laporan Bulanan Siap Unduh (.xlsx)
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Rekapitulasi surat masuk, disposisi, dan surat keluar tersusun rapi
                  dalam file Excel kapan saja.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex items-center">
          <div className="w-full bg-white border border-slate-200 rounded-xl p-8">
            <h2 className="font-display text-xl font-semibold text-slate-900 mb-2">
              Masuk ke Portal Administrasi
            </h2>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              Gunakan akun Google tenaga administrasi atau pengguna yang telah
              diberikan izin akses oleh pengelola.
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <span>
                {loading ? 'Menghubungkan Akun...' : 'Masuk dengan Akun Google'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
              <p>Penerima Disposisi pada Lembar Disposisi:</p>
              <p className="text-slate-700 leading-relaxed">
                Kepala Sub Bag Tata Usaha · Kepala Seksi Pelatihan · Kepala Seksi
                Pengembangan Pelatihan · Koordinator Widyaiswara
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>UPT Pelatihan Pertanian · Sistem Informasi Persuratan Daring</span>
          <span>Sinkronisasi Real-Time Web</span>
        </div>
      </footer>
    </div>
  );
}
