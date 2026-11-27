import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Send,
  Zap,
} from 'lucide-react';
import type {
  SifatSurat,
  StatusDisposisi,
  StatusSuratKeluar,
} from '../types/correspondence';

export function SifatSuratLabel({ sifat }: { sifat: SifatSurat }) {
  if (sifat === 'Rahasia') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <Lock className="w-3.5 h-3.5 shrink-0" />
        Rahasia
      </span>
    );
  }
  if (sifat === 'Segera') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Zap className="w-3.5 h-3.5 shrink-0" />
        Segera
      </span>
    );
  }
  if (sifat === 'Penting') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
        Penting
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />
      Biasa
    </span>
  );
}

export function StatusDisposisiLabel({ status }: { status: StatusDisposisi }) {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Selesai
      </span>
    );
  }
  if (status === 'Diproses') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Diproses
      </span>
    );
  }
  if (status === 'Didisposisikan') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Send className="w-3.5 h-3.5 shrink-0" />
        Didisposisikan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
      Menunggu Disposisi
    </span>
  );
}

export function StatusKeluarLabel({ status }: { status: StatusSuratKeluar }) {
  if (status === 'Terkirim') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Terkirim
      </span>
    );
  }
  if (status === 'Arsip') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
        <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />
        Arsip
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      Terdaftar
    </span>
  );
}
