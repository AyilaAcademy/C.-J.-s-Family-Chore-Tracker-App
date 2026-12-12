import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTACT_FILE = path.join(__dirname, 'contact-messages.json');
const FAMILY_LINK_FILE = path.join(__dirname, 'family-link-rooms.json');
const TRAFFIC_FILE = path.join(__dirname, 'app-traffic-log.json');
const OWNER_EMAIL = 'ashley70239@gmail.com';
const FIREBASE_PROJECT_ID = 'smiling-pier-chl8x';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Generous body limit for chore photo proofs and camera uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// CORS headers for PWA assets and cross-device sync
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Explicitly serve public files (icons, manifest.json, sw.js, apple-touch-icon.png)
const publicDir = path.join(__dirname, 'public');
app.use(
  express.static(publicDir, {
    setHeaders: (res, filePath) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      if (filePath.endsWith('sw.js')) {
        res.setHeader('Service-Worker-Allowed', '/');
        res.setHeader('Cache-Control', 'no-cache');
      } else if (filePath.endsWith('manifest.json')) {
        res.setHeader('Content-Type', 'application/manifest+json');
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

// Helper to read JSON data safely
function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
  }
  return fallback;
}

// Helper to write JSON data safely
function writeJsonFile<T>(filePath: string, data: T): boolean {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
    return false;
  }
}

function isStockMockPhoto(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes('chore_clean_bedroom') ||
    url.includes('chore_clean_livingroom') ||
    url.includes('chore_clean_dishes') ||
    url.includes('chore_folded_laundry') ||
    url.includes('unsplash.com')
  );
}

function sanitizeChore(chore: any): any {
  if (!chore || typeof chore !== 'object') return chore;
  const updated = { ...chore };
  if (isStockMockPhoto(updated.currentSubmission?.photoUrl)) {
    delete updated.currentSubmission;
    if (updated.status === 'pending_approval') {
      updated.status = 'todo';
    }
  }
  if (Array.isArray(updated.history)) {
    updated.history = updated.history.filter(
      (h: any) => h && h.photoUrl && !isStockMockPhoto(h.photoUrl)
    );
  }
  return updated;
}

function sanitizeNotification(notif: any): any | null {
  if (!notif || typeof notif !== 'object' || !notif.id) return null;
  if (isStockMockPhoto(notif.photoUrl)) return null;
  return notif;
}

function sanitizeRewardCard(card: any): any {
  if (!card || typeof card !== 'object') return card;
  if (isStockMockPhoto(card.photoUrl)) {
    const copy = { ...card };
    delete copy.photoUrl;
    return copy;
  }
  return card;
}

function getChoreActivityTime(chore: any): number {
  if (!chore) return 0;
  const dates: number[] = [];
  if (chore.currentSubmission?.reviewedAt) dates.push(Date.parse(chore.currentSubmission.reviewedAt) || 0);
  if (chore.currentSubmission?.submittedAt) dates.push(Date.parse(chore.currentSubmission.submittedAt) || 0);
  if (Array.isArray(chore.history) && chore.history[0]) {
    if (chore.history[0].reviewedAt) dates.push(Date.parse(chore.history[0].reviewedAt) || 0);
    if (chore.history[0].submittedAt) dates.push(Date.parse(chore.history[0].submittedAt) || 0);
  }
  return dates.length > 0 ? Math.max(...dates) : 0;
}

