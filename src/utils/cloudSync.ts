import { Chore, Profile, RewardItem, CompletionRewardCard, AppNotification } from '../types';

export interface HouseholdSyncPayload {
  app: string;
  profiles: Profile[];
  chores: Chore[];
  notifications?: AppNotification[];
  rewards: RewardItem[];
  rewardCards: CompletionRewardCard[];
  clockTime?: string;
  deletedChoreIds?: string[];
  clearNotifications?: boolean;
  lastUpdated?: string;
  version?: number;
}

export interface CloudSyncResponse {
  initialized: boolean;
  data: HouseholdSyncPayload | null;
  lastUpdated?: string;
  version?: number;
}

// Fetch latest household state from backend
export async function fetchCloudHousehold(): Promise<CloudSyncResponse | null> {
  try {
    const res = await fetch('/api/household', {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-store, no-cache',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn('[CloudSync] Fetch failed (operating in offline local mode):', err);
    return null;
  }
}

// Push household state to backend for multi-device synchronization
export async function pushCloudHousehold(
  payload: HouseholdSyncPayload
): Promise<{ success: boolean; lastUpdated?: string; version?: number; data?: HouseholdSyncPayload }> {
  try {
    const res = await fetch('/api/household', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { success: false };
    return await res.json();
  } catch (err) {
    console.warn('[CloudSync] Push failed:', err);
    return { success: false };
  }
}

// Atomically push a child's uploaded photo proof + Parent notification to backend
export async function pushChoreProofToCloud(payload: {
  chore: Chore;
  notification: AppNotification;
  clockTime?: string;
}): Promise<{ success: boolean; lastUpdated?: string; version?: number; data?: HouseholdSyncPayload }> {
  try {
    const res = await fetch('/api/chore-proof', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { success: false };
    return await res.json();
  } catch (err) {
    console.warn('[CloudSync] Proof upload push failed:', err);
    return { success: false };
  }
}

// Send contact message to Ashley Ragland & AyilaAcademy Inc.
export async function sendContactInquiry(data: {
  name: string;
  email: string;
  subject: string;
  message: string;
  profileName?: string;
}): Promise<{ success: boolean; message?: string }> {
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (err) {
    console.error('[Contact] Failed to send message:', err);
    return { success: false, message: 'Could not connect to server. Please try mailto link.' };
  }
}
