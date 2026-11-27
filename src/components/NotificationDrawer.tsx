import { Bell, CheckCheck, FileText, X } from 'lucide-react';
import type { DispositionNotification } from '../types/correspondence';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/firestoreService';
import { SifatSuratLabel } from './StatusText';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: DispositionNotification[];
  onSelectLetter: (letterId: string) => void;
}

export function NotificationDrawer({
  isOpen,
  onClose,
  notifications,
  onSelectLetter,
}: NotificationDrawerProps) {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleOpenNotification = async (notif: DispositionNotification) => {
    if (!notif.isRead) {
      await markNotificationRead(notif.id);
    }
    onSelectLetter(notif.letterId);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/35 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-drawer-title"
    >
      <div className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2
              id="notif-drawer-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Notifikasi Disposisi Web ({unreadCount} Baru)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pemberitahuan otomatis real-time di portal web (non-seluler).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Tutup panel notifikasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {unreadCount > 0 && (
          <div className="px-5 py-2.5 border-b border-slate-100 bg-slate-50 flex justify-end">
            <button
              type="button"
              onClick={() => void markAllNotificationsRead(notifications)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:text-emerald-950"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Tandai semua sudah dibaca
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-10 text-center">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700">
                Belum ada notifikasi disposisi
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Notifikasi akan muncul otomatis saat ada surat masuk didisposisikan
                ke unit jabatan Anda.
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => void handleOpenNotification(notif)}
                className={`w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors ${
                  !notif.isRead ? 'bg-emerald-50/40' : 'bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono tabular-nums text-xs font-semibold text-emerald-800">
                    {notif.nomorAgenda}
                  </span>
                  <SifatSuratLabel sifat={notif.sifatSurat} />
                </div>
                <p
                  className={`text-sm leading-snug mb-1 ${
                    !notif.isRead
                      ? 'font-semibold text-slate-900'
                      : 'font-medium text-slate-700'
                  }`}
                >
                  {notif.judulSurat}
                </p>
                <p className="text-xs text-slate-500 mb-1.5">
                  Dari: {notif.instansiPengirim} · Untuk: {notif.recipientUnit}
                </p>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 truncate">
                    <FileText className="w-3 h-3 shrink-0" />
                    {notif.isiDisposisi}
                  </span>
                  {!notif.isRead && (
                    <span className="text-emerald-800 font-semibold shrink-0">
                      Baru
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
