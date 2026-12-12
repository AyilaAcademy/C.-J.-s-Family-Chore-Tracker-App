import { Chore, CompletionRewardCard, Profile } from '../types';
import {
  loadLastRolloverDate,
  loadStreakLastDates,
  saveLastRolloverDate,
  saveStreakLastDates,
} from './storage';

/**
 * Returns local calendar date key in YYYY-MM-DD format so chores reset at midnight local time.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns Sunday-start week identifier key (YYYY-MM-DD of that week's Sunday)
 * so weekend/weekly chores reset consistently every new week.
 */
export function getLocalWeekKey(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay()); // Sunday of this week
  return getLocalDateKey(d);
}

/**
 * Extracts latest completion or review timestamp string from a chore if available.
 */
function getLastCompletionDate(chore: Chore): Date | null {
  const rawTs =
    chore.currentSubmission?.reviewedAt ||
    chore.currentSubmission?.submittedAt ||
    chore.history?.[0]?.reviewedAt ||
    chore.history?.[0]?.submittedAt;
  if (!rawTs) return null;
  const parsed = new Date(rawTs);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Determines if a completed recurring chore should reset back to 'todo' for the new period.
 * Never resets chores that are currently 'pending_approval' or 'needs_redo'.
 */
export function shouldChoreReset(
  chore: Chore,
  now: Date = new Date(),
  lastRolloverDate?: string | null,
  forceDailyReset = false
): boolean {
  if (chore.status !== 'completed') return false;
  if (chore.frequency === 'as_needed') return false;

  const todayKey = getLocalDateKey(now);
  const currentWeekKey = getLocalWeekKey(now);
  const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
  const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;

  const lastCompleted = getLastCompletionDate(chore);
  const completedDateKey = lastCompleted ? getLocalDateKey(lastCompleted) : null;
  const completedWeekKey = lastCompleted ? getLocalWeekKey(lastCompleted) : null;

  if (forceDailyReset && (chore.frequency === 'daily' || chore.frequency === 'school_days')) {
    return true;
  }

  if (chore.frequency === 'daily') {
    if (completedDateKey) {
      return completedDateKey < todayKey;
    }
    return Boolean(lastRolloverDate && lastRolloverDate < todayKey);
  }

  if (chore.frequency === 'school_days') {
    if (!isWeekday) return false;
    if (completedDateKey) {
      return completedDateKey < todayKey;
    }
    return Boolean(lastRolloverDate && lastRolloverDate < todayKey);
  }

  if (chore.frequency === 'weekend') {
    if (completedWeekKey) {
      return completedWeekKey < currentWeekKey;
    }
    return Boolean(
      lastRolloverDate && getLocalWeekKey(new Date(`${lastRolloverDate}T12:00:00`)) < currentWeekKey
    );
  }

  return false;
}

export interface ChoreRolloverResult {
  updatedChores: Chore[];
  resetChores: Chore[];
  didReset: boolean;
  todayKey: string;
}

/**
 * Performs recurring chore rollover across the household checklist while preserving photo proof history.
 */
export function evaluateRecurringChoreRollover(
  chores: Chore[],
  forceDailyReset = false,
  now: Date = new Date()
): ChoreRolloverResult {
  const todayKey = getLocalDateKey(now);
  const lastRolloverDate = loadLastRolloverDate();
  const resetChores: Chore[] = [];

  const updatedChores = chores.map((chore) => {
    if (!shouldChoreReset(chore, now, lastRolloverDate, forceDailyReset)) {
      return chore;
    }
    const resetChore: Chore = {
      ...chore,
      status: 'todo',
      currentSubmission: undefined,
      completedWithoutPhoto: false,
    };
    resetChores.push(resetChore);
    return resetChore;
  });

  if (resetChores.length > 0 || !lastRolloverDate || lastRolloverDate < todayKey) {
    saveLastRolloverDate(todayKey);
  }

  return {
    updatedChores,
    resetChores,
    didReset: resetChores.length > 0,
    todayKey,
  };
}

export interface StreakProgressResult {
  nextStreakDays: number;
  streakIncremented: boolean;
  bonusPoints: number;
  milestoneLabel: string | null;
}

const STREAK_MILESTONES: Record<number, { bonus: number; label: string }> = {
  3: { bonus: 25, label: '3-Day Ignition Streak Bonus' },
  7: { bonus: 75, label: '7-Day Grand Tourer Streak Bonus' },
  14: { bonus: 150, label: '14-Day Concours Champion Bonus' },
  21: { bonus: 200, label: '21-Day Pit Crew Legend Bonus' },
  30: { bonus: 300, label: '30-Day Immortal Concours Bonus' },
};

/**
 * Increments a child's streak once per local calendar day and calculates automatic milestone Dragon Point bonuses.
 */
export function recordDailyStreakProgress(
  profile: Profile,
  now: Date = new Date()
): StreakProgressResult {
  const todayKey = getLocalDateKey(now);
  const streakDates = loadStreakLastDates();
  const lastStreakDate = streakDates[profile.id];

  if (lastStreakDate === todayKey) {
    return {
      nextStreakDays: profile.streakDays || 1,
      streakIncremented: false,
      bonusPoints: 0,
      milestoneLabel: null,
    };
  }

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);

  // Preserve consecutive streak if active yesterday or initializing from existing seeded streak
  const nextStreak =
    !lastStreakDate || lastStreakDate === yesterdayKey
      ? (profile.streakDays || 0) + 1
      : 1;

  streakDates[profile.id] = todayKey;
  saveStreakLastDates(streakDates);

  const milestone = STREAK_MILESTONES[nextStreak];
  return {
    nextStreakDays: nextStreak,
    streakIncremented: true,
    bonusPoints: milestone ? milestone.bonus : 0,
    milestoneLabel: milestone ? milestone.label : null,
  };
}

