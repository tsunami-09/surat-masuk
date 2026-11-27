import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import {
  formatAgendaNumber,
  getTodayISO,
  parseDateParts,
} from '../lib/numbering';
import {
  FIELD_LIMITS,
  ROLE_META,
  type CounterDoc,
  type DispositionUnit,
  type IncomingLetter,
  type SifatSurat,
  type StaffProfile,
  type StaffRole,
  type StatusDisposisi,
  type UnitRouting,
  type UserPrivate,
} from '../types/correspondence';

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function uniqueUids(uids: string[], max = 40): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of uids) {
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= max) break;
    }
  }
  return out;
}

export function computeSharedAuthorizedUids(
  creatorUid: string,
  routing: UnitRouting | null
): string[] {
  const uids: string[] = [creatorUid];
  if (routing) {
    uids.push(...routing.adminUids);
    uids.push(...routing.authorizedUserUids);
  }
  return uniqueUids(uids, 40);
}

export async function ensureUserBootstrap(user: User): Promise<StaffProfile> {
  const profileRef = doc(db, 'staffProfiles', user.uid);
  const privateRef = doc(db, 'userPrivate', user.uid);
  const isBootstrap =
    Boolean(user.emailVerified) &&
    user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;

  let currentPath = `staffProfiles/${user.uid}`;

  try {
    const profileSnap = await getDoc(profileRef);
    const displayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'Pengguna UPT',
      FIELD_LIMITS.displayNameMax
    );

    const allowedProfileKeys = new Set([
      'uid',
      'displayName',
      'role',
      'unitLabel',
      'active',
      'createdAt',
      'updatedAt',
    ]);

    let profile: StaffProfile;
    if (!profileSnap.exists()) {
      const role: StaffRole = isBootstrap ? 'admin' : 'pending';
      const active = isBootstrap;
      const newProfile = {
        uid: user.uid,
        displayName,
        role,
        unitLabel: ROLE_META[role].unitLabel,
        active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, newProfile);
      profile = {
        uid: user.uid,
        displayName,
        role,
        unitLabel: ROLE_META[role].unitLabel,
        active,
      };
    } else {
      const rawData = profileSnap.data();
      profile = rawData as StaffProfile;
      const hasUnexpectedKeys = Object.keys(rawData).some(
        (k) => !allowedProfileKeys.has(k)
      );
      const needsRepair =
        isBootstrap &&
        (profile.role !== 'admin' ||
          !profile.active ||
          profile.uid !== user.uid ||
          profile.unitLabel !== ROLE_META.admin.unitLabel ||
          !rawData.createdAt ||
          hasUnexpectedKeys);
      if (needsRepair) {
        await setDoc(profileRef, {
          uid: user.uid,
          displayName: clampStr(
            profile.displayName || displayName,
            FIELD_LIMITS.displayNameMax
          ),
          role: 'admin',
          unitLabel: ROLE_META.admin.unitLabel,
          active: true,
          createdAt: rawData.createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        profile = {
          uid: user.uid,
          displayName: clampStr(
            profile.displayName || displayName,
            FIELD_LIMITS.displayNameMax
          ),
          role: 'admin',
          unitLabel: ROLE_META.admin.unitLabel,
          active: true,
        };
      }
    }

    currentPath = `userPrivate/${user.uid}`;
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: clampStr(user.email || 'unknown@upt.local', 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (isBootstrap) {
      currentPath = 'unitRouting/default';
      const routingRef = doc(db, 'unitRouting', 'default');
      const routingSnap = await getDoc(routingRef);
      if (!routingSnap.exists()) {
        await setDoc(routingRef, {
          adminUids: [user.uid],
          authorizedUserUids: [],
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        const routingRaw = routingSnap.data();
        const routingData = routingRaw as Partial<UnitRouting>;
        const allowedRoutingKeys = new Set([
          'adminUids',
          'authorizedUserUids',
          'updatedByUid',
          'updatedAt',
        ]);
        const hasLegacyRoutingKeys = Object.keys(routingRaw).some(
          (k) => !allowedRoutingKeys.has(k)
        );
        const needsRepair =
          !Array.isArray(routingData.adminUids) ||
          !Array.isArray(routingData.authorizedUserUids) ||
          !routingData.adminUids.includes(user.uid) ||
          hasLegacyRoutingKeys;
        if (needsRepair) {
          await setDoc(routingRef, {
            adminUids: [user.uid],
            authorizedUserUids: Array.isArray(routingData.authorizedUserUids)
              ? routingData.authorizedUserUids.slice(0, 30)
              : [],
            updatedByUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, currentPath);
  }
}

export function subscribeToMyProfile(
  uid: string,
  onData: (profile: StaffProfile | null) => void
) {
  const ref = doc(db, 'staffProfiles', uid);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? (snap.data() as StaffProfile) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `staffProfiles/${uid}`);
    }
  );
}

export function subscribeToUnitRouting(
  onData: (routing: UnitRouting | null) => void
) {
  const ref = doc(db, 'unitRouting', 'default');
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? (snap.data() as UnitRouting) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'unitRouting/default');
    }
  );
}

export function subscribeToCounter(
  counterId: string,
  onData: (counter: CounterDoc | null) => void
) {
  const ref = doc(db, 'counters', counterId);
  return onSnapshot(
    ref,
    (snap) => {
      onData(snap.exists() ? (snap.data() as CounterDoc) : null);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `counters/${counterId}`);
    }
  );
}

export function subscribeToIncomingLetters(
  uid: string,
  isAdmin: boolean,
  onData: (letters: IncomingLetter[]) => void
) {
  const colRef = collection(db, 'incomingLetters');
  const q = isAdmin
    ? query(colRef)
    : query(colRef, where('authorizedUids', 'array-contains', uid));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<IncomingLetter, 'id'>) })
      );
      items.sort((a, b) => {
        if (b.tahun !== a.tahun) return b.tahun - a.tahun;
        return b.nomorUrut - a.nomorUrut;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'incomingLetters');
    }
  );
}


