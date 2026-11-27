import type { Timestamp } from 'firebase/firestore';

export type StaffRole = 'admin' | 'authorized' | 'pending';

export type SifatSurat = 'Biasa' | 'Penting' | 'Segera' | 'Rahasia';

export type StatusDisposisi =
  | 'Menunggu Disposisi'
  | 'Didisposisikan'
  | 'Diproses'
  | 'Selesai';

export const DISPOSITION_UNITS = [
  'Kepala Sub Bag Tata Usaha',
  'Kepala Seksi Pelatihan',
  'Kepala Seksi Pengembangan Pelatihan',
  'Koordinator Widyaiswara',
] as const;

export type DispositionUnit = (typeof DISPOSITION_UNITS)[number];

export const SIFAT_SURAT_OPTIONS: SifatSurat[] = [
  'Biasa',
  'Penting',
  'Segera',
  'Rahasia',
];

export const STATUS_DISPOSISI_OPTIONS: StatusDisposisi[] = [
  'Menunggu Disposisi',
  'Didisposisikan',
  'Diproses',
  'Selesai',
];

export const ROLE_META: Record<
  StaffRole,
  { label: string; unitLabel: string; description: string }
> = {
  admin: {
    label: 'Tenaga Administrasi Utama',
    unitLabel: 'Tenaga Administrasi UPT Pelatihan Pertanian',
    description:
      'Pengelola utama sistem: mencatat & memberi nomor agenda surat masuk, mengelola lembar disposisi, mengunduh laporan Excel/Word, dan memberikan atau mencabut akses pengguna.',
  },
  authorized: {
    label: 'Pengguna Diberi Akses',
    unitLabel: 'Pengguna Terdaftar UPT Pelatihan Pertanian',
    description:
      'Pengguna yang diberi izin oleh Tenaga Administrasi untuk mengakses surat masuk, disposisi, dan laporan bulanan.',
  },
  pending: {
    label: 'Belum Diberi Akses',
    unitLabel: 'Menunggu Izin Akses',
    description:
      'Akun belum diberikan akses oleh Tenaga Administrasi Utama dan tidak dapat melihat atau mengubah dokumen.',
  },
};

export const DISPOSITION_INSTRUCTION_PRESETS = [
  'Untuk diketahui dan ditindaklanjuti sesuai ketentuan.',
  'Mohon hadiri / wakili sesuai jadwal.',
  'Koordinasikan dengan seksi terkait.',
  'Pelajari dan siapkan bahan tanggapan.',
  'Arsipkan sebagai dokumen referensi.',
];

// Blueprint validation constants (synchronized with firebase-blueprint.json & firestore.rules)
export const FIELD_LIMITS = {
  instansiMax: 200,
  nomorSuratMax: 120,
  judulSuratMax: 300,
  ringkasanMax: 1000,
  isiDisposisiMax: 1000,
  catatanMax: 1000,
  displayNameMax: 120,
} as const;

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface StaffProfile {
  uid: string;
  displayName: string;
  role: StaffRole;
  unitLabel: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserPrivate {
  uid: string;
  email: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UnitRouting {
  adminUids: string[];
  authorizedUserUids: string[];
  updatedByUid: string;
  updatedAt?: Timestamp | null;
}

export interface CounterDoc {
  type: 'incoming';
  year: number;
  lastNumber: number;
  lastDate: string;
  updatedByUid: string;
  updatedAt?: Timestamp | null;
}

export interface IncomingLetter {
  id: string;
  nomorAgenda: string;
  nomorUrut: number;
  tahun: number;
  bulan: number;
  instansiPengirim: string;
  nomorSuratMasuk: string;
  tanggalSurat: string;
  tanggalDiterima: string;
  sifatSurat: SifatSurat;
  judulSurat: string;
  ringkasan: string;
  penerimaDisposisi: DispositionUnit[];
  isiDisposisi: string;
  statusDisposisi: StatusDisposisi;
  catatanTindakLanjut: string;
  didisposisikanOleh: string;
  createdByUid: string;
  createdByName: string;
  authorizedUids: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
