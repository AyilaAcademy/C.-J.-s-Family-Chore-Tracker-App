import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Chore, Profile, CompletionRewardCard } from '../types';
import {
  Sparkles,
  Flame,
  CheckCircle2,
  Camera,
  Clock,
  Zap,
  Wrench,
  Volume2,
  Square,
  Award,
} from 'lucide-react';
import { CAR_IMAGES, CLASSIC_CARS_COLLECTION, ClassicCarItem, INITIAL_CHORES } from '../constants/initialData';
import { DriverBadge } from './DriverBadge';
import { ChoreCategoryGroupList } from './ChoreCategoryGroupList';
import { WaterHydrationTracker } from './WaterHydrationTracker';
import { sound, resolveCarSoundProfile } from '../utils/sound';
import { getNextStreakMilestone } from '../utils/choreRecurrence';

const COMPLETED_CARS_FOR_CHILDREN: Record<string, string[]> = {
  profile_cj: ['mercedes_300sl_1957', 'shelby_cobra_1965'],
  profile_kk: ['jaguar_etype_1963', 'corvette_stingray_1963'],
  profile_eva: ['ferrari_250_tr_1958', 'porsche_356_1954'],
};

function normalizeCarId(carId?: string): string {
  if (!carId) return 'mercedes_300sl_1957';
  if (carId === 'jaguar_etype_1961') return 'jaguar_etype_1963';
  if (carId === 'aston_martin_db5_1964') return 'aston_martin_db4gt_1961';
  return carId;
}

interface KidDashboardProps {
  kidProfile: Profile;
  chores: Chore[];
  rewardCards?: CompletionRewardCard[];
  clockTime?: string;
  onSwitchToCalendar?: () => void;
  onOpenProofModal: (chore: Chore) => void;
  onOpenPolishUpload?: () => void;
  onOpenReviewModal: (chore: Chore) => void;
  onMarkSimpleDone: (choreId: string) => void;
  onChildQuickSubmit?: (choreId: string) => void;
  onToggleWaterGlass?: (profileId: string, slotId: string) => void;
  onToggleDone?: (choreId: string) => void;
  onSwitchToRewards: () => void;
  onSwitchToGallery: () => void;
  onSwitchToWorkshop?: () => void;
  onSetHeroCar?: (carImageUrl: string) => void;
  onOpenProfileModal?: () => void;
  heroCarImage?: string;
}