export function subscribeToAllUsersForAdmin(
  onData: (profiles: StaffProfile[], privateMap: Record<string, UserPrivate>) => void
) {
  let latestProfiles: StaffProfile[] = [];
  let latestPrivate: Record<string, UserPrivate> = {};

  const unsubProfiles = onSnapshot(
    collection(db, 'staffProfiles'),
    (snap) => {
      latestProfiles = snap.docs.map((d) => d.data() as StaffProfile);
      latestProfiles.sort((a, b) => a.displayName.localeCompare(b.displayName));
      onData(latestProfiles, latestPrivate);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'staffProfiles');
    }
  );

  const unsubPrivate = onSnapshot(
    collection(db, 'userPrivate'),
    (snap) => {
      const map: Record<string, UserPrivate> = {};
      for (const d of snap.docs) {
        const item = d.data() as UserPrivate;
        map[item.uid] = item;
      }
      latestPrivate = map;
      onData(latestProfiles, latestPrivate);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'userPrivate');
    }
  );

  return () => {
    unsubProfiles();
    unsubPrivate();
  };
}

export interface CreateIncomingLetterInput {
  instansiPengirim: string;
  nomorSuratMasuk: string;
  tanggalSurat: string;
  tanggalDiterima: string;
  sifatSurat: SifatSurat;
  judulSurat: string;
  ringkasan: string;
  penerimaDisposisi: DispositionUnit[];
  isiDisposisi: string;
}

