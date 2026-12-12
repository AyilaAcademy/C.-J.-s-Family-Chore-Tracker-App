import { Profile, Chore, AppNotification, RewardItem, ChorePhotoRecord, CompletionRewardCard } from '../types';
import {
  INITIAL_PROFILES,
  INITIAL_CHORES,
  INITIAL_NOTIFICATIONS,
  INITIAL_REWARDS,
  INITIAL_REWARD_CARDS,
} from '../constants/initialData';

let activeStorageNamespace = 'unauth';

export const setActiveStorageNamespace = (householdId: string | null) => {
  activeStorageNamespace = householdId && householdId.trim() ? householdId.trim() : 'unauth';
};

export const getActiveStorageNamespace = (): string => activeStorageNamespace;

const nsKey = (base: string, householdId?: string): string => {
  const ns = householdId && householdId.trim() ? householdId.trim() : activeStorageNamespace;
  return `${base}::${ns}`;
};

const BASE_KEYS = {
  PROFILES: 'choresnap_profiles_v3',
  CHORES: 'choresnap_chores_v3',
  NOTIFICATIONS: 'choresnap_notifications_v3',
  REWARDS: 'choresnap_rewards_v3',
  HISTORY: 'choresnap_history_v3',
  ACTIVE_PROFILE_ID: 'choresnap_active_profile_id_v3',
  DEVICE_LOCKED_PROFILE_ID: 'choresnap_device_locked_profile_v2',
  LAST_ROLLOVER_DATE: 'choresnap_last_rollover_date_v2',
  STREAK_DATES: 'choresnap_streak_dates_v2',
  REWARD_CARDS: 'choresnap_reward_cards_v4',
  CLOCK_TIME: 'choresnap_clock_time_v4',
};

const AYILA_HOUSEHOLD_ID = 'ayila-family-household';

/**
 * Deduplicates and sanitizes a household's profile list.
 * Strictly strips Guest Driver and NEVER injects Ayila family profiles into other families.
 */
export const deduplicateAndSanitizeProfiles = (
  list: Profile[],
  isAyilaHousehold = activeStorageNamespace === AYILA_HOUSEHOLD_ID
): Profile[] => {
  const seenIds = new Set<string>();
  const cleaned: Profile[] = [];

  if (!isAyilaHousehold) {
    for (const p of list || []) {
      if (!p || !p.id || p.id === 'profile_guest' || p.isGuest) continue;
      if (!seenIds.has(p.id)) {
        seenIds.add(p.id);
        cleaned.push({
          ...p,
          avatar: p.avatar === '🏎️' ? '🚗' : (p.avatar || (p.role === 'parent' ? '👩‍👧' : '🚗')),
          isGuest: false,
        });
      }
    }
    return cleaned;
  }

  let mergedCjPoints = 0;
  let mergedCjBalance = 0;
  let maxCjStreak = 0;

  (list || []).forEach((p) => {
    if (!p || p.id === 'profile_guest' || p.isGuest) return;
    const isCj =
      p.id === 'profile_cj' ||
      p.name.trim().toLowerCase() === 'c. j.' ||
      p.name.trim().toLowerCase() === 'cj';
    if (isCj) {
      mergedCjPoints = Math.max(mergedCjPoints, p.points);
      mergedCjBalance = Math.max(mergedCjBalance, p.balance);
      maxCjStreak = Math.max(maxCjStreak, p.streakDays);
    }
  });

  (list || []).forEach((p) => {
    if (!p || !p.id || p.id === 'profile_guest' || p.isGuest) return;

    const isCj =
      p.id === 'profile_cj' ||
      p.name.trim().toLowerCase() === 'c. j.' ||
      p.name.trim().toLowerCase() === 'cj';
    if (isCj) {
      if (!seenIds.has('profile_cj')) {
        seenIds.add('profile_cj');
        cleaned.push({
          ...p,
          id: 'profile_cj',
          name: 'C. J.',
          role: 'child',
          avatar: p.avatar === '🏎️' ? '🚗' : (p.avatar || '🚗'),
          points: mergedCjPoints || 350,
          balance: mergedCjBalance || 20.0,
          streakDays: Math.max(1, maxCjStreak),
          isGuest: false,
          age: p.age || 14,
          targetCarId: p.targetCarId || 'mercedes_300sl_1957',
          weeklyAllowance: p.weeklyAllowance ?? 20.0,
          allowanceEnabled: p.allowanceEnabled ?? true,
        });
      }
      return;
    }

    if (p.id === 'profile_maya' || p.name.trim().toLowerCase() === 'maya') {
      if (!seenIds.has('profile_kk')) {
        seenIds.add('profile_kk');
        cleaned.push({
          ...p,
          id: 'profile_kk',
          name: 'K. K.',
          role: 'child',
          avatar: '🚗',
          color: 'purple',
          age: 8,
          points: Math.max(p.points || 0, 180),
          balance: 10.0,
          weeklyAllowance: 10.0,
          allowanceEnabled: true,
          targetCarId: 'jaguar_etype_1961',
        });
      }
      return;
    }

    if (!seenIds.has(p.id)) {
      seenIds.add(p.id);
      const isParent = p.role === 'parent';
      const normalizedPhone =
        isParent && (!p.notificationPhone || p.notificationPhone.trim() === '(555) 349-2041')
          ? '(347) 878-1026'
          : p.notificationPhone;
      cleaned.push({
        ...p,
        avatar: p.avatar === '🏎️' ? '🚗' : (p.avatar || '🚗'),
        isGuest: false,
        ...(isParent
          ? {
              notificationEmail: p.notificationEmail || 'ashley70239@gmail.com',
              notificationPhone: normalizedPhone,
            }
          : {}),
      });
    }
  });

  if (cleaned.length === 0) {
    return INITIAL_PROFILES;
  }

  return cleaned;
};

