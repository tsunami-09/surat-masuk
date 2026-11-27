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
  computeChronologicalOutgoingNumber,
  formatAgendaNumber,
  getTodayISO,
  parseDateParts,
} from '../lib/numbering';
import {
  FIELD_LIMITS,
  ROLE_META,
  type CounterDoc,
  type DispositionNotification,
  type DispositionUnit,
  type IncomingLetter,
  type OutgoingLetter,
  type SifatSurat,
  type StaffProfile,
  type StaffRole,
  type StatusDisposisi,
  type StatusSuratKeluar,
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
    Boolean(user.emailVerified) && user.email === BOOTSTRAP_ADMIN_EMAIL;

  try {
    const profileSnap = await getDoc(profileRef);
    const displayName = clampStr(
      user.displayName || user.email?.split('@')[0] || 'Pengguna UPT',
      FIELD_LIMITS.displayNameMax
    );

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
      profile = profileSnap.data() as StaffProfile;
    }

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
        const routingData = routingSnap.data() as Partial<UnitRouting>;
        const needsRepair =
          !Array.isArray(routingData.adminUids) ||
          !Array.isArray(routingData.authorizedUserUids) ||
          !routingData.adminUids.includes(user.uid);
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
    handleFirestoreError(error, OperationType.WRITE, `staffProfiles/${user.uid}`);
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

export function subscribeToOutgoingLetters(
  uid: string,
  isAdmin: boolean,
  onData: (letters: OutgoingLetter[]) => void
) {
  const colRef = collection(db, 'outgoingLetters');
  const q = isAdmin
    ? query(colRef)
    : query(colRef, where('authorizedUids', 'array-contains', uid));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map(
        (d) => ({ id: d.id, ...(d.data() as Omit<OutgoingLetter, 'id'>) })
      );
      items.sort((a, b) => {
        if (b.tanggalSurat !== a.tanggalSurat) {
          return b.tanggalSurat.localeCompare(a.tanggalSurat);
        }
        if (b.nomorUrut !== a.nomorUrut) return b.nomorUrut - a.nomorUrut;
        return b.subNomor.localeCompare(a.subNomor);
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'outgoingLetters');
    }
  );
}

