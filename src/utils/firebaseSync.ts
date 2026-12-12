import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppNotification,
  Chore,
  ChoreCategory,
  ChorePhotoRecord,
  ChoreStatus,
  CompletionRewardCard,
  Profile,
  RewardItem,
} from '../types';
import { isStockMockPhoto } from './storage';
import {
  INITIAL_PROFILES,
  INITIAL_CHORES,
  INITIAL_REWARDS,
  INITIAL_REWARD_CARDS,
  createStarterFamilyData,
} from '../constants/initialData';

export const DEFAULT_HOUSEHOLD_ID = 'ayila-family-household';
export const BOOTSTRAP_ADMIN_EMAIL = 'ashley70239@gmail.com';
const MAX_PHOTO_CHARS = 345000;

export interface HouseholdInviteRecord {
  email: string;
  role: 'parent' | 'child';
  addedByUid: string;
  createdAt: string;
  linkedProfileId?: string;
}

export interface HouseholdEnsureResult {
  authorized: boolean;
  householdId?: string;
  householdName?: string;
  role?: 'parent' | 'child';
  linkedProfileId?: string;
  isNewHousehold?: boolean;
  needsChildSetup?: boolean;
  initialProfiles?: Profile[];
  reason?: 'unverified_email' | 'not_invited' | 'error';
  email?: string;
  message?: string;
}

export interface AppVisitorRecord {
  uid: string;
  displayName: string;
  email: string;
  accountType: 'adult' | 'child';
  householdId: string;
  householdName?: string;
  visitCount: number;
  firstVisitedAt: string;
  lastVisitedAt: string;
}

export interface HouseholdSubscriptionCallbacks {
  onHouseholdMeta?: (meta: { clockTime?: string; updatedAt?: string; householdName?: string }) => void;
  onProfiles?: (profiles: Profile[]) => void;
  onChoresAndProofs?: (chores: Chore[]) => void;
  onNotifications?: (notifications: AppNotification[]) => void;
  onRewards?: (rewards: RewardItem[]) => void;
  onRewardCards?: (cards: CompletionRewardCard[]) => void;
  onError?: (err: Error) => void;
}

function sanitizeId(raw: string, prefix = 'item'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
}

function clampStr(val: string | undefined, max: number): string {
  return String(val ?? '').slice(0, max);
}

function boundPhotoUrl(url?: string): string | undefined {
  if (!url || isStockMockPhoto(url)) return undefined;
  if (url.length > MAX_PHOTO_CHARS) {
    console.warn('[FirebaseSync] Photo exceeded Firestore field limit; trimming oversized payload.');
    return undefined;
  }
  return url;
}

function removeUndefinedFields<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function isBootstrapAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
}

// =========================================================================
// Strict Entity Serializers (Match firestore.rules & firebase-blueprint.json)
// =========================================================================

export function toFirestoreProfile(profile: Profile): Record<string, unknown> {
  const safeRole = profile.role === 'parent' ? 'parent' : 'child';
  const payload: Record<string, unknown> = {
    id: sanitizeId(profile.id, 'profile'),
    name: clampStr(profile.name || 'Driver', 80) || 'Driver',
    role: safeRole,
    avatar: clampStr(profile.avatar || '🚗', 32),
    color: clampStr(profile.color || 'blue', 32),
    points: Math.max(0, Math.min(1000000, Math.round(Number(profile.points) || 0))),
    balance: Math.max(0, Math.min(100000, Number(profile.balance) || 0)),
    streakDays: Math.max(0, Math.min(10000, Math.round(Number(profile.streakDays) || 0))),
    isGuest: Boolean(profile.isGuest),
    targetCarId: clampStr(profile.targetCarId || 'mercedes_300sl_1957', 80),
    weeklyAllowance: Math.max(0, Math.min(10000, Number(profile.weeklyAllowance) || 0)),
    allowanceEnabled: Boolean(profile.allowanceEnabled),
    notifyOnSubmission: profile.notifyOnSubmission !== undefined ? Boolean(profile.notifyOnSubmission) : safeRole === 'parent',
  };

  if (typeof profile.age === 'number' && !Number.isNaN(profile.age)) {
    payload.age = Math.max(0, Math.min(120, Math.round(profile.age)));
  }
  if (profile.lastCashOutDate) {
    payload.lastCashOutDate = clampStr(profile.lastCashOutDate, 64);
  }
  if (profile.pin) {
    payload.pin = clampStr(profile.pin, 16);
  }
  if (profile.waterGlassesDate) {
    payload.waterGlassesDate = clampStr(profile.waterGlassesDate, 16);
  }
  if (typeof profile.waterGlassesSlots === 'string') {
    payload.waterGlassesSlots = clampStr(profile.waterGlassesSlots, 200);
  }
  // Note: notificationEmail & notificationPhone are intentionally excluded from /profiles/
  // to maintain strict PII isolation (/users/{uid}/private/contact).
  return payload;
}