export async function createIncomingLetterWithAgenda(
  input: CreateIncomingLetterInput,
  currentProfile: StaffProfile,
  routing: UnitRouting | null
): Promise<{ letterId: string; nomorAgenda: string }> {
  const { year, month } = parseDateParts(input.tanggalDiterima);
  const counterId = `sm_${year}`;
  const counterRef = doc(db, 'counters', counterId);
  const newLetterRef = doc(collection(db, 'incomingLetters'));

  const statusDisposisi: StatusDisposisi =
    input.penerimaDisposisi.length > 0 ? 'Didisposisikan' : 'Menunggu Disposisi';

  const authorizedUids = computeSharedAuthorizedUids(
    currentProfile.uid,
    routing
  );

  try {
    const nomorAgenda = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      let nextUrut = 1;
      if (counterSnap.exists()) {
        const data = counterSnap.data() as CounterDoc;
        nextUrut = data.lastNumber + 1;
        tx.update(counterRef, {
          lastNumber: nextUrut,
          lastDate: input.tanggalDiterima,
          updatedByUid: currentProfile.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(counterRef, {
          type: 'incoming',
          year,
          lastNumber: nextUrut,
          lastDate: input.tanggalDiterima,
          updatedByUid: currentProfile.uid,
          updatedAt: serverTimestamp(),
        });
      }

      const agenda = formatAgendaNumber(nextUrut, month, year);
      tx.set(newLetterRef, {
        nomorAgenda: agenda,
        nomorUrut: nextUrut,
        tahun: year,
        bulan: month,
        instansiPengirim: clampStr(input.instansiPengirim, FIELD_LIMITS.instansiMax),
        nomorSuratMasuk: clampStr(input.nomorSuratMasuk, FIELD_LIMITS.nomorSuratMax),
        tanggalSurat: input.tanggalSurat,
        tanggalDiterima: input.tanggalDiterima,
        sifatSurat: input.sifatSurat,
        judulSurat: clampStr(input.judulSurat, FIELD_LIMITS.judulSuratMax),
        ringkasan: clampStr(input.ringkasan, FIELD_LIMITS.ringkasanMax),
        penerimaDisposisi: input.penerimaDisposisi.slice(0, 4),
        isiDisposisi: clampStr(input.isiDisposisi, FIELD_LIMITS.isiDisposisiMax),
        statusDisposisi,
        catatanTindakLanjut: '',
        didisposisikanOleh:
          input.penerimaDisposisi.length > 0 ? currentProfile.displayName : '',
        createdByUid: currentProfile.uid,
        createdByName: clampStr(
          currentProfile.displayName,
          FIELD_LIMITS.displayNameMax
        ),
        authorizedUids,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return agenda;
    });

    return { letterId: newLetterRef.id, nomorAgenda };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'incomingLetters');
  }
}

export async function updateIncomingLetterDisposition(
  letter: IncomingLetter,
  updates: {
    penerimaDisposisi: DispositionUnit[];
    isiDisposisi: string;
    statusDisposisi: StatusDisposisi;
    catatanTindakLanjut: string;
    sifatSurat: SifatSurat;
  },
  currentProfile: StaffProfile,
  routing: UnitRouting | null
): Promise<void> {
  const letterRef = doc(db, 'incomingLetters', letter.id);
  const authorizedUids = computeSharedAuthorizedUids(letter.createdByUid, routing);

  try {
    await updateDoc(letterRef, {
      sifatSurat: updates.sifatSurat,
      penerimaDisposisi: updates.penerimaDisposisi.slice(0, 4),
      isiDisposisi: clampStr(updates.isiDisposisi, FIELD_LIMITS.isiDisposisiMax),
      statusDisposisi: updates.statusDisposisi,
      catatanTindakLanjut: clampStr(
        updates.catatanTindakLanjut,
        FIELD_LIMITS.catatanMax
      ),
      didisposisikanOleh: clampStr(
        currentProfile.displayName,
        FIELD_LIMITS.displayNameMax
      ),
      authorizedUids,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `incomingLetters/${letter.id}`
    );
  }
}

export async function deleteIncomingLetter(letterId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'incomingLetters', letterId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `incomingLetters/${letterId}`
    );
  }
}