function mergeChores(existingList: any[] = [], incomingList: any[] = [], deletedIds: string[] = []): any[] {
  const deletedSet = new Set(deletedIds || []);
  const map = new Map<string, any>();

  for (const raw of existingList) {
    const c = sanitizeChore(raw);
    if (!c?.id || deletedSet.has(c.id)) continue;
    map.set(c.id, c);
  }

  for (const rawInc of incomingList) {
    const inc = sanitizeChore(rawInc);
    if (!inc?.id || deletedSet.has(inc.id)) continue;

    const prev = map.get(inc.id);
    if (!prev) {
      map.set(inc.id, inc);
      continue;
    }

    // Merge history cleanly by id
    const histMap = new Map<string, any>();
    for (const h of [...(inc.history || []), ...(prev.history || [])]) {
      if (h?.id && h.photoUrl && !isStockMockPhoto(h.photoUrl) && !histMap.has(h.id)) {
        histMap.set(h.id, h);
      }
    }
    const mergedHistory = Array.from(histMap.values()).sort(
      (a, b) => (Date.parse(b.submittedAt) || 0) - (Date.parse(a.submittedAt) || 0)
    );

    const prevTime = getChoreActivityTime(prev);
    const incTime = getChoreActivityTime(inc);

    // Protect an unreviewed pending photo proof on the server from being clobbered by a stale device
    const prevHasPendingProof =
      prev.status === 'pending_approval' && !!prev.currentSubmission?.photoUrl;
    const incHasNoReviewOrSubmission =
      inc.status === 'todo' && !inc.currentSubmission?.photoUrl && incTime <= prevTime;

    let winner = inc;
    if (prevHasPendingProof && incHasNoReviewOrSubmission) {
      winner = prev;
    } else if (prevTime > incTime) {
      winner = prev;
    }

    map.set(inc.id, {
      ...winner,
      history: mergedHistory,
    });
  }

  return Array.from(map.values());
}

function mergeNotifications(
  existingList: any[] = [],
  incomingList: any[] = [],
  clearNotifications?: boolean
): any[] {
  if (clearNotifications) return [];
  const map = new Map<string, any>();

  for (const raw of existingList) {
    const n = sanitizeNotification(raw);
    if (n) map.set(n.id, n);
  }

  for (const raw of incomingList) {
    const n = sanitizeNotification(raw);
    if (!n) continue;
    const prev = map.get(n.id);
    map.set(n.id, prev ? { ...n, read: Boolean(prev.read || n.read) } : n);
  }

  return Array.from(map.values())
    .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0))
    .slice(0, 100);
}

function mergeRewardCards(existingList: any[] = [], incomingList: any[] = []): any[] {
  const map = new Map<string, any>();
  for (const raw of [...incomingList, ...existingList]) {
    const c = sanitizeRewardCard(raw);
    if (c?.id && !map.has(c.id)) {
      map.set(c.id, c);
    }
  }
  return Array.from(map.values());
}

// Disable caching on all /api/* endpoints for real-time cross-device sync
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: "AyilaAcademy Inc. - C. J.'s Family Chore Tracker",
  });
});

// Legacy unauthenticated local-file sync endpoints are disabled for multi-family privacy.
// All household state is isolated per family in authenticated Firebase Cloud Firestore.
app.get('/api/household', (_req, res) => {
  return res.json({
    initialized: false,
    data: null,
    deprecated: true,
    message: 'Sign in with Google to access your private family household.',
  });
});

app.post('/api/household', (_req, res) => {
  return res.status(403).json({
    error: 'Legacy unauthenticated household sync is disabled. Please use Firebase Cloud Sync.',
  });
});

app.post('/api/chore-proof', (_req, res) => {
  return res.status(403).json({
    error: 'Legacy unauthenticated chore proof upload is disabled. Please use Firebase Cloud Sync.',
  });
});

// =============================================================================
// PRIVATE FAMILY LINK CODE SYNC (Optional Account Linking Without Google Sign-In)
// Completely isolated from Firebase Cloud households; requires an 8-char random code.
// =============================================================================
const FAMILY_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FAMILY_CODE_REGEX = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;

interface FamilyLinkRoomRecord {
  code: string;
  householdName: string;
  profiles: any[];
  chores: any[];
  rewards: any[];
  rewardCards: any[];
  notifications: any[];
  clockTime: string;
  createdAt: string;
  updatedAt: string;
}

function normalizeFamilyCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length !== 8) return null;
  const formatted = `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`;
  return FAMILY_CODE_REGEX.test(formatted) ? formatted : null;
}