export function toFirestoreChore(
  chore: Chore,
  options?: { submittedByUid?: string; currentProofId?: string; isUpdate?: boolean }
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  const safePhoto = boundPhotoUrl(chore.currentSubmission?.photoUrl);
  const subStatus = chore.currentSubmission?.status || 'none';

  const base: Record<string, unknown> = {
    id: sanitizeId(chore.id, 'chore'),
    title: clampStr(chore.title || 'Household Chore', 160) || 'Household Chore',
    description: clampStr(chore.description || '', 500),
    category: clampStr(chore.category || 'morning_routine', 40),
    assignedToProfileId: clampStr(chore.assignedToProfileId || 'all', 128),
    points: Math.max(0, Math.min(10000, Math.round(Number(chore.points) || 0))),
    rewardAmount: Math.max(0, Math.min(1000, Number(chore.rewardAmount) || 0)),
    frequency: clampStr(chore.frequency || 'daily', 32),
    requiresPhoto: Boolean(chore.requiresPhoto),
    status: (['todo', 'pending_approval', 'completed', 'needs_redo'].includes(chore.status)
      ? chore.status
      : 'todo') as ChoreStatus,
    submissionStatus: subStatus,
    updatedAt: nowIso,
  };

  if (chore.dueTimeText) base.dueTimeText = clampStr(chore.dueTimeText, 64);
  if (chore.scheduledClockTime) base.scheduledClockTime = clampStr(chore.scheduledClockTime, 16);
  if (typeof chore.completedTimes === 'number') {
    base.completedTimes = Math.max(0, Math.min(100000, Math.round(chore.completedTimes)));
  }
  if (typeof chore.completedWithoutPhoto === 'boolean') {
    base.completedWithoutPhoto = chore.completedWithoutPhoto;
  }

  // Only include ageGroup/minAge on initial creation because update rules omit those immutable metadata fields
  if (!options?.isUpdate) {
    if (chore.ageGroup) base.ageGroup = clampStr(chore.ageGroup, 32);
    if (typeof chore.minAge === 'number') {
      base.minAge = Math.max(0, Math.min(100, Math.round(chore.minAge)));
    }
  }

  if (options?.submittedByUid) {
    base.submittedByUid = clampStr(options.submittedByUid, 128);
  }
  if (chore.currentSubmission?.submittedAt) {
    base.submittedAt = clampStr(chore.currentSubmission.submittedAt, 64);
  }
  if (chore.currentSubmission?.submittedByProfileId) {
    base.submittedByProfileId = clampStr(chore.currentSubmission.submittedByProfileId, 128);
  }
  if (chore.currentSubmission?.notes) {
    base.submissionNotes = clampStr(chore.currentSubmission.notes, 500);
  }
  if (options?.currentProofId) {
    base.currentProofId = clampStr(options.currentProofId, 128);
  }
  // Keep /chores/ doc lightweight whenever full image resides in /proofs/{currentProofId}
  if (safePhoto && !options?.currentProofId) {
    base.currentPhotoUrl = safePhoto;
  }
  if (chore.currentSubmission?.reviewNotes) {
    base.reviewNotes = clampStr(chore.currentSubmission.reviewNotes, 500);
  }
  if (chore.currentSubmission?.reviewedAt) {
    base.reviewedAt = clampStr(chore.currentSubmission.reviewedAt, 64);
  }

  return removeUndefinedFields(base);
}

export function fromFirestoreChore(
  raw: Record<string, unknown>,
  proofsForChore: ChorePhotoRecord[] = []
): Chore {
  const sortedProofs = [...proofsForChore]
    .filter((p) => p.photoUrl && !isStockMockPhoto(p.photoUrl))
    .sort((a, b) => (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0));

  const currentProofId = typeof raw.currentProofId === 'string' ? raw.currentProofId : undefined;
  const matchedProof = currentProofId
    ? sortedProofs.find((p) => p.id === currentProofId) || sortedProofs[0]
    : sortedProofs[0];
  const latestProof = matchedProof;
  const rawStatus = (raw.status as ChoreStatus) || 'todo';
  const rawPhoto = boundPhotoUrl(raw.currentPhotoUrl as string | undefined) || latestProof?.photoUrl;
  const subStatus = raw.submissionStatus as 'none' | 'pending' | 'approved' | 'rejected' | undefined;

  let currentSubmission: Chore['currentSubmission'] = undefined;
  if (rawStatus !== 'todo' && rawPhoto && (subStatus === 'pending' || subStatus === 'approved' || subStatus === 'rejected')) {
    currentSubmission = {
      photoUrl: rawPhoto,
      submittedAt: (raw.submittedAt as string) || latestProof?.submittedAt || new Date().toISOString(),
      submittedByProfileId:
        (raw.submittedByProfileId as string) || latestProof?.profileId || (raw.assignedToProfileId as string) || 'child',
      notes: (raw.submissionNotes as string) || latestProof?.notes,
      reviewedAt: (raw.reviewedAt as string) || latestProof?.reviewedAt,
      reviewNotes: (raw.reviewNotes as string) || latestProof?.reviewFeedback,
      status: subStatus,
      pointsAwarded: Number(raw.points) || latestProof?.pointsEarned || 0,
    };
  } else if (rawStatus !== 'todo' && latestProof && latestProof.status === 'pending' && rawStatus !== 'completed') {
    currentSubmission = {
      photoUrl: latestProof.photoUrl,
      submittedAt: latestProof.submittedAt,
      submittedByProfileId: latestProof.profileId,
      notes: latestProof.notes,
      status: 'pending',
    };
  }

  const effectiveStatus: ChoreStatus =
    rawStatus !== 'completed' && currentSubmission?.status === 'pending' ? 'pending_approval' : rawStatus;

  return {
    id: String(raw.id || ''),
    title: String(raw.title || 'Household Chore'),
    description: String(raw.description || ''),
    category: (raw.category as ChoreCategory) || 'morning_routine',
    assignedToProfileId: String(raw.assignedToProfileId || 'all'),
    points: Number(raw.points) || 0,
    rewardAmount: Number(raw.rewardAmount) || 0,
    frequency: (raw.frequency as Chore['frequency']) || 'daily',
    requiresPhoto: Boolean(raw.requiresPhoto),
    status: effectiveStatus,
    dueTimeText: raw.dueTimeText as string | undefined,
    scheduledClockTime: raw.scheduledClockTime as string | undefined,
    ageGroup: raw.ageGroup as Chore['ageGroup'] | undefined,
    minAge: typeof raw.minAge === 'number' ? raw.minAge : undefined,
    completedTimes: typeof raw.completedTimes === 'number' ? raw.completedTimes : undefined,
    completedWithoutPhoto:
      typeof raw.completedWithoutPhoto === 'boolean' ? raw.completedWithoutPhoto : undefined,
    currentSubmission,
    history: sortedProofs,
  };
}

