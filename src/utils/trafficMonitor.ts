import { User } from 'firebase/auth';

export type TrafficMode = 'landing' | 'guest_adult' | 'guest_child' | 'family_code' | 'google';

export interface MonitoredProfileSummary {
  name: string;
  role: 'parent' | 'child';
  avatar: string;
  points?: number;
  waterCount?: number;
}

export interface TrafficSessionRecord {
  visitorId: string;
  mode: TrafficMode;
  householdName: string;
  familyCode?: string;
  profileCount: number;
  profilesSummary: MonitoredProfileSummary[];
  firstSeenAt: string;
  lastSeenAt: string;
  visitCount: number;
  deviceType: string;
}

export interface LinkedFamilySummary {
  code: string;
  householdName: string;
  parentName: string;
  childCount: number;
  choreCount: number;
  updatedAt: string;
  profiles: MonitoredProfileSummary[];
}

export interface OwnerTrafficOverview {
  summary: {
    totalVisitors: number;
    todayVisits: number;
    activeLast24h: number;
    guestSessions: number;
    linkedFamilyRooms: number;
    monitoredProfiles: number;
  };
  dailyTraffic: Array<{ date: string; label: string; visits: number }>;
  recentSessions: TrafficSessionRecord[];
  linkedFamilies: LinkedFamilySummary[];
}

const VISITOR_ID_STORAGE_KEY = 'choresnap_anon_visitor_id';

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(VISITOR_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `v_${Date.now().toString(36)}`;
  }
}

function detectDeviceType(): string {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  return 'Desktop';
}

export async function recordTrafficPing(params: {
  mode: TrafficMode;
  householdName?: string;
  familyCode?: string | null;
  profilesSummary?: MonitoredProfileSummary[];
  countAsNewVisit?: boolean;
}): Promise<void> {
  try {
    const visitorId = getOrCreateVisitorId();
    await fetch('/api/traffic/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorId,
        mode: params.mode,
        householdName: params.householdName || '',
        familyCode: params.familyCode || undefined,
        profilesSummary: params.profilesSummary || [],
        deviceType: detectDeviceType(),
        countAsNewVisit: Boolean(params.countAsNewVisit),
      }),
    });
  } catch {
    // Non-fatal telemetry ping
  }
}

export async function fetchOwnerTrafficOverview(user: User): Promise<OwnerTrafficOverview> {
  const idToken = await user.getIdToken();
  const res = await fetch('/api/traffic/overview', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not load traffic monitor data.');
  }
  return data as OwnerTrafficOverview;
}
