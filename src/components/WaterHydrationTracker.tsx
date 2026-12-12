import React, { useMemo, useState } from 'react';
import { Droplets, Check, Sparkles, Award } from 'lucide-react';
import { Profile } from '../types';
import { MAX_DAILY_WATER_GLASSES, WATER_GLASS_SLOTS, WaterGlassSlot } from '../constants/initialData';
import { getLocalDateKey } from '../utils/choreRecurrence';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';

interface WaterHydrationTrackerProps {
  profile: Profile;
  onToggleWaterGlass?: (profileId: string, slotId: string) => void;
  readOnly?: boolean;
  compact?: boolean;
}

export function getCompletedWaterSlotsForToday(profile: Profile, dateKey = getLocalDateKey()): string[] {
  if (profile.waterGlassesDate !== dateKey || !profile.waterGlassesSlots) {
    return [];
  }
  const validIds = new Set(WATER_GLASS_SLOTS.map((s) => s.id));
  const unique: string[] = [];
  for (const raw of profile.waterGlassesSlots.split(',')) {
    const id = raw.trim();
    if (id && validIds.has(id) && !unique.includes(id)) {
      unique.push(id);
    }
  }
  return unique.slice(0, MAX_DAILY_WATER_GLASSES);
}

const WaterGlassSvg: React.FC<{ filled: boolean }> = ({ filled }) => (
  <svg
    viewBox="0 0 36 44"
    className="w-7 h-9 shrink-0"
    aria-hidden="true"
  >
    {/* Glass outline */}
    <path
      d="M5 4 L31 4 L27.5 39 C27.3 40.7 25.9 42 24.2 42 L11.8 42 C10.1 42 8.7 40.7 8.5 39 Z"
      fill={filled ? 'rgba(14, 165, 233, 0.16)' : 'rgba(15, 23, 42, 0.55)'}
      stroke={filled ? '#38BDF8' : 'rgba(148, 163, 184, 0.35)'}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Water fill */}
    {filled && (
      <>
        <path
          d="M7.6 15.5 Q13 13 18 15.5 T28.4 15.5 L26.5 38.4 C26.4 39.5 25.4 40.3 24.3 40.3 L11.7 40.3 C10.6 40.3 9.6 39.5 9.5 38.4 Z"
          fill="url(#waterFillGrad)"
        />
        <circle cx="14" cy="28" r="1.4" fill="rgba(255,255,255,0.65)" />
        <circle cx="21" cy="23" r="1.1" fill="rgba(255,255,255,0.5)" />
        <circle cx="18" cy="34" r="1" fill="rgba(255,255,255,0.45)" />
      </>
    )}
    <defs>
      <linearGradient id="waterFillGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
  </svg>
);

