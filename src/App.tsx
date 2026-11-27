import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Bell,
  FilePlus2,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BOOTSTRAP_ADMIN_EMAIL, auth } from './lib/firebase';
import {
  ROLE_META,
  type CounterDoc,
  type DispositionNotification,
  type IncomingLetter,
  type OutgoingLetter,
  type StaffProfile,
  type UnitRouting,
  type UserPrivate,
} from './types/correspondence';
import {
  ensureUserBootstrap,
  seedSampleCorrespondenceData,
  subscribeToAllUsersForAdmin,
  subscribeToCounter,
  subscribeToIncomingLetters,
  subscribeToMyNotifications,
  subscribeToMyProfile,
  subscribeToOutgoingLetters,
  subscribeToUnitRouting,
} from './services/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { PendingApprovalView } from './components/PendingApprovalView';
import { OverviewView } from './components/OverviewView';
import { IncomingLettersView } from './components/IncomingLettersView';
import { OutgoingLettersView } from './components/OutgoingLettersView';
import { MonthlyReportView } from './components/MonthlyReportView';
import { AccessManagementView } from './components/AccessManagementView';
import { IncomingLetterModal } from './components/IncomingLetterModal';
import { OutgoingLetterModal } from './components/OutgoingLetterModal';
import { DispositionSheetModal } from './components/DispositionSheetModal';
import { NotificationDrawer } from './components/NotificationDrawer';

type NavTab = 'overview' | 'incoming' | 'outgoing' | 'reports' | 'access';