export const loadStoredProfiles = (householdId?: string): Profile[] => {
  const ns = householdId || activeStorageNamespace;
  const isAyila = ns === AYILA_HOUSEHOLD_ID;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.PROFILES, ns));
    if (raw) {
      const parsed: Profile[] = JSON.parse(raw);
      return deduplicateAndSanitizeProfiles(parsed, isAyila);
    }
  } catch {}
  return isAyila ? deduplicateAndSanitizeProfiles(INITIAL_PROFILES, true) : [];
};

export const saveStoredProfiles = (profiles: Profile[], householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  const isAyila = ns === AYILA_HOUSEHOLD_ID;
  try {
    const sanitized = deduplicateAndSanitizeProfiles(profiles, isAyila);
    localStorage.setItem(nsKey(BASE_KEYS.PROFILES, ns), JSON.stringify(sanitized));
  } catch (err) {
    console.error('Failed to save profiles to localStorage', err);
  }
};

export const isStockMockPhoto = (url?: string): boolean => {
  if (!url) return false;
  return (
    url.includes('chore_clean_bedroom') ||
    url.includes('chore_clean_livingroom') ||
    url.includes('chore_clean_dishes') ||
    url.includes('chore_folded_laundry') ||
    url.includes('unsplash.com')
  );
};

export const deduplicateChores = (list: Chore[]): Chore[] => {
  const seenIds = new Set<string>();
  const unique: Chore[] = [];
  for (const chore of list) {
    if (chore && chore.id && !seenIds.has(chore.id)) {
      seenIds.add(chore.id);
      unique.push(chore);
    }
  }
  return unique;
};

export const sanitizeChores = (list: Chore[]): Chore[] => {
  const cleaned = (list || []).map((c) => {
    const updated = { ...c };
    if (updated.assignedToProfileId === 'profile_maya') {
      updated.assignedToProfileId = 'profile_kk';
    }
    if (isStockMockPhoto(updated.currentSubmission?.photoUrl)) {
      delete updated.currentSubmission;
      if (updated.status === 'pending_approval') {
        updated.status = 'todo';
      }
    }

    if (updated.history && updated.history.length > 0) {
      updated.history = updated.history.filter(
        (h) => !!h.photoUrl && !isStockMockPhoto(h.photoUrl)
      );
    }

    return updated;
  });

  return deduplicateChores(cleaned);
};

