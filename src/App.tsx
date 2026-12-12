import React, { useState, useEffect, useMemo } from 'react';
import {
  Profile,
  Role,
  Chore,
  AppNotification,
  RewardItem,
  ChorePhotoRecord,
  CompletionRewardCard,
  ChoreCategory,
} from './types';
import confetti from 'canvas-confetti';
import {
  setActiveStorageNamespace,
  loadStoredProfiles,
  saveStoredProfiles,
  loadStoredChores,
  saveStoredChores,
  loadStoredNotifications,
  saveStoredNotifications,
  loadStoredRewards,
  saveStoredRewards,
  loadActiveProfileId,
  saveActiveProfileId,
  loadDeviceLockedProfileId,
  saveDeviceLockedProfileId,
  loadStoredRewardCards,
  saveStoredRewardCards,
  loadStoredClockTime,
  saveStoredClockTime,
  deduplicateAndSanitizeProfiles,
  sanitizeChores,
  sanitizeNotifications,
  sanitizeRewardCards,
  isStockMockPhoto,
} from './utils/storage';
import {
  evaluateRecurringChoreRollover,
  getLocalDateKey,
  recordDailyStreakProgress,
} from './utils/choreRecurrence';
import { triggerSystemNotification } from './utils/notifications';
import { sound } from './utils/sound';
import { AuthGate, SignInAccountIntent } from './components/AuthGate';
import {
  FamilyOnboardingWizard,
  FamilySetupPayload,
  buildGenericStarterChoresForChildren,
} from './components/FamilyOnboardingWizard';
import { ChildOnboardingWizard, ChildSetupPayload } from './components/ChildOnboardingWizard';
import { AppVisitorsPanel } from './components/AppVisitorsPanel';
import { OwnerMonitorDashboard } from './components/OwnerMonitorDashboard';
import { Navbar, ActiveNavTab } from './components/Navbar';
import { KidDashboard } from './components/KidDashboard';
import { ParentDashboard } from './components/ParentDashboard';
import { PhotoProofModal } from './components/PhotoProofModal';
import { ReviewModal } from './components/ReviewModal';
import { AddChoreModal } from './components/AddChoreModal';
import { CreateRewardModal } from './components/CreateRewardModal';
import { ProfileModal } from './components/ProfileModal';
import { ParentPinModal } from './components/ParentPinModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import { NotificationToast } from './components/NotificationToast';
import { RewardsStore } from './components/RewardsStore';
import { PhotoProofGallery } from './components/PhotoProofGallery';
import { ChoreCalendarView } from './components/ChoreCalendarView';
import { ClassicMotorcarGallery } from './components/ClassicMotorcarGallery';
import { ClassicCarWorkshop } from './components/ClassicCarWorkshop';
import { HouseholdSyncModal } from './components/HouseholdSyncModal';
import { RewardCardModal } from './components/RewardCardModal';
import { ShareModal } from './components/ShareModal';
import { InstallModal } from './components/InstallModal';
import { ContactUsView } from './components/ContactUsView';
import { AppFooter } from './components/AppFooter';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  CAR_IMAGES,
  CLASSIC_CARS_COLLECTION,
  INITIAL_REWARDS,
  MAX_DAILY_WATER_GLASSES,
  WATER_GLASS_SLOTS,
} from './constants/initialData';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutFromFirebase,
  User,
} from './firebase';
import {
  AppVisitorRecord,
  DEFAULT_HOUSEHOLD_ID,
  HouseholdInviteRecord,
  addFamilyInvite,
  deleteChoreFromFirestore,
  deleteNotificationFromFirestore,
  deleteProfileFromFirestore,
  ensureHouseholdAccess,
  fetchFamilyInvites,
  fetchParentContactFromFirestore,
  isBootstrapAdminEmail,
  linkMemberToProfile,
  recordAppVisitor,
  removeFamilyInvite,
  subscribeToAppVisitors,
  subscribeToHousehold,
  syncBatchChoresResetToFirestore,
  syncChildWaterLogToFirestore,
  syncChoreReviewToFirestore,
  syncChoreToFirestore,
  syncClockTimeToFirestore,
  syncHouseholdNameToFirestore,
  syncNotificationReadToFirestore,
  syncNotificationToFirestore,
  syncParentContactToFirestore,
  syncProfileToFirestore,
  syncProofSubmissionToFirestore,
  syncRewardCardToFirestore,
  syncRewardToFirestore,
} from './utils/firebaseSync';
import {
  FamilyCodeJoinResult,
  createFamilyLinkRoom,
  fetchFamilyLinkRoom,
  pushFamilyLinkRoom,
} from './utils/familyCodeSync';
import {
  OwnerTrafficOverview,
  fetchOwnerTrafficOverview,
  recordTrafficPing,
} from './utils/trafficMonitor';
import { getCompletedWaterSlotsForToday } from './components/WaterHydrationTracker';

const VALID_NAV_TABS: ActiveNavTab[] = [
  'chores',
  'calendar',
  'classic_cars',
  'workshop',
  'proofs',
  'rewards',
  'profiles',
  'contact',
];

const LOCAL_GUEST_NAMESPACE = 'local_guest_workspace';
const LOCAL_GUEST_MODE_KEY = 'choresnap_local_guest_mode';
const LOCAL_GUEST_NAME_KEY = 'choresnap_local_guest_household_name';
const FAMILY_LINK_CODE_KEY = 'choresnap_family_link_code';
const FAMILY_LINK_PROFILE_KEY = 'choresnap_family_link_profile_id';

function buildCleanStarterRewards(): RewardItem[] {
  return INITIAL_REWARDS.map((r) => ({
    ...r,
    description: r.description.replace(/\bMom\b/g, 'Parent'),
    claimedCount: 0,
  }));
}