export function subscribeToMyNotifications(
  uid: string,
  onData: (items: DispositionNotification[]) => void
) {
  const colRef = collection(db, 'notifications');
  const q = query(colRef, where('recipientUid', '==', uid));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DispositionNotification, 'id'>),
      }));
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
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

    if (input.penerimaDisposisi.length > 0) {
      const notifyUids = uniqueUids(
        [
          ...(routing?.adminUids ?? []),
          ...(routing?.authorizedUserUids ?? []),
        ],
        31
      );
      if (notifyUids.length > 0) {
        const batch = writeBatch(db);
        const targetUnitsLabel = input.penerimaDisposisi.join(', ').slice(0, 80);
        for (const uid of notifyUids) {
          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            recipientUid: uid,
            recipientUnit: targetUnitsLabel,
            letterId: newLetterRef.id,
            nomorAgenda,
            judulSurat: clampStr(input.judulSurat, FIELD_LIMITS.judulSuratMax),
            instansiPengirim: clampStr(
              input.instansiPengirim,
              FIELD_LIMITS.instansiMax
            ),
            sifatSurat: input.sifatSurat,
            isiDisposisi: clampStr(
              input.isiDisposisi || 'Surat masuk baru telah didisposisikan.',
              500
            ),
            createdByUid: currentProfile.uid,
            createdByName: clampStr(
              currentProfile.displayName,
              FIELD_LIMITS.displayNameMax
            ),
            isRead: false,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    }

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
  const newlyAddedUnits = updates.penerimaDisposisi.filter(
    (u) => !letter.penerimaDisposisi.includes(u)
  );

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

    if (newlyAddedUnits.length > 0) {
      const notifyUids = uniqueUids(
        [
          ...(routing?.adminUids ?? []),
          ...(routing?.authorizedUserUids ?? []),
        ],
        31
      );
      if (notifyUids.length > 0) {
        const batch = writeBatch(db);
        const targetUnitsLabel = newlyAddedUnits.join(', ').slice(0, 80);
        for (const uid of notifyUids) {
          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            recipientUid: uid,
            recipientUnit: targetUnitsLabel,
            letterId: letter.id,
            nomorAgenda: letter.nomorAgenda,
            judulSurat: clampStr(letter.judulSurat, FIELD_LIMITS.judulSuratMax),
            instansiPengirim: clampStr(
              letter.instansiPengirim,
              FIELD_LIMITS.instansiMax
            ),
            sifatSurat: updates.sifatSurat,
            isiDisposisi: clampStr(
              updates.isiDisposisi || 'Disposisi surat baru telah ditetapkan.',
              500
            ),
            createdByUid: currentProfile.uid,
            createdByName: clampStr(
              currentProfile.displayName,
              FIELD_LIMITS.displayNameMax
            ),
            isRead: false,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `incomingLetters/${letter.id}`
    );
  }
}

export interface CreateOutgoingLetterInput {
  kodeKlasifikasi: string;
  tanggalSurat: string;
  tujuanInstansi: string;
  judulSurat: string;
  sifatSurat: SifatSurat;
  penandatangan: string;
  keterangan: string;
}

export async function createOutgoingLetterChronological(
  input: CreateOutgoingLetterInput,
  existingLetters: OutgoingLetter[],
  currentProfile: StaffProfile,
  routing: UnitRouting | null
): Promise<{ letterId: string; nomorSuratKeluar: string }> {
  const { year, month } = parseDateParts(input.tanggalSurat);
  const counterId = `sk_${year}`;
  const counterRef = doc(db, 'counters', counterId);
  const newLetterRef = doc(collection(db, 'outgoingLetters'));

  const authorizedUids = computeSharedAuthorizedUids(
    currentProfile.uid,
    routing
  );

  try {
    const nomorSuratKeluar = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const counterData = counterSnap.exists()
        ? (counterSnap.data() as CounterDoc)
        : null;

      const seq = computeChronologicalOutgoingNumber(
        input.tanggalSurat,
        input.kodeKlasifikasi,
        existingLetters,
        counterData?.lastNumber ?? 0,
        counterData?.lastDate ?? ''
      );

      if (!seq.isBackdatedInsertion) {
        if (counterSnap.exists()) {
          tx.update(counterRef, {
            lastNumber: seq.nomorUrut,
            lastDate: input.tanggalSurat,
            updatedByUid: currentProfile.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(counterRef, {
            type: 'outgoing',
            year,
            lastNumber: seq.nomorUrut,
            lastDate: input.tanggalSurat,
            updatedByUid: currentProfile.uid,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(newLetterRef, {
        nomorSuratKeluar: seq.formattedNumber,
        kodeKlasifikasi: clampStr(
          input.kodeKlasifikasi,
          FIELD_LIMITS.kodeKlasifikasiMax
        ),
        nomorUrut: seq.nomorUrut,
        subNomor: seq.subNomor,
        tanggalSurat: input.tanggalSurat,
        tahun: year,
        bulan: month,
        tujuanInstansi: clampStr(input.tujuanInstansi, FIELD_LIMITS.instansiMax),
        judulSurat: clampStr(input.judulSurat, FIELD_LIMITS.judulSuratMax),
        sifatSurat: input.sifatSurat,
        penandatangan: clampStr(
          input.penandatangan,
          FIELD_LIMITS.penandatanganMax
        ),
        statusSurat: 'Terdaftar' as StatusSuratKeluar,
        keterangan: clampStr(input.keterangan, FIELD_LIMITS.keteranganMax),
        createdByUid: currentProfile.uid,
        createdByName: clampStr(
          currentProfile.displayName,
          FIELD_LIMITS.displayNameMax
        ),
        authorizedUids,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return seq.formattedNumber;
    });

    return { letterId: newLetterRef.id, nomorSuratKeluar };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'outgoingLetters');
  }
}

export async function updateOutgoingLetterStatus(
  letterId: string,
  statusSurat: StatusSuratKeluar
): Promise<void> {
  const ref = doc(db, 'outgoingLetters', letterId);
  try {
    await updateDoc(ref, {
      statusSurat,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `outgoingLetters/${letterId}`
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

export async function deleteOutgoingLetter(letterId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'outgoingLetters', letterId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `outgoingLetters/${letterId}`
    );
  }
}

export async function markNotificationRead(notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notifId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `notifications/${notifId}`
    );
  }
}

export async function markAllNotificationsRead(
  notifs: DispositionNotification[]
): Promise<void> {
  const unread = notifs.filter((n) => !n.isRead);
  if (unread.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const n of unread) {
      batch.update(doc(db, 'notifications', n.id), { isRead: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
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
    const outgoingSnap = await getDocs(collection(db, 'outgoingLetters'));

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

    for (const d of outgoingSnap.docs) {
      const data = d.data() as Omit<OutgoingLetter, 'id'>;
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
  const existingOut = await getDocs(collection(db, 'outgoingLetters'));
  if (!existingIn.empty || !existingOut.empty) {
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

  const samplesOut: CreateOutgoingLetterInput[] = [
    {
      kodeKlasifikasi: '421',
      tanggalSurat: `${year}-11-18`,
      tujuanInstansi: 'Balai Besar Pelatihan Pertanian (BBPP) Lembang',
      judulSurat:
        'Permohonan Sinkronisasi Modul Pelatihan Kewirausahaan Petani Milenial',
      sifatSurat: 'Biasa',
      penandatangan: 'Kepala UPT Pelatihan Pertanian',
      keterangan: 'Terkirim via pos & surat elektronik resmi.',
    },
    {
      kodeKlasifikasi: '005',
      tanggalSurat: `${year}-11-25`,
      tujuanInstansi: 'Seluruh Kepala Seksi & Koordinator Widyaiswara UPT',
      judulSurat:
        'Undangan Rapat Evaluasi Kurikulum Pelatihan Teknis dan Rencana Kerja Akhir Tahun',
      sifatSurat: 'Penting',
      penandatangan: 'Kepala UPT Pelatihan Pertanian',
      keterangan: 'Rapat dilaksanakan di Ruang Rapat Utama UPT.',
    },
  ];

  let createdOutList: OutgoingLetter[] = [];
  for (const o of samplesOut) {
    const res = await createOutgoingLetterChronological(
      o,
      createdOutList,
      currentProfile,
      routing
    );
    const { year: y, month: m } = parseDateParts(o.tanggalSurat);
    createdOutList = [
      ...createdOutList,
      {
        id: res.letterId,
        nomorSuratKeluar: res.nomorSuratKeluar,
        kodeKlasifikasi: o.kodeKlasifikasi,
        nomorUrut: createdOutList.length + 1,
        subNomor: '',
        tanggalSurat: o.tanggalSurat,
        tahun: y,
        bulan: m,
        tujuanInstansi: o.tujuanInstansi,
        judulSurat: o.judulSurat,
        sifatSurat: o.sifatSurat,
        penandatangan: o.penandatangan,
        statusSurat: 'Terdaftar',
        keterangan: o.keterangan,
        createdByUid: currentProfile.uid,
        createdByName: currentProfile.displayName,
        authorizedUids: [currentProfile.uid],
      },
    ];
  }
}