export const sanitizeNotifications = (list: AppNotification[]): AppNotification[] => {
  const seenIds = new Set<string>();
  const cleaned: AppNotification[] = [];
  for (const n of list || []) {
    if (!n || !n.id || seenIds.has(n.id)) continue;
    if (isStockMockPhoto(n.photoUrl)) continue;
    seenIds.add(n.id);
    cleaned.push(n);
  }
  return cleaned;
};

export const sanitizeRewardCards = (list: CompletionRewardCard[]): CompletionRewardCard[] => {
  return (list || []).map((card) =>
    isStockMockPhoto(card.photoUrl) ? { ...card, photoUrl: undefined } : card
  );
};

export const loadStoredChores = (householdId?: string): Chore[] => {
  const ns = householdId || activeStorageNamespace;
  const isAyila = ns === AYILA_HOUSEHOLD_ID;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.CHORES, ns));
    if (raw) {
      const parsed: Chore[] = JSON.parse(raw);
      return sanitizeChores(parsed);
    }
  } catch {}
  return isAyila ? sanitizeChores(INITIAL_CHORES) : [];
};

export const saveStoredChores = (chores: Chore[], householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  const sanitized = sanitizeChores(chores);
  try {
    localStorage.setItem(nsKey(BASE_KEYS.CHORES, ns), JSON.stringify(sanitized));
  } catch (err) {
    console.warn('LocalStorage quota issue when saving chores, trimming older history photos', err);
    try {
      const trimmed = sanitized.map((c) => ({
        ...c,
        history: (c.history || []).slice(0, 3),
      }));
      localStorage.setItem(nsKey(BASE_KEYS.CHORES, ns), JSON.stringify(trimmed));
    } catch {}
  }
};

export const loadStoredNotifications = (householdId?: string): AppNotification[] => {
  const ns = householdId || activeStorageNamespace;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.NOTIFICATIONS, ns));
    if (raw) {
      const parsed: AppNotification[] = JSON.parse(raw);
      return sanitizeNotifications(parsed);
    }
  } catch {}
  return INITIAL_NOTIFICATIONS;
};

export const saveStoredNotifications = (notifs: AppNotification[], householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  const sanitized = sanitizeNotifications(notifs).slice(0, 80);
  try {
    localStorage.setItem(nsKey(BASE_KEYS.NOTIFICATIONS, ns), JSON.stringify(sanitized));
  } catch (err) {
    console.warn('LocalStorage quota issue when saving notifications, trimming older photos', err);
    try {
      const compact = sanitized.slice(0, 40).map((n, idx) =>
        idx < 12 ? n : { ...n, photoUrl: undefined }
      );
      localStorage.setItem(nsKey(BASE_KEYS.NOTIFICATIONS, ns), JSON.stringify(compact));
    } catch {}
  }
};

export const loadStoredRewards = (householdId?: string): RewardItem[] => {
  const ns = householdId || activeStorageNamespace;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.REWARDS, ns));
    if (raw) return JSON.parse(raw);
  } catch {}
  return INITIAL_REWARDS;
};

export const saveStoredRewards = (rewards: RewardItem[], householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  try {
    localStorage.setItem(nsKey(BASE_KEYS.REWARDS, ns), JSON.stringify(rewards));
  } catch {}
};

export const loadStoredHistory = (householdId?: string): ChorePhotoRecord[] => {
  const ns = householdId || activeStorageNamespace;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.HISTORY, ns));
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
};

export const saveStoredHistory = (history: ChorePhotoRecord[], householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  try {
    localStorage.setItem(nsKey(BASE_KEYS.HISTORY, ns), JSON.stringify(history));
  } catch {}
};