export const KidDashboard: React.FC<KidDashboardProps> = ({
  kidProfile,
  chores,
  rewardCards = [],
  onOpenProofModal,
  onOpenPolishUpload,
  onChildQuickSubmit,
  onToggleWaterGlass,
  onSwitchToRewards,
  onSwitchToGallery,
  onSwitchToWorkshop,
  onSetHeroCar,
  onOpenProfileModal,
  heroCarImage,
}) => {
  const isKkProfile =
    kidProfile.id === 'profile_kk' ||
    kidProfile.name.toLowerCase().includes('k. k') ||
    kidProfile.name.toLowerCase().includes('kk');
  const isCjProfile =
    kidProfile.id === 'profile_cj' ||
    kidProfile.name.toLowerCase().includes('c. j') ||
    kidProfile.name.toLowerCase().includes('cj');
  const isEvaProfile =
    kidProfile.id === 'profile_eva' ||
    kidProfile.name.toLowerCase().includes('eva');

  // Chores assigned to this kid, to all, or previewed for guest
  let kidChores = chores.filter((c) => {
    if (c.assignedToProfileId === kidProfile.id) return true;
    if (c.assignedToProfileId === 'all') return true;
    if (isKkProfile && (c.assignedToProfileId === 'profile_kk' || c.assignedToProfileId === 'profile_maya')) return true;
    if (isCjProfile && (c.assignedToProfileId === 'profile_cj' || (!c.assignedToProfileId && !kidProfile.isGuest))) return true;
    if (isEvaProfile && c.assignedToProfileId === 'profile_eva') return true;
    if (kidProfile.isGuest && (c.assignedToProfileId === 'profile_cj' || !c.assignedToProfileId)) return true;
    return false;
  });

  // Guarantee all canonical chores for K. K. exist in list
  if (isKkProfile) {
    const existingIds = new Set(kidChores.map((c) => c.id));
    const kkCanonical = INITIAL_CHORES.filter(
      (c) => c.assignedToProfileId === 'profile_kk' || c.assignedToProfileId === 'all'
    );
    kkCanonical.forEach((canon) => {
      if (!existingIds.has(canon.id)) {
        kidChores.push(canon);
        existingIds.add(canon.id);
      }
    });
  } else if (isCjProfile || kidProfile.isGuest) {
    const existingIds = new Set(kidChores.map((c) => c.id));
    const cjCanonical = INITIAL_CHORES.filter(
      (c) => c.assignedToProfileId === 'profile_cj' || c.assignedToProfileId === 'all'
    );
    cjCanonical.forEach((canon) => {
      if (!existingIds.has(canon.id)) {
        kidChores.push(canon);
        existingIds.add(canon.id);
      }
    });
  }

  // Deduplicate kidChores so that no duplicate chore keys can ever be rendered
  const seenIds = new Set<string>();
  const deduplicatedKidChores: Chore[] = [];
  for (const c of kidChores) {
    if (c && c.id && !seenIds.has(c.id)) {
      seenIds.add(c.id);
      deduplicatedKidChores.push(c);
    }
  }
  kidChores = deduplicatedKidChores;

  const redoChores = kidChores.filter((c) => c.status === 'needs_redo');
  const redoCount = redoChores.length;
  const completedCount = kidChores.filter((c) => c.status === 'completed').length;
  const pendingCount = kidChores.filter((c) => c.status === 'pending_approval').length;
  const totalCount = kidChores.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const rpmSpeed = Math.round(progressPercent * 85); // 0 to 8500 RPM

  const activeHeroBg = heroCarImage || CAR_IMAGES.classicGullwing;

  const formatClock = (time24: string) => {
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${m} ${ampm}`;
  };

  // Find next pending or todo chore by time (or any remaining todo/redo chore)
  const nextChore =
    kidChores.find((c) => c.status === 'todo' && c.scheduledClockTime) ||
    kidChores.find((c) => c.status === 'todo' || c.status === 'needs_redo');

  // Driveway Fleet Rev Station state
  const [revvingCarId, setRevvingCarId] = useState<string | null>(null);
  const [revRpm, setRevRpm] = useState<number>(950);
  const [isHornHonking, setIsHornHonking] = useState<boolean>(false);
  const revTimersRef = useRef<number[]>([]);

  const clearRevTimers = () => {
    revTimersRef.current.forEach((id) => window.clearTimeout(id));
    revTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearRevTimers();
      sound.stopEngineRev();
    };
  }, [kidProfile.id]);

  // Build this child's fleet: active project car + completed classics + any workshop builds
  const childFleet = useMemo(() => {
    let activeTargetId = normalizeCarId(kidProfile.targetCarId);
    try {
      const savedTarget = localStorage.getItem(`choresnap_workshop_target_${kidProfile.id}`);
      if (savedTarget) activeTargetId = normalizeCarId(savedTarget);
    } catch {}

    const completedIds = COMPLETED_CARS_FOR_CHILDREN[kidProfile.id] || [
      'mercedes_300sl_1957',
      'shelby_cobra_1965',
      'porsche_356_1954',
    ];

    const builtCarIds: string[] = [];
    const mountedCounts: Record<string, number> = {};

    CLASSIC_CARS_COLLECTION.forEach((car) => {
      if (car.id === 'classic_cockpit_interior' && car.id !== activeTargetId) return;
      try {
        const raw = localStorage.getItem(`choresnap_workshop_equipped_${kidProfile.id}_${car.id}`);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, string | null>;
          const count = Object.values(parsed).filter(Boolean).length;
          mountedCounts[car.id] = count;
          if (count > 0) builtCarIds.push(car.id);
        }
      } catch {}
    });

    const orderedUniqueIds: string[] = [];
    const pushUnique = (id: string) => {
      const norm = normalizeCarId(id);
      if (!orderedUniqueIds.includes(norm)) orderedUniqueIds.push(norm);
    };

    pushUnique(activeTargetId);
    completedIds.forEach(pushUnique);
    builtCarIds.forEach(pushUnique);

    return orderedUniqueIds
      .map((id) => {
        const car = CLASSIC_CARS_COLLECTION.find((c) => c.id === id);
        if (!car) return null;
        const isCompleted = completedIds.includes(id) || mountedCounts[id] === 8;
        const isActiveBuild = id === activeTargetId;
        const mountedCount = mountedCounts[id] ?? (isCompleted ? 8 : 0);
        const soundProfile = resolveCarSoundProfile(car.id);
        return {
          car,
          isCompleted,
          isActiveBuild,
          mountedCount,
          soundProfile,
        };
      })
      .filter(Boolean) as {
      car: ClassicCarItem;
      isCompleted: boolean;
      isActiveBuild: boolean;
      mountedCount: number;
      soundProfile: ReturnType<typeof resolveCarSoundProfile>;
    }[];
  }, [kidProfile.id, kidProfile.targetCarId]);

  const handleStopRev = () => {
    clearRevTimers();
    sound.stopEngineRev();
    setRevvingCarId(null);
    setRevRpm(950);
  };

  const handleRevFleetCar = (car: ClassicCarItem) => {
    if (revvingCarId === car.id) {
      handleStopRev();
      return;
    }

    clearRevTimers();
    setRevvingCarId(car.id);

    const { profile, durationMs } = sound.playEngineRevForCar(car.id, () => {
      clearRevTimers();
      setRevvingCarId(null);
      setRevRpm(950);
    });

    const redline = profile.redlineRpm;
    const midRpm = Math.round(redline * 0.72);
    const highRpm = Math.round(redline * 0.94);
    const blipRpm = Math.round(redline * 0.82);

    setRevRpm(midRpm);
    const scale = Math.max(0.55, Math.min(1.4, durationMs / 6500));

    revTimersRef.current = [
      window.setTimeout(() => setRevRpm(highRpm), Math.round(550 * scale)),
      window.setTimeout(() => setRevRpm(redline), Math.round(1450 * scale)),
      window.setTimeout(() => setRevRpm(blipRpm), Math.round(2700 * scale)),
      window.setTimeout(() => setRevRpm(highRpm), Math.round(3700 * scale)),
      window.setTimeout(() => setRevRpm(Math.round(redline * 0.48)), Math.round(5000 * scale)),
      window.setTimeout(() => {
        setRevRpm(950);
        setRevvingCarId(null);
      }, durationMs + 250),
    ];
  };

  const handleHonkFleetHorn = () => {
    if (isHornHonking) return;
    setIsHornHonking(true);
    sound.playClassicHorn();
    window.setTimeout(() => setIsHornHonking(false), 550);
  };

  const activeRevCar = revvingCarId ? childFleet.find((f) => f.car.id === revvingCarId) : null;

  return (
    <div className="space-y-6">
      {/* Guest Personalization Banner */}
      {kidProfile.isGuest && (
        <div className="rounded-xl bg-[#0B1B30] border border-amber-400/35 p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-xl shrink-0">
              🚗
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300 block">
                Guest Profile Active · 100 Dragon Points
              </span>
              <h3 className="text-base font-bold text-white font-serif mt-0.5">
                Welcome to C. J.&apos;s Family Chore Tracker
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
                Personalize with your name and classic car avatar to save your progress.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProfileModal}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950" />
            <span>Personalize Profile</span>
          </button>
        </div>
      )}

      {/* 1. Classic Luxury Motorcar Hero Card */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/30 bg-[#06101D] text-white">
        <div className="absolute inset-0 z-0">
          <img
            src={activeHeroBg}
            alt="Classic Motorcar Concours"
            className="w-full h-full object-cover object-center opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06101D] via-[#06101D]/80 to-[#06101D]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06101D]/90 via-[#06101D]/55 to-transparent" />
        </div>

        <div className="relative z-10 p-5 sm:p-7 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300/95">
                <span>Concours Classic</span>
                <span className="text-amber-500/60">·</span>
                <span className="tabular-nums">{kidProfile.streakDays}-Day Streak</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-serif flex items-center gap-2.5 flex-wrap">
                <span>
                  {kidProfile.id === 'profile_cj' || kidProfile.name.toLowerCase().includes('c. j') || kidProfile.name.toLowerCase().includes('cj')
                    ? "Let's Go, C.J."
                    : `Let's Go, ${kidProfile.name}`}
                </span>
                <DriverBadge profile={kidProfile} size="md" />
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Complete your scheduled chores by the clock, upload a detailing check photo for Mom, and earn gold-seal reward cards.
              </p>
            </div>

            {/* Compact Next Chore + Polish Now CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
              {nextChore && (
                <div className="text-xs text-amber-200/90 font-mono flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate max-w-[230px]">
                    Next: {nextChore.title} ({nextChore.dueTimeText || formatClock(nextChore.scheduledClockTime || '08:00')})
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (onOpenPolishUpload) {
                    onOpenPolishUpload();
                  } else if (nextChore) {
                    onOpenProofModal(nextChore);
                  }
                }}
                className="px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                title="Upload a Concours detailing check photo for Mom's review"
              >
                <Camera className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                <span>Polish Now</span>
              </button>
            </div>
          </div>

          {/* Integrated 4-Column Hairline Stat Strip */}
          {(() => {
            const milestone = getNextStreakMilestone(kidProfile.streakDays || 0);
            return (
              <div className="pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-0 sm:divide-x sm:divide-white/10">
                <div className="sm:pr-4">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                    Streak
                  </span>
                  <div className="text-base sm:text-lg font-bold text-white flex items-center gap-1.5 mt-0.5 tabular-nums">
                    <Flame className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                    <span>{kidProfile.streakDays} Days</span>
                  </div>
                  <span className="text-[11px] text-amber-300/80 font-mono tabular-nums block mt-0.5">
                    +{milestone.bonusPoints} DP in {milestone.daysRemaining}d
                  </span>
                </div>

                <div className="sm:px-4">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                    Chores Done
                  </span>
                  <div className="text-base sm:text-lg font-bold text-white flex items-center gap-1.5 mt-0.5 tabular-nums">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{completedCount} / {totalCount}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums block mt-0.5">
                    {progressPercent}% · {rpmSpeed.toLocaleString()} RPM
                  </span>
                </div>

                <div className="sm:px-4">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                    Mom&apos;s Review
                  </span>
                  <div className="text-base sm:text-lg font-bold text-white flex items-center gap-1.5 mt-0.5 tabular-nums">
                    <Camera className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{pendingCount} Pending</span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Photo verifications
                  </span>
                </div>

                <div className="sm:pl-4">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
                    Dragon Points
                  </span>
                  <div className="text-base sm:text-lg font-bold text-amber-300 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{kidProfile.points} DP</span>
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Ready for workshop
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Redo / Touch-Up Alert Banner */}
      {redoCount > 0 && (
        <div className="rounded-xl bg-rose-950/40 border border-rose-500/45 p-4 sm:p-5 text-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-rose-300 font-bold">
                Touch-Up Requested · {redoCount} Chore{redoCount > 1 ? 's' : ''}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-white font-serif mt-0.5">
                Mom left a quick note on your photo proof
              </h3>
            </div>
          </div>

          <div className="space-y-2">
            {redoChores.map((rc) => (
              <div
                key={rc.id}
                className="p-3 rounded-lg bg-[#091526] border border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <h4 className="text-white text-xs font-bold">{rc.title}</h4>
                  <p className="text-rose-200/90 text-xs italic mt-0.5">
                    &ldquo;{rc.currentSubmission?.reviewNotes || 'Please check and retake photo proof for Mom.'}&rdquo;
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProofModal(rc)}
                  className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Camera className="w-3.5 h-3.5 text-slate-950" />
                  <span>Retake Photo (+{rc.points} DP)</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1B. Assigned Chore Category Groups (Morning Polish, Weekend Concours, etc.) */}
      <ChoreCategoryGroupList
        childName={kidProfile.name}
        chores={kidChores}
        onOpenProofModal={onOpenProofModal}
        onChildQuickSubmit={onChildQuickSubmit}
      />

      {/* 1C. 8-Glass Daily Water Tracker with Encouragement */}
      <WaterHydrationTracker
        profile={kidProfile}
        onToggleWaterGlass={onToggleWaterGlass}
      />

      {/* 2. Driveway Fleet Rev Station */}
      <div className="rounded-2xl bg-[#0B1B30] border border-amber-500/20 p-5 sm:p-6 text-white space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-amber-500/15">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-white font-serif">
                {kidProfile.name}&apos;s Driveway Fleet
              </h3>
              <span className="text-xs font-mono text-amber-300/80">
                · {childFleet.length} Classics
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {activeRevCar
                ? `Revving ${activeRevCar.car.name} — ${activeRevCar.soundProfile.label} (${revRpm.toLocaleString()} RPM)`
                : 'Tap Rev Engine on any classic in your fleet to fire up its engine note.'}
            </p>
          </div>

          {/* Compact Smiths Tachometer + Horn + Idle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 bg-[#071322] rounded-lg border border-amber-500/25 min-w-[155px]">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span>Tachometer</span>
                <span className={revvingCarId ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                  {revvingCarId ? 'LIVE' : 'IDLE'}
                </span>
              </div>
              <div className="text-base font-bold font-mono text-amber-300 tabular-nums leading-tight mt-0.5">
                {revRpm.toLocaleString()} <span className="text-[11px] text-slate-400 font-normal">RPM</span>
              </div>
              <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden mt-1.5">
                <div
                  className={`h-full transition-all duration-200 ${
                    revRpm > 6200 ? 'bg-rose-500' : revRpm > 3800 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, (revRpm / 8000) * 100)}%` }}
                />
              </div>
            </div>

            {revvingCarId && (
              <button
                type="button"
                onClick={handleStopRev}
                className="px-3 py-2.5 bg-rose-950/80 hover:bg-rose-900 text-rose-200 border border-rose-500/40 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="Cut engine throttle"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleHonkFleetHorn}
              disabled={isHornHonking}
              className="p-2.5 bg-[#071322] hover:bg-[#102542] text-amber-300 border border-amber-500/25 rounded-lg transition-colors cursor-pointer shrink-0"
              title="Honk Dual-Trumpet Classic Horn"
            >
              <Volume2 className="w-4.5 h-4.5 text-amber-400" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {childFleet.map(({ car, isCompleted, isActiveBuild, mountedCount, soundProfile }) => {
            const isThisRevving = revvingCarId === car.id;

            return (
              <div
                key={car.id}
                className={`rounded-xl overflow-hidden border transition-colors flex flex-col justify-between bg-[#081526] ${
                  isThisRevving
                    ? 'border-amber-400 ring-1 ring-amber-400/50'
                    : isActiveBuild
                    ? 'border-amber-500/40'
                    : 'border-amber-500/15 hover:border-amber-500/35'
                }`}
              >
                <div>
                  <div className="relative h-40 bg-slate-950 overflow-hidden">
                    <img
                      src={car.image}
                      alt={car.name}
                      className={`w-full h-full object-cover transition-transform duration-500 ${
                        isThisRevving ? 'scale-105 brightness-110' : 'hover:scale-105'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081526] via-transparent to-black/30" />

                    <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded backdrop-blur-md ${
                          isCompleted
                            ? 'bg-amber-400/90 text-slate-950'
                            : 'bg-slate-950/80 text-cyan-300 border border-cyan-500/35'
                        }`}
                      >
                        {isCompleted ? 'Concours Ready' : `Build ${mountedCount}/8`}
                      </span>
                      <span className="text-[10px] font-mono font-bold bg-black/70 text-amber-300 px-2 py-0.5 rounded backdrop-blur-md tabular-nums">
                        {car.year}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h4 className="text-sm font-bold text-white font-serif leading-snug truncate">
                      {car.name}
                    </h4>
                    <p className="text-xs text-slate-400 truncate" title={car.engine}>
                      {car.engine}
                    </p>
                    <p className="text-[11px] font-mono text-amber-300/90 pt-1 tabular-nums">
                      {soundProfile.engineType} · Redline {soundProfile.redlineRpm.toLocaleString()} RPM
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRevFleetCar(car)}
                    className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isThisRevving
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span className="tabular-nums">
                      {isThisRevving ? `Stop (${revRpm.toLocaleString()} RPM)` : 'Rev Engine'}
                    </span>
                  </button>

                  {onSetHeroCar && (
                    <button
                      type="button"
                      onClick={() => {
                        onSetHeroCar(car.image);
                        sound.playApprovalFanfare();
                      }}
                      className="p-2 rounded-lg bg-[#0D213A] hover:bg-[#142F52] text-amber-300 border border-amber-500/25 transition-colors cursor-pointer shrink-0"
                      title="Showcase this car in Driveway header"
                    >
                      <Award className="w-4 h-4" />
                    </button>
                  )}

                  {onSwitchToWorkshop && (
                    <button
                      type="button"
                      onClick={onSwitchToWorkshop}
                      className="p-2 rounded-lg bg-[#0D213A] hover:bg-[#142F52] text-cyan-300 border border-cyan-500/25 transition-colors cursor-pointer shrink-0"
                      title="Open in Car Workshop"
                    >
                      <Wrench className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Rewards & Allowance Summary */}
      <div className="rounded-2xl bg-[#0B1B30] border border-amber-500/20 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-amber-500/15">
          <div>
            <h3 className="text-base font-bold text-white font-serif">
              Rewards &amp; Workshop Balance
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Spend Dragon Points on classic car parts or track your weekly allowance.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchToRewards}
              className="px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Rewards Store
            </button>
            <button
              type="button"
              onClick={onSwitchToGallery}
              className="px-3.5 py-2 text-xs font-semibold text-amber-200 bg-[#071322] hover:bg-[#102542] border border-amber-500/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Car Workshop
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-amber-500/15">
          <div className="pb-3 sm:pb-0 sm:pr-5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
              Dragon Points
            </span>
            <div className="text-2xl font-bold text-amber-300 font-mono tabular-nums mt-0.5">
              {kidProfile.points} <span className="text-xs text-slate-400 font-normal">DP</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Ready for car parts &amp; rewards</p>
          </div>

          <div className="py-3 sm:py-0 sm:px-5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
              Weekly Allowance
            </span>
            <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-0.5">
              ${(kidProfile.weeklyAllowance || kidProfile.balance || 0).toFixed(2)}
              <span className="text-xs text-slate-400 font-normal">/wk</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {kidProfile.allowanceEnabled ? 'Weekly cash out enabled' : 'Allowance optional'}
            </p>
          </div>

          <div className="pt-3 sm:pt-0 sm:pl-5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 block">
              Reward Certificates
            </span>
            <div className="text-2xl font-bold text-white font-mono tabular-nums mt-0.5">
              {rewardCards.filter((rc) => rc.profileId === kidProfile.id).length}
              <span className="text-xs text-slate-400 font-normal"> seals</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Gold seal completion cards earned</p>
          </div>
        </div>

        {rewardCards.filter((rc) => rc.profileId === kidProfile.id).length > 0 && (
          <div className="pt-4 border-t border-amber-500/15 space-y-2.5">
            <span className="text-xs font-semibold text-amber-200 block">
              Recent Completion Certificates
            </span>
            <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
              {rewardCards
                .filter((rc) => rc.profileId === kidProfile.id)
                .slice(0, 4)
                .map((rc) => (
                  <div
                    key={rc.id}
                    className="p-3 bg-[#081526] border border-amber-500/20 rounded-lg shrink-0 w-60 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-white truncate">{rc.choreTitle}</span>
                      <span className="text-amber-300 font-mono font-semibold tabular-nums shrink-0">
                        +{rc.pointsEarned} DP
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="tabular-nums">{rc.timeCompleted}</span>
                      <span className="text-amber-400/90">{rc.goldSealTier}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
