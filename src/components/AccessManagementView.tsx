import { useState } from 'react';
import { ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import {
  ROLE_META,
  type StaffProfile,
  type UserPrivate,
} from '../types/correspondence';
import { grantOrRevokeUserAccess } from '../services/firestoreService';

interface AccessManagementViewProps {
  profiles: StaffProfile[];
  privateMap: Record<string, UserPrivate>;
  currentProfile: StaffProfile;
  onUpdated: (message: string) => void;
}

export function AccessManagementView({
  profiles,
  privateMap,
  currentProfile,
  onUpdated,
}: AccessManagementViewProps) {
  const [savingUid, setSavingUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleToggleAccess = async (
    target: StaffProfile,
    grantAccess: boolean
  ) => {
    setError(null);
    setSavingUid(target.uid);
    try {
      await grantOrRevokeUserAccess(
        target,
        grantAccess,
        profiles,
        currentProfile.uid
      );
      onUpdated(
        grantAccess
          ? `Akses diberikan kepada ${target.displayName}.`
          : `Akses dicabut untuk ${target.displayName}.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui izin akses.'
      );
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Pengelolaan Akses Tunggal (1 Tenaga Administrasi & Pengguna Terdaftar)
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Aplikasi ini dibatasi hanya untuk 1 orang Tenaga Administrasi Utama
            dan pengguna yang secara eksplisit Anda berikan akses. Akun baru yang
            masuk tidak dapat membaca atau mencatat surat sebelum diizinkan di
            tabel bawah ini.
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-800" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Daftar Pengguna Terdaftar ({profiles.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Sinkronisasi otomatis ke izin dokumen
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5">Nama Pengguna</th>
                <th className="py-3 px-5">Email Terdaftar</th>
                <th className="py-3 px-5">Status Akses</th>
                <th className="py-3 px-5 text-right">Pengaturan Akses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {profiles.map((p) => {
                const isSelf = p.uid === currentProfile.uid;
                const email = privateMap[p.uid]?.email ?? '-';
                const busy = savingUid === p.uid;
                const hasAccess = p.active && p.role !== 'pending';
                return (
                  <tr key={p.uid}>
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-slate-900 text-sm">
                        {p.displayName}
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-emerald-700">
                            (Tenaga Administrasi Utama)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {ROLE_META[p.role].label}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs text-slate-600">
                      {email}
                    </td>
                    <td className="py-3.5 px-5">
                      {hasAccess ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <UserCheck className="w-3.5 h-3.5" />
                          Diberi Akses
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <UserX className="w-3.5 h-3.5" />
                          Belum Diberi Akses
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      {isSelf ? (
                        <span className="text-xs text-slate-400">
                          Admin Utama
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleToggleAccess(p, !hasAccess)
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-60 ${
                            hasAccess
                              ? 'bg-white border-red-200 text-red-700 hover:bg-red-50'
                              : 'bg-emerald-800 border-emerald-800 text-white hover:bg-emerald-900'
                          }`}
                        >
                          {busy
                            ? 'Memproses...'
                            : hasAccess
                              ? 'Cabut Akses'
                              : 'Berikan Akses'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