export function toFirestoreProof(record: ChorePhotoRecord, submittedByUid: string): Record<string, unknown> {
  const safePhoto = boundPhotoUrl(record.photoUrl) || '';
  const base: Record<string, unknown> = {
    id: sanitizeId(record.id, 'photo'),
    choreId: clampStr(record.choreId, 128),
    choreTitle: clampStr(record.choreTitle || 'Chore Photo Proof', 160),
    category: clampStr(record.category || 'morning_routine', 40),
    profileId: clampStr(record.profileId || 'child', 128),
    profileName: clampStr(record.profileName || 'Child Driver', 80),
    photoUrl: safePhoto,
    submittedAt: clampStr(record.submittedAt || new Date().toISOString(), 64),
    submittedByUid: clampStr(submittedByUid, 128),
    status: record.status || 'pending',
    pointsEarned: Math.max(0, Math.min(10000, Math.round(Number(record.pointsEarned) || 0))),
  };

  if (record.notes) base.notes = clampStr(record.notes, 500);
  if (record.reviewedAt) base.reviewedAt = clampStr(record.reviewedAt, 64);
  if (record.reviewFeedback) base.reviewFeedback = clampStr(record.reviewFeedback, 500);

  return removeUndefinedFields(base);
}

export function toFirestoreNotification(
  notif: AppNotification,
  createdByUid: string,
  proofId?: string
): Record<string, unknown> {
  const safePhoto = boundPhotoUrl(notif.photoUrl);
  const base: Record<string, unknown> = {
    id: sanitizeId(notif.id, 'notif'),
    recipientProfileId: clampStr(notif.recipientProfileId || 'parent', 128),
    senderProfileName: clampStr(notif.senderProfileName || 'Family Driver', 80),
    choreTitle: clampStr(notif.choreTitle || '', 160),
    choreId: clampStr(notif.choreId || '', 128),
    message: clampStr(notif.message || 'Chore notification update', 500) || 'Chore notification update',
    timestamp: clampStr(notif.timestamp || new Date().toISOString(), 64),
    read: Boolean(notif.read),
    type: notif.type || 'points_awarded',
    createdByUid: clampStr(createdByUid, 128),
  };

  if (proofId) base.proofId = clampStr(proofId, 128);
  if (safePhoto) base.photoUrl = safePhoto;

  return removeUndefinedFields(base);
}

export function toFirestoreReward(reward: RewardItem): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: sanitizeId(reward.id, 'reward'),
    title: clampStr(reward.title || 'Family Reward', 160),
    description: clampStr(reward.description || '', 500),
    pointCost: Math.max(0, Math.min(100000, Math.round(Number(reward.pointCost) || 0))),
    assignedToProfileId: clampStr(reward.assignedToProfileId || 'all', 128),
    icon: clampStr(reward.icon || 'Gamepad2', 40),
    claimedCount: Math.max(0, Math.min(100000, Math.round(Number(reward.claimedCount) || 0))),
  };
  if (reward.lastClaimedAt) base.lastClaimedAt = clampStr(reward.lastClaimedAt, 64);
  if (reward.category) base.category = clampStr(reward.category, 64);
  return removeUndefinedFields(base);
}

export function toFirestoreRewardCard(card: CompletionRewardCard): Record<string, unknown> {
  const safePhoto = boundPhotoUrl(card.photoUrl);
  const base: Record<string, unknown> = {
    id: sanitizeId(card.id, 'card'),
    choreId: clampStr(card.choreId || '', 128),
    choreTitle: clampStr(card.choreTitle || 'Completed Chore', 160),
    profileId: clampStr(card.profileId || 'child', 128),
    profileName: clampStr(card.profileName || 'Child Driver', 80),
    date: clampStr(card.date || new Date().toISOString().split('T')[0], 32),
    timeCompleted: clampStr(card.timeCompleted || '08:00 AM', 32),
    pointsEarned: Math.max(0, Math.min(10000, Math.round(Number(card.pointsEarned) || 0))),
    rewardAmount: Math.max(0, Math.min(1000, Number(card.rewardAmount) || 0)),
    status: clampStr(card.status || 'pristine_verified', 40),
    category: clampStr(card.category || 'morning_routine', 40),
    goldSealTier: clampStr(card.goldSealTier || 'Concours Pristine', 64),
  };
  if (safePhoto) base.photoUrl = safePhoto;
  if (card.notes) base.notes = clampStr(card.notes, 500);
  return removeUndefinedFields(base);
}

// =========================================================================
// Membership, Multi-Family Household Provisioning, Seeding & Invites
// =========================================================================