function MainApplication() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [routing, setRouting] = useState<UnitRouting | null>(null);
  const [incomingLetters, setIncomingLetters] = useState<IncomingLetter[]>([]);
  const [outgoingLetters, setOutgoingLetters] = useState<OutgoingLetter[]>([]);
  const [notifications, setNotifications] = useState<DispositionNotification[]>(
    []
  );
  const [incomingCounter, setIncomingCounter] = useState<CounterDoc | null>(
    null
  );
  const [outgoingCounter, setOutgoingCounter] = useState<CounterDoc | null>(
    null
  );
  const [allProfiles, setAllProfiles] = useState<StaffProfile[]>([]);
  const [privateMap, setPrivateMap] = useState<Record<string, UserPrivate>>({});

  const [dataLoading, setDataLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [incomingModalOpen, setIncomingModalOpen] = useState(false);
  const [outgoingModalOpen, setOutgoingModalOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [selectedIncoming, setSelectedIncoming] =
    useState<IncomingLetter | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const prevNotifCountRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // 1. Auth listener & initial profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const bootstrapped = await ensureUserBootstrap(user);
          setProfile(bootstrapped);
        } catch (err) {
          setAuthError(
            err instanceof Error ? err.message : 'Gagal memuat profil pengguna.'
          );
        }
      } else {
        setProfile(null);
        setIncomingLetters([]);
        setOutgoingLetters([]);
        setNotifications([]);
        setRouting(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // 2. Profile subscription
  useEffect(() => {
    if (!firebaseUser) return;
    const unsub = subscribeToMyProfile(firebaseUser.uid, (p) => {
      if (p) setProfile(p);
    });
    return () => unsub();
  }, [firebaseUser]);

  // 3. Operational subscriptions once user is active
  const isBootstrapAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    firebaseUser?.email === BOOTSTRAP_ADMIN_EMAIL;
  const isActiveStaff = Boolean(profile?.active && profile?.role !== 'pending');
  const canManageLetters =
    isActiveStaff &&
    (profile?.role === 'admin' || profile?.role === 'authorized');

  useEffect(() => {
    if (!firebaseUser || !isActiveStaff) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const currentYear = new Date().getFullYear();

    const unsubs: (() => void)[] = [];

    unsubs.push(subscribeToUnitRouting((r) => setRouting(r)));
    unsubs.push(
      subscribeToIncomingLetters(firebaseUser.uid, isBootstrapAdmin, (list) => {
        setIncomingLetters(list);
        setDataLoading(false);
      })
    );
    unsubs.push(
      subscribeToMyNotifications(firebaseUser.uid, (notifs) => {
        const unread = notifs.filter((n) => !n.isRead).length;
        if (
          prevNotifCountRef.current !== null &&
          unread > prevNotifCountRef.current
        ) {
          const newest = notifs.find((n) => !n.isRead);
          if (newest) {
            setToastMessage(
              `Disposisi Baru (${newest.nomorAgenda}): ${newest.judulSurat}`
            );
          }
        }
        prevNotifCountRef.current = unread;
        setNotifications(notifs);
      })
    );

    if (canManageLetters) {
      unsubs.push(
        subscribeToOutgoingLetters(
          firebaseUser.uid,
          isBootstrapAdmin,
          (list) => setOutgoingLetters(list)
        )
      );
      unsubs.push(
        subscribeToCounter(`sm_${currentYear}`, (c) => setIncomingCounter(c))
      );
      unsubs.push(
        subscribeToCounter(`sk_${currentYear}`, (c) => setOutgoingCounter(c))
      );
    }

    if (isBootstrapAdmin) {
      unsubs.push(
        subscribeToAllUsersForAdmin((profiles, privMap) => {
          setAllProfiles(profiles);
          setPrivateMap(privMap);
        })
      );
    }

    return () => {
      for (const u of unsubs) u();
    };
  }, [firebaseUser, isActiveStaff, canManageLetters, isBootstrapAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Login dibatalkan atau gagal terhubung ke Google.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSeedSample = async () => {
    if (!profile || profile.role !== 'admin') return;
    setSeeding(true);
    try {
      await seedSampleCorrespondenceData(profile, routing);
      showToast('Contoh data surat masuk, disposisi & surat keluar dimuat.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memuat data contoh.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const navItems = useMemo(() => {
    const items: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] =
      [
        { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
        {
          id: 'incoming',
          label: 'Surat Masuk & Disposisi',
          icon: Inbox,
        },
        { id: 'outgoing', label: 'Surat Keluar', icon: Send },
        {
          id: 'reports',
          label: 'Laporan Bulanan',
          icon: FileSpreadsheet,
        },
      ];
    if (isBootstrapAdmin) {
      items.push({
        id: 'access',
        label: 'Kelola Pengguna',
        icon: ShieldCheck,
      });
    }
    return items;
  }, [isBootstrapAdmin]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-600">Memuat sistem persuratan...</p>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return (
      <LoginView
        onSignIn={handleGoogleSignIn}
        loading={authLoading}
        error={authError}
      />
    );
  }

  if (!profile.active || profile.role === 'pending') {
    return (
      <PendingApprovalView
        profile={profile}
        email={firebaseUser.email || ''}
        onSignOut={handleSignOut}
      />
    );
  }

  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
  const activeTabTitle =
    navItems.find((i) => i.id === activeTab)?.label ?? 'Ringkasan';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Desktop */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-slate-200 shrink-0">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <svg
            viewBox="0 0 36 36"
            className="w-7 h-7 text-emerald-800 shrink-0"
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
          </svg>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-slate-900 truncate">
              SI-PERSURATAN
            </p>
            <p className="text-xs text-slate-500 truncate">
              UPT Pelatihan Pertanian
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-emerald-800' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              {profile.displayName}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {ROLE_META[profile.role].label}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-sm font-bold text-slate-900">
                SI-PERSURATAN
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
                UPT Pelatihan Pertanian
              </span>
              <span
                className="hidden sm:inline text-slate-300"
                aria-hidden="true"
              >
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {activeTabTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setNotifDrawerOpen(true)}
              className="relative inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              aria-label="Buka notifikasi disposisi"
            >
              <Bell className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Notifikasi</span>
              {unreadNotifCount > 0 && (
                <span className="font-mono tabular-nums text-xs font-bold text-emerald-800">
                  ({unreadNotifCount})
                </span>
              )}
            </button>

            {canManageLetters && (
              <button
                type="button"
                onClick={() =>
                  activeTab === 'outgoing'
                    ? setOutgoingModalOpen(true)
                    : setIncomingModalOpen(true)
                }
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>
                  {activeTab === 'outgoing'
                    ? 'Nomor Surat Keluar'
                    : 'Catat Surat Masuk'}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Real-Time Feedback Banner */}
        {toastMessage && (
          <div className="no-print mx-4 sm:mx-8 mt-4 p-3.5 rounded-lg bg-emerald-900 text-white text-xs font-medium flex items-center justify-between gap-4">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-emerald-200 hover:text-white shrink-0"
              aria-label="Tutup pemberitahuan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active View */}
        <main className="no-print flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              currentProfile={profile}
              incomingLetters={incomingLetters}
              outgoingLetters={outgoingLetters}
              notifications={notifications}
              incomingCounter={incomingCounter}
              outgoingCounter={outgoingCounter}
              onNavigate={(t) => setActiveTab(t)}
              onOpenNewIncoming={() => setIncomingModalOpen(true)}
              onOpenNewOutgoing={() => setOutgoingModalOpen(true)}
              onSelectIncoming={(letter) => setSelectedIncoming(letter)}
            />
          )}

          {activeTab === 'incoming' && (
            <IncomingLettersView
              letters={incomingLetters}
              loading={dataLoading}
              currentProfile={profile}
              onOpenNewModal={() => setIncomingModalOpen(true)}
              onSelectLetter={(letter) => setSelectedIncoming(letter)}
              onSeedSample={isBootstrapAdmin ? handleSeedSample : undefined}
              seeding={seeding}
            />
          )}

          {activeTab === 'outgoing' && canManageLetters && (
            <OutgoingLettersView
              letters={outgoingLetters}
              loading={dataLoading}
              currentProfile={profile}
              onOpenNewModal={() => setOutgoingModalOpen(true)}
              onFeedback={showToast}
            />
          )}

          {activeTab === 'reports' && (
            <MonthlyReportView
              incomingLetters={incomingLetters}
              outgoingLetters={outgoingLetters}
              currentProfile={profile}
              onDownloaded={showToast}
            />
          )}

          {activeTab === 'access' && isBootstrapAdmin && (
            <AccessManagementView
              profiles={allProfiles}
              privateMap={privateMap}
              currentProfile={profile}
              onUpdated={showToast}
            />
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <IncomingLetterModal
        isOpen={incomingModalOpen}
        onClose={() => setIncomingModalOpen(false)}
        currentProfile={profile}
        routing={routing}
        incomingCounter={incomingCounter}
        onSuccess={(agenda) =>
          showToast(`Surat masuk dicatat dengan Nomor Agenda: ${agenda}`)
        }
      />

      <OutgoingLetterModal
        isOpen={outgoingModalOpen}
        onClose={() => setOutgoingModalOpen(false)}
        currentProfile={profile}
        routing={routing}
        outgoingLetters={outgoingLetters}
        outgoingCounter={outgoingCounter}
        onSuccess={(noKeluar) =>
          showToast(`Nomor Surat Keluar diterbitkan: ${noKeluar}`)
        }
      />

      <DispositionSheetModal
        letter={selectedIncoming}
        onClose={() => setSelectedIncoming(null)}
        currentProfile={profile}
        routing={routing}
        onUpdated={showToast}
      />

      <NotificationDrawer
        isOpen={notifDrawerOpen}
        onClose={() => setNotifDrawerOpen(false)}
        notifications={notifications}
        onSelectLetter={(letterId) => {
          const target = incomingLetters.find((l) => l.id === letterId);
          if (target) {
            setSelectedIncoming(target);
          } else {
            setActiveTab('incoming');
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApplication />
    </ErrorBoundary>
  );
}