export const WaterHydrationTracker: React.FC<WaterHydrationTrackerProps> = ({
  profile,
  onToggleWaterGlass,
  readOnly = false,
  compact = false,
}) => {
  const todayKey = getLocalDateKey();
  const completedSlots = useMemo(
    () => getCompletedWaterSlotsForToday(profile, todayKey),
    [profile, todayKey]
  );
  const completedSet = useMemo(() => new Set(completedSlots), [completedSlots]);
  const completedCount = completedSlots.length;
  const pct = Math.round((completedCount / MAX_DAILY_WATER_GLASSES) * 100);
  const isAllDone = completedCount >= MAX_DAILY_WATER_GLASSES;

  const [lastTappedSlot, setLastTappedSlot] = useState<WaterGlassSlot | null>(null);

  const nextRecommendedSlot = useMemo(
    () => WATER_GLASS_SLOTS.find((s) => !completedSet.has(s.id)) || null,
    [completedSet]
  );

  const encouragementText = useMemo(() => {
    if (isAllDone) {
      return `8 of 8 Glasses Complete! ${profile.name} is today's Daily Hydration Champion — all 8 allowed glasses are done!`;
    }
    if (lastTappedSlot && completedSet.has(lastTappedSlot.id)) {
      return lastTappedSlot.encouragement;
    }
    if (completedCount === 0) {
      return `Start strong with Glass #1 when you wake up! Tap each glass as you drink — up to ${MAX_DAILY_WATER_GLASSES} glasses a day.`;
    }
    const lastDoneId = completedSlots[completedSlots.length - 1];
    const lastDoneSlot = WATER_GLASS_SLOTS.find((s) => s.id === lastDoneId);
    if (lastDoneSlot) {
      return lastDoneSlot.encouragement;
    }
    return `Great job! ${completedCount} of ${MAX_DAILY_WATER_GLASSES} glasses finished today — keep sipping steady!`;
  }, [isAllDone, profile.name, lastTappedSlot, completedSet, completedCount, completedSlots]);

  const handleTapGlass = (slot: WaterGlassSlot) => {
    if (readOnly || !onToggleWaterGlass) return;
    const willFill = !completedSet.has(slot.id);
    if (willFill && completedCount >= MAX_DAILY_WATER_GLASSES) return;

    setLastTappedSlot(willFill ? slot : null);
    onToggleWaterGlass(profile.id, slot.id);

    if (willFill) {
      const nextCount = completedCount + 1;
      if (nextCount === MAX_DAILY_WATER_GLASSES || nextCount === 4) {
        sound.playApprovalFanfare();
        if (nextCount === MAX_DAILY_WATER_GLASSES) {
          try {
            confetti({
              particleCount: 85,
              spread: 70,
              origin: { y: 0.65 },
              colors: ['#38BDF8', '#0EA5E9', '#FBBF24', '#34D399'],
            });
          } catch {}
        }
      } else {
        sound.playApprovalFanfare();
      }
    }
  };

  if (compact) {
    return (
      <div className="rounded-xl bg-[#071322] border border-sky-400/25 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Droplets className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="text-xs font-bold text-white truncate">
              Today&apos;s Water Glasses
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-sky-300 tabular-nums shrink-0">
            {completedCount} / {MAX_DAILY_WATER_GLASSES} glasses
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isAllDone ? 'bg-emerald-400' : 'bg-sky-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {WATER_GLASS_SLOTS.map((slot) => {
            const filled = completedSet.has(slot.id);
            return (
              <button
                key={slot.id}
                type="button"
                disabled={readOnly}
                onClick={() => handleTapGlass(slot)}
                title={`${slot.title} (${slot.timingNote})`}
                className={`min-h-[40px] px-1.5 py-1 rounded-lg border text-[10px] font-medium flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  filled
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                    : 'bg-[#0B1B30] border-slate-700/70 text-slate-400'
                } ${readOnly ? 'cursor-default' : 'cursor-pointer hover:border-sky-400/60'}`}
              >
                <span className="font-mono font-bold tabular-nums">
                  {filled ? '✓' : `#${slot.order}`}
                </span>
                <span className="truncate w-full text-center leading-tight">
                  {slot.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Daily 8-Glass Water Tracker"
      className="rounded-2xl bg-[#0B1B30] border border-sky-400/30 p-5 sm:p-6 text-white space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-sky-400/15">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-sky-300 font-medium">
            <Droplets className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Daily Hydration Goal</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="tabular-nums text-slate-300">Max {MAX_DAILY_WATER_GLASSES} glasses/day</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white font-serif tracking-tight">
            8 Glasses of Water Challenge
          </h3>
          <p className="text-xs text-slate-300">
            Wake up · Before you eat · 3 meals a day · Before &amp; after shower · Last before bed
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-left sm:text-right">
            <div className="text-2xl font-bold font-mono tabular-nums text-sky-300 leading-none">
              {completedCount}
              <span className="text-sm text-slate-400 font-normal"> / {MAX_DAILY_WATER_GLASSES}</span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-1 tabular-nums">
              {isAllDone ? 'All 8 glasses complete' : `${MAX_DAILY_WATER_GLASSES - completedCount} left today`}
            </span>
          </div>
        </div>
      </div>

      {/* Progress Bar + Warm Encouragement Message */}
      <div className="space-y-3">
        <div className="w-full h-2 bg-[#071322] rounded-full overflow-hidden border border-sky-500/20">
          <div
            className={`h-full transition-all duration-300 ${
              isAllDone
                ? 'bg-gradient-to-r from-emerald-400 to-sky-400'
                : 'bg-gradient-to-r from-sky-500 to-cyan-300'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div
          className={`rounded-xl px-4 py-3 border flex items-start gap-3 ${
            isAllDone
              ? 'bg-emerald-950/35 border-emerald-400/40 text-emerald-100'
              : 'bg-[#071322] border-sky-400/25 text-sky-100'
          }`}
        >
          {isAllDone ? (
            <Award className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
          ) : (
            <Sparkles className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-semibold leading-relaxed">
              {encouragementText}
            </p>
            {!isAllDone && nextRecommendedSlot && !readOnly && (
              <p className="text-[11px] text-slate-400 mt-1">
                Up next: <span className="text-sky-300 font-medium">Glass #{nextRecommendedSlot.order} — {nextRecommendedSlot.title}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 8 Tactile Water Glass Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        {WATER_GLASS_SLOTS.map((slot) => {
          const filled = completedSet.has(slot.id);
          const isNext = !filled && nextRecommendedSlot?.id === slot.id;

          return (
            <button
              key={slot.id}
              type="button"
              disabled={readOnly}
              onClick={() => handleTapGlass(slot)}
              aria-pressed={filled}
              className={`min-h-[84px] p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                filled
                  ? 'bg-sky-500/15 border-sky-400/60 text-white'
                  : isNext
                  ? 'bg-[#08192E] border-amber-400/50 hover:border-sky-400/70 text-slate-100'
                  : 'bg-[#071322] border-slate-800 hover:border-sky-400/45 text-slate-300'
              } ${readOnly ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'}`}
            >
              <WaterGlassSvg filled={filled} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                  <span className={filled ? 'text-sky-300 font-bold' : 'text-slate-400'}>
                    Glass {slot.order}
                  </span>
                  {filled && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </div>
                <div className="text-xs font-bold text-white leading-snug mt-0.5 truncate">
                  {slot.shortLabel}
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {slot.timingNote}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
