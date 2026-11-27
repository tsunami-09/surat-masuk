import { LogOut, ShieldAlert } from 'lucide-react';
import type { StaffProfile } from '../types/correspondence';

interface PendingApprovalViewProps {
  profile: StaffProfile;
  email: string;
  onSignOut: () => void;
}

export function PendingApprovalView({
  profile,
  email,
  onSignOut,
}: PendingApprovalViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900">
              Menunggu Pemberian Akses
            </h1>
            <p className="text-xs text-slate-500">
              {profile.displayName} · {email}
            </p>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed mb-6">
          Aplikasi persuratan UPT Pelatihan Pertanian ini hanya diperuntukkan
          bagi 1 orang tenaga administrasi utama dan pengguna yang secara khusus
          diberikan akses. Akun Anda belum diizinkan untuk membuka dokumen surat.
        </p>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 mb-6 space-y-1">
          <p className="font-medium text-slate-800">Langkah Selanjutnya:</p>
          <p>
            Hubungi Tenaga Administrasi Utama untuk mengaktifkan akses akun Anda
            melalui menu Kelola Pengguna. Halaman ini akan terbuka otomatis
            setelah akses diberikan.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" />
          Keluar dari Akun
        </button>
      </div>
    </div>
  );
}
