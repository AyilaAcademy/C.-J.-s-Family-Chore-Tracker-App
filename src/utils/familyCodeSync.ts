import { AppNotification, Chore, CompletionRewardCard, Profile, RewardItem } from '../types';

export interface FamilyLinkHouseholdData {
  householdName: string;
  profiles: Profile[];
  chores: Chore[];
  rewards: RewardItem[];
  rewardCards: CompletionRewardCard[];
  notifications: AppNotification[];
  clockTime?: string;
  updatedAt?: string;
}

export interface FamilyCodeLookupResult {
  found: boolean;
  code: string;
  householdName: string;
  parentName: string;
  hasParentPin: boolean;
  childProfiles: Array<{
    id: string;
    name: string;
    avatar: string;
    color: string;
  }>;
}

export interface FamilyCodeJoinResult {
  authorized: boolean;
  code: string;
  role: 'parent' | 'child';
  linkedProfileId: string | null;
  householdName: string;
  data: FamilyLinkHouseholdData;
}

export function normalizeFamilyLinkCode(raw: string): string {
  const cleaned = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (cleaned.length <= 4) return cleaned;
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
}

export function buildFamilyJoinUrl(code: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('familyCode', normalizeFamilyLinkCode(code));
  return url.toString();
}

export async function createFamilyLinkRoom(
  payload: FamilyLinkHouseholdData
): Promise<{ code: string; householdName: string; updatedAt: string }> {
  const res = await fetch('/api/family-link/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.code) {
    throw new Error(data?.error || 'Could not generate a Family Link Code right now.');
  }
  return {
    code: data.code,
    householdName: data.householdName || payload.householdName,
    updatedAt: data.updatedAt || new Date().toISOString(),
  };
}

export async function lookupFamilyLinkRoom(code: string): Promise<FamilyCodeLookupResult> {
  const normalized = normalizeFamilyLinkCode(code);
  const res = await fetch('/api/family-link/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: normalized }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not find that Family Link Code.');
  }
  return data as FamilyCodeLookupResult;
}

export async function joinFamilyLinkRoom(params: {
  code: string;
  role: 'parent' | 'child';
  childProfileId?: string;
  parentPin?: string;
}): Promise<FamilyCodeJoinResult> {
  const normalized = normalizeFamilyLinkCode(params.code);
  const res = await fetch('/api/family-link/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: normalized,
      role: params.role,
      childProfileId: params.childProfileId,
      parentPin: params.parentPin,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.authorized) {
    throw new Error(data?.error || 'Could not join this family with that code.');
  }
  return data as FamilyCodeJoinResult;
}

export async function fetchFamilyLinkRoom(code: string): Promise<FamilyLinkHouseholdData | null> {
  const normalized = normalizeFamilyLinkCode(code);
  if (normalized.length !== 9) return null;
  const res = await fetch(`/api/family-link/${encodeURIComponent(normalized)}`, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const payload = await res.json().catch(() => null);
  return payload?.data || null;
}

export async function pushFamilyLinkRoom(
  code: string,
  payload: FamilyLinkHouseholdData & { deletedChoreIds?: string[] }
): Promise<FamilyLinkHouseholdData | null> {
  const normalized = normalizeFamilyLinkCode(code);
  if (normalized.length !== 9) return null;
  const res = await fetch(`/api/family-link/${encodeURIComponent(normalized)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const result = await res.json().catch(() => null);
  return result?.data || null;
}