export const loadDeviceLockedProfileId = (householdId?: string): string | null => {
  const ns = householdId || activeStorageNamespace;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.DEVICE_LOCKED_PROFILE_ID, ns));
    return raw ? raw : null;
  } catch {
    return null;
  }
};

export const saveDeviceLockedProfileId = (id: string | null, householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  try {
    if (id) {
      localStorage.setItem(nsKey(BASE_KEYS.DEVICE_LOCKED_PROFILE_ID, ns), id);
    } else {
      localStorage.removeItem(nsKey(BASE_KEYS.DEVICE_LOCKED_PROFILE_ID, ns));
    }
  } catch {}
};

export const loadLastRolloverDate = (householdId?: string): string | null => {
  const ns = householdId || activeStorageNamespace;
  try {
    return localStorage.getItem(nsKey(BASE_KEYS.LAST_ROLLOVER_DATE, ns));
  } catch {
    return null;
  }
};

export const saveLastRolloverDate = (dateKey: string, householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  try {
    localStorage.setItem(nsKey(BASE_KEYS.LAST_ROLLOVER_DATE, ns), dateKey);
  } catch {}
};

export const loadStreakLastDates = (householdId?: string): Record<string, string> => {
  const ns = householdId || activeStorageNamespace;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.STREAK_DATES, ns));
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
};

export const saveStreakLastDates = (map: Record<string, string>, householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  try {
    localStorage.setItem(nsKey(BASE_KEYS.STREAK_DATES, ns), JSON.stringify(map));
  } catch {}
};

export const loadActiveProfileId = (householdId?: string): string => {
  const ns = householdId || activeStorageNamespace;
  try {
    const deviceLocked = localStorage.getItem(nsKey(BASE_KEYS.DEVICE_LOCKED_PROFILE_ID, ns));
    if (deviceLocked) return deviceLocked;
    const raw = localStorage.getItem(nsKey(BASE_KEYS.ACTIVE_PROFILE_ID, ns));
    if (raw && raw !== 'profile_guest') return raw;
  } catch {}
  return '';
};

export const saveActiveProfileId = (id: string, householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth' || !id) return;
  try {
    localStorage.setItem(nsKey(BASE_KEYS.ACTIVE_PROFILE_ID, ns), id);
  } catch {}
};

export const loadStoredRewardCards = (householdId?: string): CompletionRewardCard[] => {
  const ns = householdId || activeStorageNamespace;
  const isAyila = ns === AYILA_HOUSEHOLD_ID;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.REWARD_CARDS, ns));
    if (raw) {
      const parsed: CompletionRewardCard[] = JSON.parse(raw);
      return sanitizeRewardCards(parsed);
    }
  } catch {}
  return isAyila ? sanitizeRewardCards(INITIAL_REWARD_CARDS) : [];
};

export const saveStoredRewardCards = (cards: CompletionRewardCard[], householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  const sanitized = sanitizeRewardCards(cards);
  try {
    localStorage.setItem(nsKey(BASE_KEYS.REWARD_CARDS, ns), JSON.stringify(sanitized));
  } catch {}
};

export const loadStoredClockTime = (householdId?: string): string => {
  const ns = householdId || activeStorageNamespace;
  try {
    const raw = localStorage.getItem(nsKey(BASE_KEYS.CLOCK_TIME, ns));
    if (raw) return raw;
  } catch {}
  return '08:30';
};

export const saveStoredClockTime = (time: string, householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  if (ns === 'unauth') return;
  try {
    localStorage.setItem(nsKey(BASE_KEYS.CLOCK_TIME, ns), time);
  } catch {}
};

export const resetAllDataToDefault = (householdId?: string) => {
  const ns = householdId || activeStorageNamespace;
  try {
    Object.values(BASE_KEYS).forEach((k) => {
      localStorage.removeItem(nsKey(k, ns));
    });
  } catch {}
};