function getInitialNavTab(): ActiveNavTab {
  if (typeof window === 'undefined') return 'chores';
  const param = new URLSearchParams(window.location.search).get('tab') as ActiveNavTab | null;
  return param && VALID_NAV_TABS.includes(param) ? param : 'chores';
}

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [chores, setChores] = useState<Chore[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [deviceLockedProfileId, setDeviceLockedProfileId] = useState<string | null>(null);

  // Navigation tab (supports ?tab=... deep links from OS/SW notifications)
  const [activeTab, setActiveTab] = useState<ActiveNavTab>(() => getInitialNavTab());

  // Parent inspection state (keeps Parent logged into Parent account while viewing any child's Stable/Dossier)
  const [inspectedChildId, setInspectedChildId] = useState<string>('');
  const [inspectedDashboardChildId, setInspectedDashboardChildId] = useState<string | null>(null);

  // Reward Cards & Classic Clock Time states
  const [rewardCards, setRewardCards] = useState<CompletionRewardCard[]>([]);
  const [clockTime, setClockTime] = useState<string>('08:30');
  const [selectedRewardCard, setSelectedRewardCard] = useState<CompletionRewardCard | null>(null);
  const [activeDashboardCar, setActiveDashboardCar] = useState<string>(CAR_IMAGES.classicGullwing);

  // Modals state
  const [selectedProofChore, setSelectedProofChore] = useState<Chore | null>(null);
  const [isPolishProofMode, setIsPolishProofMode] = useState(false);
  const [selectedReviewChore, setSelectedReviewChore] = useState<Chore | null>(null);
  const [isAddChoreOpen, setIsAddChoreOpen] = useState(false);
  const [addChoreInitialMode, setAddChoreInitialMode] = useState<'group' | 'single'>('group');
  const [addChoreInitialCategory, setAddChoreInitialCategory] = useState<ChoreCategory>('morning_routine');
  const [isCreateRewardOpen, setIsCreateRewardOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pendingProfileSwitchId, setPendingProfileSwitchId] = useState<string | null>(null);
  const [pendingDeviceLockProfileId, setPendingDeviceLockProfileId] = useState<string | null>(null);
  const [pendingBonusAward, setPendingBonusAward] = useState<{ kidId: string; amount: number; reason: string } | null>(null);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [toastNotification, setToastNotification] = useState<AppNotification | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);

  // Multi-family authenticated cloud state
  const [cloudSyncStatus, setCloudSyncStatus] = useState<{ connected: boolean; lastSyncTime?: string }>({
    connected: false,
  });
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState<boolean>(false);
  const [householdResolving, setHouseholdResolving] = useState<boolean>(false);
  const [householdAuthorized, setHouseholdAuthorized] = useState<boolean>(false);
  const [activeHouseholdId, setActiveHouseholdId] = useState<string>('');
  const [householdName, setHouseholdName] = useState<string>('');
  const [householdRole, setHouseholdRole] = useState<'parent' | 'child' | null>(null);
  const [linkedProfileId, setLinkedProfileId] = useState<string | null>(null);
  const [cloudAuthError, setCloudAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [signInIntent, setSignInIntent] = useState<SignInAccountIntent | null>(null);
  const signInIntentRef = React.useRef<SignInAccountIntent | null>(null);
  const [invites, setInvites] = useState<HouseholdInviteRecord[]>([]);
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(false);
  const [needsChildOnboarding, setNeedsChildOnboarding] = useState<boolean>(false);
  const [appVisitors, setAppVisitors] = useState<AppVisitorRecord[]>([]);
  const [localGuestMode, setLocalGuestMode] = useState<SignInAccountIntent | null>(null);
  const localGuestModeRef = React.useRef<SignInAccountIntent | null>(localGuestMode);
  localGuestModeRef.current = localGuestMode;

  // Family Link Code (account linking without Google Sign-In)
  const [familyLinkCode, setFamilyLinkCode] = useState<string | null>(null);
  const familyLinkCodeRef = React.useRef<string | null>(familyLinkCode);
  familyLinkCodeRef.current = familyLinkCode;
  const isApplyingRemoteFamilySyncRef = React.useRef<boolean>(false);
  const pendingDeletedChoreIdsRef = React.useRef<string[]>([]);

  // Owner Traffic & Profile Monitor back-and-forth switcher
  const [isOwnerMonitorMode, setIsOwnerMonitorMode] = useState<boolean>(false);
  const [trafficOverview, setTrafficOverview] = useState<OwnerTrafficOverview | null>(null);
  const [isLoadingTraffic, setIsLoadingTraffic] = useState<boolean>(false);
  const [trafficError, setTrafficError] = useState<string | null>(null);

  const firestoreUnsubRef = React.useRef<(() => void) | null>(null);
  const appVisitorsUnsubRef = React.useRef<(() => void) | null>(null);
  const prevRoleRef = React.useRef<Role>('child');

  const activeHouseholdIdRef = React.useRef<string>(activeHouseholdId);
  activeHouseholdIdRef.current = activeHouseholdId;
  const householdNameRef = React.useRef<string>(householdName);
  householdNameRef.current = householdName;
  const linkedProfileIdRef = React.useRef<string | null>(linkedProfileId);
  linkedProfileIdRef.current = linkedProfileId;

  const momProfile =
    profiles.find((p) => p.role === 'parent') ||
    profiles[0] || {
      id: 'profile_parent_fallback',
      name: 'Parent Driver',
      role: 'parent' as Role,
      avatar: '👩‍👧',
      color: 'rose',
      points: 0,
      balance: 0,
      streakDays: 0,
    };

  const firstChildProfile = profiles.find((p) => p.role === 'child') || momProfile;

  const activeProfile: Profile =
    (householdRole === 'child' && linkedProfileId
      ? profiles.find((p) => p.id === linkedProfileId)
      : undefined) ||
    profiles.find((p) => p.id === activeProfileId) ||
    (householdRole === 'parent' ? momProfile : firstChildProfile);

  const activeProfileRef = React.useRef<Profile>(activeProfile);
  const momProfileRef = React.useRef<Profile>(momProfile);
  const profilesRef = React.useRef<Profile[]>(profiles);
  const choresRef = React.useRef<Chore[]>(chores);
  const notificationsRef = React.useRef<AppNotification[]>(notifications);

  activeProfileRef.current = activeProfile;
  momProfileRef.current = momProfile;
  profilesRef.current = profiles;
  choresRef.current = chores;
  notificationsRef.current = notifications;
  const rewardCardsRef = React.useRef<CompletionRewardCard[]>(rewardCards);
  const rewardsRef = React.useRef<RewardItem[]>(rewards);
  const clockTimeRef = React.useRef<string>(clockTime);
  const firebaseUserRef = React.useRef<User | null>(firebaseUser);
  const householdAuthorizedRef = React.useRef<boolean>(householdAuthorized);
  const householdRoleRef = React.useRef<'parent' | 'child' | null>(householdRole);

  rewardCardsRef.current = rewardCards;
  rewardsRef.current = rewards;
  clockTimeRef.current = clockTime;
  firebaseUserRef.current = firebaseUser;
  householdAuthorizedRef.current = householdAuthorized;
  householdRoleRef.current = householdRole;

  const tabHistoryRef = React.useRef<ActiveNavTab[]>([]);
  const activeTabRef = React.useRef<ActiveNavTab>(activeTab);
  activeTabRef.current = activeTab;
  const isHandlingPopStateRef = React.useRef<boolean>(false);

  const navigateToTab = React.useCallback((nextTab: ActiveNavTab) => {
    setActiveTab((prev) => {
      if (prev === nextTab) return prev;
      tabHistoryRef.current = [...tabHistoryRef.current.slice(-19), prev];
      if (typeof window !== 'undefined' && !isHandlingPopStateRef.current) {
        try {
          window.history.pushState({ inApp: true, tab: nextTab }, '');
        } catch {}
      }
      return nextTab;
    });
  }, []);

  // Push browser history state when an overlay/drawer/child dossier opens so Back button closes it cleanly
  const openOverlaySignature = [
    isPinModalOpen ? 'pin' : '',
    selectedProofChore ? 'proof' : '',
    selectedReviewChore ? 'review' : '',
    selectedRewardCard ? 'card' : '',
    isNotificationDrawerOpen ? 'notif' : '',
    isProfileModalOpen ? 'profile' : '',
    isSyncModalOpen ? 'sync' : '',
    isShareModalOpen ? 'share' : '',
    isInstallModalOpen ? 'install' : '',
    isAddChoreOpen ? 'addchore' : '',
    isCreateRewardOpen ? 'addreward' : '',
    inspectedDashboardChildId ? `dossier:${inspectedDashboardChildId}` : '',
  ]
    .filter(Boolean)
    .join('|');

  const prevOverlayCountRef = React.useRef<number>(0);
  useEffect(() => {
    const currentCount = openOverlaySignature ? openOverlaySignature.split('|').length : 0;
    if (
      typeof window !== 'undefined' &&
      !isHandlingPopStateRef.current &&
      currentCount > prevOverlayCountRef.current
    ) {
      try {
        window.history.pushState({ inApp: true, overlay: openOverlaySignature }, '');
      } catch {}
    }
    prevOverlayCountRef.current = currentCount;
  }, [openOverlaySignature]);

  const uiBackHandlersRef = React.useRef({
    hasAnyOverlay: false,
    closeTopOverlay: () => false as boolean,
  });
  uiBackHandlersRef.current = {
    hasAnyOverlay: Boolean(openOverlaySignature),
    closeTopOverlay: () => {
      if (isPinModalOpen) {
        setIsPinModalOpen(false);
        setPendingProfileSwitchId(null);
        setPendingDeviceLockProfileId(null);
        return true;
      }
      if (selectedProofChore) {
        setSelectedProofChore(null);
        setIsPolishProofMode(false);
        return true;
      }
      if (selectedReviewChore) {
        setSelectedReviewChore(null);
        return true;
      }
      if (selectedRewardCard) {
        setSelectedRewardCard(null);
        return true;
      }
      if (isNotificationDrawerOpen) {
        setIsNotificationDrawerOpen(false);
        return true;
      }
      if (isProfileModalOpen) {
        setIsProfileModalOpen(false);
        return true;
      }
      if (isSyncModalOpen) {
        setIsSyncModalOpen(false);
        return true;
      }
      if (isShareModalOpen) {
        setIsShareModalOpen(false);
        return true;
      }
      if (isInstallModalOpen) {
        setIsInstallModalOpen(false);
        return true;
      }
      if (isAddChoreOpen) {
        setIsAddChoreOpen(false);
        return true;
      }
      if (isCreateRewardOpen) {
        setIsCreateRewardOpen(false);
        return true;
      }
      if (inspectedDashboardChildId) {
        setInspectedDashboardChildId(null);
        return true;
      }
      return false;
    },
  };

  // Handle Android/Browser Back button: close top modal/dossier or go to previous tab instead of exiting the app
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      isHandlingPopStateRef.current = true;
      const closedOverlay = uiBackHandlersRef.current.closeTopOverlay();
      if (!closedOverlay) {
        if (tabHistoryRef.current.length > 0) {
          const prevTab = tabHistoryRef.current[tabHistoryRef.current.length - 1];
          tabHistoryRef.current = tabHistoryRef.current.slice(0, -1);
          setActiveTab(prevTab);
        } else if (activeTabRef.current !== 'chores') {
          setActiveTab('chores');
        }
      }
      window.setTimeout(() => {
        isHandlingPopStateRef.current = false;
      }, 0);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  // Sync with namespaced household localStorage only after household is authenticated
  useEffect(() => {
    if (!activeHouseholdId) return;
    saveStoredProfiles(profiles, activeHouseholdId);
  }, [profiles, activeHouseholdId]);

  useEffect(() => {
    if (!activeHouseholdId) return;
    saveStoredChores(chores, activeHouseholdId);
  }, [chores, activeHouseholdId]);

  useEffect(() => {
    if (!activeHouseholdId) return;
    saveStoredNotifications(notifications, activeHouseholdId);
  }, [notifications, activeHouseholdId]);

  useEffect(() => {
    if (!activeHouseholdId) return;
    saveStoredRewards(rewards, activeHouseholdId);
  }, [rewards, activeHouseholdId]);

  useEffect(() => {
    if (!activeHouseholdId || !activeProfileId) return;
    saveActiveProfileId(activeProfileId, activeHouseholdId);
  }, [activeProfileId, activeHouseholdId]);

  useEffect(() => {
    if (!activeHouseholdId) return;
    saveStoredRewardCards(rewardCards, activeHouseholdId);
  }, [rewardCards, activeHouseholdId]);

  useEffect(() => {
    if (!activeHouseholdId) return;
    saveStoredClockTime(clockTime, activeHouseholdId);
  }, [clockTime, activeHouseholdId]);

  // REAL-TIME FIREBASE AUTH + ISOLATED PER-FAMILY FIRESTORE SYNC
  useEffect(() => {
    let active = true;

    // Never let auth readiness spin forever if browser storage/IndexedDB stalls
    const authReadyGuard = window.setTimeout(() => {
      if (active) setFirebaseAuthReady(true);
    }, 4000);

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      window.clearTimeout(authReadyGuard);

      if (firestoreUnsubRef.current) {
        firestoreUnsubRef.current();
        firestoreUnsubRef.current = null;
      }
      if (appVisitorsUnsubRef.current) {
        appVisitorsUnsubRef.current();
        appVisitorsUnsubRef.current = null;
      }

      setFirebaseUser(user);
      setFirebaseAuthReady(true);

      if (!user) {
        let savedGuestMode: SignInAccountIntent | null = null;
        let savedFamilyCode: string | null = null;
        let savedLinkedChildId: string | null = null;
        try {
          const rawMode = localStorage.getItem(LOCAL_GUEST_MODE_KEY);
          if (rawMode === 'adult' || rawMode === 'child') {
            savedGuestMode = rawMode;
          }
          const rawCode = localStorage.getItem(FAMILY_LINK_CODE_KEY);
          if (rawCode && rawCode.trim().length >= 9) {
            savedFamilyCode = rawCode.trim();
          }
          const rawLinked = localStorage.getItem(FAMILY_LINK_PROFILE_KEY);
          if (rawLinked && rawLinked.trim()) {
            savedLinkedChildId = rawLinked.trim();
          }
        } catch {}

        const savedGuestProfiles = savedGuestMode
          ? deduplicateAndSanitizeProfiles(loadStoredProfiles(LOCAL_GUEST_NAMESPACE), false)
          : [];

        if (savedGuestMode && savedGuestProfiles.length > 0) {
          const savedRole: 'parent' | 'child' = savedGuestMode === 'child' ? 'child' : 'parent';
          let savedHouseName = savedGuestMode === 'child' ? 'My Child Garage' : 'My Family Household';
          try {
            const storedName = localStorage.getItem(LOCAL_GUEST_NAME_KEY);
            if (storedName && storedName.trim()) savedHouseName = storedName.trim();
          } catch {}

          const savedChores = sanitizeChores(loadStoredChores(LOCAL_GUEST_NAMESPACE));
          const savedNotifs = loadStoredNotifications(LOCAL_GUEST_NAMESPACE);
          const savedRewardsRaw = loadStoredRewards(LOCAL_GUEST_NAMESPACE);
          const savedRewards = savedRewardsRaw.length > 0 ? savedRewardsRaw : buildCleanStarterRewards();
          const savedCards = loadStoredRewardCards(LOCAL_GUEST_NAMESPACE);
          const savedClock = loadStoredClockTime(LOCAL_GUEST_NAMESPACE);
          const savedActiveId = loadActiveProfileId(LOCAL_GUEST_NAMESPACE);
          const savedLocked = savedRole === 'parent' ? loadDeviceLockedProfileId(LOCAL_GUEST_NAMESPACE) : null;

          setActiveStorageNamespace(LOCAL_GUEST_NAMESPACE);
          setLocalGuestMode(savedGuestMode);
          localGuestModeRef.current = savedGuestMode;
          setFamilyLinkCode(savedFamilyCode);
          familyLinkCodeRef.current = savedFamilyCode;
          setHouseholdResolving(false);
          setHouseholdAuthorized(false);
          householdAuthorizedRef.current = false;
          setActiveHouseholdId(LOCAL_GUEST_NAMESPACE);
          activeHouseholdIdRef.current = LOCAL_GUEST_NAMESPACE;
          setHouseholdName(savedHouseName);
          householdNameRef.current = savedHouseName;
          setHouseholdRole(savedRole);
          householdRoleRef.current = savedRole;
          const guestLinkedId =
            savedRole === 'child'
              ? (savedLinkedChildId && savedGuestProfiles.some((p) => p.id === savedLinkedChildId)
                  ? savedLinkedChildId
                  : (savedGuestProfiles.find((p) => p.role === 'child') || savedGuestProfiles[0]).id)
              : null;
          setLinkedProfileId(guestLinkedId);
          linkedProfileIdRef.current = guestLinkedId;
          setProfiles(savedGuestProfiles);
          setChores(savedChores);
          setNotifications(savedNotifs);
          setRewards(savedRewards);
          setRewardCards(savedCards);
          setClockTime(savedClock);
          setDeviceLockedProfileId(savedLocked);
          setInvites([]);
          setAppVisitors([]);

          if (savedRole === 'child' && guestLinkedId) {
            setActiveProfileId(guestLinkedId);
          } else if (savedActiveId && savedGuestProfiles.some((p) => p.id === savedActiveId)) {
            setActiveProfileId(savedActiveId);
          } else {
            const defaultP =
              savedRole === 'parent'
                ? savedGuestProfiles.find((p) => p.role === 'parent') || savedGuestProfiles[0]
                : savedGuestProfiles.find((p) => p.role === 'child') || savedGuestProfiles[0];
            if (defaultP) setActiveProfileId(defaultP.id);
          }

          if (savedRole === 'parent') {
            const firstKid = savedGuestProfiles.find((p) => p.role === 'child' && !p.isGuest);
            if (firstKid) setInspectedChildId(firstKid.id);
            setOnboardingDismissed(Boolean(firstKid));
            setNeedsChildOnboarding(false);
          } else {
            const soloChild =
              (guestLinkedId ? savedGuestProfiles.find((p) => p.id === guestLinkedId) : undefined) ||
              savedGuestProfiles.find((p) => p.role === 'child') ||
              savedGuestProfiles[0];
            setOnboardingDismissed(true);
            setNeedsChildOnboarding(!(soloChild?.name && soloChild.name.trim().length > 0));
          }
          setCloudAuthError(null);
          return;
        }

        setActiveStorageNamespace(null);
        setLocalGuestMode(null);
        localGuestModeRef.current = null;
        setFamilyLinkCode(null);
        familyLinkCodeRef.current = null;
        setIsOwnerMonitorMode(false);
        setHouseholdResolving(false);
        setHouseholdAuthorized(false);
        setActiveHouseholdId('');
        setHouseholdName('');
        setHouseholdRole(null);
        setLinkedProfileId(null);
        setProfiles([]);
        setChores([]);
        setNotifications([]);
        setRewards([]);
        setRewardCards([]);
        setInvites([]);
        setAppVisitors([]);
        setNeedsChildOnboarding(false);
        setCloudAuthError(null);
        return;
      }

      setHouseholdResolving(true);
      setCloudAuthError(null);

      try {
        const emailLower = (user.email || '').trim().toLowerCase();
        const isBootstrap = isBootstrapAdminEmail(emailLower);

        let priorGuestMode: SignInAccountIntent | null = localGuestModeRef.current;
        if (!priorGuestMode && typeof window !== 'undefined') {
          try {
            const rawMode = localStorage.getItem(LOCAL_GUEST_MODE_KEY);
            if (rawMode === 'adult' || rawMode === 'child') {
              priorGuestMode = rawMode;
            }
          } catch {}
        }

        let pendingIntent: SignInAccountIntent | undefined = signInIntentRef.current || undefined;
        if (!pendingIntent && typeof window !== 'undefined') {
          try {
            const savedIntent = sessionStorage.getItem('choresnap_signin_intent');
            if (savedIntent === 'adult' || savedIntent === 'child') {
              pendingIntent = savedIntent;
            }
          } catch {}
        }
        if (!pendingIntent && priorGuestMode) {
          pendingIntent = priorGuestMode;
        }

        // Guard against stalled Firestore network handshakes so the home screen never freezes
        const access = await Promise.race([
          ensureHouseholdAccess(user, pendingIntent),
          new Promise<Awaited<ReturnType<typeof ensureHouseholdAccess>>>((resolve) =>
            window.setTimeout(() => {
              const fallbackHid = isBootstrap ? DEFAULT_HOUSEHOLD_ID : `house_${user.uid}`;
              const fallbackName = isBootstrap
                ? 'Ayila Family Household'
                : `${(user.displayName || emailLower.split('@')[0] || 'My').split(/\s+/)[0]}'s Family Household`;
              resolve({
                authorized: true,
                householdId: fallbackHid,
                householdName: fallbackName,
                role: pendingIntent === 'child' && !isBootstrap ? 'child' : 'parent',
                email: emailLower,
                initialProfiles: loadStoredProfiles(fallbackHid),
              });
            }, 9000)
          ),
        ]);
        if (!active) return;

        // Clear one-shot intent & exit local guest / family-code mode now that Google Cloud account is active
        signInIntentRef.current = null;
        setSignInIntent(null);
        setLocalGuestMode(null);
        localGuestModeRef.current = null;
        setFamilyLinkCode(null);
        familyLinkCodeRef.current = null;
        try {
          sessionStorage.removeItem('choresnap_signin_intent');
          localStorage.removeItem(LOCAL_GUEST_MODE_KEY);
          localStorage.removeItem(FAMILY_LINK_CODE_KEY);
          localStorage.removeItem(FAMILY_LINK_PROFILE_KEY);
        } catch {}

        if (!access.authorized || !access.householdId) {
          setHouseholdResolving(false);
          setHouseholdAuthorized(false);
          setHouseholdRole(null);
          setCloudAuthError(access.message || 'Not authorized for household cloud sync.');
          return;
        }

        const hid = access.householdId;
        const resolvedRole = access.role || 'child';
        const resolvedLinkedId = access.linkedProfileId || null;

        setActiveStorageNamespace(hid);
        setActiveHouseholdId(hid);
        activeHouseholdIdRef.current = hid;
        let effectiveHouseholdName = access.householdName || 'Family Household';
        setHouseholdName(effectiveHouseholdName);
        householdNameRef.current = effectiveHouseholdName;
        setHouseholdRole(resolvedRole);
        householdRoleRef.current = resolvedRole;
        setLinkedProfileId(resolvedLinkedId);
        linkedProfileIdRef.current = resolvedLinkedId;
        let effectiveNeedsChildOnboarding = Boolean(access.needsChildSetup);
        setNeedsChildOnboarding(effectiveNeedsChildOnboarding);
        setHouseholdAuthorized(true);
        householdAuthorizedRef.current = true;

        // Subscribe to live App Visitors ONLY for verified App Owner (Ashley)
        if (isBootstrap) {
          appVisitorsUnsubRef.current = subscribeToAppVisitors((list) => {
            if (active) setAppVisitors(list);
          });
        }

        // Hydrate namespaced cache + freshly loaded Firestore profiles for THIS family only
        const isAyila = hid === DEFAULT_HOUSEHOLD_ID;
        const cachedProfiles = loadStoredProfiles(hid);
        const rawInitialProfiles =
          access.initialProfiles && access.initialProfiles.length > 0
            ? access.initialProfiles
            : cachedProfiles;
        let initialHydratedProfiles = deduplicateAndSanitizeProfiles(rawInitialProfiles, isAyila);

        if (initialHydratedProfiles.length === 0) {
          const fallbackName = (user.displayName || (user.email || 'Family').split('@')[0] || 'Driver').trim();
          initialHydratedProfiles = [
            {
              id: resolvedRole === 'parent' ? `profile_parent_${user.uid.slice(0, 8)}` : `profile_child_${user.uid.slice(0, 8)}`,
              name: resolvedRole === 'parent' ? `${fallbackName} (Parent)` : fallbackName,
              role: resolvedRole,
              avatar: resolvedRole === 'parent' ? '👑' : '🚗',
              color: resolvedRole === 'parent' ? 'purple' : 'blue',
              points: resolvedRole === 'parent' ? 0 : 100,
              balance: 0,
              streakDays: 1,
              isGuest: false,
              targetCarId: 'mercedes_300sl_1957',
              weeklyAllowance: 0,
              allowanceEnabled: false,
              notificationEmail: resolvedRole === 'parent' ? user.email || '' : undefined,
            },
          ];
        }

        let initialChores = sanitizeChores(loadStoredChores(hid));
        const cachedNotifs = loadStoredNotifications(hid);
        let initialRewards = loadStoredRewards(hid);
        let initialCards = loadStoredRewardCards(hid);
        const cachedClock = loadStoredClockTime(hid);
        const cachedLocked = resolvedRole === 'parent' ? loadDeviceLockedProfileId(hid) : null;
        const cachedActiveId = loadActiveProfileId(hid);
        let migratedOnboardingDone = false;

        // Seamlessly migrate on-device Guest Mode progress into a brand-new Google Cloud household
        if (priorGuestMode && access.isNewHousehold && !isAyila) {
          const guestProfiles = deduplicateAndSanitizeProfiles(
            loadStoredProfiles(LOCAL_GUEST_NAMESPACE),
            false
          );
          const guestChores = sanitizeChores(loadStoredChores(LOCAL_GUEST_NAMESPACE));
          const guestRewards = loadStoredRewards(LOCAL_GUEST_NAMESPACE);
          const guestCards = loadStoredRewardCards(LOCAL_GUEST_NAMESPACE);
          let guestHouseName = '';
          try {
            guestHouseName = (localStorage.getItem(LOCAL_GUEST_NAME_KEY) || '').trim();
            localStorage.removeItem(LOCAL_GUEST_NAME_KEY);
          } catch {}

          const migrationTasks: Promise<unknown>[] = [];

          if (resolvedRole === 'parent' && guestProfiles.length > 0) {
            const cloudParent =
              initialHydratedProfiles.find((p) => p.role === 'parent') || initialHydratedProfiles[0];
            const localParent = guestProfiles.find((p) => p.role === 'parent');
            const localKids = guestProfiles.filter((p) => p.role === 'child' && !p.isGuest);

            if (localParent || localKids.length > 0) {
              const mergedParent: Profile = {
                ...cloudParent,
                name:
                  localParent && localParent.name && localParent.name !== 'Parent'
                    ? localParent.name
                    : cloudParent.name,
                avatar: localParent?.avatar || cloudParent.avatar,
                pin: localParent?.pin || cloudParent.pin,
                notificationEmail: user.email || cloudParent.notificationEmail,
              };
              const migratedProfiles = [mergedParent, ...localKids];
              initialHydratedProfiles = migratedProfiles;

              migrationTasks.push(syncProfileToFirestore(mergedParent, hid));
              localKids.forEach((kid) => migrationTasks.push(syncProfileToFirestore(kid, hid)));

              if (guestHouseName && guestHouseName !== 'My Family Household') {
                effectiveHouseholdName = guestHouseName;
                setHouseholdName(guestHouseName);
                householdNameRef.current = guestHouseName;
                migrationTasks.push(syncHouseholdNameToFirestore(guestHouseName, hid));
              }

              if (guestChores.length > 0) {
                initialChores = guestChores;
                saveStoredChores(guestChores, hid);
                guestChores.forEach((ch) => migrationTasks.push(syncChoreToFirestore(ch, hid)));
              }

              if (guestRewards.length > 0) {
                initialRewards = guestRewards;
                saveStoredRewards(guestRewards, hid);
                guestRewards.forEach((rw) => migrationTasks.push(syncRewardToFirestore(rw, hid)));
              }

              if (guestCards.length > 0) {
                initialCards = guestCards;
                saveStoredRewardCards(guestCards, hid);
                guestCards.forEach((card) => migrationTasks.push(syncRewardCardToFirestore(card, hid)));
              }

              if (localKids.length > 0) {
                migratedOnboardingDone = true;
              }
            }
          } else if (resolvedRole === 'child') {
            const localKid = guestProfiles.find((p) => p.role === 'child' && p.name && p.name.trim().length > 0);
            const cloudKid = initialHydratedProfiles.find((p) => p.role === 'child') || initialHydratedProfiles[0];
            if (localKid && cloudKid) {
              const mergedKid: Profile = {
                ...cloudKid,
                name: localKid.name,
                avatar: localKid.avatar || cloudKid.avatar,
                color: localKid.color || cloudKid.color,
                targetCarId: localKid.targetCarId || cloudKid.targetCarId,
                points: Math.max(cloudKid.points, localKid.points),
                balance: Math.max(cloudKid.balance, localKid.balance),
                streakDays: Math.max(cloudKid.streakDays, localKid.streakDays),
              };
              initialHydratedProfiles = [mergedKid];
              effectiveNeedsChildOnboarding = false;
              setNeedsChildOnboarding(false);
              effectiveHouseholdName = `${mergedKid.name}'s Child Garage`;
              setHouseholdName(effectiveHouseholdName);
              householdNameRef.current = effectiveHouseholdName;
              migrationTasks.push(syncProfileToFirestore(mergedKid, hid));

              if (guestChores.length > 0) {
                const remappedChores = guestChores.map((ch) => ({
                  ...ch,
                  assignedToProfileId:
                    ch.assignedToProfileId === localKid.id ? mergedKid.id : ch.assignedToProfileId,
                }));
                initialChores = remappedChores;
                saveStoredChores(remappedChores, hid);
                remappedChores.forEach((ch) => migrationTasks.push(syncChoreToFirestore(ch, hid)));
              }
            }
          }

          if (migrationTasks.length > 0) {
            Promise.allSettled(migrationTasks).catch(() => {});
          }
        }

        // Record visit for Owner-only App Visitors tracker (non-fatal)
        recordAppVisitor(user, {
          accountType: resolvedRole === 'child' ? 'child' : 'adult',
          householdId: hid,
          householdName: effectiveHouseholdName,
          displayNameOverride:
            resolvedRole === 'child' && initialHydratedProfiles[0]?.name
              ? initialHydratedProfiles[0].name
              : undefined,
        }).catch(() => {});

        setProfiles(initialHydratedProfiles);
        saveStoredProfiles(initialHydratedProfiles, hid);
        setChores(initialChores);
        setNotifications(cachedNotifs);
        setRewards(initialRewards);
        setRewardCards(initialCards);
        setClockTime(cachedClock);
        setDeviceLockedProfileId(cachedLocked);
        if (resolvedRole === 'child' && resolvedLinkedId && initialHydratedProfiles.some((p) => p.id === resolvedLinkedId)) {
          setActiveProfileId(resolvedLinkedId);
        } else if (cachedActiveId && initialHydratedProfiles.some((p) => p.id === cachedActiveId)) {
          setActiveProfileId(cachedActiveId);
        } else {
          const defaultP =
            resolvedRole === 'parent'
              ? initialHydratedProfiles.find((p) => p.role === 'parent') || initialHydratedProfiles[0]
              : initialHydratedProfiles.find((p) => p.role === 'child') || initialHydratedProfiles[0];
          if (defaultP) setActiveProfileId(defaultP.id);
        }

        if (resolvedRole === 'parent') {
          const firstKid = initialHydratedProfiles.find((p) => p.role === 'child' && !p.isGuest);
          if (firstKid) setInspectedChildId(firstKid.id);
        }

        setOnboardingDismissed(migratedOnboardingDone);
        setHouseholdResolving(false);

        setCloudSyncStatus({
          connected: true,
          lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });

        if (resolvedRole === 'parent') {
          fetchFamilyInvites(hid)
            .then((list) => {
              if (active) setInvites(list);
            })
            .catch(() => {});

          fetchParentContactFromFirestore(user)
            .then((contact) => {
              if (!active || !contact) return;
              const normalizedPhone =
                contact.notificationPhone && contact.notificationPhone.trim() !== '(555) 349-2041'
                  ? contact.notificationPhone.trim()
                  : '';
              const normalizedEmail = contact.notificationEmail?.trim() || user.email || '';
              setProfiles((prev) => {
                const updated = deduplicateAndSanitizeProfiles(
                  prev.map((p) =>
                    p.role === 'parent'
                      ? { ...p, notificationEmail: normalizedEmail, notificationPhone: normalizedPhone }
                      : p
                  ),
                  hid === DEFAULT_HOUSEHOLD_ID
                );
                saveStoredProfiles(updated, hid);
                return updated;
              });
            })
            .catch(() => {});
        }

        let initialNotifSnapshotDone = false;
        let initialChoreSnapshotDone = false;
        let autoClaimedChildProfile = false;

        const unsubStore = subscribeToHousehold(hid, {
          onHouseholdMeta: (meta) => {
            if (meta.clockTime && meta.clockTime !== clockTimeRef.current) {
              setClockTime(meta.clockTime);
            }
            if (meta.householdName && meta.householdName !== householdNameRef.current) {
              setHouseholdName(meta.householdName);
            }
          },
          onProfiles: (cloudProfiles) => {
            const localMom = profilesRef.current.find((p) => p.role === 'parent');
            const isAyila = hid === DEFAULT_HOUSEHOLD_ID;
            const hydratedProfiles = deduplicateAndSanitizeProfiles(
              cloudProfiles.map((p) =>
                p.role === 'parent'
                  ? {
                      ...p,
                      notificationEmail: localMom?.notificationEmail || p.notificationEmail || (isAyila ? 'ashley70239@gmail.com' : user.email || ''),
                      notificationPhone: localMom?.notificationPhone || p.notificationPhone || (isAyila ? '(347) 878-1026' : ''),
                    }
                  : p
              ),
              isAyila
            );

            setProfiles(hydratedProfiles);
            saveStoredProfiles(hydratedProfiles, hid);
            setHouseholdResolving(false);

            // Enforce role-appropriate active profile binding
            if (resolvedRole === 'child') {
              const currentLink = linkedProfileIdRef.current;
              const linkedMatch = currentLink
                ? hydratedProfiles.find((p) => p.id === currentLink && p.role === 'child')
                : undefined;

              if (linkedMatch) {
                setActiveProfileId(linkedMatch.id);
              } else if (!autoClaimedChildProfile) {
                autoClaimedChildProfile = true;
                const emailPrefix = (user.email || '').split('@')[0].toLowerCase();
                const displayLower = (user.displayName || '').trim().toLowerCase();
                const nameMatch = hydratedProfiles.find(
                  (p) =>
                    p.role === 'child' &&
                    (p.name.trim().toLowerCase() === displayLower ||
                      (emailPrefix && p.name.trim().toLowerCase().includes(emailPrefix)))
                );
                const fallbackChild = nameMatch || hydratedProfiles.find((p) => p.role === 'child');

                if (fallbackChild) {
                  setLinkedProfileId(fallbackChild.id);
                  linkedProfileIdRef.current = fallbackChild.id;
                  setActiveProfileId(fallbackChild.id);
                  linkMemberToProfile(hid, user.uid, fallbackChild.id).catch(() => {});
                } else {
                  // No child profile exists yet in this household -> create their own child profile and bind it
                  const createdChild: Profile = {
                    id: `profile_child_${user.uid.slice(0, 8)}`,
                    name: (user.displayName || emailPrefix || 'Driver').trim(),
                    role: 'child',
                    avatar: '🚗',
                    color: 'blue',
                    points: 100,
                    balance: 0,
                    streakDays: 1,
                    isGuest: false,
                    targetCarId: 'mercedes_300sl_1957',
                    weeklyAllowance: 0,
                    allowanceEnabled: false,
                  };
                  setProfiles((prev) => [...prev, createdChild]);
                  setLinkedProfileId(createdChild.id);
                  linkedProfileIdRef.current = createdChild.id;
                  setActiveProfileId(createdChild.id);
                  syncProfileToFirestore(createdChild, hid).catch(() => {});
                  linkMemberToProfile(hid, user.uid, createdChild.id).catch(() => {});
                }
              }
            } else {
              // Parent account: ensure activeProfileId and inspectedChildId belong to THIS house
              setActiveProfileId((currId) => {
                if (currId && hydratedProfiles.some((p) => p.id === currId)) return currId;
                const parentP = hydratedProfiles.find((p) => p.role === 'parent') || hydratedProfiles[0];
                return parentP?.id || '';
              });
              setInspectedChildId((currKid) => {
                if (currKid && hydratedProfiles.some((p) => p.id === currKid && p.role === 'child')) return currKid;
                return hydratedProfiles.find((p) => p.role === 'child')?.id || '';
              });
            }
          },
          onChoresAndProofs: (cloudChores) => {
            const prevPendingIds = new Set(
              choresRef.current
                .filter((c) => c.status === 'pending_approval' && c.currentSubmission?.photoUrl)
                .map((c) => c.id)
            );
            const sanitizedChores = sanitizeChores(cloudChores);
            const rollover = evaluateRecurringChoreRollover(sanitizedChores, false);
            const cleanedChores = rollover.didReset ? rollover.updatedChores : sanitizedChores;

            if (rollover.didReset && householdRoleRef.current === 'parent') {
              syncBatchChoresResetToFirestore(rollover.resetChores, hid).catch(() => {});
            }

            if (initialChoreSnapshotDone && activeProfileRef.current?.role === 'parent') {
              const newlySubmitted = cleanedChores.find(
                (c) =>
                  c.status === 'pending_approval' &&
                  c.currentSubmission?.photoUrl &&
                  !prevPendingIds.has(c.id)
              );
              if (newlySubmitted) {
                const submitter = profilesRef.current.find(
                  (p) => p.id === newlySubmitted.currentSubmission?.submittedByProfileId
                );
                const alertObj: AppNotification = {
                  id: `notif_fs_${newlySubmitted.id}_${Date.now()}`,
                  recipientProfileId: momProfileRef.current?.id || 'profile_mom',
                  senderProfileName: submitter?.name || 'Family Driver',
                  choreTitle: newlySubmitted.title,
                  choreId: newlySubmitted.id,
                  message: `${submitter?.name || 'Family Driver'} completed "${newlySubmitted.title}" and uploaded photo proof! Tap to review.`,
                  photoUrl: newlySubmitted.currentSubmission?.photoUrl,
                  timestamp: newlySubmitted.currentSubmission?.submittedAt || new Date().toISOString(),
                  read: false,
                  type: 'chore_submitted',
                };
                setToastNotification(alertObj);
                sound.playChoreSubmitted();
                triggerSystemNotification(
                  `📸 Photo Proof Ready: ${newlySubmitted.title}`,
                  alertObj.message,
                  {
                    image: alertObj.photoUrl,
                    tag: `chore-${newlySubmitted.id}`,
                    tab: 'proofs',
                    choreId: newlySubmitted.id,
                  }
                );
              }
            }
            initialChoreSnapshotDone = true;

            setChores(cleanedChores);
            saveStoredChores(cleanedChores, hid);
            setCloudSyncStatus({
              connected: true,
              lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            });
          },
          onNotifications: (cloudNotifs) => {
            const prevIds = new Set(notificationsRef.current.map((n) => n.id));
            const cleanedNotifs = sanitizeNotifications(cloudNotifs).slice(0, 80);

            if (initialNotifSnapshotDone) {
              const currentRole = activeProfileRef.current?.role;
              if (currentRole === 'parent') {
                const incomingAlert = cleanedNotifs.find(
                  (n) => !prevIds.has(n.id) && !n.read && (n.type === 'chore_submitted' || n.type === 'reward_redeemed')
                );
                if (incomingAlert) {
                  setToastNotification(incomingAlert);
                  sound.playChoreSubmitted();
                  triggerSystemNotification(
                    `📸 Photo Proof Ready: ${incomingAlert.choreTitle}`,
                    incomingAlert.message,
                    {
                      image: incomingAlert.photoUrl,
                      tag: `chore-${incomingAlert.choreId || incomingAlert.id}`,
                      tab: incomingAlert.type === 'reward_redeemed' ? 'rewards' : 'proofs',
                      choreId: incomingAlert.choreId,
                    }
                  );
                }
              } else if (currentRole === 'child') {
                const childAlert = cleanedNotifs.find(
                  (n) =>
                    !prevIds.has(n.id) &&
                    !n.read &&
                    n.recipientProfileId === activeProfileRef.current?.id &&
                    (n.type === 'chore_approved' || n.type === 'chore_rejected')
                );
                if (childAlert) {
                  setToastNotification(childAlert);
                  if (childAlert.type === 'chore_approved') {
                    sound.playApprovalFanfare();
                  }
                  triggerSystemNotification(
                    childAlert.type === 'chore_approved' ? '🏆 Chore Approved!' : '🛠️ Chore Needs Touch-Up',
                    childAlert.message,
                    {
                      tag: `child-review-${childAlert.choreId || childAlert.id}`,
                      tab: 'chores',
                      choreId: childAlert.choreId,
                    }
                  );
                }
              }
            }
            initialNotifSnapshotDone = true;

            setNotifications(cleanedNotifs);
            saveStoredNotifications(cleanedNotifs, hid);
          },
          onRewards: (cloudRewards) => {
            setRewards(cloudRewards);
            saveStoredRewards(cloudRewards, hid);
          },
          onRewardCards: (cloudCards) => {
            const sanitizedCards = sanitizeRewardCards(cloudCards);
            setRewardCards(sanitizedCards);
            saveStoredRewardCards(sanitizedCards, hid);
          },
          onError: (err) => {
            console.error('[Firestore Listener Error]', err);
            setCloudAuthError(err.message);
            setHouseholdResolving(false);
          },
        });

        firestoreUnsubRef.current = unsubStore;
        // Fallback timeout in case profiles snapshot takes a beat on empty state
        setTimeout(() => {
          if (active) setHouseholdResolving(false);
        }, 1200);
      } catch (err) {
        if (!active) return;
        setHouseholdResolving(false);
        setHouseholdAuthorized(false);
        setCloudAuthError(err instanceof Error ? err.message : 'Failed to connect to Firebase Household Sync.');
      }
    });

    return () => {
      active = false;
      window.clearTimeout(authReadyGuard);
      unsubAuth();
      if (firestoreUnsubRef.current) {
        firestoreUnsubRef.current();
        firestoreUnsubRef.current = null;
      }
      if (appVisitorsUnsubRef.current) {
        appVisitorsUnsubRef.current();
        appVisitorsUnsubRef.current = null;
      }
    };
  }, []);

  // Parent Catch-Up Notification Alert whenever switching into Parent Driver profile
  useEffect(() => {
    if (!householdAuthorized && !localGuestMode) return;
    const prevRole = prevRoleRef.current;
    prevRoleRef.current = activeProfile.role;

    if (activeProfile.role === 'parent' && prevRole !== 'parent') {
      const pendingSub = notifications.find((n) => n.type === 'chore_submitted' && !n.read);
      const pendingChore = chores.find(
        (c) => c.status === 'pending_approval' && c.currentSubmission?.photoUrl && !isStockMockPhoto(c.currentSubmission.photoUrl)
      );

      if (pendingSub) {
        setToastNotification(pendingSub);
        sound.playChoreSubmitted();
        triggerSystemNotification(
          `📸 Photo Proof Waiting: ${pendingSub.choreTitle}`,
          pendingSub.message,
          {
            image: pendingSub.photoUrl,
            tag: `catchup-${pendingSub.choreId || pendingSub.id}`,
            tab: 'proofs',
            choreId: pendingSub.choreId,
          }
        );
      } else if (pendingChore) {
        const catchUp: AppNotification = {
          id: `notif_catchup_${pendingChore.id}_${Date.now()}`,
          recipientProfileId: activeProfile.id,
          senderProfileName: 'Family Driver',
          choreTitle: pendingChore.title,
          choreId: pendingChore.id,
          message: `📸 "${pendingChore.title}" has an uploaded photo proof waiting for your review!`,
          photoUrl: pendingChore.currentSubmission?.photoUrl,
          timestamp: pendingChore.currentSubmission?.submittedAt || new Date().toISOString(),
          read: false,
          type: 'chore_submitted',
        };
        setToastNotification(catchUp);
        sound.playChoreSubmitted();
      }
    }
  }, [householdAuthorized, localGuestMode, activeProfile.role, chores, notifications, activeProfile.id]);

  const handleStartGuestMode = (intent: SignInAccountIntent) => {
    setCloudAuthError(null);
    setActiveStorageNamespace(LOCAL_GUEST_NAMESPACE);
    try {
      localStorage.setItem(LOCAL_GUEST_MODE_KEY, intent);
    } catch {}

    const existingProfiles = deduplicateAndSanitizeProfiles(
      loadStoredProfiles(LOCAL_GUEST_NAMESPACE),
      false
    );
    const existingRewards = loadStoredRewards(LOCAL_GUEST_NAMESPACE);
    const starterRewards = existingRewards.length > 0 ? existingRewards : buildCleanStarterRewards();

    if (intent === 'adult') {
      const existingParent = existingProfiles.find((p) => p.role === 'parent');
      const existingKids = existingProfiles.filter((p) => p.role === 'child' && !p.isGuest);

      let nextProfiles: Profile[];
      let nextHouseName = 'My Family Household';
      let nextChores: Chore[] = [];
      let nextCards: CompletionRewardCard[] = [];
      let nextNotifs: AppNotification[] = [];
      let alreadySetUp = false;

      if (existingParent && existingKids.length > 0) {
        nextProfiles = [existingParent, ...existingKids];
        nextChores = sanitizeChores(loadStoredChores(LOCAL_GUEST_NAMESPACE));
        nextCards = loadStoredRewardCards(LOCAL_GUEST_NAMESPACE);
        nextNotifs = loadStoredNotifications(LOCAL_GUEST_NAMESPACE);
        alreadySetUp = true;
        try {
          const savedName = localStorage.getItem(LOCAL_GUEST_NAME_KEY);
          if (savedName && savedName.trim()) nextHouseName = savedName.trim();
        } catch {}
      } else {
        const freshParent: Profile = {
          id: 'profile_local_parent',
          name: 'Parent',
          role: 'parent',
          avatar: '👩‍👧',
          color: 'rose',
          points: 0,
          balance: 0,
          streakDays: 0,
          isGuest: false,
        };
        nextProfiles = [freshParent];
        saveStoredProfiles(nextProfiles, LOCAL_GUEST_NAMESPACE);
        saveStoredChores([], LOCAL_GUEST_NAMESPACE);
        saveStoredNotifications([], LOCAL_GUEST_NAMESPACE);
        saveStoredRewardCards([], LOCAL_GUEST_NAMESPACE);
      }

      saveStoredRewards(starterRewards, LOCAL_GUEST_NAMESPACE);
      setLocalGuestMode('adult');
      localGuestModeRef.current = 'adult';
      setHouseholdAuthorized(false);
      householdAuthorizedRef.current = false;
      setActiveHouseholdId(LOCAL_GUEST_NAMESPACE);
      activeHouseholdIdRef.current = LOCAL_GUEST_NAMESPACE;
      setHouseholdName(nextHouseName);
      householdNameRef.current = nextHouseName;
      setHouseholdRole('parent');
      householdRoleRef.current = 'parent';
      setLinkedProfileId(null);
      linkedProfileIdRef.current = null;
      setProfiles(nextProfiles);
      setChores(nextChores);
      setNotifications(nextNotifs);
      setRewards(starterRewards);
      setRewardCards(nextCards);
      setActiveProfileId(nextProfiles[0].id);
      if (existingKids[0]) setInspectedChildId(existingKids[0].id);
      setOnboardingDismissed(alreadySetUp);
      setNeedsChildOnboarding(false);
      sound.playApprovalFanfare();
      return;
    }

    // intent === 'child'
    const existingSoloChild =
      existingProfiles.length === 1 &&
      existingProfiles[0].role === 'child' &&
      existingProfiles[0].name.trim().length > 0
        ? existingProfiles[0]
        : null;

    let nextProfiles: Profile[];
    let nextHouseName = 'My Child Garage';
    let nextChores: Chore[] = [];
    let nextCards: CompletionRewardCard[] = [];
    let nextNotifs: AppNotification[] = [];
    let needsSetup = true;

    if (existingSoloChild) {
      nextProfiles = [existingSoloChild];
      nextHouseName = `${existingSoloChild.name}'s Child Garage`;
      nextChores = sanitizeChores(loadStoredChores(LOCAL_GUEST_NAMESPACE));
      nextCards = loadStoredRewardCards(LOCAL_GUEST_NAMESPACE);
      nextNotifs = loadStoredNotifications(LOCAL_GUEST_NAMESPACE);
      needsSetup = false;
    } else {
      const freshChild: Profile = {
        id: 'profile_local_child',
        name: '',
        role: 'child',
        avatar: '🚗',
        color: 'blue',
        points: 100,
        balance: 0,
        streakDays: 1,
        isGuest: false,
        targetCarId: 'mercedes_300sl_1957',
        weeklyAllowance: 0,
        allowanceEnabled: false,
      };
      nextProfiles = [freshChild];
      saveStoredProfiles(nextProfiles, LOCAL_GUEST_NAMESPACE);
      saveStoredChores([], LOCAL_GUEST_NAMESPACE);
      saveStoredNotifications([], LOCAL_GUEST_NAMESPACE);
      saveStoredRewardCards([], LOCAL_GUEST_NAMESPACE);
    }

    saveStoredRewards(starterRewards, LOCAL_GUEST_NAMESPACE);
    setLocalGuestMode('child');
    localGuestModeRef.current = 'child';
    setHouseholdAuthorized(false);
    householdAuthorizedRef.current = false;
    setActiveHouseholdId(LOCAL_GUEST_NAMESPACE);
    activeHouseholdIdRef.current = LOCAL_GUEST_NAMESPACE;
    setHouseholdName(nextHouseName);
    householdNameRef.current = nextHouseName;
    setHouseholdRole('child');
    householdRoleRef.current = 'child';
    setLinkedProfileId(nextProfiles[0].id);
    linkedProfileIdRef.current = nextProfiles[0].id;
    setProfiles(nextProfiles);
    setChores(nextChores);
    setNotifications(nextNotifs);
    setRewards(starterRewards);
    setRewardCards(nextCards);
    setActiveProfileId(nextProfiles[0].id);
    setOnboardingDismissed(true);
    setNeedsChildOnboarding(needsSetup);
    sound.playApprovalFanfare();
  };

  const handleGoogleSignIn = async (intent?: SignInAccountIntent) => {
    const resolvedIntent: SignInAccountIntent | null = intent || null;
    signInIntentRef.current = resolvedIntent;
    setSignInIntent(resolvedIntent);
    if (resolvedIntent) {
      try {
        sessionStorage.setItem('choresnap_signin_intent', resolvedIntent);
      } catch {}
    }
    setIsSigningIn(true);
    setCloudAuthError(null);
    try {
      await signInWithGoogle();
      sound.playApprovalFanfare();
    } catch (err) {
      signInIntentRef.current = null;
      setSignInIntent(null);
      try {
        sessionStorage.removeItem('choresnap_signin_intent');
      } catch {}
      const rawMsg = err instanceof Error ? err.message : 'Google Sign-In was cancelled or blocked.';
      if (rawMsg.includes('popup-blocked')) {
        setCloudAuthError('Your browser blocked the Google Sign-In popup. Please allow popups for this site and tap your selection again.');
      } else if (rawMsg.includes('popup-closed-by-user') || rawMsg.includes('cancelled-popup-request')) {
        setCloudAuthError('Google Sign-In window was closed before finishing. Tap your selection to try again.');
      } else {
        setCloudAuthError(rawMsg);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    if (firestoreUnsubRef.current) {
      firestoreUnsubRef.current();
      firestoreUnsubRef.current = null;
    }
    if (appVisitorsUnsubRef.current) {
      appVisitorsUnsubRef.current();
      appVisitorsUnsubRef.current = null;
    }
    signInIntentRef.current = null;
    setSignInIntent(null);
    setLocalGuestMode(null);
    localGuestModeRef.current = null;
    setFamilyLinkCode(null);
    familyLinkCodeRef.current = null;
    setIsOwnerMonitorMode(false);
    try {
      sessionStorage.removeItem('choresnap_signin_intent');
      localStorage.removeItem(LOCAL_GUEST_MODE_KEY);
      localStorage.removeItem(FAMILY_LINK_CODE_KEY);
      localStorage.removeItem(FAMILY_LINK_PROFILE_KEY);
    } catch {}
    if (firebaseUserRef.current) {
      await signOutFromFirebase();
    }
    setActiveStorageNamespace(null);
    setHouseholdAuthorized(false);
    householdAuthorizedRef.current = false;
    setActiveHouseholdId('');
    activeHouseholdIdRef.current = '';
    setHouseholdName('');
    setHouseholdRole(null);
    setLinkedProfileId(null);
    setProfiles([]);
    setChores([]);
    setNotifications([]);
    setRewards([]);
    setRewardCards([]);
    setInvites([]);
    setAppVisitors([]);
    setOnboardingDismissed(false);
    setNeedsChildOnboarding(false);
    setIsSyncModalOpen(false);
    setIsProfileModalOpen(false);
  };

  // =========================================================================
  // FAMILY LINK CODE (ACCOUNT LINKING WITHOUT GOOGLE SIGN-IN)
  // =========================================================================
  const handleCreateFamilyLinkCode = async (): Promise<string | null> => {
    const res = await createFamilyLinkRoom({
      householdName: householdNameRef.current || 'My Family Household',
      profiles: profilesRef.current,
      chores: choresRef.current,
      rewards: rewardsRef.current,
      rewardCards: rewardCardsRef.current,
      notifications: notificationsRef.current,
      clockTime: clockTimeRef.current,
    });
    setFamilyLinkCode(res.code);
    familyLinkCodeRef.current = res.code;
    try {
      localStorage.setItem(FAMILY_LINK_CODE_KEY, res.code);
    } catch {}
    setCloudSyncStatus({
      connected: true,
      lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    return res.code;
  };

  const handleJoinFamilyByCode = (joined: FamilyCodeJoinResult) => {
    const data = joined.data;
    const cleanedProfiles = deduplicateAndSanitizeProfiles(data.profiles || [], false);
    const cleanedChores = sanitizeChores(data.chores || []);
    const cleanedNotifs = sanitizeNotifications(data.notifications || []);
    const cleanedRewards = (data.rewards || []).length > 0 ? data.rewards : buildCleanStarterRewards();
    const cleanedCards = sanitizeRewardCards(data.rewardCards || []);
    const nextClock = data.clockTime || '08:30';
    const nextRole = joined.role;
    const nextGuestMode: SignInAccountIntent = nextRole === 'parent' ? 'adult' : 'child';

    isApplyingRemoteFamilySyncRef.current = true;
    setActiveStorageNamespace(LOCAL_GUEST_NAMESPACE);
    try {
      localStorage.setItem(LOCAL_GUEST_MODE_KEY, nextGuestMode);
      localStorage.setItem(LOCAL_GUEST_NAME_KEY, joined.householdName);
      localStorage.setItem(FAMILY_LINK_CODE_KEY, joined.code);
      if (joined.linkedProfileId) {
        localStorage.setItem(FAMILY_LINK_PROFILE_KEY, joined.linkedProfileId);
      } else {
        localStorage.removeItem(FAMILY_LINK_PROFILE_KEY);
      }
      // Clean ?familyCode=... from URL after joining
      if (typeof window !== 'undefined' && window.location.search.includes('familyCode')) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('familyCode');
        window.history.replaceState({}, '', cleanUrl.toString());
      }
    } catch {}

    saveStoredProfiles(cleanedProfiles, LOCAL_GUEST_NAMESPACE);
    saveStoredChores(cleanedChores, LOCAL_GUEST_NAMESPACE);
    saveStoredNotifications(cleanedNotifs, LOCAL_GUEST_NAMESPACE);
    saveStoredRewards(cleanedRewards, LOCAL_GUEST_NAMESPACE);
    saveStoredRewardCards(cleanedCards, LOCAL_GUEST_NAMESPACE);
    saveStoredClockTime(nextClock, LOCAL_GUEST_NAMESPACE);

    setLocalGuestMode(nextGuestMode);
    localGuestModeRef.current = nextGuestMode;
    setFamilyLinkCode(joined.code);
    familyLinkCodeRef.current = joined.code;
    setHouseholdAuthorized(false);
    householdAuthorizedRef.current = false;
    setActiveHouseholdId(LOCAL_GUEST_NAMESPACE);
    activeHouseholdIdRef.current = LOCAL_GUEST_NAMESPACE;
    setHouseholdName(joined.householdName);
    householdNameRef.current = joined.householdName;
    setHouseholdRole(nextRole);
    householdRoleRef.current = nextRole;
    setLinkedProfileId(joined.linkedProfileId);
    linkedProfileIdRef.current = joined.linkedProfileId;
    setProfiles(cleanedProfiles);
    setChores(cleanedChores);
    setNotifications(cleanedNotifs);
    setRewards(cleanedRewards);
    setRewardCards(cleanedCards);
    setClockTime(nextClock);
    setOnboardingDismissed(true);
    setNeedsChildOnboarding(false);

    if (nextRole === 'child' && joined.linkedProfileId) {
      setActiveProfileId(joined.linkedProfileId);
      saveActiveProfileId(joined.linkedProfileId, LOCAL_GUEST_NAMESPACE);
    } else {
      const parentP = cleanedProfiles.find((p) => p.role === 'parent') || cleanedProfiles[0];
      if (parentP) {
        setActiveProfileId(parentP.id);
        saveActiveProfileId(parentP.id, LOCAL_GUEST_NAMESPACE);
      }
      const firstKid = cleanedProfiles.find((p) => p.role === 'child' && !p.isGuest);
      if (firstKid) setInspectedChildId(firstKid.id);
    }

    setCloudSyncStatus({
      connected: true,
      lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    sound.playApprovalFanfare();
    window.setTimeout(() => {
      isApplyingRemoteFamilySyncRef.current = false;
    }, 600);
  };

  const applyRemoteFamilyCodeData = React.useCallback((remote: Awaited<ReturnType<typeof fetchFamilyLinkRoom>>) => {
    if (!remote) return;
    isApplyingRemoteFamilySyncRef.current = true;
    const cleanedProfiles = deduplicateAndSanitizeProfiles(remote.profiles || [], false);
    const cleanedChores = sanitizeChores(remote.chores || []);
    const cleanedNotifs = sanitizeNotifications(remote.notifications || []);
    const cleanedCards = sanitizeRewardCards(remote.rewardCards || []);

    if (remote.householdName && remote.householdName !== householdNameRef.current) {
      setHouseholdName(remote.householdName);
      householdNameRef.current = remote.householdName;
      try {
        localStorage.setItem(LOCAL_GUEST_NAME_KEY, remote.householdName);
      } catch {}
    }
    if (cleanedProfiles.length > 0) {
      setProfiles(cleanedProfiles);
      saveStoredProfiles(cleanedProfiles, LOCAL_GUEST_NAMESPACE);
    }
    setChores(cleanedChores);
    saveStoredChores(cleanedChores, LOCAL_GUEST_NAMESPACE);
    setNotifications(cleanedNotifs);
    saveStoredNotifications(cleanedNotifs, LOCAL_GUEST_NAMESPACE);
    if (Array.isArray(remote.rewards) && remote.rewards.length > 0) {
      setRewards(remote.rewards);
      saveStoredRewards(remote.rewards, LOCAL_GUEST_NAMESPACE);
    }
    setRewardCards(cleanedCards);
    saveStoredRewardCards(cleanedCards, LOCAL_GUEST_NAMESPACE);
    if (remote.clockTime && remote.clockTime !== clockTimeRef.current) {
      setClockTime(remote.clockTime);
    }
    setCloudSyncStatus({
      connected: true,
      lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    window.setTimeout(() => {
      isApplyingRemoteFamilySyncRef.current = false;
    }, 350);
  }, []);

  const handleSyncFamilyCodeNow = React.useCallback(async () => {
    const code = familyLinkCodeRef.current;
    if (!code || householdAuthorizedRef.current) return;
    const deleted = pendingDeletedChoreIdsRef.current.splice(0);
    const merged = await pushFamilyLinkRoom(code, {
      householdName: householdNameRef.current || 'Family Household',
      profiles: profilesRef.current,
      chores: choresRef.current,
      rewards: rewardsRef.current,
      rewardCards: rewardCardsRef.current,
      notifications: notificationsRef.current,
      clockTime: clockTimeRef.current,
      deletedChoreIds: deleted,
    });
    if (merged) {
      applyRemoteFamilyCodeData(merged);
    }
  }, [applyRemoteFamilyCodeData]);

  // Poll Family Link Code room every 6 seconds for cross-device updates (no Google required)
  useEffect(() => {
    if (!familyLinkCode || householdAuthorized) return;
    let active = true;
    const poll = async () => {
      if (!active || isApplyingRemoteFamilySyncRef.current) return;
      const remote = await fetchFamilyLinkRoom(familyLinkCode);
      if (active && remote) {
        applyRemoteFamilyCodeData(remote);
      }
    };
    const timer = window.setInterval(poll, 6000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [familyLinkCode, householdAuthorized, applyRemoteFamilyCodeData]);

  // Debounced auto-push to Family Link Code room whenever local family data changes
  useEffect(() => {
    if (!familyLinkCode || householdAuthorized || isApplyingRemoteFamilySyncRef.current) return;
    if (profiles.length === 0) return;
    const timer = window.setTimeout(() => {
      if (isApplyingRemoteFamilySyncRef.current) return;
      const deleted = pendingDeletedChoreIdsRef.current.splice(0);
      pushFamilyLinkRoom(familyLinkCode, {
        householdName: householdNameRef.current || 'Family Household',
        profiles: profilesRef.current,
        chores: choresRef.current,
        rewards: rewardsRef.current,
        rewardCards: rewardCardsRef.current,
        notifications: notificationsRef.current,
        clockTime: clockTimeRef.current,
        deletedChoreIds: deleted,
      }).catch(() => {});
    }, 650);
    return () => window.clearTimeout(timer);
  }, [familyLinkCode, householdAuthorized, profiles, chores, rewards, rewardCards, notifications, householdName, clockTime]);

  // =========================================================================
  // LIVE APP TRAFFIC PING & OWNER TRAFFIC MONITOR SWITCHER
  // =========================================================================
  const hasSentInitialTrafficPingRef = React.useRef<boolean>(false);
  useEffect(() => {
    if (!firebaseAuthReady) return;
    // Skip logging owner's own admin traffic so traffic counts reflect real users/guests
    if (isBootstrapAdminEmail(firebaseUser?.email)) return;

    const mode = familyLinkCode
      ? 'family_code'
      : householdAuthorized && firebaseUser
        ? 'google'
        : localGuestMode === 'adult'
          ? 'guest_adult'
          : localGuestMode === 'child'
            ? 'guest_child'
            : 'landing';

    const countAsNewVisit = !hasSentInitialTrafficPingRef.current;
    hasSentInitialTrafficPingRef.current = true;

    const summaryProfiles = profiles
      .filter((p) => p.name && p.name.trim())
      .slice(0, 12)
      .map((p) => ({
        name: p.name,
        role: p.role,
        avatar: p.avatar,
        points: p.points,
        waterCount: getCompletedWaterSlotsForToday(p).length,
      }));

    const timer = window.setTimeout(() => {
      recordTrafficPing({
        mode,
        householdName: householdName || (mode === 'landing' ? 'Landing Screen' : ''),
        familyCode: familyLinkCode,
        profilesSummary: summaryProfiles,
        countAsNewVisit,
      }).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [firebaseAuthReady, firebaseUser, householdAuthorized, localGuestMode, familyLinkCode, householdName, profiles]);

  const handleRefreshOwnerTraffic = React.useCallback(async () => {
    const user = firebaseUserRef.current;
    if (!user || !isBootstrapAdminEmail(user.email)) return;
    setIsLoadingTraffic(true);
    setTrafficError(null);
    try {
      const overview = await fetchOwnerTrafficOverview(user);
      setTrafficOverview(overview);
    } catch (err) {
      setTrafficError(err instanceof Error ? err.message : 'Could not refresh app traffic right now.');
    } finally {
      setIsLoadingTraffic(false);
    }
  }, []);

  const handleToggleOwnerMonitorMode = React.useCallback(() => {
    setIsOwnerMonitorMode((prev) => {
      const next = !prev;
      if (next) {
        handleRefreshOwnerTraffic().catch(() => {});
      }
      return next;
    });
  }, [handleRefreshOwnerTraffic]);

  useEffect(() => {
    if (!isOwnerMonitorMode) return;
    const timer = window.setInterval(() => {
      handleRefreshOwnerTraffic().catch(() => {});
    }, 15000);
    return () => window.clearInterval(timer);
  }, [isOwnerMonitorMode, handleRefreshOwnerTraffic]);

  const handleAddFamilyInvite = async (
    email: string,
    role: 'parent' | 'child',
    inviteLinkedProfileId?: string
  ) => {
    const hid = activeHouseholdIdRef.current;
    if (!firebaseUser || !hid) return;
    await addFamilyInvite(
      firebaseUser,
      email,
      role,
      hid,
      inviteLinkedProfileId,
      householdNameRef.current || 'Family Household'
    );
    const updated = await fetchFamilyInvites(hid);
    setInvites(updated);
  };

  const handleRemoveFamilyInvite = async (email: string) => {
    const hid = activeHouseholdIdRef.current;
    if (!hid) return;
    await removeFamilyInvite(email, hid);
    const updated = await fetchFamilyInvites(hid);
    setInvites(updated);
  };

  const handleRefreshInvites = async () => {
    const hid = activeHouseholdIdRef.current;
    if (!hid) return;
    const updated = await fetchFamilyInvites(hid);
    setInvites(updated);
  };

  const handleTriggerCloudSync = async () => {
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorized && firebaseUser && hid) {
      if (householdRoleRef.current === 'parent') {
        await syncClockTimeToFirestore(clockTime, hid).catch(() => {});
      }
      setCloudSyncStatus({
        connected: true,
        lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      sound.playApprovalFanfare();
    }
  };

  // Scope notifications strictly for child accounts so kids never see Mom's or sibling's private alerts
  const visibleNotifications = useMemo(() => {
    if (householdRole === 'child') {
      return notifications.filter((n) => n.recipientProfileId === activeProfile.id);
    }
    return notifications;
  }, [notifications, householdRole, activeProfile.id]);

  const unreadNotifCount = visibleNotifications.filter(
    (n) =>
      !n.read &&
      (n.recipientProfileId === activeProfile.id ||
        (activeProfile.role === 'parent' &&
          (n.type === 'chore_submitted' || n.type === 'reward_redeemed')))
  ).length;

  // Auto-reconcile photo submissions from notifications into chores so submissions are never dropped
  useEffect(() => {
    if (!notifications || notifications.length === 0) return;
    const submissionNotifs = notifications.filter(
      (n) => n.type === 'chore_submitted' && n.photoUrl && !isStockMockPhoto(n.photoUrl) && n.choreId
    );
    if (submissionNotifs.length === 0) return;

    setChores((prevChores) => {
      let changed = false;
      const updated = prevChores.map((chore) => {
        const notif = submissionNotifs.find((n) => n.choreId === chore.id);
        if (
          notif &&
          chore.status !== 'completed' &&
          (!chore.currentSubmission?.photoUrl || chore.status !== 'pending_approval')
        ) {
          const submitter =
            profilesRef.current.find((p) => p.name === notif.senderProfileName) ||
            profilesRef.current.find((p) => p.id === chore.assignedToProfileId);
          changed = true;
          return {
            ...chore,
            status: 'pending_approval' as const,
            currentSubmission: {
              photoUrl: notif.photoUrl!,
              submittedAt: notif.timestamp,
              submittedByProfileId: submitter?.id || chore.assignedToProfileId || firstChildProfile.id,
              status: 'pending' as const,
              notes: notif.message,
            },
          };
        }
        return chore;
      });
      return changed ? updated : prevChores;
    });
  }, [notifications, firstChildProfile.id]);

  // Accurately count all pending proofs waiting for Parent Driver review
  const pendingProofCount = useMemo(() => {
    const pendingChoreIds = new Set(
      chores
        .filter((c) => c.status === 'pending_approval' || (c.currentSubmission && c.currentSubmission.status === 'pending'))
        .map((c) => c.id)
    );
    notifications.forEach((n) => {
      if (n.type === 'chore_submitted' && n.photoUrl && n.choreId) {
        const matchingChore = chores.find((c) => c.id === n.choreId);
        if (!matchingChore || matchingChore.status !== 'completed') {
          pendingChoreIds.add(n.choreId);
        }
      }
    });
    return pendingChoreIds.size;
  }, [chores, notifications]);

  // PROFILE SWITCHING & DEVICE-LOCKED PROFILE LOGIC (#2)
  const handleRequestProfileSwitch = (targetId: string) => {
    // Child Google accounts can NEVER switch to other profiles
    if (householdRole === 'child') return;
    const target = profiles.find((p) => p.id === targetId);
    if (!target) return;

    // If switching from a child to a parent profile, prompt for PIN
    if (activeProfile.role === 'child' && target.role === 'parent') {
      setPendingProfileSwitchId(targetId);
      setIsPinModalOpen(true);
    } else {
      setActiveProfileId(targetId);
    }
  };

  const handleToggleDeviceLock = (profileId: string | null) => {
    if (householdRole === 'child') return;
    if (!profileId) {
      saveDeviceLockedProfileId(null);
      setDeviceLockedProfileId(null);
      return;
    }

    const target = profiles.find((p) => p.id === profileId);
    if (!target) return;

    // Require Parent PIN before locking a Parent profile from a child device session
    if (activeProfile.role === 'child' && target.role === 'parent') {
      setPendingDeviceLockProfileId(profileId);
      setIsPinModalOpen(true);
      return;
    }

    saveDeviceLockedProfileId(profileId);
    setDeviceLockedProfileId(profileId);
    setActiveProfileId(profileId);
  };

  const handlePinSuccess = () => {
    if (pendingBonusAward) {
      if (householdRole === 'parent' && activeProfile.role === 'parent') {
        const { kidId, amount, reason } = pendingBonusAward;
        const kidTarget = profiles.find((p) => p.id === kidId);
        if (kidTarget) {
          const updatedKid = { ...kidTarget, points: kidTarget.points + amount };
          setProfiles((prev) => prev.map((p) => (p.id === kidId ? updatedKid : p)));
          sound.playApprovalFanfare();
          try {
            confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
          } catch {}
          const bonusNotif: AppNotification = {
            id: `notif_${Date.now()}`,
            recipientProfileId: kidId,
            senderProfileName: 'Parent Driver (Mom)',
            choreTitle: 'Classic Car Workshop Fuel Bonus',
            choreId: '',
            message: `⛽ Mom awarded you +${amount} Dragon Points for your classic car progress! (${reason})`,
            timestamp: new Date().toISOString(),
            read: false,
            type: 'points_awarded',
          };
          setNotifications((prev) => [bonusNotif, ...prev]);
          setToastNotification(bonusNotif);

          const hid = activeHouseholdIdRef.current;
          if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
            syncProfileToFirestore(updatedKid, hid).catch(() => {});
            syncNotificationToFirestore(firebaseUserRef.current, bonusNotif, hid).catch(() => {});
          }
        }
      }
      setPendingBonusAward(null);
    } else if (pendingDeviceLockProfileId) {
      saveDeviceLockedProfileId(pendingDeviceLockProfileId);
      setDeviceLockedProfileId(pendingDeviceLockProfileId);
      setActiveProfileId(pendingDeviceLockProfileId);
      setPendingDeviceLockProfileId(null);
    } else if (pendingProfileSwitchId) {
      setActiveProfileId(pendingProfileSwitchId);
      setPendingProfileSwitchId(null);
    }
    setIsPinModalOpen(false);
  };

  const handleQuickToggleRole = () => {
    if (householdRole === 'child') return;
    if (activeProfile.role === 'parent') {
      if (firstChildProfile && firstChildProfile.id !== activeProfile.id) {
        setActiveProfileId(firstChildProfile.id);
      }
    } else {
      handleRequestProfileSwitch(momProfile.id);
    }
  };

  // Build candidate chores for "Polish Now" pristine finish photo upload
  const getPolishCandidateChores = (): Chore[] => {
    const isKk =
      activeProfile.id === 'profile_kk' ||
      activeProfile.name.toLowerCase().includes('k. k') ||
      activeProfile.name.toLowerCase().includes('kk');
    const isCj =
      activeProfile.id === 'profile_cj' ||
      activeProfile.name.toLowerCase().includes('c. j') ||
      activeProfile.name.toLowerCase().includes('cj');

    const matching = chores.filter((c) => {
      const assignedMatch =
        c.assignedToProfileId === activeProfile.id ||
        c.assignedToProfileId === 'all' ||
        (isKk && c.assignedToProfileId === 'profile_maya') ||
        ((isCj || activeProfile.isGuest) && (c.assignedToProfileId === 'profile_cj' || !c.assignedToProfileId));
      return assignedMatch && c.status !== 'completed';
    });

    const detailingCheckItem: Chore = {
      id: `pristine_detailing_check_${activeProfile.id}_${getLocalDateKey()}`,
      title: '✨ Concours Detailing Check',
      description: 'Upload a gleaming detailing check photo of your completed chore or space for Mom!',
      category: 'weekend_chores',
      assignedToProfileId: activeProfile.id,
      points: 50,
      rewardAmount: 2.0,
      frequency: 'as_needed',
      requiresPhoto: true,
      status: 'todo',
      history: [],
    };

    return [...matching, detailingCheckItem];
  };

  const handleOpenPolishUpload = () => {
    const candidates = getPolishCandidateChores();
    const preferred =
      candidates.find((c) => c.status === 'todo' && c.scheduledClockTime) || candidates[0];
    setIsPolishProofMode(true);
    setSelectedProofChore(preferred);
  };

  // CHORE SUBMISSION (Child Uploads Photo Verification or Pristine Finish Photo)
  const handleSubmitProof = async (choreId: string, photoUrl: string, notes: string) => {
    const nowIso = new Date().toISOString();

    const existingChore = chores.find((c) => c.id === choreId);
    const targetChore: Chore = existingChore || {
        id: choreId,
        title: '✨ Concours Detailing Check',
        description: 'Concours detailing check photo submission for inspection.',
        category: 'weekend_chores',
        assignedToProfileId: activeProfile.id,
        points: 50,
        rewardAmount: 2.0,
        frequency: 'as_needed',
        requiresPhoto: true,
        status: 'pending_approval',
        history: [],
      };

    const newHistoryRecord: ChorePhotoRecord = {
      id: `photo_${Date.now()}`,
      choreId,
      choreTitle: targetChore.title,
      category: targetChore.category,
      profileId: activeProfile.id,
      profileName: activeProfile.name,
      photoUrl,
      notes,
      submittedAt: nowIso,
      status: 'pending',
      pointsEarned: targetChore.points,
    };

    const updatedSubmission = {
      photoUrl,
      submittedAt: nowIso,
      submittedByProfileId: activeProfile.id,
      notes,
      status: 'pending' as const,
    };

    const submittedChoreObj: Chore = {
      ...targetChore,
      status: 'pending_approval' as const,
      currentSubmission: updatedSubmission,
      history: [newHistoryRecord, ...(targetChore.history || [])],
    };

    const updatedChores: Chore[] = existingChore
      ? chores.map((c) => (c.id === choreId ? submittedChoreObj : c))
      : [submittedChoreObj, ...chores];

    // Create Notification for Mother
    const newNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: momProfile.id,
      senderProfileName: activeProfile.name,
      choreTitle: targetChore.title,
      choreId: targetChore.id,
      message: `${activeProfile.name} completed "${targetChore.title}" and uploaded photo proof! Tap to review.`,
      photoUrl,
      timestamp: nowIso,
      read: false,
      type: 'chore_submitted',
    };

    const updatedNotifications = [newNotif, ...notifications];

    setChores(updatedChores);
    setNotifications(updatedNotifications);
    saveStoredChores(updatedChores);
    saveStoredNotifications(updatedNotifications);
    setToastNotification(newNotif);
    sound.playChoreSubmitted();

    // Browser Notification with deep-link to Photo Proofs tab (#5)
    triggerSystemNotification(
      `📸 Chore Photo Proof: ${targetChore.title}`,
      `${activeProfile.name} submitted photo proof. Tap to review & award +${targetChore.points} pts.`,
      { image: photoUrl, tag: `chore-${choreId}`, tab: 'proofs', choreId }
    );

    // Sync immediately to this family's isolated Firestore Cloud Database
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      try {
        await syncProofSubmissionToFirestore(
          firebaseUserRef.current,
          submittedChoreObj,
          newHistoryRecord,
          newNotif,
          hid
        );
        setCloudSyncStatus({
          connected: true,
          lastSyncTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      } catch (err) {
        console.error('[Firestore Proof Sync Error]', err);
      }
    }
  };

  // CHORE APPROVAL (Mother verifies photo & awards points/allowance)
  const handleApproveChore = (choreId: string, feedback?: string) => {
    const nowIso = new Date().toISOString();
    const todayStr = getLocalDateKey();

    const target = chores.find((c) => c.id === choreId);
    const matchingSubmitNotif = notifications.find(
      (n) => n.choreId === choreId && n.type === 'chore_submitted'
    );
    const resolvedSubmitterFromNotif = matchingSubmitNotif
      ? profiles.find((p) => p.name === matchingSubmitNotif.senderProfileName)
      : undefined;

    const choreTitle = target?.title || matchingSubmitNotif?.choreTitle || 'Chore Verification Proof';
    const choreCategory: ChoreCategory = target?.category || 'morning_routine';
    const photoUrl = target?.currentSubmission?.photoUrl || matchingSubmitNotif?.photoUrl || '';
    const awardedChildId =
      target?.currentSubmission?.submittedByProfileId ||
      resolvedSubmitterFromNotif?.id ||
      target?.assignedToProfileId ||
      firstChildProfile.id;
    const pointsToAdd = target?.points ?? 50;
    const allowanceToAdd = target?.rewardAmount ?? 2.5;

    const updatedChores: Chore[] = target
      ? chores.map((c) => {
          if (c.id !== choreId) return c;
          const updatedHistory = (c.history || []).map((h, idx) =>
            idx === 0
              ? {
                  ...h,
                  status: 'approved' as const,
                  reviewedAt: nowIso,
                  reviewFeedback: feedback || 'Approved by Mom!',
                  pointsEarned: c.points,
                }
              : h
          );
          return {
            ...c,
            status: 'completed' as const,
            currentSubmission: c.currentSubmission
              ? {
                  ...c.currentSubmission,
                  status: 'approved' as const,
                  reviewedAt: nowIso,
                  reviewNotes: feedback || 'Approved by Mom!',
                  pointsAwarded: c.points,
                }
              : undefined,
            history: updatedHistory,
          };
        })
      : chores;

    // Credit points, allowance & once-per-day streak milestone progression (#6)
    let streakBonusAwarded = 0;
    let streakMilestoneText: string | null = null;
    let newStreakCount = 1;

    const updatedProfiles = profiles.map((p) => {
      if (p.id === awardedChildId || (awardedChildId === 'all' && p.role === 'child')) {
        const streakResult = recordDailyStreakProgress(p);
        if (streakResult.bonusPoints > 0 && p.id === awardedChildId) {
          streakBonusAwarded = streakResult.bonusPoints;
          streakMilestoneText = streakResult.milestoneLabel;
        }
        if (p.id === awardedChildId) {
          newStreakCount = streakResult.nextStreakDays;
        }
        return {
          ...p,
          points: p.points + pointsToAdd + streakResult.bonusPoints,
          balance: p.balance + allowanceToAdd,
          streakDays: streakResult.nextStreakDays,
        };
      }
      return p;
    });

    // Create a Gold Concours Completion Reward Card on the Calendar
    const childProfile = updatedProfiles.find((p) => p.id === awardedChildId) || firstChildProfile;
    const newRewardCard: CompletionRewardCard = {
      id: `card_${choreId}_${Date.now()}`,
      choreId,
      choreTitle,
      profileId: awardedChildId,
      profileName: childProfile.name,
      date: todayStr,
      timeCompleted: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pointsEarned: pointsToAdd,
      rewardAmount: allowanceToAdd,
      status: 'pristine_verified',
      category: choreCategory,
      photoUrl: photoUrl && !isStockMockPhoto(photoUrl) ? photoUrl : undefined,
      goldSealTier: pointsToAdd >= 75 ? 'Concours Pristine' : 'Grand Tourer',
      notes: feedback
        ? `Inspected & Approved by Mom: "${feedback}"`
        : 'Inspected & Approved by Mother with Grand Distinction.',
    };
    const updatedRewardCards = [newRewardCard, ...rewardCards];

    // Notification for child + optional milestone bonus alert (#6)
    const approvalNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: awardedChildId,
      senderProfileName: momProfile.name,
      choreTitle,
      choreId,
      message: `Mom approved your photo proof for "${choreTitle}"! +${pointsToAdd} Points & $${allowanceToAdd.toFixed(2)} deposited into your bank.${
        streakBonusAwarded > 0 && streakMilestoneText
          ? ` 🔥 ${streakMilestoneText}: +${streakBonusAwarded} Bonus Dragon Points!`
          : ''
      }`,
      timestamp: nowIso,
      read: false,
      type: 'chore_approved',
    };

    const extraNotifs: AppNotification[] = [approvalNotif];
    if (streakBonusAwarded > 0 && streakMilestoneText) {
      extraNotifs.unshift({
        id: `notif_streak_${Date.now() + 1}`,
        recipientProfileId: awardedChildId,
        senderProfileName: 'Concours Streak Ledger',
        choreTitle: streakMilestoneText,
        choreId: '',
        message: `🔥 ${childProfile.name} hit a ${newStreakCount}-day Pristine Streak! +${streakBonusAwarded} Bonus Dragon Points credited.`,
        timestamp: nowIso,
        read: false,
        type: 'points_awarded',
      });
    }

    const updatedNotifications = [
      ...extraNotifs,
      ...notifications.map((n) =>
        n.choreId === choreId && n.type === 'chore_submitted' ? { ...n, read: true } : n
      ),
    ];

    setChores(updatedChores);
    setProfiles(updatedProfiles);
    setRewardCards(updatedRewardCards);
    setNotifications(updatedNotifications);
    setToastNotification(extraNotifs[0]);

    saveStoredChores(updatedChores);
    saveStoredProfiles(updatedProfiles);
    saveStoredRewardCards(updatedRewardCards);
    saveStoredNotifications(updatedNotifications);

    const approvedChoreObj = updatedChores.find((c) => c.id === choreId);
    const updatedChildObj = updatedProfiles.find((p) => p.id === awardedChildId);
    const markReadIds = notifications
      .filter((n) => n.choreId === choreId && n.type === 'chore_submitted')
      .map((n) => n.id);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      const fbUser = firebaseUserRef.current;
      syncChoreReviewToFirestore(
        fbUser,
        {
          updatedChore: approvedChoreObj,
          updatedProfile: updatedChildObj,
          newRewardCard,
          newNotification: approvalNotif,
          markReadNotificationIds: markReadIds,
          proofStatus: 'approved',
          feedback: feedback || 'Approved by Mom!',
          pointsEarned: pointsToAdd,
        },
        hid
      ).catch((err) => console.error('[Firestore Approve Sync Error]', err));

      if (extraNotifs.length > 1) {
        syncNotificationToFirestore(fbUser, extraNotifs[0], hid).catch(() => {});
      }
    }
  };

  // CHORE REDO REQUEST (Mother requests touch-up)
  const handleRejectChore = (choreId: string, feedback: string) => {
    const nowIso = new Date().toISOString();
    const target = chores.find((c) => c.id === choreId);
    const matchingSubmitNotif = notifications.find(
      (n) => n.choreId === choreId && n.type === 'chore_submitted'
    );
    const resolvedSubmitterFromNotif = matchingSubmitNotif
      ? profiles.find((p) => p.name === matchingSubmitNotif.senderProfileName)
      : undefined;

    const choreTitle = target?.title || matchingSubmitNotif?.choreTitle || 'Chore Verification Proof';
    const childId =
      target?.currentSubmission?.submittedByProfileId ||
      resolvedSubmitterFromNotif?.id ||
      target?.assignedToProfileId ||
      firstChildProfile.id;

    const updatedChores: Chore[] = target
      ? chores.map((c) => {
          if (c.id !== choreId) return c;
          const updatedHistory = (c.history || []).map((h, idx) =>
            idx === 0
              ? {
                  ...h,
                  status: 'rejected' as const,
                  reviewedAt: nowIso,
                  reviewFeedback: feedback,
                }
              : h
          );
          return {
            ...c,
            status: 'needs_redo' as const,
            currentSubmission: c.currentSubmission
              ? {
                  ...c.currentSubmission,
                  status: 'rejected' as const,
                  reviewedAt: nowIso,
                  reviewNotes: feedback,
                }
              : undefined,
            history: updatedHistory,
          };
        })
      : chores;

    const redoNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: childId,
      senderProfileName: momProfile.name,
      choreTitle,
      choreId,
      message: `Mom reviewed "${choreTitle}" and requested a quick touch-up: "${feedback}". Tap to retake photo.`,
      timestamp: nowIso,
      read: false,
      type: 'chore_rejected',
    };

    const updatedNotifications = [
      redoNotif,
      ...notifications.map((n) =>
        n.choreId === choreId && n.type === 'chore_submitted' ? { ...n, read: true } : n
      ),
    ];

    setChores(updatedChores);
    setNotifications(updatedNotifications);
    setToastNotification(redoNotif);

    saveStoredChores(updatedChores);
    saveStoredNotifications(updatedNotifications);

    const rejectedChoreObj = updatedChores.find((c) => c.id === choreId);
    const markReadIds = notifications
      .filter((n) => n.choreId === choreId && n.type === 'chore_submitted')
      .map((n) => n.id);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      syncChoreReviewToFirestore(
        firebaseUserRef.current,
        {
          updatedChore: rejectedChoreObj,
          newNotification: redoNotif,
          markReadNotificationIds: markReadIds,
          proofStatus: 'rejected',
          feedback,
        },
        hid
      ).catch((err) => console.error('[Firestore Reject Sync Error]', err));
    }
  };

  // SIMPLE COMPLETE (Strictly Parent-only so children cannot bypass Mom's verification)
  const handleMarkSimpleDone = (choreId: string) => {
    if (householdRole !== 'parent' || activeProfile.role !== 'parent') return;
    const target = chores.find((c) => c.id === choreId);
    if (!target) return;

    sound.playApprovalFanfare();

    const awardedChildId =
      activeProfile.role === 'parent'
        ? target.assignedToProfileId && target.assignedToProfileId !== 'all'
          ? target.assignedToProfileId
          : firstChildProfile.id
        : activeProfile.id;
    const awardedProfile = profiles.find((p) => p.id === awardedChildId) || firstChildProfile || activeProfile;

    setChores((prev) => {
      const exists = prev.some((c) => c.id === choreId);
      if (!exists) {
        return [...prev, { ...target, status: 'completed' as const }];
      }
      return prev.map((c) => (c.id === choreId ? { ...c, status: 'completed' as const } : c));
    });

    let bonusAwarded = 0;
    let bonusLabel: string | null = null;
    let updatedStreakDays = awardedProfile.streakDays;

    if (awardedProfile.role === 'child') {
      const streakRes = recordDailyStreakProgress(awardedProfile);
      bonusAwarded = streakRes.bonusPoints;
      bonusLabel = streakRes.milestoneLabel;
      updatedStreakDays = streakRes.nextStreakDays;
    }

    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === awardedProfile.id) {
          return {
            ...p,
            points: p.points + target.points + bonusAwarded,
            balance: p.balance + target.rewardAmount,
            streakDays: p.role === 'child' ? updatedStreakDays : p.streakDays,
          };
        }
        return p;
      })
    );

    // Create completion reward card for calendar attributed to the child driver (even if Mom marked it done)
    const todayStr = getLocalDateKey();
    const newRewardCard: CompletionRewardCard = {
      id: `card_${choreId}_${Date.now()}`,
      choreId: target.id,
      choreTitle: target.title,
      profileId: target.assignedToProfileId === 'all' ? awardedProfile.id : awardedProfile.id,
      profileName: awardedProfile.name,
      date: todayStr,
      timeCompleted: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pointsEarned: target.points,
      rewardAmount: target.rewardAmount,
      status: 'pristine_verified',
      category: target.category,
      goldSealTier: target.points >= 75 ? 'Concours Pristine' : 'Grand Tourer',
      notes: 'Completed with Classic Precision on chore schedule.',
    };
    setRewardCards((prev) => {
      const existsToday = prev.some((rc) => rc.choreId === target.id && rc.date === todayStr);
      return existsToday ? prev : [newRewardCard, ...prev];
    });

    if (bonusAwarded > 0 && bonusLabel) {
      const bonusNotif: AppNotification = {
        id: `notif_streak_${Date.now()}`,
        recipientProfileId: awardedProfile.id,
        senderProfileName: 'Concours Streak Ledger',
        choreTitle: bonusLabel,
        choreId: '',
        message: `🔥 ${awardedProfile.name} hit a ${updatedStreakDays}-day streak! +${bonusAwarded} Bonus Dragon Points awarded!`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'points_awarded',
      };
      setNotifications((prev) => [bonusNotif, ...prev]);
      setToastNotification(bonusNotif);
    }

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      const doneChore: Chore = { ...target, status: 'completed' };
      const updatedChild = {
        ...awardedProfile,
        points: awardedProfile.points + target.points + bonusAwarded,
        balance: awardedProfile.balance + target.rewardAmount,
        streakDays: awardedProfile.role === 'child' ? updatedStreakDays : awardedProfile.streakDays,
      };
      syncChoreToFirestore(doneChore, firebaseUserRef.current.uid, hid).catch(() => {});
      syncProfileToFirestore(updatedChild, hid).catch(() => {});
      syncRewardCardToFirestore(newRewardCard, hid).catch(() => {});
    }
  };

  // TOGGLE CHORE DONE / NOT DONE (Strictly Parent-only)
  const handleToggleChoreDone = (choreId: string) => {
    if (householdRole !== 'parent' || activeProfile.role !== 'parent') return;
    const target = chores.find((c) => c.id === choreId);
    if (!target) return;

    const currentInState = chores.find((c) => c.id === choreId);
    const isCompleted = currentInState ? currentInState.status === 'completed' : target.status === 'completed';

    if (isCompleted) {
      const todayStr = getLocalDateKey();
      const targetChildId =
        activeProfile.role === 'parent'
          ? target.assignedToProfileId && target.assignedToProfileId !== 'all'
            ? target.assignedToProfileId
            : firstChildProfile.id
          : activeProfile.id;

      setChores((prev) => {
        const exists = prev.some((c) => c.id === choreId);
        if (!exists) {
          return [...prev, { ...target, status: 'todo' as const }];
        }
        return prev.map((c) => (c.id === choreId ? { ...c, status: 'todo' as const } : c));
      });

      // Deduct points & allowance
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id === targetChildId || (target.assignedToProfileId === 'all' && p.id === firstChildProfile.id)) {
            return {
              ...p,
              points: Math.max(0, p.points - target.points),
              balance: Math.max(0, p.balance - target.rewardAmount),
            };
          }
          return p;
        })
      );

      // Remove today's reward card for this chore while preserving past days' history
      setRewardCards((prev) => prev.filter((rc) => !(rc.choreId === choreId && rc.date === todayStr)));

      const notif: AppNotification = {
        id: `notif_${Date.now()}`,
        recipientProfileId: activeProfile.id,
        senderProfileName: "C. J.'s Family Chore Tracker",
        choreTitle: target.title,
        choreId: target.id,
        message: `↩ "${target.title}" marked as Not Done. -${target.points} pts adjusted.`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'points_awarded',
      };
      setNotifications((prev) => [notif, ...prev]);
      setToastNotification(notif);

      const hid = activeHouseholdIdRef.current;
      if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
        const u = firebaseUserRef.current;
        syncChoreToFirestore({ ...target, status: 'todo' }, u.uid, hid).catch(() => {});
        const updatedChild = profiles.find((p) => p.id === targetChildId);
        if (updatedChild) {
          syncProfileToFirestore(
            {
              ...updatedChild,
              points: Math.max(0, updatedChild.points - target.points),
              balance: Math.max(0, updatedChild.balance - target.rewardAmount),
            },
            hid
          ).catch(() => {});
        }
        syncNotificationToFirestore(u, notif, hid).catch(() => {});
      }
    } else {
      handleMarkSimpleDone(choreId);
    }
  };

  // CLOCK UPDATE ONLY: Never auto-mark chores done when changing the clock
  const handleChangeClockTime = (targetTime: string) => {
    if (!targetTime) return;
    setClockTime(targetTime);
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && hid) {
      syncClockTimeToFirestore(targetTime, hid).catch(() => {});
    }
  };

  // SYSTEM REFRESH & PROFILE DEDUPLICATION (Requested by user)
  const handleRefresh = () => {
    sound.playApprovalFanfare();
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.5 } });
    } catch {}

    // Force service worker update check for new icons and assets
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          reg.update().catch(() => {});
        }
      }).catch(() => {});
    }

    // Reload and deduplicate profiles to eliminate multiple C. J. entries
    const rawProfiles = loadStoredProfiles();
    const cleanedProfiles = deduplicateAndSanitizeProfiles(rawProfiles);
    setProfiles(cleanedProfiles);
    saveStoredProfiles(cleanedProfiles);

    // Reload chores
    const loadedChores = loadStoredChores();
    setChores(loadedChores);

    // Reload reward cards & rewards
    setRewardCards(loadStoredRewardCards());
    setRewards(loadStoredRewards());

    // Ensure activeProfileId still exists in this household
    if (cleanedProfiles.length > 0 && !cleanedProfiles.some((p) => p.id === activeProfileId)) {
      setActiveProfileId(cleanedProfiles[0].id);
    }

    const refreshNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: activeProfile.id,
      senderProfileName: 'AyilaAcademy Inc.',
      choreTitle: 'System Refreshed & Cache Updated',
      choreId: '',
      message: '✨ System refreshed! To update your phone home screen icon to C. J.\'s new official logo: remove the old icon from your home screen, then tap "Save App Icon" / "Install"!',
      timestamp: new Date().toISOString(),
      read: false,
      type: 'points_awarded',
    };

    setNotifications((prev) => [refreshNotif, ...prev]);
    setToastNotification(refreshNotif);
  };

  // HOUSEHOLD SYNC IMPORT (Device to phone sync)
  const handleImportHouseholdData = (data: {
    chores?: Chore[];
    profiles?: Profile[];
    rewards?: RewardItem[];
    rewardCards?: CompletionRewardCard[];
  }) => {
    if (data.profiles && data.profiles.length > 0) {
      const cleaned = deduplicateAndSanitizeProfiles(data.profiles);
      setProfiles(cleaned);
      saveStoredProfiles(cleaned);
    }
    if (data.chores && data.chores.length > 0) {
      setChores(data.chores);
      saveStoredChores(data.chores);
    }
    if (data.rewards && data.rewards.length > 0) {
      setRewards(data.rewards);
      saveStoredRewards(data.rewards);
    }
    if (data.rewardCards && data.rewardCards.length > 0) {
      setRewardCards(data.rewardCards);
      saveStoredRewardCards(data.rewardCards);
    }

    const syncNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: activeProfile.id,
      senderProfileName: 'Household Sync',
      choreTitle: 'Phone Sync Completed',
      choreId: '',
      message: '📲 All chores and Dragon Points successfully imported and synced from Mom’s device!',
      timestamp: new Date().toISOString(),
      read: false,
      type: 'points_awarded',
    };
    setNotifications((prev) => [syncNotif, ...prev]);
    setToastNotification(syncNotif);
  };

  // CLASSIC CAR WORKSHOP POINTS DEDUCTION
  const handleDeductPoints = (amount: number, reason: string, targetProfileId?: string) => {
    const ownerId = targetProfileId || activeProfile.id;
    const ownerProfile = profiles.find((p) => p.id === ownerId) || activeProfile;

    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === ownerId) {
          return {
            ...p,
            points: Math.max(0, p.points - amount),
          };
        }
        return p;
      })
    );

    const notif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: ownerId,
      senderProfileName: 'Classic Car Workshop',
      choreTitle: 'Car Part Installed',
      choreId: '',
      message: `🛠️ ${reason}! -${amount} Dragon Points invested into ${ownerProfile.name}’s Classic Car build.`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'reward_redeemed',
    };
    setNotifications((prev) => [notif, ...prev]);
    setToastNotification(notif);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      syncProfileToFirestore(
        { ...ownerProfile, points: Math.max(0, ownerProfile.points - amount) },
        hid
      ).catch(() => {});
      syncNotificationToFirestore(firebaseUserRef.current, notif, hid).catch(() => {});
    }
  };

  // REWARD REDEMPTION
  const handleRedeemReward = (rewardId: string) => {
    const reward = rewards.find((r) => r.id === rewardId);
    if (!reward || activeProfile.points < reward.pointCost) return;

    const updatedProfile = {
      ...activeProfile,
      points: Math.max(0, activeProfile.points - reward.pointCost),
    };
    const updatedReward = {
      ...reward,
      claimedCount: (reward.claimedCount || 0) + 1,
      lastClaimedAt: new Date().toISOString(),
    };

    // Deduct points from activeProfile
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfile.id ? updatedProfile : p))
    );

    // Update reward claimed count
    setRewards((prev) =>
      prev.map((r) => (r.id === rewardId ? updatedReward : r))
    );

    // Notification for Parent that reward was claimed
    const notif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: momProfile.id,
      senderProfileName: activeProfile.name,
      choreTitle: reward.title,
      choreId: '',
      message: `🎉 ${activeProfile.name} just redeemed "${reward.title}" with ${reward.pointCost} accumulated points!`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'reward_redeemed',
    };

    setNotifications((prev) => [notif, ...prev]);
    setToastNotification(notif);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      syncProfileToFirestore(updatedProfile, hid).catch(() => {});
      syncRewardToFirestore(updatedReward, hid).catch(() => {});
      syncNotificationToFirestore(firebaseUserRef.current, notif, hid).catch(() => {});
    }
  };

  // CREATE REWARD
  const handleCreateReward = (newReward: Omit<RewardItem, 'id' | 'claimedCount'>) => {
    const created: RewardItem = {
      ...newReward,
      id: `reward_${Date.now()}`,
      claimedCount: 0,
    };
    setRewards((prev) => [created, ...prev]);
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && hid) {
      syncRewardToFirestore(created, hid).catch(() => {});
    }
  };

  // ADD CHORE (Single)
  const handleAddChore = (newChore: Omit<Chore, 'id' | 'status' | 'history'>) => {
    const created: Chore = {
      ...newChore,
      id: `chore_${Date.now()}`,
      status: 'todo',
      history: [],
    };
    setChores((prev) => [created, ...prev]);
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      syncChoreToFirestore(created, firebaseUserRef.current.uid, hid).catch(() => {});
    }
  };

  // ASSIGN CHORE CATEGORY GROUP (Morning Polish, Weekend Concours, etc.)
  const handleAddChoreGroup = (newChores: Omit<Chore, 'id' | 'status' | 'history'>[]) => {
    if (!newChores || newChores.length === 0) return;
    const now = Date.now();
    const existingKeys = new Set(
      choresRef.current
        .filter((c) => c.status !== 'completed')
        .map((c) => `${c.category}::${c.assignedToProfileId || 'all'}::${c.title.trim().toLowerCase()}`)
    );

    const createdList: Chore[] = [];
    newChores.forEach((item, idx) => {
      const dedupeKey = `${item.category}::${item.assignedToProfileId || 'all'}::${item.title.trim().toLowerCase()}`;
      if (existingKeys.has(dedupeKey)) return;
      existingKeys.add(dedupeKey);
      createdList.push({
        ...item,
        id: `chore_${now}_${idx}`,
        status: 'todo',
        history: [],
      });
    });

    if (createdList.length === 0) {
      const infoNotif: AppNotification = {
        id: `notif_group_dup_${now}`,
        recipientProfileId: activeProfile.id,
        senderProfileName: 'Chore Groups',
        choreTitle: 'Group Already Assigned',
        choreId: '',
        message: 'All selected chores in this group are already on the child’s list!',
        timestamp: new Date().toISOString(),
        read: false,
        type: 'points_awarded',
      };
      setToastNotification(infoNotif);
      return;
    }

    setChores((prev) => [...createdList, ...prev]);
    sound.playApprovalFanfare();

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      const uid = firebaseUserRef.current.uid;
      createdList.forEach((ch) => {
        syncChoreToFirestore(ch, uid, hid).catch(() => {});
      });
    }

    const assignedNotif: AppNotification = {
      id: `notif_group_${now}`,
      recipientProfileId: activeProfile.id,
      senderProfileName: momProfile.name,
      choreTitle: `${createdList.length} Chores Assigned`,
      choreId: createdList[0].id,
      message: `Assigned ${createdList.length} chore${createdList.length === 1 ? '' : 's'} to the child’s checklist!`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'points_awarded',
    };
    setToastNotification(assignedNotif);
  };

  // CHILD QUICK SUBMIT (For non-photo chores like Brush Teeth or Drink Water)
  const handleChildQuickSubmit = async (choreId: string) => {
    const target = choresRef.current.find((c) => c.id === choreId);
    if (!target || target.status === 'completed') return;

    const nowIso = new Date().toISOString();
    const hasParentInHouse = profilesRef.current.some((p) => p.role === 'parent');

    // Solo local child mode (no parent profile on device and not Google-linked): complete directly so kids aren't stuck
    if (!hasParentInHouse && !householdAuthorizedRef.current) {
      sound.playApprovalFanfare();
      try {
        confetti({ particleCount: 55, spread: 60, origin: { y: 0.65 } });
      } catch {}
      const updatedChores = choresRef.current.map((c) =>
        c.id === choreId ? { ...c, status: 'completed' as const } : c
      );
      const streakRes = recordDailyStreakProgress(activeProfile);
      const updatedProfiles = profilesRef.current.map((p) =>
        p.id === activeProfile.id
          ? {
              ...p,
              points: p.points + target.points + streakRes.bonusPoints,
              balance: p.balance + target.rewardAmount,
              streakDays: streakRes.nextStreakDays,
            }
          : p
      );
      setChores(updatedChores);
      setProfiles(updatedProfiles);
      saveStoredChores(updatedChores);
      saveStoredProfiles(updatedProfiles);

      const doneNotif: AppNotification = {
        id: `notif_quick_${Date.now()}`,
        recipientProfileId: activeProfile.id,
        senderProfileName: activeProfile.name,
        choreTitle: target.title,
        choreId: target.id,
        message: `Nice work finishing "${target.title}"! +${target.points} Dragon Points earned.`,
        timestamp: nowIso,
        read: false,
        type: 'chore_approved',
      };
      setToastNotification(doneNotif);
      return;
    }

    // Household with a Parent (Google or Family-Code linked): submit for Parent check-in
    const quickSubmission = {
      photoUrl: '',
      submittedAt: nowIso,
      submittedByProfileId: activeProfile.id,
      notes: 'Completed and ready for Parent check-in!',
      status: 'pending' as const,
    };
    const submittedChore: Chore = {
      ...target,
      status: 'pending_approval',
      currentSubmission: quickSubmission,
    };
    const updatedChores = choresRef.current.map((c) => (c.id === choreId ? submittedChore : c));
    const checkInNotif: AppNotification = {
      id: `notif_quick_${Date.now()}`,
      recipientProfileId: momProfile.id,
      senderProfileName: activeProfile.name,
      choreTitle: target.title,
      choreId: target.id,
      message: `${activeProfile.name} finished "${target.title}" and sent it for Parent check-in!`,
      timestamp: nowIso,
      read: false,
      type: 'chore_submitted',
    };
    const updatedNotifications = [checkInNotif, ...notificationsRef.current];

    setChores(updatedChores);
    setNotifications(updatedNotifications);
    saveStoredChores(updatedChores);
    saveStoredNotifications(updatedNotifications);
    setToastNotification(checkInNotif);
    sound.playChoreSubmitted();

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      const quickHistoryRecord: ChorePhotoRecord = {
        id: `quick_${Date.now()}`,
        choreId: target.id,
        choreTitle: target.title,
        category: target.category,
        profileId: activeProfile.id,
        profileName: activeProfile.name,
        photoUrl: '',
        notes: quickSubmission.notes,
        submittedAt: nowIso,
        status: 'pending',
        pointsEarned: target.points,
      };
      syncProofSubmissionToFirestore(
        firebaseUserRef.current,
        submittedChore,
        quickHistoryRecord,
        checkInNotif,
        hid
      ).catch((err) => console.error('[Firestore Quick Submit Error]', err));
    }
  };

  // 8-GLASS DAILY WATER HYDRATION TRACKER (Max 8 glasses per day with warm encouragement)
  const handleToggleWaterGlass = (profileId: string, slotId: string) => {
    const targetProfile = profilesRef.current.find((p) => p.id === profileId);
    if (!targetProfile) return;

    const todayKey = getLocalDateKey();
    const currentSlots = getCompletedWaterSlotsForToday(targetProfile);
    const alreadyChecked = currentSlots.includes(slotId);

    let nextSlots: string[];
    if (alreadyChecked) {
      nextSlots = currentSlots.filter((id) => id !== slotId);
    } else {
      if (currentSlots.length >= MAX_DAILY_WATER_GLASSES) return;
      nextSlots = [...currentSlots, slotId];
    }

    const serializedSlots = nextSlots.join(',');
    const updatedProfile: Profile = {
      ...targetProfile,
      waterGlassesDate: todayKey,
      waterGlassesSlots: serializedSlots,
    };

    const nextProfiles = profilesRef.current.map((p) => (p.id === profileId ? updatedProfile : p));
    setProfiles(nextProfiles);
    saveStoredProfiles(nextProfiles);

    if (!alreadyChecked) {
      const slotMeta = WATER_GLASS_SLOTS.find((s) => s.id === slotId);
      const count = nextSlots.length;
      if (count >= MAX_DAILY_WATER_GLASSES) {
        sound.playApprovalFanfare();
        try {
          confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
        } catch {}
      } else {
        sound.playChoreSubmitted();
      }
      const cheerNotif: AppNotification = {
        id: `notif_water_${Date.now()}`,
        recipientProfileId: profileId,
        senderProfileName: 'Daily Water Coach',
        choreTitle:
          count >= MAX_DAILY_WATER_GLASSES
            ? `All ${MAX_DAILY_WATER_GLASSES} Glasses Complete!`
            : `Glass ${count} of ${MAX_DAILY_WATER_GLASSES} · ${slotMeta?.title || 'Water'}`,
        choreId: '',
        message:
          count >= MAX_DAILY_WATER_GLASSES
            ? `💧 Incredible job, ${targetProfile.name}! You finished all 8 glasses of water today — Daily Hydration Champion!`
            : `💧 ${slotMeta?.encouragement || 'Great job drinking a refreshing glass of water!'} (${count}/${MAX_DAILY_WATER_GLASSES})`,
        timestamp: new Date().toISOString(),
        read: false,
        type: 'points_awarded',
      };
      setToastNotification(cheerNotif);
    }

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && hid) {
      syncChildWaterLogToFirestore(profileId, todayKey, serializedSlots, hid).catch((err) =>
        console.warn('[Firestore Water Sync Error]', err)
      );
    }
  };

  // ADD FAMILY PROFILE (Parents only, strictly scoped to this family's household)
  const handleAddProfile = (
    newProfile: Omit<Profile, 'id' | 'balance' | 'points' | 'streakDays'>
  ) => {
    if (householdRole === 'child') return;
    const created: Profile = {
      ...newProfile,
      id: `profile_${Date.now()}`,
      points: 100, // Welcome bonus points
      balance: 0,
      streakDays: 1,
      isGuest: false,
    };
    setProfiles((prev) => [...prev, created]);

    sound.playApprovalFanfare();
    try {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    } catch {}

    const welcomeNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: created.id,
      senderProfileName: 'System',
      choreTitle: 'New Profile Created',
      choreId: '',
      message: `🚗 Welcome, ${created.name}! Your family profile has been added with 100 bonus Dragon Points!`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'points_awarded',
    };
    setNotifications((prev) => [welcomeNotif, ...prev]);
    setToastNotification(welcomeNotif);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      syncProfileToFirestore(created, hid).catch(() => {});
      syncNotificationToFirestore(firebaseUserRef.current, welcomeNotif, hid).catch(() => {});
    }
  };

  // UPDATE OWN PROFILE (Children can customize their own name/avatar/car; parents can edit profiles & PIN)
  const handleUpdateOwnProfile = (profileId: string, updates: Partial<Profile>) => {
    const isParentSession = householdRole === 'parent' && activeProfile.role === 'parent';
    if (!isParentSession && profileId !== activeProfile.id) return;
    const existing = profiles.find((p) => p.id === profileId);
    if (!existing) return;

    const sanitizedUpdates: Partial<Profile> = isParentSession
      ? updates
      : {
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.avatar !== undefined ? { avatar: updates.avatar } : {}),
          ...(updates.color !== undefined ? { color: updates.color } : {}),
          ...(updates.targetCarId !== undefined ? { targetCarId: updates.targetCarId } : {}),
        };

    const updatedProfile: Profile = {
      ...existing,
      ...sanitizedUpdates,
      role: isParentSession ? (sanitizedUpdates.role ?? existing.role) : existing.role,
      isGuest: false,
    };

    setProfiles((prev) => {
      const next = prev.map((p) => (p.id === profileId ? updatedProfile : p));
      saveStoredProfiles(next);
      return next;
    });
    sound.playApprovalFanfare();

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && hid) {
      syncProfileToFirestore(updatedProfile, hid).catch(() => {});
    }
  };

  // PARENT-ONLY: DIRECT DRAGON POINTS ADJUSTMENT (Correct accidental / bonus points)
  const handleAdjustChildPoints = (kidId: string, newPoints: number) => {
    if (householdRole !== 'parent' || activeProfile.role !== 'parent') return;
    const kid = profiles.find((p) => p.id === kidId && p.role === 'child');
    if (!kid) return;

    const safePoints = Math.max(0, Math.min(1000000, Math.round(newPoints)));
    const updatedKid: Profile = { ...kid, points: safePoints };

    setProfiles((prev) => {
      const next = prev.map((p) => (p.id === kidId ? updatedKid : p));
      saveStoredProfiles(next);
      return next;
    });

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && hid) {
      syncProfileToFirestore(updatedKid, hid).catch(() => {});
    }
  };

  // WEEKLY ALLOWANCE CASH OUT & MANAGEMENT
  const handleCashOutAllowance = (childProfileId: string, customAmount?: number) => {
    const child = profiles.find((p) => p.id === childProfileId);
    if (!child) return;

    const payoutAmount = customAmount !== undefined ? customAmount : (child.weeklyAllowance ?? (childProfileId === 'profile_cj' ? 20 : childProfileId === 'profile_kk' ? 10 : 0));
    const todayStr = getLocalDateKey();

    sound.playApprovalFanfare();
    try {
      confetti({ particleCount: 90, spread: 75, origin: { y: 0.6 } });
    } catch {}

    const updatedChild = {
      ...child,
      balance: (child.balance || 0) + payoutAmount,
      lastCashOutDate: todayStr,
    };

    setProfiles((prev) =>
      prev.map((p) => (p.id === childProfileId ? updatedChild : p))
    );

    const cashOutNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      recipientProfileId: childProfileId,
      senderProfileName: momProfile.name,
      choreTitle: 'Weekly Allowance Cash Out',
      choreId: '',
      message: `💸 Weekly allowance payout issued! $${payoutAmount.toFixed(2)} deposited to ${child.name}'s balance.`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'points_awarded',
    };
    setNotifications((prev) => [cashOutNotif, ...prev]);
    setToastNotification(cashOutNotif);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && firebaseUserRef.current && hid) {
      syncProfileToFirestore(updatedChild, hid).catch(() => {});
      syncNotificationToFirestore(firebaseUserRef.current, cashOutNotif, hid).catch(() => {});
    }
  };

  const handleUpdateKidAllowance = (childProfileId: string, weeklyAllowance: number, allowanceEnabled: boolean) => {
    const child = profiles.find((p) => p.id === childProfileId);
    setProfiles((prev) =>
      prev.map((p) => {
        if (p.id === childProfileId) {
          return {
            ...p,
            weeklyAllowance,
            allowanceEnabled,
          };
        }
        return p;
      })
    );
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && child && hid) {
      syncProfileToFirestore({ ...child, weeklyAllowance, allowanceEnabled }, hid).catch(() => {});
    }
  };

  const handleDeleteProfile = (profileId: string) => {
    if (householdRole === 'child') return;
    const target = profiles.find((p) => p.id === profileId);
    if (!target) return;
    const parentCount = profiles.filter((p) => p.role === 'parent').length;
    if (target.role === 'parent' && parentCount <= 1) return;

    const remaining = profiles.filter((p) => p.id !== profileId);
    setProfiles(remaining);
    if (activeProfileId === profileId && remaining.length > 0) {
      setActiveProfileId(remaining[0].id);
    }
    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && hid) {
      deleteProfileFromFirestore(profileId, hid).catch(() => {});
    }
  };

  const handleReviewChoreFromNotification = React.useCallback((choreId: string) => {
    const currentChores = choresRef.current;
    const currentNotifs = notificationsRef.current;
    const currentProfiles = profilesRef.current;

    let chore = currentChores.find((c) => c.id === choreId);
    const notif = currentNotifs.find((n) => n.choreId === choreId && n.type === 'chore_submitted');
    const resolvedSubmitter = notif
      ? currentProfiles.find((p) => p.name === notif.senderProfileName)
      : undefined;
    const submitterId = resolvedSubmitter?.id || chore?.assignedToProfileId || '';

    if (!chore && notif) {
      chore = {
        id: choreId,
        title: notif.choreTitle || 'Chore Verification Proof',
        description: notif.message,
        category: 'morning_routine',
        points: 50,
        rewardAmount: 2.5,
        status: 'pending_approval',
        requiresPhoto: true,
        frequency: 'daily',
        assignedToProfileId: submitterId,
        currentSubmission: {
          photoUrl: notif.photoUrl || '',
          submittedAt: notif.timestamp,
          submittedByProfileId: submitterId,
          status: 'pending',
          notes: notif.message,
        },
        history: [],
      };
      setChores((prev) => [chore!, ...prev]);
    } else if (chore && notif && (!chore.currentSubmission?.photoUrl || chore.status !== 'pending_approval')) {
      chore = {
        ...chore,
        status: 'pending_approval',
        currentSubmission: {
          photoUrl: notif.photoUrl || chore.currentSubmission?.photoUrl || '',
          submittedAt: notif.timestamp,
          submittedByProfileId: chore.currentSubmission?.submittedByProfileId || submitterId,
          status: 'pending',
          notes: notif.message || chore.currentSubmission?.notes,
        },
      };
      setChores((prev) => prev.map((c) => (c.id === choreId ? chore! : c)));
    }

    if (chore) {
      setSelectedReviewChore(chore);
      navigateToTab('proofs');
    }
  }, [navigateToTab]);

  // RECURRING DAILY & WEEKLY CHORE RESET ENGINE (#1)
  const handleResetDailyChores = React.useCallback((forceDailyReset = true) => {
    const result = evaluateRecurringChoreRollover(choresRef.current, forceDailyReset);
    if (!result.didReset) {
      if (forceDailyReset) {
        const infoNotif: AppNotification = {
          id: `notif_rollover_${Date.now()}`,
          recipientProfileId: activeProfileRef.current.id,
          senderProfileName: 'Daily Checklist Engine',
          choreTitle: 'Checklist Already Fresh',
          choreId: '',
          message: '☀️ All daily chores are already reset and ready for today!',
          timestamp: new Date().toISOString(),
          read: false,
          type: 'points_awarded',
        };
        setToastNotification(infoNotif);
      }
      return;
    }

    setChores(result.updatedChores);
    saveStoredChores(result.updatedChores);

    const hid = activeHouseholdIdRef.current;
    if (householdAuthorizedRef.current && householdRoleRef.current === 'parent' && hid) {
      syncBatchChoresResetToFirestore(result.resetChores, hid).catch((err) =>
        console.warn('[Firestore Batch Rollover Error]', err)
      );
    }

    const resetNotif: AppNotification = {
      id: `notif_rollover_${Date.now()}`,
      recipientProfileId: activeProfileRef.current.id,
      senderProfileName: 'Daily Checklist Engine',
      choreTitle: 'New Day Chores Refreshed',
      choreId: '',
      message: `☀️ Reset ${result.resetChores.length} recurring chore${
        result.resetChores.length === 1 ? '' : 's'
      } back to To Do while keeping all photo proof history safe!`,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'points_awarded',
    };
    setToastNotification(resetNotif);
    if (forceDailyReset) {
      sound.playApprovalFanfare();
    }
  }, []);

  // Run automatic rollover on mount, tab visibility regain, and every 60s around midnight (#1)
  useEffect(() => {
    handleResetDailyChores(false);
    const checkRollover = () => handleResetDailyChores(false);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        handleResetDailyChores(false);
      }
    };
    window.addEventListener('focus', checkRollover);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = setInterval(checkRollover, 60000);
    return () => {
      window.removeEventListener('focus', checkRollover);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(timer);
    };
  }, [handleResetDailyChores]);

  // SERVICE WORKER NOTIFICATION CLICK & URL ?choreId= DEEP-LINK LISTENER (#5)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const deepChoreId = params.get('choreId');
      if (deepChoreId) {
        handleReviewChoreFromNotification(deepChoreId);
      }
    }

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      const msg = event.data;
      if (msg && msg.type === 'NOTIFICATION_CLICK') {
        if (msg.tab && VALID_NAV_TABS.includes(msg.tab)) {
          navigateToTab(msg.tab);
        }
        if (msg.choreId) {
          handleReviewChoreFromNotification(msg.choreId);
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleSwMessage);
  }, [handleReviewChoreFromNotification, navigateToTab]);

  const handleTriggerInstall = async () => {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          sound.playApprovalFanfare();
          setDeferredInstallPrompt(null);
          return;
        }
      } catch {}
    }
    setIsInstallModalOpen(true);
  };

  const handleCompleteFamilySetup = async (payload: FamilySetupPayload) => {
    const hid = activeHouseholdIdRef.current;
    if (!hid) return;
    const canCloudSync = householdAuthorizedRef.current && hid !== LOCAL_GUEST_NAMESPACE;

    const existingParent =
      profilesRef.current.find((p) => p.role === 'parent') || activeProfile;

    const updatedParent: Profile = {
      ...existingParent,
      name: payload.parentName,
      avatar: payload.parentAvatar,
      pin: payload.parentPin || existingParent.pin,
      isGuest: false,
    };

    const baseTs = Date.now();
    const createdChildren: Profile[] = payload.children.map((child, idx) => ({
      id: `profile_child_${baseTs}_${idx}`,
      name: child.name,
      role: 'child',
      avatar: child.avatar,
      color: child.color,
      points: 0,
      balance: 0,
      streakDays: 0,
      isGuest: false,
      age: child.age,
      targetCarId: child.targetCarId,
      weeklyAllowance: child.weeklyAllowance,
      allowanceEnabled: child.weeklyAllowance > 0,
    }));

    const nextProfiles = [updatedParent, ...createdChildren];

    setHouseholdName(payload.householdName);
    householdNameRef.current = payload.householdName;
    if (hid === LOCAL_GUEST_NAMESPACE) {
      try {
        localStorage.setItem(LOCAL_GUEST_NAME_KEY, payload.householdName);
      } catch {}
    }
    setProfiles(nextProfiles);
    saveStoredProfiles(nextProfiles, hid);
    setActiveProfileId(updatedParent.id);
    saveActiveProfileId(updatedParent.id, hid);
    if (createdChildren[0]) {
      setInspectedChildId(createdChildren[0].id);
    }

    const syncTasks: Promise<unknown>[] = [];
    if (canCloudSync) {
      syncTasks.push(
        syncHouseholdNameToFirestore(payload.householdName, hid),
        syncProfileToFirestore(updatedParent, hid),
        ...createdChildren.map((c) => syncProfileToFirestore(c, hid))
      );
    }

    if (payload.includeStarterChores && createdChildren.length > 0) {
      const starterChores = buildGenericStarterChoresForChildren(createdChildren);
      const nextChores = [...choresRef.current, ...starterChores];
      setChores(nextChores);
      saveStoredChores(nextChores, hid);
      if (canCloudSync) {
        starterChores.forEach((ch) => {
          syncTasks.push(syncChoreToFirestore(ch, hid));
        });
      }
    }

    if (syncTasks.length > 0) {
      await Promise.all(syncTasks);
    }
    setOnboardingDismissed(true);
    sound.playApprovalFanfare();
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {}
  };

  const handleCompleteChildSetup = async (payload: ChildSetupPayload) => {
    const hid = activeHouseholdIdRef.current;
    if (!hid) return;
    const canCloudSync = householdAuthorizedRef.current && hid !== LOCAL_GUEST_NAMESPACE;

    const existingChild =
      profilesRef.current.find((p) => p.role === 'child') || activeProfile;

    const updatedChild: Profile = {
      ...existingChild,
      name: payload.name,
      avatar: payload.avatar,
      color: payload.color,
      targetCarId: payload.targetCarId,
      role: 'child',
      isGuest: false,
    };

    const nextProfiles = profilesRef.current.map((p) =>
      p.id === updatedChild.id ? updatedChild : p
    );
    const finalProfiles = nextProfiles.some((p) => p.id === updatedChild.id)
      ? nextProfiles
      : [updatedChild];

    const childGarageName = `${payload.name}'s Child Garage`;
    setHouseholdName(childGarageName);
    householdNameRef.current = childGarageName;
    if (hid === LOCAL_GUEST_NAMESPACE) {
      try {
        localStorage.setItem(LOCAL_GUEST_NAME_KEY, childGarageName);
      } catch {}
    }

    setProfiles(finalProfiles);
    saveStoredProfiles(finalProfiles, hid);
    setActiveProfileId(updatedChild.id);
    saveActiveProfileId(updatedChild.id, hid);

    const tasks: Promise<unknown>[] = [];
    if (canCloudSync) {
      tasks.push(syncProfileToFirestore(updatedChild, hid));
    }

    // Give solo child starter daily chores if they don't have any yet
    if (choresRef.current.length === 0) {
      const starterChores = buildGenericStarterChoresForChildren([updatedChild]);
      setChores(starterChores);
      saveStoredChores(starterChores, hid);
      if (canCloudSync) {
        starterChores.forEach((ch) => tasks.push(syncChoreToFirestore(ch, hid)));
      }
    }

    if (canCloudSync && firebaseUser) {
      tasks.push(
        recordAppVisitor(firebaseUser, {
          accountType: 'child',
          householdId: hid,
          householdName: childGarageName,
          displayNameOverride: payload.name,
        })
      );
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
    setNeedsChildOnboarding(false);
    sound.playApprovalFanfare();
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {}
  };

  // Allow private on-device Guest Mode (Adult or Child) OR Google Cloud Sign-In; never leak another family's profiles
  const isInLocalGuestMode = Boolean(localGuestMode && !firebaseUser && profiles.length > 0);
  if (
    !firebaseAuthReady ||
    householdResolving ||
    (!isInLocalGuestMode && (!firebaseUser || !householdAuthorized)) ||
    profiles.length === 0
  ) {
    return (
      <AuthGate
        isLoading={!firebaseAuthReady || householdResolving}
        isSigningIn={isSigningIn}
        activeIntent={signInIntent}
        errorMessage={cloudAuthError}
        signedInEmail={firebaseUser?.email}
        onStartGuestMode={handleStartGuestMode}
        onJoinFamilyByCode={handleJoinFamilyByCode}
        onGoogleSignIn={handleGoogleSignIn}
        onCancelSignIn={() => {
          setIsSigningIn(false);
          setSignInIntent(null);
          signInIntentRef.current = null;
          setCloudAuthError(null);
        }}
        onSignOut={handleGoogleSignOut}
      />
    );
  }

  // Brand-new non-Ayila adult families (Google or Guest Mode) create their own Parent & Child Driver profiles on first visit
  const nonGuestChildren = profiles.filter((p) => p.role === 'child' && !p.isGuest);
  const currentParentProfile = profiles.find((p) => p.role === 'parent') || activeProfile;
  const shouldShowFamilyOnboarding =
    activeHouseholdId !== DEFAULT_HOUSEHOLD_ID &&
    householdRole === 'parent' &&
    !onboardingDismissed &&
    nonGuestChildren.length === 0;

  if (shouldShowFamilyOnboarding) {
    return (
      <FamilyOnboardingWizard
        initialHouseholdName={householdName}
        parentProfile={currentParentProfile}
        userEmail={firebaseUser?.email}
        isLocalGuest={isInLocalGuestMode}
        onCompleteSetup={handleCompleteFamilySetup}
        onSkip={() => setOnboardingDismissed(true)}
        onSignOut={handleGoogleSignOut}
      />
    );
  }

  // Brand-new solo child profiles (Google or Guest Mode) customize their Child Driver name, avatar & dream 3D car
  const shouldShowChildOnboarding =
    activeHouseholdId !== DEFAULT_HOUSEHOLD_ID &&
    householdRole === 'child' &&
    needsChildOnboarding;

  if (shouldShowChildOnboarding) {
    return (
      <ChildOnboardingWizard
        childProfile={activeProfile}
        userEmail={firebaseUser?.email}
        isLocalGuest={isInLocalGuestMode}
        onCompleteChildSetup={handleCompleteChildSetup}
        onSkip={() => setNeedsChildOnboarding(false)}
        onSignOut={handleGoogleSignOut}
      />
    );
  }

  const isAppOwner = isBootstrapAdminEmail(firebaseUser?.email);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#081325] text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      {/* 3-Zone Top Navigation Bar */}
      <Navbar
        activeProfile={activeProfile}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setIsOwnerMonitorMode(false);
          navigateToTab(tab);
        }}
        unreadCount={unreadNotifCount}
        onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenInstallModal={handleTriggerInstall}
        onQuickToggleRole={handleQuickToggleRole}
        pendingProofCount={pendingProofCount}
        clockTime={clockTime}
        onRefresh={handleRefresh}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        isCloudSignedIn={householdAuthorized}
        familyLinkCode={familyLinkCode}
        householdRole={householdRole}
        householdName={householdName}
        userEmail={firebaseUser?.email}
        onSignOut={handleGoogleSignOut}
        isAppOwner={isAppOwner}
        isOwnerMonitorMode={isOwnerMonitorMode}
        onToggleOwnerMonitorMode={handleToggleOwnerMonitorMode}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* OWNER TRAFFIC & PROFILE MONITOR (1-click switch back and forth from owner's profile) */}
        {isAppOwner && isOwnerMonitorMode ? (
          <OwnerMonitorDashboard
            ownerName={momProfile.name}
            ownerEmail={firebaseUser?.email}
            googleVisitors={appVisitors}
            trafficOverview={trafficOverview}
            isLoadingTraffic={isLoadingTraffic}
            trafficError={trafficError}
            myFamilyProfiles={profiles}
            myFamilyChores={chores}
            onRefreshTraffic={handleRefreshOwnerTraffic}
            onSwitchBackToFamily={() => setIsOwnerMonitorMode(false)}
            onInviteVisitorAsChild={handleAddFamilyInvite}
            onInspectMyChild={(kidId) => {
              setIsOwnerMonitorMode(false);
              setInspectedDashboardChildId(kidId);
              navigateToTab('chores');
            }}
          />
        ) : (
        <>
        {/* TAB 1: CHORES CHECKLIST & DASHBOARD */}
        {activeTab === 'chores' && (
          activeProfile.role === 'parent' ? (
            <div className="space-y-6">
              <ParentDashboard
                momProfile={activeProfile}
                profiles={profiles}
                chores={chores}
                notifications={notifications}
                rewardCards={rewardCards}
                inspectedChildId={inspectedDashboardChildId}
                onSelectInspectChild={(kidId) => setInspectedDashboardChildId(kidId)}
                onViewChildStable={(kidId) => {
                  setInspectedChildId(kidId);
                  navigateToTab('workshop');
                }}
                onOpenProofModal={(chore) => setSelectedProofChore(chore)}
                onOpenReviewModal={(chore) => setSelectedReviewChore(chore)}
                onQuickApproveChore={(choreId, feedback) => handleApproveChore(choreId, feedback)}
                onQuickRejectChore={(choreId, reason) => handleRejectChore(choreId, reason)}
                onResetDailyChores={() => handleResetDailyChores(true)}
                onOpenAddChoreModal={() => {
                  setAddChoreInitialMode('group');
                  setAddChoreInitialCategory('morning_routine');
                  setIsAddChoreOpen(true);
                }}
                onOpenAssignGroupModal={(cat) => {
                  setAddChoreInitialMode('group');
                  setAddChoreInitialCategory(cat);
                  setIsAddChoreOpen(true);
                }}
                onOpenCreateRewardModal={() => setIsCreateRewardOpen(true)}
                onMarkSimpleDone={handleMarkSimpleDone}
                onToggleDone={handleToggleChoreDone}
                onToggleWaterGlass={handleToggleWaterGlass}
                onDeleteChore={(id) => {
                  pendingDeletedChoreIdsRef.current.push(id);
                  const remaining = chores.filter((c) => c.id !== id);
                  setChores(remaining);
                  saveStoredChores(remaining);
                  const hid = activeHouseholdIdRef.current;
                  if (householdAuthorizedRef.current && hid) {
                    deleteChoreFromFirestore(id, hid).catch(() => {});
                  }
                }}
                onSwitchToKidProfile={(kidId) => setActiveProfileId(kidId)}
                onSwitchToGallery={() => navigateToTab('proofs')}
                onCashOutAllowance={handleCashOutAllowance}
                onUpdateKidAllowance={handleUpdateKidAllowance}
                onAdjustChildPoints={handleAdjustChildPoints}
                onOpenProfileModal={() => setIsProfileModalOpen(true)}
              />

              {isAppOwner && (
                <AppVisitorsPanel
                  visitors={appVisitors}
                  ownerEmail={firebaseUser?.email}
                  childProfiles={profiles.filter((pr) => pr.role === 'child' && !pr.isGuest)}
                  onInviteVisitorAsChild={handleAddFamilyInvite}
                />
              )}
            </div>
          ) : (
            <KidDashboard
              kidProfile={activeProfile}
              chores={chores}
              rewardCards={rewardCards}
              clockTime={clockTime}
              onSwitchToCalendar={() => navigateToTab('calendar')}
              onOpenProofModal={(chore) => {
                setIsPolishProofMode(false);
                setSelectedProofChore(chore);
              }}
              onOpenPolishUpload={handleOpenPolishUpload}
              onOpenReviewModal={(chore) => setSelectedReviewChore(chore)}
              onMarkSimpleDone={handleMarkSimpleDone}
              onChildQuickSubmit={handleChildQuickSubmit}
              onToggleWaterGlass={handleToggleWaterGlass}
              onToggleDone={handleToggleChoreDone}
              onSwitchToRewards={() => navigateToTab('rewards')}
              onSwitchToGallery={() => navigateToTab('proofs')}
              onSwitchToWorkshop={() => navigateToTab('workshop')}
              onSetHeroCar={(carImageUrl) => setActiveDashboardCar(carImageUrl)}
              onOpenProfileModal={() => setIsProfileModalOpen(true)}
              heroCarImage={activeDashboardCar}
            />
          )
        )}

        {/* TAB 2: INTERACTIVE CHORE CALENDAR & SMITHS CLOCK */}
        {activeTab === 'calendar' && (
          <ChoreCalendarView
            chores={chores}
            profiles={profiles}
            activeProfile={activeProfile}
            rewardCards={rewardCards}
            clockTime={clockTime}
            onChangeClockTime={handleChangeClockTime}
            onMarkChoreDone={handleMarkSimpleDone}
            onOpenProofModal={(chore) => {
              setIsPolishProofMode(false);
              setSelectedProofChore(chore);
            }}
            onOpenPolishUpload={handleOpenPolishUpload}
            onSelectRewardCard={(card: CompletionRewardCard) => setSelectedRewardCard(card)}
          />
        )}

        {/* TAB 3: CLASSIC MOTORCAR CONCOURS GALLERY & HERITAGE */}
        {activeTab === 'classic_cars' && (
          <ClassicMotorcarGallery
            onSelectHeroCar={(carImageUrl: string) => {
              setActiveDashboardCar(carImageUrl);
              navigateToTab('chores');
              sound.playApprovalFanfare();
            }}
            activeHeroCarImage={activeDashboardCar}
            driverPoints={activeProfile.points}
            activeProfile={activeProfile}
            profiles={profiles}
            inspectedChildId={inspectedChildId}
            onSelectInspectedChild={(kidId) => setInspectedChildId(kidId)}
            onSwitchToWorkshop={() => {
              navigateToTab('workshop');
              sound.playApprovalFanfare();
            }}
          />
        )}

        {/* TAB 4: CLASSIC CAR WORKSHOP & BUILDER GAME (Spend Dragon Points) */}
        {activeTab === 'workshop' && (
          <ClassicCarWorkshop
            activeProfile={activeProfile}
            profiles={profiles}
            isParentAccount={householdRole === 'parent' && activeProfile.role === 'parent'}
            inspectedChildId={inspectedChildId}
            onSelectChildId={(kidId) => setInspectedChildId(kidId)}
            onDeductPoints={handleDeductPoints}
            onSwitchToChores={() => navigateToTab('chores')}
            onAwardBonusPoints={
              householdRole === 'parent' && activeProfile.role === 'parent'
                ? (kidId, amount, reason) => {
                    setPendingBonusAward({ kidId, amount, reason });
                    setIsPinModalOpen(true);
                  }
                : undefined
            }
          />
        )}

        {/* TAB 5: PHOTO PROOF ARCHIVE / VERIFICATION GALLERY */}
        {activeTab === 'proofs' && (
          <PhotoProofGallery
            chores={chores}
            profiles={profiles}
            activeProfile={activeProfile}
            notifications={notifications}
            onOpenReviewModal={(chore) => setSelectedReviewChore(chore)}
            onOpenProofModal={(chore) => setSelectedProofChore(chore)}
          />
        )}

        {/* TAB 5: POINTS & REWARDS STORE */}
        {activeTab === 'rewards' && (
          <RewardsStore
            activeProfile={activeProfile}
            rewards={rewards}
            onRedeemReward={handleRedeemReward}
            onOpenCreateRewardModal={() => setIsCreateRewardOpen(true)}
            onSwitchToWorkshop={() => navigateToTab('workshop')}
          />
        )}

        {/* TAB 6: FAMILY PROFILES VIEW (Parents see their house roster; children see ONLY their own profile) */}
        {activeTab === 'profiles' && (() => {
          const visibleProfiles = householdRole === 'child' ? [activeProfile] : profiles;
          const childProfiles = visibleProfiles.filter((pr) => pr.role === 'child');
          const totalChildPoints = childProfiles.reduce((acc, c) => acc + (c.points || 0), 0);
          const totalChildBank = childProfiles.reduce((acc, c) => acc + (c.balance || 0), 0);
          const totalWeeklyRate = childProfiles.reduce(
            (acc, c) => acc + (c.allowanceEnabled !== false ? (c.weeklyAllowance ?? (c.id === 'profile_cj' ? 20 : c.id === 'profile_kk' ? 10 : 0)) : 0),
            0
          );

          return (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-amber-500/20">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl" title="Classic Motorcar">🚗</span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-serif">
                      {householdRole === 'child' ? `${activeProfile.name}'s Driver Profile` : `${householdName || 'Family'} Profiles & Garage Roster`}
                    </h1>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-400 mt-0.5 flex items-center gap-2">
                    <span>{householdRole === 'child' ? 'Your Private Driver Card & Car Progress' : 'Private Household Roster — Visible Only to Your Family'}</span>
                    <span className="text-amber-500">·</span>
                    <span className="text-amber-300 font-semibold font-mono">Stable Progress, Payouts & Dragon Points</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold rounded-md shadow-md transition-colors self-start sm:self-auto cursor-pointer"
                >
                  {householdRole === 'child' ? 'Customize My Profile' : '+ Add / Manage Profiles'}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleProfiles.map((p) => {
                  const isActive = p.id === activeProfile.id;
                  const isParentCard = p.role === 'parent';

                  let kidCarId = p.targetCarId || 'mercedes_300sl_1957';
                  let kidMountedParts = 0;
                  try {
                    const savedCar = localStorage.getItem(`choresnap_workshop_target_${p.id}`);
                    if (savedCar) kidCarId = savedCar;
                    const rawEquipped =
                      localStorage.getItem(`choresnap_workshop_equipped_${p.id}_${kidCarId}`) ||
                      localStorage.getItem(`choresnap_workshop_equipped_${p.id}`);
                    if (rawEquipped) {
                      kidMountedParts = Object.values(JSON.parse(rawEquipped) as Record<string, string | null>).filter(Boolean).length;
                    }
                  } catch {}
                  const kidCar = CLASSIC_CARS_COLLECTION.find((c) => c.id === kidCarId) || CLASSIC_CARS_COLLECTION[0];
                  const kidBuildPct = Math.round((kidMountedParts / 8) * 100);
                  const weeklyRate = p.weeklyAllowance ?? (p.id === 'profile_cj' ? 20 : p.id === 'profile_kk' ? 10 : 0);

                  const pChores = chores.filter(
                    (c) => c.assignedToProfileId === p.id || c.assignedToProfileId === 'all'
                  );
                  const pDoneCount = pChores.filter((c) => c.status === 'completed').length;
                  const pTodoCount = pChores.filter((c) => c.status !== 'completed').length;

                  return (
                    <div
                      key={p.id}
                      className={`bg-[#0C1E36] rounded-xl p-5 border flex flex-col justify-between transition-all ${
                        isActive ? 'border-amber-400 ring-2 ring-amber-400/30 shadow-xl' : 'border-amber-500/30 shadow-md'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-lg bg-[#081525] border border-amber-400/30 flex items-center justify-center text-3xl shrink-0">
                            {p.avatar}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-bold text-white font-serif">{p.name}</h3>
                              {p.role === 'parent' ? (
                                <span className="text-[10px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded font-mono">
                                  Parent Driver
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold bg-[#091F38] text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded font-mono">
                                  Child Driver
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 mt-1 truncate">
                              {isParentCard
                                ? `${p.notificationEmail || ''}${p.notificationPhone ? ` · ${p.notificationPhone}` : ''}`
                                : `${p.points} Dragon pts · ${p.streakDays}-day streak`}
                            </p>
                          </div>
                        </div>

                        {/* Parent Summary of Children OR Child Info (Stable, Payout, Points, Chores) */}
                        {isParentCard ? (
                          <div className="p-3.5 rounded-lg bg-[#081525] border border-amber-500/20 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-amber-300 font-bold uppercase">Managed Children Overview</span>
                              <span className="text-slate-400">{childProfiles.length} Drivers</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="p-2 rounded bg-[#0C1E36] border border-amber-500/20">
                                <span className="text-xs font-black font-mono text-amber-300 block">{totalChildPoints}</span>
                                <span className="text-[9px] text-slate-400 font-mono">Total Pts</span>
                              </div>
                              <div className="p-2 rounded bg-[#0C1E36] border border-amber-500/20">
                                <span className="text-xs font-black font-mono text-emerald-400 block">${totalChildBank.toFixed(2)}</span>
                                <span className="text-[9px] text-slate-400 font-mono">Total Bank</span>
                              </div>
                              <div className="p-2 rounded bg-[#0C1E36] border border-amber-500/20">
                                <span className="text-xs font-black font-mono text-cyan-300 block">${totalWeeklyRate.toFixed(0)}/wk</span>
                                <span className="text-[9px] text-slate-400 font-mono">Weekly Pay</span>
                              </div>
                            </div>
                            <div className="space-y-1.5 pt-1">
                              {childProfiles.map((kid) => {
                                let kCarId = kid.targetCarId || 'mercedes_300sl_1957';
                                try {
                                  const s = localStorage.getItem(`choresnap_workshop_target_${kid.id}`);
                                  if (s) kCarId = s;
                                } catch {}
                                const kCar = CLASSIC_CARS_COLLECTION.find((c) => c.id === kCarId) || CLASSIC_CARS_COLLECTION[0];
                                return (
                                  <div
                                    key={kid.id}
                                    className="flex items-center justify-between text-[11px] bg-[#0C1E36]/70 px-2.5 py-1.5 rounded border border-amber-500/15"
                                  >
                                    <span className="font-semibold text-white truncate">
                                      {kid.avatar} {kid.name} · <span className="text-slate-400 font-normal">{kCar.name.split(' ').slice(0, 2).join(' ')}</span>
                                    </span>
                                    <span className="font-mono text-amber-300 shrink-0">
                                      {kid.points} DP · ${(kid.balance || 0).toFixed(2)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-lg bg-[#081525] border border-amber-500/20 space-y-2.5">
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="p-1.5 rounded bg-[#0C1E36] border border-amber-500/20">
                                <span className="text-xs font-black font-mono text-amber-300 block">{p.points}</span>
                                <span className="text-[9px] text-slate-400 font-mono">Dragon Pts</span>
                              </div>
                              <div className="p-1.5 rounded bg-[#0C1E36] border border-amber-500/20">
                                <span className="text-xs font-black font-mono text-emerald-400 block">${(p.balance || 0).toFixed(2)}</span>
                                <span className="text-[9px] text-slate-400 font-mono">Bank</span>
                              </div>
                              <div className="p-1.5 rounded bg-[#0C1E36] border border-amber-500/20">
                                <span className="text-xs font-black font-mono text-cyan-300 block">${weeklyRate}/wk</span>
                                <span className="text-[9px] text-slate-400 font-mono">Payout</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-slate-400 truncate max-w-[180px]" title={kidCar.name}>
                                🚗 {kidCar.name}
                              </span>
                              <span className="text-amber-300 font-bold shrink-0">
                                {kidMountedParts}/8 ({kidBuildPct}%)
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 pt-1 border-t border-amber-500/15">
                              <span className="text-emerald-400">✓ {pDoneCount} Chores Done</span>
                              <span className="text-amber-300">⏳ {pTodoCount} To Do</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
                        {isParentCard ? (
                          <>
                            <span className="text-xs font-bold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-3 py-1.5 rounded font-mono">
                              {isActive ? 'Current Active Profile' : 'Parent Access'}
                            </span>
                            {isActive ? (
                              <button
                                type="button"
                                onClick={() => navigateToTab('chores')}
                                className="px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded transition-colors cursor-pointer"
                              >
                                Driveway & Cash Out →
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleRequestProfileSwitch(p.id)}
                                className="px-3 py-1.5 text-xs font-bold text-slate-200 hover:text-white bg-[#0A1728] hover:bg-[#0E2442] border border-amber-500/30 rounded transition-colors cursor-pointer"
                              >
                                Switch to {p.name}
                              </button>
                            )}
                          </>
                        ) : activeProfile.role === 'parent' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedChildId(p.id);
                                navigateToTab('workshop');
                              }}
                              className="flex-1 px-3 py-1.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded transition-colors cursor-pointer"
                            >
                              View {p.name}&apos;s Stable
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedDashboardChildId(p.id);
                                navigateToTab('chores');
                              }}
                              className="px-3 py-1.5 text-xs font-bold text-amber-200 hover:text-white bg-[#0A1728] hover:bg-[#0E2442] border border-amber-500/30 rounded transition-colors cursor-pointer"
                            >
                              Chores & Payout
                            </button>
                          </>
                        ) : isActive ? (
                          <span className="text-xs font-bold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-3 py-1.5 rounded font-mono">
                            Current Active Profile
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRequestProfileSwitch(p.id)}
                            className="px-4 py-2 text-xs font-bold text-slate-200 hover:text-white bg-[#0A1728] hover:bg-[#0E2442] border border-amber-500/30 rounded transition-colors cursor-pointer"
                          >
                            Switch to {p.name}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Owner-Only Live App Visitors & Sign-Ups Panel (Visible strictly to Ashley) */}
              {isBootstrapAdminEmail(firebaseUser?.email) && (
                <AppVisitorsPanel
                  visitors={appVisitors}
                  ownerEmail={firebaseUser?.email}
                  childProfiles={profiles.filter((pr) => pr.role === 'child' && !pr.isGuest)}
                  onInviteVisitorAsChild={handleAddFamilyInvite}
                />
              )}
            </div>
          );
        })()}

        {/* TAB 6: CONTACT US & ASHLEY RAGLAND OFFICIAL SUPPORT */}
        {activeTab === 'contact' && (
          <ContactUsView
            activeProfile={activeProfile}
            onOpenInstallModal={handleTriggerInstall}
            onTriggerSync={handleTriggerCloudSync}
            cloudSyncStatus={cloudSyncStatus}
          />
        )}
        </>
        )}
      </main>

      {/* Official App Footer with Bottom Dragon Logo & Ashley Ragland Branding */}
      <AppFooter onSelectTab={navigateToTab} />

      {/* Connectivity Status Indicator when device goes offline */}
      <OfflineIndicator />

      {/* Concours d'Elegance Certificate of Completion Reward Card Modal */}
      <RewardCardModal
        isOpen={!!selectedRewardCard}
        card={selectedRewardCard}
        onClose={() => setSelectedRewardCard(null)}
      />

      {/* Floating Notification Toast */}
      <NotificationToast
        notification={toastNotification}
        onDismiss={() => setToastNotification(null)}
        onReview={(choreId) => handleReviewChoreFromNotification(choreId)}
      />

      {/* Photo Proof Upload & Live Camera Modal */}
      <PhotoProofModal
        isOpen={!!selectedProofChore}
        chore={selectedProofChore}
        activeProfile={activeProfile}
        isPolishMode={isPolishProofMode}
        availableChores={isPolishProofMode ? getPolishCandidateChores() : undefined}
        onSelectChore={(c) => setSelectedProofChore(c)}
        onClose={() => {
          setSelectedProofChore(null);
          setIsPolishProofMode(false);
        }}
        onSubmitProof={handleSubmitProof}
        onCompleteNoPhoto={
          householdRole === 'parent' && activeProfile.role === 'parent'
            ? (choreId) => {
                handleMarkSimpleDone(choreId);
                setSelectedProofChore(null);
                setIsPolishProofMode(false);
              }
            : undefined
        }
      />

      {/* Mother Review & Approval Modal */}
      <ReviewModal
        isOpen={!!selectedReviewChore}
        chore={selectedReviewChore}
        childProfile={
          selectedReviewChore?.currentSubmission
            ? profiles.find((p) => p.id === selectedReviewChore.currentSubmission?.submittedByProfileId)
            : firstChildProfile
        }
        onClose={() => setSelectedReviewChore(null)}
        onApprove={handleApproveChore}
        onReject={handleRejectChore}
      />

      {/* Add Chore / Assign Chore Group Modal */}
      <AddChoreModal
        isOpen={isAddChoreOpen}
        onClose={() => setIsAddChoreOpen(false)}
        profiles={profiles}
        initialMode={addChoreInitialMode}
        initialCategory={addChoreInitialCategory}
        onAddChore={handleAddChore}
        onAddChoreGroup={handleAddChoreGroup}
      />

      {/* Create Custom Reward Modal */}
      <CreateRewardModal
        isOpen={isCreateRewardOpen}
        onClose={() => setIsCreateRewardOpen(false)}
        profiles={profiles}
        onCreateReward={handleCreateReward}
      />

      {/* Family Profiles Modal (Strictly scoped for child accounts) */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profiles={householdRole === 'child' ? [activeProfile] : profiles}
        activeProfileId={activeProfile.id}
        householdRole={householdRole}
        householdName={householdName}
        deviceLockedProfileId={deviceLockedProfileId}
        onToggleDeviceLock={handleToggleDeviceLock}
        onSelectProfile={handleRequestProfileSwitch}
        onAddProfile={handleAddProfile}
        onUpdateProfile={handleUpdateOwnProfile}
        onDeleteProfile={handleDeleteProfile}
        onSignOut={handleGoogleSignOut}
      />

      {/* Parent Security PIN Modal */}
      <ParentPinModal
        isOpen={isPinModalOpen}
        onClose={() => {
          setIsPinModalOpen(false);
          setPendingProfileSwitchId(null);
          setPendingDeviceLockProfileId(null);
          setPendingBonusAward(null);
        }}
        onSuccess={handlePinSuccess}
        expectedPin={momProfile.pin || '1234'}
        title={pendingBonusAward ? 'Confirm Bonus Points' : 'Parent Access'}
        subtitle={
          pendingBonusAward
            ? `Enter Mom's 4-digit PIN to award +${pendingBonusAward.amount} DP`
            : "Enter Mom's 4-digit PIN to access parent controls"
        }
      />

      {/* Notification Center Drawer (Scoped per role) */}
      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => setIsNotificationDrawerOpen(false)}
        notifications={visibleNotifications}
        isParent={householdRole === 'parent'}
        onMarkAllAsRead={() => {
          const readAll = notifications.map((n) =>
            householdRole === 'child' && n.recipientProfileId !== activeProfile.id
              ? n
              : { ...n, read: true }
          );
          setNotifications(readAll);
          saveStoredNotifications(readAll);
          const hid = activeHouseholdIdRef.current;
          if (householdAuthorizedRef.current && hid) {
            visibleNotifications.forEach((n) => {
              if (!n.read) syncNotificationReadToFirestore(n.id, hid).catch(() => {});
            });
          }
        }}
        onSelectNotificationChore={handleReviewChoreFromNotification}
        onClearAll={() => {
          const idsToRemove = new Set(visibleNotifications.map((n) => n.id));
          const remaining = notifications.filter((n) => !idsToRemove.has(n.id));
          setNotifications(remaining);
          saveStoredNotifications(remaining);
          const hid = activeHouseholdIdRef.current;
          if (householdAuthorizedRef.current && hid) {
            idsToRemove.forEach((id) => {
              deleteNotificationFromFirestore(id, hid).catch(() => {});
            });
          }
        }}
        momEmail={householdRole === 'parent' ? momProfile.notificationEmail : undefined}
        momPhone={householdRole === 'parent' ? momProfile.notificationPhone : undefined}
        onUpdateMomContact={(email, phone) => {
          if (householdRole !== 'parent') return;
          const updatedProfiles = deduplicateAndSanitizeProfiles(
            profiles.map((p) =>
              p.role === 'parent'
                ? { ...p, notificationEmail: email, notificationPhone: phone }
                : p
            )
          );
          setProfiles(updatedProfiles);
          saveStoredProfiles(updatedProfiles);
          const hid = activeHouseholdIdRef.current;
          if (householdAuthorizedRef.current && firebaseUser && hid) {
            syncParentContactToFirestore(
              firebaseUser,
              { notificationEmail: email, notificationPhone: phone },
              hid
            ).catch(() => {});
          }
        }}
      />

      {/* Share App Modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />

      {/* Install PWA Modal */}
      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        deferredPrompt={deferredInstallPrompt}
      />

      {/* Household Sync & Family Invites Modal */}
      <HouseholdSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        chores={chores}
        profiles={profiles}
        rewards={rewards}
        rewardCards={rewardCards}
        onImportHouseholdData={handleImportHouseholdData}
        onTriggerCloudSync={handleTriggerCloudSync}
        firebaseUserEmail={firebaseUser?.email}
        householdName={householdName}
        householdRole={householdRole}
        householdAuthorized={householdAuthorized}
        cloudAuthError={cloudAuthError}
        isSigningIn={isSigningIn}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        invites={invites}
        onAddInvite={handleAddFamilyInvite}
        onRemoveInvite={handleRemoveFamilyInvite}
        onRefreshInvites={handleRefreshInvites}
        familyLinkCode={familyLinkCode}
        onCreateFamilyLinkCode={handleCreateFamilyLinkCode}
        onSyncFamilyCodeNow={handleSyncFamilyCodeNow}
      />
    </div>
  );
}