export async function grantOrRevokeUserAccess(
  targetProfile: StaffProfile,
  grantAccess: boolean,
  allProfiles: StaffProfile[],
  adminUid: string
): Promise<void> {
  const newRole: StaffRole = grantAccess ? 'authorized' : 'pending';
  const newActive = grantAccess;

  try {
    await updateDoc(doc(db, 'staffProfiles', targetProfile.uid), {
      role: newRole,
      unitLabel: ROLE_META[newRole].unitLabel,
      active: newActive,
      updatedAt: serverTimestamp(),
    });

    const mergedProfiles = allProfiles.map((p) =>
      p.uid === targetProfile.uid
        ? { ...p, role: newRole, active: newActive }
        : p
    );

    const routingPayload = {
      adminUids: [adminUid],
      authorizedUserUids: uniqueUids(
        mergedProfiles
          .filter((p) => p.active && p.role === 'authorized')
          .map((p) => p.uid),
        30
      ),
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    };

    const routingRef = doc(db, 'unitRouting', 'default');
    await setDoc(routingRef, routingPayload);

    const routingForCompute: UnitRouting = {
      ...routingPayload,
      updatedAt: null,
    };

    const incomingSnap = await getDocs(collection(db, 'incomingLetters'));

    const batch = writeBatch(db);
    let ops = 0;

    for (const d of incomingSnap.docs) {
      const data = d.data() as Omit<IncomingLetter, 'id'>;
      batch.update(d.ref, {
        authorizedUids: computeSharedAuthorizedUids(
          data.createdByUid,
          routingForCompute
        ),
        updatedAt: serverTimestamp(),
      });
      ops++;
    }

    if (ops > 0) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `staffProfiles/${targetProfile.uid}`
    );
  }
}

export async function seedSampleCorrespondenceData(
  currentProfile: StaffProfile,
  routing: UnitRouting | null
): Promise<void> {
  const today = getTodayISO();
  const { year } = parseDateParts(today);

  const existingIn = await getDocs(collection(db, 'incomingLetters'));
  if (!existingIn.empty) {
    return;
  }

  const samplesIn: CreateIncomingLetterInput[] = [
    {
      instansiPengirim: 'Badan Penyuluhan dan Pengembangan SDM Pertanian (BPPSDMP)',
      nomorSuratMasuk: 'B-1142/SM.210/I/11/2026',
      tanggalSurat: `${year}-11-20`,
      tanggalDiterima: `${year}-11-21`,
      sifatSurat: 'Penting',
      judulSurat:
        'Pedoman Penyelenggaraan Pelatihan Vokasi Pertanian Terpadu Tahun Anggaran 2027',
      ringkasan:
        'Penyampaian acuan kurikulum pelatihan teknis budidaya hortikultura dan penyusunan rencana kerja anggaran pelatihan tahun 2027.',
      penerimaDisposisi: [
        'Kepala Seksi Pelatihan',
        'Kepala Seksi Pengembangan Pelatihan',
      ],
      isiDisposisi: 'Pelajari dan siapkan bahan koordinasi jadwal pelatihan 2027.',
    },
    {
      instansiPengirim: 'Dinas Pertanian dan Ketahanan Pangan Provinsi',
      nomorSuratMasuk: '520/892/DISPERTA/2026',
      tanggalSurat: `${year}-11-24`,
      tanggalDiterima: `${year}-11-25`,
      sifatSurat: 'Segera',
      judulSurat:
        'Permohonan Narasumber Widyaiswara untuk Bimbingan Teknis Pengendalian OPT Padi',
      ringkasan:
        'Permintaan penugasan 2 orang Widyaiswara madya pada kegiatan Bimtek di Kabupaten setempat tanggal 4–5 Desember 2026.',
      penerimaDisposisi: ['Koordinator Widyaiswara', 'Kepala Sub Bag Tata Usaha'],
      isiDisposisi:
        'Koordinasikan penugasan widyaiswara dan siapkan surat tugas administrasi.',
    },
    {
      instansiPengirim: 'Inspektorat Jenderal Kementerian Pertanian',
      nomorSuratMasuk: 'R-045/ITJEN/XI/2026',
      tanggalSurat: `${year}-11-26`,
      tanggalDiterima: `${year}-11-26`,
      sifatSurat: 'Rahasia',
      judulSurat:
        'Evaluasi Kepatuhan Pelaporan Inventarisasi BMN dan Administrasi Kepegawaian Triwulan IV',
      ringkasan:
        'Dokumen evaluasi internal terkait kelengkapan berkas BMN dan kepegawaian.',
      penerimaDisposisi: ['Kepala Sub Bag Tata Usaha'],
      isiDisposisi: 'Tindak lanjuti dan siapkan kelengkapan berkas.',
    },
  ];

  for (const s of samplesIn) {
    await createIncomingLetterWithAgenda(s, currentProfile, routing);
  }
}