function generateUniqueFamilyCode(existingRooms: Record<string, FamilyLinkRoomRecord>): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    const bytes = crypto.randomBytes(8);
    let raw = '';
    for (let i = 0; i < 8; i++) {
      raw += FAMILY_CODE_ALPHABET[bytes[i] % FAMILY_CODE_ALPHABET.length];
    }
    const candidate = `${raw.slice(0, 4)}-${raw.slice(4)}`;
    if (!existingRooms[candidate]) return candidate;
  }
  const fallback = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${fallback.slice(0, 4)}-${fallback.slice(4)}`;
}

function stripParentSecretsFromProfiles(profiles: any[] = []): any[] {
  return profiles.map((p) => {
    if (!p || typeof p !== 'object') return p;
    if (p.role === 'parent') {
      const copy = { ...p };
      delete copy.pin;
      delete copy.notificationEmail;
      delete copy.notificationPhone;
      return copy;
    }
    return p;
  });
}

function mergeFamilyProfiles(existingList: any[] = [], incomingList: any[] = []): any[] {
  const map = new Map<string, any>();
  for (const p of existingList) {
    if (p?.id) map.set(p.id, p);
  }
  for (const inc of incomingList) {
    if (!inc?.id) continue;
    const prev = map.get(inc.id);
    if (!prev) {
      map.set(inc.id, inc);
      continue;
    }
    const merged: any = {
      ...prev,
      ...inc,
      // Preserve parent PIN if incoming payload stripped it (e.g., from a child device sync)
      pin: inc.pin !== undefined && inc.pin !== '' ? inc.pin : prev.pin,
      notificationEmail: inc.notificationEmail || prev.notificationEmail,
      notificationPhone: inc.notificationPhone || prev.notificationPhone,
    };
    // Keep the freshest daily water slots (or combine if same day & incoming omitted them)
    if (prev.waterGlassesDate && inc.waterGlassesDate) {
      if (prev.waterGlassesDate > inc.waterGlassesDate) {
        merged.waterGlassesDate = prev.waterGlassesDate;
        merged.waterGlassesSlots = prev.waterGlassesSlots;
      } else {
        merged.waterGlassesDate = inc.waterGlassesDate;
        merged.waterGlassesSlots = inc.waterGlassesSlots ?? prev.waterGlassesSlots;
      }
    } else if (!inc.waterGlassesDate && prev.waterGlassesDate) {
      merged.waterGlassesDate = prev.waterGlassesDate;
      merged.waterGlassesSlots = prev.waterGlassesSlots;
    }
    map.set(inc.id, merged);
  }
  return Array.from(map.values());
}

function readFamilyRooms(): Record<string, FamilyLinkRoomRecord> {
  return readJsonFile<Record<string, FamilyLinkRoomRecord>>(FAMILY_LINK_FILE, {});
}

function writeFamilyRooms(rooms: Record<string, FamilyLinkRoomRecord>): boolean {
  // Keep at most 400 most recently updated rooms to bound disk usage
  const entries = Object.entries(rooms);
  if (entries.length > 400) {
    entries.sort((a, b) => (Date.parse(b[1]?.updatedAt || '') || 0) - (Date.parse(a[1]?.updatedAt || '') || 0));
    const trimmed: Record<string, FamilyLinkRoomRecord> = {};
    for (const [k, v] of entries.slice(0, 400)) {
      trimmed[k] = v;
    }
    return writeJsonFile(FAMILY_LINK_FILE, trimmed);
  }
  return writeJsonFile(FAMILY_LINK_FILE, rooms);
}

// Create a private code-linked family room (no Google Sign-In required)
app.post('/api/family-link/create', (req, res) => {
  const householdName =
    typeof req.body?.householdName === 'string' && req.body.householdName.trim()
      ? req.body.householdName.trim().slice(0, 100)
      : 'Family Household';
  const profiles = Array.isArray(req.body?.profiles) ? req.body.profiles.slice(0, 30) : [];
  if (profiles.length === 0) {
    return res.status(400).json({ error: 'At least one family profile is required to create a Family Link Code.' });
  }

  const chores = Array.isArray(req.body?.chores) ? req.body.chores.map(sanitizeChore).slice(0, 250) : [];
  const rewards = Array.isArray(req.body?.rewards) ? req.body.rewards.slice(0, 100) : [];
  const rewardCards = Array.isArray(req.body?.rewardCards)
    ? req.body.rewardCards.map(sanitizeRewardCard).slice(0, 200)
    : [];
  const notifications = Array.isArray(req.body?.notifications)
    ? req.body.notifications.map(sanitizeNotification).filter(Boolean).slice(0, 100)
    : [];
  const clockTime = typeof req.body?.clockTime === 'string' ? req.body.clockTime.slice(0, 10) : '08:30';

  const rooms = readFamilyRooms();
  const code = generateUniqueFamilyCode(rooms);
  const nowIso = new Date().toISOString();

  rooms[code] = {
    code,
    householdName,
    profiles,
    chores,
    rewards,
    rewardCards,
    notifications,
    clockTime,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  if (!writeFamilyRooms(rooms)) {
    return res.status(500).json({ error: 'Could not save Family Link room. Please try again.' });
  }

  return res.json({
    code,
    householdName,
    updatedAt: nowIso,
  });
});

// Lookup minimal non-sensitive roster for joining a family with an 8-char Family Link Code
app.post('/api/family-link/lookup', (req, res) => {
  const code = normalizeFamilyCode(req.body?.code);
  if (!code) {
    return res.status(400).json({ error: 'Please enter a valid 8-character Family Code (example: K7M9-P4R2).' });
  }

  const rooms = readFamilyRooms();
  const room = rooms[code];
  if (!room) {
    return res.status(404).json({ error: 'Family Code not found. Please double-check the code with your parent.' });
  }

  const parentProfile = (room.profiles || []).find((p) => p?.role === 'parent');
  const childProfiles = (room.profiles || [])
    .filter((p) => p?.role === 'child' && !p?.isGuest)
    .map((p) => ({
      id: String(p.id),
      name: String(p.name || 'Child Driver'),
      avatar: String(p.avatar || '🚗'),
      color: String(p.color || 'blue'),
    }));

  return res.json({
    found: true,
    code,
    householdName: room.householdName,
    parentName: parentProfile?.name || 'Parent',
    hasParentPin: Boolean(parentProfile?.pin && String(parentProfile.pin).trim().length > 0),
    childProfiles,
  });
});

// Join a code-linked family as a Child (pick profile) or Co-Parent (verifies Parent PIN if set)
app.post('/api/family-link/join', (req, res) => {
  const code = normalizeFamilyCode(req.body?.code);
  const role = req.body?.role === 'parent' ? 'parent' : 'child';
  if (!code) {
    return res.status(400).json({ error: 'Please enter a valid 8-character Family Code.' });
  }

  const rooms = readFamilyRooms();
  const room = rooms[code];
  if (!room) {
    return res.status(404).json({ error: 'Family Code not found. Check the code and try again.' });
  }

  const parentProfile = (room.profiles || []).find((p) => p?.role === 'parent');
  const childProfiles = (room.profiles || []).filter((p) => p?.role === 'child' && !p?.isGuest);

  if (role === 'parent') {
    const expectedPin = parentProfile?.pin ? String(parentProfile.pin).trim() : '';
    const suppliedPin = typeof req.body?.parentPin === 'string' ? req.body.parentPin.trim() : '';
    if (expectedPin && suppliedPin !== expectedPin) {
      return res.status(403).json({ error: 'Incorrect Parent PIN. Please try again.' });
    }
    return res.json({
      authorized: true,
      code,
      role: 'parent',
      linkedProfileId: null,
      householdName: room.householdName,
      data: {
        householdName: room.householdName,
        profiles: room.profiles,
        chores: room.chores,
        rewards: room.rewards,
        rewardCards: room.rewardCards,
        notifications: room.notifications,
        clockTime: room.clockTime,
        updatedAt: room.updatedAt,
      },
    });
  }

  // Child join
  const requestedChildId = typeof req.body?.childProfileId === 'string' ? req.body.childProfileId : '';
  const targetChild =
    childProfiles.find((c) => c.id === requestedChildId) || (childProfiles.length === 1 ? childProfiles[0] : null);

  if (!targetChild) {
    return res.status(400).json({ error: 'Please select your Child Driver profile to join.' });
  }

  return res.json({
    authorized: true,
    code,
    role: 'child',
    linkedProfileId: targetChild.id,
    householdName: room.householdName,
    data: {
      householdName: room.householdName,
      profiles: stripParentSecretsFromProfiles(room.profiles),
      chores: room.chores,
      rewards: room.rewards,
      rewardCards: room.rewardCards,
      notifications: room.notifications,
      clockTime: room.clockTime,
      updatedAt: room.updatedAt,
    },
  });
});

// Fetch latest synced state for a Family Link Code room
app.get('/api/family-link/:code', (req, res) => {
  const code = normalizeFamilyCode(req.params.code);
  if (!code) {
    return res.status(400).json({ error: 'Invalid Family Code format.' });
  }
  const rooms = readFamilyRooms();
  const room = rooms[code];
  if (!room) {
    return res.status(404).json({ error: 'Family Link room not found.' });
  }
  return res.json({
    code,
    data: {
      householdName: room.householdName,
      profiles: room.profiles,
      chores: room.chores,
      rewards: room.rewards,
      rewardCards: room.rewardCards,
      notifications: room.notifications,
      clockTime: room.clockTime,
      updatedAt: room.updatedAt,
    },
  });
});

// Push & merge updates into a Family Link Code room
app.put('/api/family-link/:code', (req, res) => {
  const code = normalizeFamilyCode(req.params.code);
  if (!code) {
    return res.status(400).json({ error: 'Invalid Family Code format.' });
  }
  const rooms = readFamilyRooms();
  const existing = rooms[code];
  if (!existing) {
    return res.status(404).json({ error: 'Family Link room not found.' });
  }

  const deletedChoreIds = Array.isArray(req.body?.deletedChoreIds)
    ? req.body.deletedChoreIds.filter((id: any) => typeof id === 'string')
    : [];

  const nextHouseholdName =
    typeof req.body?.householdName === 'string' && req.body.householdName.trim()
      ? req.body.householdName.trim().slice(0, 100)
      : existing.householdName;

  const mergedProfiles = Array.isArray(req.body?.profiles)
    ? mergeFamilyProfiles(existing.profiles, req.body.profiles.slice(0, 30))
    : existing.profiles;

  const mergedChores = Array.isArray(req.body?.chores)
    ? mergeChores(existing.chores, req.body.chores.slice(0, 250), deletedChoreIds)
    : existing.chores;

  const mergedRewards = Array.isArray(req.body?.rewards) && req.body.rewards.length > 0
    ? req.body.rewards.slice(0, 100)
    : existing.rewards;

  const mergedRewardCards = Array.isArray(req.body?.rewardCards)
    ? mergeRewardCards(existing.rewardCards, req.body.rewardCards.slice(0, 200))
    : existing.rewardCards;

  const mergedNotifications = Array.isArray(req.body?.notifications)
    ? mergeNotifications(existing.notifications, req.body.notifications.slice(0, 100))
    : existing.notifications;

  const nextClockTime =
    typeof req.body?.clockTime === 'string' && req.body.clockTime.trim()
      ? req.body.clockTime.trim().slice(0, 10)
      : existing.clockTime;

  const nowIso = new Date().toISOString();
  const updated: FamilyLinkRoomRecord = {
    ...existing,
    householdName: nextHouseholdName,
    profiles: mergedProfiles,
    chores: mergedChores,
    rewards: mergedRewards,
    rewardCards: mergedRewardCards,
    notifications: mergedNotifications,
    clockTime: nextClockTime,
    updatedAt: nowIso,
  };

  rooms[code] = updated;
  writeFamilyRooms(rooms);

  return res.json({
    code,
    data: {
      householdName: updated.householdName,
      profiles: updated.profiles,
      chores: updated.chores,
      rewards: updated.rewards,
      rewardCards: updated.rewardCards,
      notifications: updated.notifications,
      clockTime: updated.clockTime,
      updatedAt: updated.updatedAt,
    },
  });
});

// =============================================================================
// OWNER-ONLY APP TRAFFIC & PROFILE MONITOR
// =============================================================================
interface TrafficLogStore {
  dailyCounts: Record<string, number>;
  sessions: Record<
    string,
    {
      visitorId: string;
      mode: string;
      householdName: string;
      familyCode?: string;
      profileCount: number;
      profilesSummary: Array<{ name: string; role: string; avatar: string; points?: number; waterCount?: number }>;
      firstSeenAt: string;
      lastSeenAt: string;
      visitCount: number;
      deviceType: string;
    }
  >;
}

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Could not fetch Firebase signing certificates');
  }
  const certs = (await resp.json()) as Record<string, string>;
  cachedGoogleCerts = {
    certs,
    expiresAt: Date.now() + 60 * 60 * 1000, // Cache for 1 hour
  };
  return certs;
}

async function verifyOwnerFirebaseToken(authHeader?: string): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const nowSec = Math.floor(Date.now() / 1000);

    if (header?.alg !== 'RS256' || !header?.kid) return false;
    if (payload?.aud !== FIREBASE_PROJECT_ID) return false;
    if (payload?.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return false;
    if (typeof payload?.exp !== 'number' || payload.exp <= nowSec) return false;
    if (typeof payload?.email !== 'string' || payload.email.trim().toLowerCase() !== OWNER_EMAIL) {
      return false;
    }

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) return false;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const sig = Buffer.from(parts[2], 'base64url');
    return verifier.verify(certPem, sig);
  } catch (err) {
    console.warn('[Owner Token Verify]', err);
    return false;
  }
}

function getServerDateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readTrafficLog(): TrafficLogStore {
  return readJsonFile<TrafficLogStore>(TRAFFIC_FILE, { dailyCounts: {}, sessions: {} });
}

function writeTrafficLog(store: TrafficLogStore): void {
  const entries = Object.entries(store.sessions || {});
  if (entries.length > 500) {
    entries.sort((a, b) => (Date.parse(b[1]?.lastSeenAt || '') || 0) - (Date.parse(a[1]?.lastSeenAt || '') || 0));
    const trimmed: TrafficLogStore['sessions'] = {};
    for (const [k, v] of entries.slice(0, 500)) {
      trimmed[k] = v;
    }
    store.sessions = trimmed;
  }
  writeJsonFile(TRAFFIC_FILE, store);
}

// Lightweight anonymous visit ping (captures guests, Family Code households, and app opens)
app.post('/api/traffic/ping', (req, res) => {
  const rawVisitorId =
    typeof req.body?.visitorId === 'string'
      ? req.body.visitorId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
      : '';
  if (!rawVisitorId) {
    return res.status(400).json({ error: 'visitorId required' });
  }

  const allowedModes = new Set(['landing', 'guest_adult', 'guest_child', 'family_code', 'google']);
  const mode = allowedModes.has(req.body?.mode) ? String(req.body.mode) : 'landing';
  const householdName =
    typeof req.body?.householdName === 'string' ? req.body.householdName.trim().slice(0, 80) : '';
  const familyCode = normalizeFamilyCode(req.body?.familyCode) || undefined;
  const deviceType =
    typeof req.body?.deviceType === 'string' ? req.body.deviceType.trim().slice(0, 24) : 'Web';
  const countAsNewVisit = Boolean(req.body?.countAsNewVisit);

  const rawProfiles = Array.isArray(req.body?.profilesSummary) ? req.body.profilesSummary.slice(0, 12) : [];
  const profilesSummary = rawProfiles
    .filter((p: any) => p && typeof p.name === 'string' && p.name.trim())
    .map((p: any) => ({
      name: String(p.name).trim().slice(0, 40),
      role: p.role === 'parent' ? 'parent' : 'child',
      avatar: typeof p.avatar === 'string' ? p.avatar.slice(0, 8) : '🚗',
      points: typeof p.points === 'number' ? Math.max(0, Math.round(p.points)) : undefined,
      waterCount: typeof p.waterCount === 'number' ? Math.max(0, Math.min(8, Math.round(p.waterCount))) : undefined,
    }));

  const store = readTrafficLog();
  const todayKey = getServerDateKey();
  const nowIso = new Date().toISOString();
  const existing = store.sessions[rawVisitorId];

  const shouldIncrementVisit = !existing || countAsNewVisit;
  if (shouldIncrementVisit) {
    store.dailyCounts[todayKey] = (store.dailyCounts[todayKey] || 0) + 1;
  }

  store.sessions[rawVisitorId] = {
    visitorId: rawVisitorId,
    mode: mode === 'landing' && existing && existing.mode !== 'landing' ? existing.mode : mode,
    householdName: householdName || existing?.householdName || '',
    familyCode: familyCode || existing?.familyCode,
    profileCount: profilesSummary.length || existing?.profileCount || 0,
    profilesSummary: profilesSummary.length > 0 ? profilesSummary : existing?.profilesSummary || [],
    firstSeenAt: existing?.firstSeenAt || nowIso,
    lastSeenAt: nowIso,
    visitCount: (existing?.visitCount || 0) + (shouldIncrementVisit ? 1 : 0),
    deviceType: deviceType || existing?.deviceType || 'Web',
  };

  writeTrafficLog(store);
  return res.json({ ok: true });
});

// Owner-only Traffic & Profile Monitor overview (requires verified Owner Firebase ID token)
app.get('/api/traffic/overview', async (req, res) => {
  const isOwner = await verifyOwnerFirebaseToken(req.headers.authorization);
  if (!isOwner) {
    return res.status(403).json({ error: 'Owner authorization required to view app traffic.' });
  }

  const store = readTrafficLog();
  const rooms = readFamilyRooms();
  const todayKey = getServerDateKey();
  const nowMs = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;

  const sessionsList = Object.values(store.sessions || {}).sort(
    (a, b) => (Date.parse(b.lastSeenAt) || 0) - (Date.parse(a.lastSeenAt) || 0)
  );

  const linkedFamilies = Object.values(rooms)
    .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0))
    .map((room) => {
      const parent = (room.profiles || []).find((p) => p?.role === 'parent');
      const safeProfiles = (room.profiles || []).map((p) => ({
        name: String(p?.name || 'Driver'),
        role: p?.role === 'parent' ? 'parent' : 'child',
        avatar: String(p?.avatar || '🚗'),
        points: typeof p?.points === 'number' ? p.points : 0,
      }));
      return {
        code: room.code,
        householdName: room.householdName,
        parentName: parent?.name || 'Parent',
        childCount: safeProfiles.filter((p) => p.role === 'child').length,
        choreCount: Array.isArray(room.chores) ? room.chores.length : 0,
        updatedAt: room.updatedAt,
        profiles: safeProfiles,
      };
    });

  // Build 7-day traffic array
  const dailyTraffic: Array<{ date: string; label: string; visits: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(nowMs - i * oneDayMs);
    const key = getServerDateKey(d);
    const label = d.toLocaleDateString([], { weekday: 'short' });
    dailyTraffic.push({
      date: key,
      label,
      visits: store.dailyCounts[key] || 0,
    });
  }

  const activeLast24h = sessionsList.filter((s) => nowMs - (Date.parse(s.lastSeenAt) || 0) <= oneDayMs).length;
  const guestSessions = sessionsList.filter(
    (s) => s.mode === 'guest_adult' || s.mode === 'guest_child' || s.mode === 'family_code'
  ).length;
  const linkedProfilesCount = linkedFamilies.reduce((sum, f) => sum + f.profiles.length, 0);
  const unlinkedGuestProfilesCount = sessionsList
    .filter((s) => !s.familyCode && (s.mode === 'guest_adult' || s.mode === 'guest_child'))
    .reduce((sum, s) => sum + (s.profileCount || 0), 0);

  return res.json({
    summary: {
      totalVisitors: sessionsList.length,
      todayVisits: store.dailyCounts[todayKey] || 0,
      activeLast24h,
      guestSessions,
      linkedFamilyRooms: linkedFamilies.length,
      monitoredProfiles: linkedProfilesCount + unlinkedGuestProfilesCount,
    },
    dailyTraffic,
    recentSessions: sessionsList.slice(0, 80),
    linkedFamilies: linkedFamilies.slice(0, 80),
  });
});

// POST Contact message / App support inquiry for Ashley Ragland & AyilaAcademy Inc.
app.post('/api/contact', (req, res) => {
  const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 254) : '';
  const rawSubject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 160) : '';
  const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
  const rawProfileName = typeof req.body?.profileName === 'string' ? req.body.profileName.trim().slice(0, 80) : '';

  if (!rawMessage || !rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return res.status(400).json({ error: 'A valid email and message are required' });
  }

  const messages = readJsonFile<any[]>(CONTACT_FILE, []);
  const newMsg = {
    id: `msg_${Date.now()}`,
    name: rawName || rawProfileName || 'Family Member',
    email: rawEmail,
    subject: rawSubject || 'App Inquiry / Support',
    message: rawMessage,
    profileName: rawProfileName || 'Driver',
    createdAt: new Date().toISOString(),
    status: 'new',
  };

  messages.unshift(newMsg);
  writeJsonFile(CONTACT_FILE, messages.slice(0, 200));

  return res.json({
    success: true,
    message: 'Message delivered to Ashley Ragland at Admin@AyilaAcademy.Net',
    id: newMsg.id,
  });
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[AyilaAcademy] Chore Tracker Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