export async function ensureHouseholdAccess(
  user: User,
  preferredIntent?: 'adult' | 'child'
): Promise<HouseholdEnsureResult> {
  const emailLower = (user.email || '').trim().toLowerCase();
  if (!user.emailVerified || !emailLower) {
    return {
      authorized: false,
      reason: 'unverified_email',
      email: emailLower,
      message: 'Please sign in with a verified Google account to access your private family household.',
    };
  }

  const isBootstrap = isBootstrapAdminEmail(emailLower);
  const contactPath = `users/${user.uid}/private/contact`;
  const contactRef = doc(db, 'users', user.uid, 'private', 'contact');

  let householdId = '';
  let householdName = '';
  let memberRole: 'parent' | 'child' = 'parent';
  let linkedProfileId: string | undefined;
  let isNewHousehold = false;

  // 1. Determine which isolated household this signed-in user belongs to
  if (isBootstrap) {
    householdId = DEFAULT_HOUSEHOLD_ID;
    householdName = "Ayila Family Household";
    memberRole = 'parent';
  } else {
    // Check global inviteDirectory/{emailLower} first so invited children/co-parents join the right house
    let inviteHit: {
      householdId: string;
      householdName?: string;
      role: 'parent' | 'child';
      linkedProfileId?: string;
    } | null = null;

    try {
      const dirSnap = await getDoc(doc(db, 'inviteDirectory', emailLower));
      if (dirSnap.exists()) {
        const d = dirSnap.data();
        if (typeof d?.householdId === 'string' && d.householdId.trim()) {
          inviteHit = {
            householdId: d.householdId.trim(),
            householdName: typeof d.householdName === 'string' ? d.householdName : undefined,
            role: d.role === 'parent' ? 'parent' : 'child',
            linkedProfileId: typeof d.linkedProfileId === 'string' && d.linkedProfileId.trim() ? d.linkedProfileId.trim() : undefined,
          };
        }
      }
    } catch {
      // If inviteDirectory read isn't present or fails, check existing private contact below
    }

    // Fallback check for legacy Ayila invite (if added before inviteDirectory existed)
    if (!inviteHit) {
      try {
        const legacyInvite = await getDoc(doc(db, 'households', DEFAULT_HOUSEHOLD_ID, 'invites', emailLower));
        if (legacyInvite.exists()) {
          const d = legacyInvite.data();
          inviteHit = {
            householdId: DEFAULT_HOUSEHOLD_ID,
            householdName: 'Ayila Family Household',
            role: d?.role === 'parent' ? 'parent' : 'child',
            linkedProfileId: typeof d?.linkedProfileId === 'string' && d.linkedProfileId.trim() ? d.linkedProfileId.trim() : undefined,
          };
        }
      } catch {
        // Not invited to Ayila household — normal for independent families!
      }
    }

    if (inviteHit) {
      householdId = inviteHit.householdId;
      householdName = inviteHit.householdName || 'Family Household';
      memberRole = inviteHit.role;
      linkedProfileId = inviteHit.linkedProfileId;
    } else {
      // Check if this user already belongs to a household via their private contact doc
      try {
        const existingContact = await getDoc(contactRef);
        const cData = existingContact.exists() ? existingContact.data() : null;
        if (typeof cData?.householdId === 'string' && cData.householdId.trim()) {
          const candidateId = cData.householdId.trim();
          const mSnap = await getDoc(doc(db, 'households', candidateId, 'members', user.uid));
          if (mSnap.exists()) {
            const mData = mSnap.data();
            householdId = candidateId;
            memberRole = mData?.role === 'parent' ? 'parent' : 'child';
            linkedProfileId =
              typeof mData?.linkedProfileId === 'string' && mData.linkedProfileId.trim()
                ? mData.linkedProfileId.trim()
                : typeof cData?.linkedProfileId === 'string' && cData.linkedProfileId.trim()
                  ? cData.linkedProfileId.trim()
                  : undefined;
          }
        }
      } catch {
        // Proceed to create own private household below
      }

      if (!householdId) {
        // Brand-new independent household -> Adult Family ('parent') or Solo Child ('child')
        householdId = `house_${user.uid}`;
        memberRole = preferredIntent === 'child' ? 'child' : 'parent';
        isNewHousehold = true;
      }
    }
  }

  // 2. Ensure membership doc exists inside /households/{householdId}/members/{uid}
  const memberPath = `households/${householdId}/members/${user.uid}`;
  const memberRef = doc(db, 'households', householdId, 'members', user.uid);
  try {
    const memberSnap = await getDoc(memberRef);
    if (memberSnap.exists()) {
      const mData = memberSnap.data();
      memberRole = mData?.role === 'parent' || isBootstrap ? 'parent' : 'child';
      if (typeof mData?.linkedProfileId === 'string' && mData.linkedProfileId.trim()) {
        linkedProfileId = mData.linkedProfileId.trim();
      } else if (linkedProfileId) {
        await updateDoc(memberRef, { linkedProfileId: clampStr(linkedProfileId, 128) });
      }
    } else {
      const memberPayload: Record<string, unknown> = {
        uid: user.uid,
        email: emailLower,
        displayName: clampStr(user.displayName || emailLower.split('@')[0] || 'Family Member', 100),
        role: memberRole,
        joinedAt: new Date().toISOString(),
      };
      if (linkedProfileId) {
        memberPayload.linkedProfileId = clampStr(linkedProfileId, 128);
      }
      await setDoc(memberRef, memberPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, memberPath);
  }

  // 3. Ensure root household doc exists (and read householdName if already created)
  const householdPath = `households/${householdId}`;
  const householdRef = doc(db, 'households', householdId);
  const starter = !isBootstrap && householdId === `house_${user.uid}`
    ? createStarterFamilyData(user.displayName || '', emailLower, user.uid)
    : null;

  try {
    const hSnap = await getDoc(householdRef);
    if (hSnap.exists()) {
      const hData = hSnap.data();
      householdName =
        (typeof hData?.householdName === 'string' && hData.householdName.trim()) ||
        (householdId === DEFAULT_HOUSEHOLD_ID ? 'Ayila Family Household' : householdName || 'Family Household');
    } else {
      const resolvedName =
        householdId === DEFAULT_HOUSEHOLD_ID
          ? 'Ayila Family Household'
          : starter?.householdName || `${(user.displayName || emailLower.split('@')[0] || 'My').split(/\s+/)[0]}'s Family Household`;
      householdName = resolvedName;
      await setDoc(householdRef, {
        id: householdId,
        appName: "C. J.'s Family Chore Tracker",
        householdName: clampStr(resolvedName, 100),
        ownerUid: user.uid,
        ownerEmail: emailLower,
        clockTime: '08:30',
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, householdPath);
  }

  // 4. Persist user's private contact / household pointer under /users/{uid}/private/contact (non-fatal)
  try {
    const existingContact = await getDoc(contactRef);
    const existingData = existingContact.exists() ? existingContact.data() : null;
    const existingPhone = typeof existingData?.notificationPhone === 'string' ? existingData.notificationPhone.trim() : '';
    const rawPhone =
      memberRole === 'parent'
        ? existingPhone && existingPhone !== '(555) 349-2041'
          ? existingPhone
          : isBootstrap
            ? '(347) 878-1026'
            : ''
        : '';
    const rawEmail =
      (typeof existingData?.notificationEmail === 'string' && existingData.notificationEmail.trim()) ||
      emailLower;

    const contactPayload: Record<string, unknown> = {
      uid: user.uid,
      householdId,
      role: memberRole,
      notificationEmail: clampStr(rawEmail, 254),
      notificationPhone: clampStr(rawPhone, 40),
    };
    if (linkedProfileId) {
      contactPayload.linkedProfileId = clampStr(linkedProfileId, 128);
    }
    await setDoc(contactRef, contactPayload);
  } catch (error) {
    console.warn(`[FirebaseSync] Non-fatal contact mirror warning at ${contactPath}:`, error);
  }

  // 5. Seed initial data ONLY if this household's /profiles collection is completely empty
  //    (or convert an empty accidental adult house_<uid> when the user taps "Create Child Profile")
  const profilesColPath = `households/${householdId}/profiles`;
  let initialProfiles: Profile[] = [];
  let needsChildSetup = false;

  const makeSoloChildProfile = (): Profile => {
    const cleanName = (user.displayName || emailLower.split('@')[0] || 'Child Driver').trim();
    return {
      id: `profile_child_${user.uid.slice(0, 8)}`,
      name: cleanName,
      role: 'child',
      avatar: '🚗',
      color: 'blue',
      points: 0,
      balance: 0,
      streakDays: 0,
      isGuest: false,
      targetCarId: 'mercedes_300sl_1957',
      weeklyAllowance: 0,
      allowanceEnabled: false,
    };
  };

  try {
    const existingProfiles = await getDocs(collection(db, 'households', householdId, 'profiles'));
    const existingList = existingProfiles.docs
      .map((d) => ({ ...(d.data() as Profile), id: d.id }))
      .filter((p) => p.id !== 'profile_guest');

    // If a child accidentally created an empty adult house_<uid> earlier and now explicitly chose
    // "Create Your Own Private Child Profile", cleanly convert their own house_<uid> into a Child profile.
    const shouldConvertEmptyAdultToChild =
      !isBootstrap &&
      preferredIntent === 'child' &&
      householdId === `house_${user.uid}` &&
      memberRole === 'parent' &&
      existingList.every((p) => p.role === 'parent');

    if (shouldConvertEmptyAdultToChild) {
      const soloChild = makeSoloChildProfile();
      linkedProfileId = soloChild.id;
      const serializedChild = toFirestoreProfile(soloChild);
      await setDoc(doc(db, 'households', householdId, 'profiles', soloChild.id), serializedChild);
      // Remove the accidental parent profile while user still holds parent role
      await Promise.all(
        existingList.map((oldParent) =>
          deleteDoc(doc(db, 'households', householdId, 'profiles', oldParent.id)).catch(() => {})
        )
      );
      // Now downgrade own member doc from parent -> child and link to soloChild
      await updateDoc(memberRef, {
        role: 'child',
        linkedProfileId: soloChild.id,
      });
      memberRole = 'child';
      needsChildSetup = true;
      initialProfiles = [soloChild];

      // Update private contact mirror
      try {
        await setDoc(contactRef, {
          uid: user.uid,
          householdId,
          role: 'child',
          linkedProfileId: soloChild.id,
          notificationEmail: clampStr(emailLower, 254),
          notificationPhone: '',
        });
      } catch {}
    } else if (existingProfiles.empty && memberRole === 'parent') {
      const seedProfiles = isBootstrap ? INITIAL_PROFILES : starter?.profiles || [];
      const seedChores = isBootstrap ? INITIAL_CHORES : starter?.chores || [];
      const seedRewards = isBootstrap ? INITIAL_REWARDS : starter?.rewards || INITIAL_REWARDS;
      const seedCards = isBootstrap ? INITIAL_REWARD_CARDS : starter?.rewardCards || [];

      await Promise.all([
        ...seedProfiles.map((p) => {
          const serialized = toFirestoreProfile(p);
          return setDoc(doc(db, 'households', householdId, 'profiles', String(serialized.id)), serialized);
        }),
        ...seedChores.map((c) => {
          const serialized = toFirestoreChore(c, {
            submittedByUid: c.currentSubmission?.photoUrl ? user.uid : undefined,
          });
          return setDoc(doc(db, 'households', householdId, 'chores', String(serialized.id)), serialized);
        }),
        ...seedRewards.map((r) => {
          const serialized = toFirestoreReward(r);
          return setDoc(doc(db, 'households', householdId, 'rewards', String(serialized.id)), serialized);
        }),
        ...seedCards.map((rc) => {
          const serialized = toFirestoreRewardCard(rc);
          return setDoc(doc(db, 'households', householdId, 'rewardCards', String(serialized.id)), serialized);
        }),
      ]);
      initialProfiles = seedProfiles;
    } else if (existingProfiles.empty && memberRole === 'child' && householdId === `house_${user.uid}`) {
      const soloChild = makeSoloChildProfile();
      linkedProfileId = soloChild.id;
      const starterRewards = INITIAL_REWARDS.map((r) => ({
        ...r,
        claimedCount: 0,
        description: r.description.replace(/\bMom\b/g, 'Parent'),
      }));
      await Promise.all([
        setDoc(doc(db, 'households', householdId, 'profiles', soloChild.id), toFirestoreProfile(soloChild)),
        ...starterRewards.map((r) => {
          const serialized = toFirestoreReward(r);
          return setDoc(doc(db, 'households', householdId, 'rewards', String(serialized.id)), serialized);
        }),
      ]);
      try {
        await updateDoc(memberRef, { linkedProfileId: soloChild.id });
      } catch {}
      try {
        await setDoc(contactRef, {
          uid: user.uid,
          householdId,
          role: 'child',
          linkedProfileId: soloChild.id,
          notificationEmail: clampStr(emailLower, 254),
          notificationPhone: '',
        });
      } catch {}
      needsChildSetup = true;
      initialProfiles = [soloChild];
    } else {
      initialProfiles = existingList;

      if (isBootstrap && memberRole === 'parent') {
        // Remove any legacy Guest Driver doc from Ashley's household automatically
        const hasLegacyGuest = existingProfiles.docs.some((d) => d.id === 'profile_guest');
        if (hasLegacyGuest) {
          try {
            await deleteDoc(doc(db, 'households', householdId, 'profiles', 'profile_guest'));
          } catch {
            // Ignore if already removed
          }
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilesColPath);
  }

  return {
    authorized: true,
    householdId,
    householdName: householdName || 'Family Household',
    role: memberRole,
    linkedProfileId,
    isNewHousehold,
    needsChildSetup,
    initialProfiles,
    email: emailLower,
  };
}

export async function linkMemberToProfile(
  householdId: string,
  uid: string,
  profileId: string
): Promise<void> {
  const safeProfileId = sanitizeId(profileId, 'profile');
  try {
    await updateDoc(doc(db, 'households', householdId, 'members', uid), {
      linkedProfileId: safeProfileId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `households/${householdId}/members/${uid}`);
  }
  try {
    const contactRef = doc(db, 'users', uid, 'private', 'contact');
    const snap = await getDoc(contactRef);
    if (snap.exists()) {
      await updateDoc(contactRef, { linkedProfileId: safeProfileId });
    }
  } catch {
    // Non-fatal mirror update
  }
}

export async function addFamilyInvite(
  user: User,
  email: string,
  role: 'parent' | 'child' = 'child',
  householdId = DEFAULT_HOUSEHOLD_ID,
  linkedProfileId?: string,
  householdName?: string
): Promise<void> {
  const emailLower = email.trim().toLowerCase();
  const path = `households/${householdId}/invites/${emailLower}`;
  const nowIso = new Date().toISOString();
  const inviteDoc: Record<string, unknown> = {
    email: emailLower,
    role,
    addedByUid: user.uid,
    createdAt: nowIso,
  };
  if (linkedProfileId && linkedProfileId.trim()) {
    inviteDoc.linkedProfileId = clampStr(linkedProfileId.trim(), 128);
  }

  try {
    await setDoc(doc(db, 'households', householdId, 'invites', emailLower), inviteDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // Mirror into /inviteDirectory/{emailLower} so invited family members auto-route into this exact household on sign-in
  const dirDoc: Record<string, unknown> = {
    email: emailLower,
    householdId,
    householdName: clampStr(householdName || 'Family Household', 100),
    role,
    addedByUid: user.uid,
    createdAt: nowIso,
  };
  if (linkedProfileId && linkedProfileId.trim()) {
    dirDoc.linkedProfileId = clampStr(linkedProfileId.trim(), 128);
  }

  try {
    await setDoc(doc(db, 'inviteDirectory', emailLower), dirDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `inviteDirectory/${emailLower}`);
  }
}

export async function removeFamilyInvite(
  email: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const emailLower = email.trim().toLowerCase();
  const path = `households/${householdId}/invites/${emailLower}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'invites', emailLower));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  try {
    await deleteDoc(doc(db, 'inviteDirectory', emailLower));
  } catch {
    // Directory entry may already be removed or belong to another household
  }
}

export async function fetchFamilyInvites(
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<HouseholdInviteRecord[]> {
  const path = `households/${householdId}/invites`;
  try {
    const snap = await getDocs(collection(db, 'households', householdId, 'invites'));
    return snap.docs.map((d) => d.data() as HouseholdInviteRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function deleteProfileFromFirestore(
  profileId: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const safeId = sanitizeId(profileId, 'profile');
  const path = `households/${householdId}/profiles/${safeId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'profiles', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchParentContactFromFirestore(
  user: User
): Promise<{ notificationEmail?: string; notificationPhone?: string; householdId?: string } | null> {
  const path = `users/${user.uid}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'private', 'contact'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      notificationEmail: typeof data?.notificationEmail === 'string' ? data.notificationEmail : undefined,
      notificationPhone: typeof data?.notificationPhone === 'string' ? data.notificationPhone : undefined,
      householdId: typeof data?.householdId === 'string' ? data.householdId : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function syncParentContactToFirestore(
  user: User,
  contact: { notificationEmail: string; notificationPhone: string },
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const path = `users/${user.uid}/private/contact`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'private', 'contact'), {
      uid: user.uid,
      householdId,
      notificationEmail: clampStr(contact.notificationEmail.trim(), 254),
      notificationPhone: clampStr(contact.notificationPhone.trim(), 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// Real-Time Firestore Listeners (onSnapshot)
// =========================================================================

export function subscribeToHousehold(
  householdId: string,
  callbacks: HouseholdSubscriptionCallbacks
): () => void {
  let latestRawChores: Record<string, unknown>[] = [];
  let latestProofs: ChorePhotoRecord[] = [];
  let choresLoaded = false;
  let proofsLoaded = false;

  const emitCombinedChores = () => {
    if (!choresLoaded) return;
    const proofsByChore = new Map<string, ChorePhotoRecord[]>();
    for (const p of latestProofs) {
      if (!p.choreId) continue;
      const arr = proofsByChore.get(p.choreId) || [];
      arr.push(p);
      proofsByChore.set(p.choreId, arr);
    }

    const hydrated = latestRawChores.map((raw) =>
      fromFirestoreChore(raw, proofsByChore.get(String(raw.id || '')) || [])
    );
    callbacks.onChoresAndProofs?.(hydrated);
  };

  const unsubHousehold = onSnapshot(
    doc(db, 'households', householdId),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        callbacks.onHouseholdMeta?.({
          clockTime: d?.clockTime,
          updatedAt: d?.updatedAt,
          householdName: typeof d?.householdName === 'string' ? d.householdName : undefined,
        });
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `households/${householdId}`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  const unsubProfiles = onSnapshot(
    collection(db, 'households', householdId, 'profiles'),
    (snap) => {
      const profiles = snap.docs.map((d) => d.data() as Profile);
      if (profiles.length > 0) {
        callbacks.onProfiles?.(profiles);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `households/${householdId}/profiles`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  const unsubChores = onSnapshot(
    collection(db, 'households', householdId, 'chores'),
    (snap) => {
      latestRawChores = snap.docs.map((d) => d.data() as Record<string, unknown>);
      choresLoaded = true;
      emitCombinedChores();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `households/${householdId}/chores`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  const unsubProofs = onSnapshot(
    collection(db, 'households', householdId, 'proofs'),
    (snap) => {
      latestProofs = snap.docs.map((d) => d.data() as ChorePhotoRecord);
      proofsLoaded = true;
      if (choresLoaded || latestProofs.length > 0) {
        emitCombinedChores();
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `households/${householdId}/proofs`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  const unsubNotifications = onSnapshot(
    collection(db, 'households', householdId, 'notifications'),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AppNotification)
        .filter((n) => !isStockMockPhoto(n.photoUrl))
        .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
      callbacks.onNotifications?.(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `households/${householdId}/notifications`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  const unsubRewards = onSnapshot(
    collection(db, 'households', householdId, 'rewards'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as RewardItem);
      if (list.length > 0) {
        callbacks.onRewards?.(list);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `households/${householdId}/rewards`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  const unsubRewardCards = onSnapshot(
    collection(db, 'households', householdId, 'rewardCards'),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as CompletionRewardCard);
      callbacks.onRewardCards?.(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `households/${householdId}/rewardCards`);
      } catch (e) {
        callbacks.onError?.(e as Error);
      }
    }
  );

  return () => {
    unsubHousehold();
    unsubProfiles();
    unsubChores();
    unsubProofs();
    unsubNotifications();
    unsubRewards();
    unsubRewardCards();
  };
}

// =========================================================================
// Mutation Writers (Real-Time Multi-Device Sync)
// =========================================================================

export async function syncProofSubmissionToFirestore(
  user: User,
  chore: Chore,
  proofRecord: ChorePhotoRecord,
  notification: AppNotification,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const proofId = sanitizeId(proofRecord.id, 'photo');
  const choreId = sanitizeId(chore.id, 'chore');
  const notifId = sanitizeId(notification.id, 'notif');

  // 1. Write dedicated PhotoProof document (<1MB)
  const proofPath = `households/${householdId}/proofs/${proofId}`;
  try {
    await setDoc(doc(db, 'households', householdId, 'proofs', proofId), toFirestoreProof(proofRecord, user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, proofPath);
  }

  // 2. Update or create parent Chore document
  const chorePath = `households/${householdId}/chores/${choreId}`;
  const choreRef = doc(db, 'households', householdId, 'chores', choreId);
  try {
    const existingSnap = await getDoc(choreRef);
    const serialized = toFirestoreChore(chore, {
      submittedByUid: user.uid,
      currentProofId: proofId,
      isUpdate: existingSnap.exists(),
    });
    if (existingSnap.exists()) {
      const updatePayload: Record<string, unknown> = { ...serialized };
      delete updatePayload.id;
      await updateDoc(choreRef, updatePayload);
    } else {
      await setDoc(choreRef, serialized);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, chorePath);
  }

  // 3. Create Notification for Mom
  const notifPath = `households/${householdId}/notifications/${notifId}`;
  try {
    await setDoc(
      doc(db, 'households', householdId, 'notifications', notifId),
      toFirestoreNotification(notification, user.uid, proofId)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, notifPath);
  }
}

export async function syncChoreReviewToFirestore(
  user: User,
  params: {
    updatedChore?: Chore;
    updatedProfile?: Profile;
    newRewardCard?: CompletionRewardCard;
    newNotification: AppNotification;
    markReadNotificationIds?: string[];
    proofStatus: 'approved' | 'rejected';
    feedback?: string;
    pointsEarned?: number;
  },
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const {
    updatedChore,
    updatedProfile,
    newRewardCard,
    newNotification,
    markReadNotificationIds = [],
    proofStatus,
    feedback,
    pointsEarned,
  } = params;

  const nowIso = new Date().toISOString();

  if (updatedChore) {
    const choreId = sanitizeId(updatedChore.id, 'chore');
    const chorePath = `households/${householdId}/chores/${choreId}`;
    const choreRef = doc(db, 'households', householdId, 'chores', choreId);
    try {
      const snap = await getDoc(choreRef);
      if (snap.exists()) {
        const serialized = toFirestoreChore(updatedChore, {
          submittedByUid: snap.data()?.submittedByUid || user.uid,
          currentProofId: snap.data()?.currentProofId,
          isUpdate: true,
        });
        delete serialized.id;
        await updateDoc(choreRef, serialized);
      } else {
        await setDoc(
          choreRef,
          toFirestoreChore(updatedChore, { submittedByUid: user.uid })
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chorePath);
    }

    // Update latest pending proof(s) for this chore in /proofs/
    const proofsPath = `households/${householdId}/proofs`;
    try {
      const proofsSnap = await getDocs(collection(db, 'households', householdId, 'proofs'));
      for (const pDoc of proofsSnap.docs) {
        const pData = pDoc.data();
        if (pData?.choreId === choreId && pData?.status === 'pending') {
          const updateFields: Record<string, unknown> = {
            status: proofStatus,
            reviewedAt: nowIso,
          };
          if (feedback) updateFields.reviewFeedback = clampStr(feedback, 500);
          if (typeof pointsEarned === 'number') {
            updateFields.pointsEarned = Math.max(0, Math.min(10000, Math.round(pointsEarned)));
          }
          await updateDoc(pDoc.ref, updateFields);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, proofsPath);
    }
  }

  if (updatedProfile) {
    await syncProfileToFirestore(updatedProfile, householdId);
  }

  if (newRewardCard) {
    await syncRewardCardToFirestore(newRewardCard, householdId);
  }

  for (const oldNotifId of markReadNotificationIds) {
    await syncNotificationReadToFirestore(oldNotifId, householdId);
  }

  const notifId = sanitizeId(newNotification.id, 'notif');
  const notifPath = `households/${householdId}/notifications/${notifId}`;
  try {
    await setDoc(
      doc(db, 'households', householdId, 'notifications', notifId),
      toFirestoreNotification(newNotification, user.uid)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, notifPath);
  }
}

export async function syncProfileToFirestore(
  profile: Profile,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const profileId = sanitizeId(profile.id, 'profile');
  const path = `households/${householdId}/profiles/${profileId}`;
  const ref = doc(db, 'households', householdId, 'profiles', profileId);
  try {
    const serialized = toFirestoreProfile(profile);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const updateData: Record<string, unknown> = { ...serialized };
      delete updateData.id;
      await updateDoc(ref, updateData);
    } else {
      await setDoc(ref, serialized);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncChildWaterLogToFirestore(
  profileId: string,
  waterGlassesDate: string,
  waterGlassesSlots: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const safeId = sanitizeId(profileId, 'profile');
  const path = `households/${householdId}/profiles/${safeId}`;
  const ref = doc(db, 'households', householdId, 'profiles', safeId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        waterGlassesDate: clampStr(waterGlassesDate, 16),
        waterGlassesSlots: clampStr(waterGlassesSlots, 200),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncChoreToFirestore(
  chore: Chore,
  submittedByUid?: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const choreId = sanitizeId(chore.id, 'chore');
  const path = `households/${householdId}/chores/${choreId}`;
  const ref = doc(db, 'households', householdId, 'chores', choreId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existingProofId = snap.data()?.currentProofId;
      const serialized = toFirestoreChore(chore, {
        submittedByUid,
        currentProofId: chore.status === 'todo' ? undefined : existingProofId,
        isUpdate: true,
      });
      delete serialized.id;
      await updateDoc(ref, serialized);
    } else {
      await setDoc(ref, toFirestoreChore(chore, { submittedByUid }));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncBatchChoresResetToFirestore(
  resetChores: Chore[],
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  if (!resetChores.length) return;
  await Promise.all(
    resetChores.map(async (chore) => {
      const choreId = sanitizeId(chore.id, 'chore');
      const path = `households/${householdId}/chores/${choreId}`;
      const ref = doc(db, 'households', householdId, 'chores', choreId);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            status: 'todo',
            submissionStatus: 'none',
            completedWithoutPhoto: false,
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    })
  );
}

export async function deleteChoreFromFirestore(
  choreId: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const safeId = sanitizeId(choreId, 'chore');
  const path = `households/${householdId}/chores/${safeId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'chores', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncNotificationToFirestore(
  user: User,
  notif: AppNotification,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const notifId = sanitizeId(notif.id, 'notif');
  const path = `households/${householdId}/notifications/${notifId}`;
  try {
    await setDoc(
      doc(db, 'households', householdId, 'notifications', notifId),
      toFirestoreNotification(notif, user.uid)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncNotificationReadToFirestore(
  notifId: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const safeId = sanitizeId(notifId, 'notif');
  const path = `households/${householdId}/notifications/${safeId}`;
  try {
    const ref = doc(db, 'households', householdId, 'notifications', safeId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { read: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotificationFromFirestore(
  notifId: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const safeId = sanitizeId(notifId, 'notif');
  const path = `households/${householdId}/notifications/${safeId}`;
  try {
    await deleteDoc(doc(db, 'households', householdId, 'notifications', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncRewardToFirestore(
  reward: RewardItem,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const rewardId = sanitizeId(reward.id, 'reward');
  const path = `households/${householdId}/rewards/${rewardId}`;
  const ref = doc(db, 'households', householdId, 'rewards', rewardId);
  try {
    const serialized = toFirestoreReward(reward);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const updateData: Record<string, unknown> = {
        title: serialized.title,
        description: serialized.description,
        pointCost: serialized.pointCost,
        claimedCount: serialized.claimedCount,
      };
      if (serialized.lastClaimedAt) updateData.lastClaimedAt = serialized.lastClaimedAt;
      if (serialized.category) updateData.category = serialized.category;
      await updateDoc(ref, updateData);
    } else {
      await setDoc(ref, serialized);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncRewardCardToFirestore(
  card: CompletionRewardCard,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const cardId = sanitizeId(card.id, 'card');
  const path = `households/${householdId}/rewardCards/${cardId}`;
  try {
    await setDoc(doc(db, 'households', householdId, 'rewardCards', cardId), toFirestoreRewardCard(card));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncClockTimeToFirestore(
  clockTime: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const path = `households/${householdId}`;
  try {
    const ref = doc(db, 'households', householdId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        clockTime: clampStr(clockTime, 16),
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncHouseholdNameToFirestore(
  householdName: string,
  householdId = DEFAULT_HOUSEHOLD_ID
): Promise<void> {
  const path = `households/${householdId}`;
  const safeName = clampStr(householdName.trim() || 'Family Household', 100);
  try {
    const ref = doc(db, 'households', householdId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        householdName: safeName,
        updatedAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordAppVisitor(
  user: User,
  info: {
    accountType: 'adult' | 'child';
    householdId: string;
    householdName?: string;
    displayNameOverride?: string;
  }
): Promise<void> {
  const emailLower = (user.email || '').trim().toLowerCase();
  if (!user.emailVerified || !emailLower) return;

  const visitorRef = doc(db, 'appVisitors', user.uid);
  const nowIso = new Date().toISOString();
  const safeDisplayName =
    clampStr((info.displayNameOverride || user.displayName || emailLower.split('@')[0] || 'Visitor').trim(), 100) ||
    'Visitor';
  const safeHouseholdName = clampStr((info.householdName || 'Family Household').trim(), 100) || 'Family Household';
  const safeHouseholdId = sanitizeId(info.householdId, 'house');

  try {
    const existingSnap = await getDoc(visitorRef);
    if (existingSnap.exists()) {
      const prev = existingSnap.data();
      const prevCount = typeof prev?.visitCount === 'number' && prev.visitCount >= 1 ? Math.round(prev.visitCount) : 1;
      await updateDoc(visitorRef, {
        displayName: safeDisplayName,
        accountType: info.accountType,
        householdId: safeHouseholdId,
        householdName: safeHouseholdName,
        visitCount: Math.min(1000000, prevCount + 1),
        lastVisitedAt: nowIso,
      });
    } else {
      await setDoc(visitorRef, {
        uid: user.uid,
        displayName: safeDisplayName,
        email: clampStr(emailLower, 254),
        accountType: info.accountType,
        householdId: safeHouseholdId,
        householdName: safeHouseholdName,
        visitCount: 1,
        firstVisitedAt: nowIso,
        lastVisitedAt: nowIso,
      });
    }
  } catch (error) {
    console.warn('[FirebaseSync] Non-fatal app visitor log warning:', error);
  }
}

export function subscribeToAppVisitors(
  onVisitors: (visitors: AppVisitorRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, 'appVisitors'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as AppVisitorRecord), uid: d.id }))
        .sort((a, b) => (Date.parse(b.lastVisitedAt) || 0) - (Date.parse(a.lastVisitedAt) || 0));
      onVisitors(list);
    },
    (err) => {
      console.warn('[FirebaseSync] App visitors subscription error:', err);
      onError?.(err);
    }
  );
}