/**
 * Computes next streak milestone goal & remaining days for a child profile.
 */
export function getNextStreakMilestone(streakDays: number): {
  targetDays: number;
  bonusPoints: number;
  daysRemaining: number;
} {
  const thresholds = [3, 7, 14, 21, 30];
  const nextTarget = thresholds.find((t) => t > streakDays) || Math.ceil((streakDays + 1) / 30) * 30;
  const bonus = STREAK_MILESTONES[nextTarget]?.bonus || 300;
  return {
    targetDays: nextTarget,
    bonusPoints: bonus,
    daysRemaining: Math.max(1, nextTarget - streakDays),
  };
}

/**
 * Summarizes a child's weekly chore completions and allowance settlement readiness.
 */
export function getWeeklyAllowanceSummary(
  kid: Profile,
  chores: Chore[],
  rewardCards: CompletionRewardCard[],
  now: Date = new Date()
) {
  const currentWeekKey = getLocalWeekKey(now);
  const cardsThisWeek = rewardCards.filter((rc) => {
    if (rc.profileId !== kid.id && rc.profileId !== 'all') return false;
    if (!rc.date) return false;
    const d = new Date(`${rc.date}T12:00:00`);
    return !Number.isNaN(d.getTime()) && getLocalWeekKey(d) === currentWeekKey;
  });

  const settledThisWeek = Boolean(
    kid.lastCashOutDate &&
      (() => {
        const d = new Date(`${kid.lastCashOutDate}T12:00:00`);
        return !Number.isNaN(d.getTime()) && getLocalWeekKey(d) === currentWeekKey;
      })()
  );

  const kidChores = chores.filter(
    (c) => c.assignedToProfileId === kid.id || c.assignedToProfileId === 'all'
  );
  const completedChores = kidChores.filter((c) => c.status === 'completed');
  const cardChoreIds = new Set(cardsThisWeek.map((c) => c.choreId));
  const missingCompletedChores = completedChores.filter((c) => !cardChoreIds.has(c.id));

  const weeklyPointsFromCards = cardsThisWeek.reduce((acc, c) => acc + (c.pointsEarned || 0), 0);
  const missingPoints = missingCompletedChores.reduce((acc, c) => acc + (c.points || 0), 0);

  return {
    completedThisWeekCount: Math.max(cardsThisWeek.length + missingCompletedChores.length, completedChores.length),
    weeklyPointsEarned: weeklyPointsFromCards + missingPoints,
    settledThisWeek,
    currentWeekKey,
  };
}
