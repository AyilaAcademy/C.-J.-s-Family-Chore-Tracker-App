import React, { useState, useMemo } from 'react';
import { Chore, Profile, CompletionRewardCard, ChoreCategory } from '../types';
import {
  Calendar as CalendarIcon,
  Clock,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Award,
  Sparkles,
  ArrowRight,
  Filter,
  FastForward,
  Play,
  RotateCcw,
  ShieldCheck,
  CalendarDays,
  Bell,
  Car,
  X,
} from 'lucide-react';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';
import { CLASSIC_CARS_COLLECTION, ClassicCarItem } from '../constants/initialData';
import { getLocalDateKey } from '../utils/choreRecurrence';
import { isStockMockPhoto } from '../utils/storage';

interface ChoreCalendarViewProps {
  chores: Chore[];
  profiles: Profile[];
  activeProfile: Profile;
  rewardCards: CompletionRewardCard[];
  clockTime: string; // e.g. "08:30"
  onChangeClockTime: (newTime: string) => void;
  onMarkChoreDone: (choreId: string) => void;
  onOpenProofModal: (chore: Chore) => void;
  onOpenPolishUpload?: () => void;
  onSelectRewardCard: (card: CompletionRewardCard) => void;
}

export const ChoreCalendarView: React.FC<ChoreCalendarViewProps> = ({
  chores,
  profiles,
  activeProfile,
  rewardCards,
  clockTime,
  onChangeClockTime,
  onMarkChoreDone,
  onOpenProofModal,
  onOpenPolishUpload,
  onSelectRewardCard,
}) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const todayLocalStr = getLocalDateKey();
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => getLocalDateKey());
  const [filterProfileId, setFilterProfileId] = useState<string>('all');
  const [showCarGoalModal, setShowCarGoalModal] = useState<boolean>(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };
  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };
  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(getLocalDateKey(today));
  };

  // Calendar matrix calculation
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun

  // Convert "HH:MM" (24h) to "H:MM AM/PM"
  const formatClockTime = (time24: string) => {
    if (!time24) return '8:00 AM';
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${m} ${ampm}`;
  };

  // Convert time to total minutes for comparison
  const timeToMinutes = (timeStr?: string) => {
    if (!timeStr) return 480; // default 8:00 AM
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  const currentClockMinutes = timeToMinutes(clockTime);

  // Month name
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const isParent = activeProfile.role === 'parent';
  const effectiveFilterId = isParent ? filterProfileId : activeProfile.id;

  // Filter chores by profile (Strictly private to profile member unless Mother is logged in)
  const relevantChores = useMemo(() => {
    const list = chores.filter((c) => {
      if (isParent && effectiveFilterId === 'all') return true;
      const targetId = isParent ? effectiveFilterId : activeProfile.id;
      if (c.assignedToProfileId === targetId || c.assignedToProfileId === 'all') return true;

      const isTargetKk = targetId === 'profile_kk' || activeProfile.name.toLowerCase().includes('k. k') || activeProfile.name.toLowerCase().includes('kk');
      if (isTargetKk && (c.assignedToProfileId === 'profile_kk' || c.assignedToProfileId === 'profile_maya')) return true;

      const isTargetCj = targetId === 'profile_cj' || activeProfile.name.toLowerCase().includes('c. j') || activeProfile.name.toLowerCase().includes('cj');
      if (isTargetCj && (c.assignedToProfileId === 'profile_cj' || !c.assignedToProfileId)) return true;

      return false;
    });

    const seen = new Set<string>();
    return list.filter((c) => {
      if (!c || !c.id || seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [chores, isParent, effectiveFilterId, activeProfile]);

  // Selected date object & day of week
  const selectedDateObj = new Date(selectedDateStr + 'T12:00:00');
  const selectedDayOfWeek = selectedDateObj.getDay();

  // Chores scheduled for selected date
  const selectedDayChores = useMemo(() => {
    const filtered = relevantChores.filter((c) => {
      if (c.scheduledDays && c.scheduledDays.length > 0) {
        return c.scheduledDays.includes(selectedDayOfWeek);
      }
      return true; // daily by default
    });
    const seen = new Set<string>();
    return filtered.filter((c) => {
      if (!c || !c.id || seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [relevantChores, selectedDayOfWeek]);

  // Helper: assemble CompletionRewardCards for any date + scheduled chores list, ensuring completed chores always appear
  const getRewardCardsForDate = useMemo(() => {
    const relevantChoreIds = new Set(relevantChores.map((c) => c.id));
    const cjFallback = profiles.find((p) => p.id === 'profile_cj') || profiles.find((p) => p.role === 'child') || activeProfile;

    return (dateStr: string, dayChores: Chore[]): CompletionRewardCard[] => {
      const explicitCards = rewardCards.filter((rc) => {
        if (rc.date !== dateStr) return false;
        if (isParent && effectiveFilterId === 'all') return true;
        const targetId = isParent ? effectiveFilterId : activeProfile.id;
        if (rc.profileId === targetId || rc.profileId === 'all') return true;
        // Include cards marked by Mom on behalf of a chore belonging to the filtered driver
        if (rc.profileId === 'profile_mom' && rc.choreId && relevantChoreIds.has(rc.choreId)) {
          return true;
        }
        return false;
      });

      const seenChoreIds = new Set(explicitCards.map((c) => c.choreId));
      const merged: CompletionRewardCard[] = [...explicitCards];

      // 1) For Today: any scheduled chore currently reading 'completed' without an explicit card yet gets a live Completion Reward Card
      if (dateStr === todayLocalStr) {
        dayChores.forEach((chore) => {
          if (chore.status === 'completed' && !seenChoreIds.has(chore.id)) {
            seenChoreIds.add(chore.id);
            const owner =
              profiles.find((p) => p.id === chore.assignedToProfileId) ||
              (isParent && effectiveFilterId !== 'all'
                ? profiles.find((p) => p.id === effectiveFilterId)
                : undefined) ||
              (!isParent ? activeProfile : cjFallback);
            const rawPhoto = chore.currentSubmission?.photoUrl || chore.history?.[0]?.photoUrl;
            merged.push({
              id: `live_card_${chore.id}_${dateStr}`,
              choreId: chore.id,
              choreTitle: chore.title,
              profileId: owner.id,
              profileName: owner.name,
              date: dateStr,
              timeCompleted: formatClockTime(chore.scheduledClockTime || clockTime || '08:00'),
              pointsEarned: chore.points,
              rewardAmount: chore.rewardAmount,
              status: chore.currentSubmission?.status === 'approved' ? 'pristine_verified' : 'clock_pass_completed',
              category: chore.category,
              photoUrl: rawPhoto && !isStockMockPhoto(rawPhoto) ? rawPhoto : undefined,
              goldSealTier: chore.points >= 75 ? 'Concours Pristine' : 'Grand Tourer',
              notes: 'Earned upon completing scheduled chore.',
            });
          }
        });
      }

      // 2) For any historical date: include approved photo proof history records from relevantChores matching dateStr
      relevantChores.forEach((chore) => {
        if (seenChoreIds.has(chore.id)) return;
        const matchingHist = (chore.history || []).find((h) => {
          if (h.status !== 'approved') return false;
          const ts = h.reviewedAt || h.submittedAt;
          if (!ts) return false;
          const d = new Date(ts);
          return !Number.isNaN(d.getTime()) && getLocalDateKey(d) === dateStr;
        });
        if (matchingHist) {
          seenChoreIds.add(chore.id);
          const owner = profiles.find((p) => p.id === matchingHist.profileId) || cjFallback;
          merged.push({
            id: `hist_card_${matchingHist.id}_${dateStr}`,
            choreId: chore.id,
            choreTitle: matchingHist.choreTitle || chore.title,
            profileId: owner.id,
            profileName: matchingHist.profileName || owner.name,
            date: dateStr,
            timeCompleted: new Date(matchingHist.reviewedAt || matchingHist.submittedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            pointsEarned: matchingHist.pointsEarned || chore.points,
            rewardAmount: chore.rewardAmount,
            status: 'pristine_verified',
            category: matchingHist.category || chore.category,
            photoUrl:
              matchingHist.photoUrl && !isStockMockPhoto(matchingHist.photoUrl)
                ? matchingHist.photoUrl
                : undefined,
            goldSealTier: (matchingHist.pointsEarned || chore.points) >= 75 ? 'Concours Pristine' : 'Grand Tourer',
            notes: matchingHist.reviewFeedback || 'Verified with Mother photo inspection.',
          });
        }
      });

      return merged;
    };
  }, [rewardCards, relevantChores, profiles, isParent, effectiveFilterId, activeProfile, todayLocalStr, clockTime]);

  // Reward cards for selected date (always synced with completed chores)
  const selectedDayRewardCards = useMemo(() => {
    return getRewardCardsForDate(selectedDateStr, selectedDayChores);
  }, [getRewardCardsForDate, selectedDateStr, selectedDayChores]);

  // Analog Clock needle angles
  const [clockHour, clockMin] = clockTime.split(':').map(Number);
  const hourAngle = ((clockHour % 12) + clockMin / 60) * 30;
  const minuteAngle = clockMin * 6;

  // Preset checkpoints for clock passage
  const CLOCK_CHECKPOINTS = [
    { label: '8:00 AM', time: '08:00', desc: 'Morning Polish' },
    { label: '8:30 AM', time: '08:30', desc: 'Breakfast & Teeth' },
    { label: '4:00 PM', time: '16:00', desc: 'Backpack & Homework' },
    { label: '7:00 PM', time: '19:00', desc: 'Kitchen & Dinner Reset' },
    { label: '8:30 PM', time: '20:30', desc: 'Night Garage Park' },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-amber-500/15">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-400/90 block">
            Driveway Chore Schedule &amp; Clock
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-serif mt-0.5">
            Pristine Polish Chronometer
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track daily chores on the clock and inspect gold-seal completion reward cards.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setShowCarGoalModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#0C1D33] hover:bg-[#132C4B] text-amber-200 border border-amber-500/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            title="View classic car project earning towards"
          >
            <Car className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Car Goal</span>
          </button>

          {isParent ? (
            <div className="flex items-center gap-1.5 bg-[#0C1D33] border border-amber-500/25 px-3 py-2 rounded-lg">
              <Filter className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <select
                value={filterProfileId}
                onChange={(e) => setFilterProfileId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-amber-100 focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-[#0B1A30] text-white">All Drivers</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#0B1A30] text-white">
                    {p.name} {p.role === 'parent' ? '(Parent)' : `(${p.points} DP)`}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-[#0C1D33] border border-amber-500/25 px-3 py-2 rounded-lg text-xs whitespace-nowrap">
              <span className="font-semibold text-white">{activeProfile.name}</span>
              <span className="text-slate-600">·</span>
              <span className="font-mono text-amber-300 tabular-nums">{activeProfile.points} DP</span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Vintage Analog Dash Clock Control Bar (2 Clean Rows — Never Auto-Marks Chores Done) */}
      <div className="rounded-xl bg-[#0B1B30] border border-amber-500/25 p-4 sm:p-5 text-white space-y-4">
        {/* Row 1: Dial + Readout on Left, Clock Input + Action on Right */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            {/* Compact Analog Dial */}
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#0F2442] via-[#091526] to-[#040A12] border-2 border-amber-400/75 flex items-center justify-center shrink-0">
              <div className="absolute inset-1 rounded-full border border-amber-400/25" />
              <span className="absolute top-1 text-[8px] font-serif font-bold text-amber-300">XII</span>
              <span className="absolute right-1.5 text-[8px] font-serif font-bold text-amber-300">III</span>
              <span className="absolute bottom-1 text-[8px] font-serif font-bold text-amber-300">VI</span>
              <span className="absolute left-1.5 text-[8px] font-serif font-bold text-amber-300">IX</span>

              <div
                className="absolute w-1 h-4 sm:h-5 bg-amber-300 rounded-full origin-bottom bottom-1/2 left-1/2 -ml-0.5"
                style={{ transform: `rotate(${hourAngle}deg)` }}
              />
              <div
                className="absolute w-0.5 h-6 sm:h-7 bg-white rounded-full origin-bottom bottom-1/2 left-1/2 -ml-[1px]"
                style={{ transform: `rotate(${minuteAngle}deg)` }}
              />
              <div className="w-2 h-2 rounded-full bg-amber-400 border border-slate-950 z-10" />
            </div>

            <div className="min-w-0">
              <span className="text-[11px] uppercase font-mono tracking-wider text-amber-400/90 block">
                Concours Chronometer · Active Clock
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums tracking-tight leading-tight mt-0.5">
                {formatClockTime(clockTime)}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Chores stay To Do until manually marked done or approved with photo proof.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-[#071322] p-1.5 rounded-lg border border-amber-500/25 self-start sm:self-center shrink-0">
            <input
              type="time"
              value={clockTime}
              onChange={(e) => onChangeClockTime(e.target.value)}
              className="bg-transparent text-xs font-mono text-amber-200 focus:outline-none px-1.5 tabular-nums"
              title="Set exact clock"
            />
            {!isParent && onOpenPolishUpload ? (
              <button
                type="button"
                onClick={onOpenPolishUpload}
                className="px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-md transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Upload a detailing check photo for Concours review"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Polish Now</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const hh = String(now.getHours()).padStart(2, '0');
                  const mm = String(now.getMinutes()).padStart(2, '0');
                  onChangeClockTime(`${hh}:${mm}`);
                }}
                className="px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-md transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Sync clock display to current local hour without marking chores done"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Now</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Even 5-Column Clock Presets */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 border-t border-amber-500/15">
          {CLOCK_CHECKPOINTS.map((cp) => {
            const active = clockTime === cp.time;
            return (
              <button
                key={cp.time}
                type="button"
                onClick={() => onChangeClockTime(cp.time)}
                className={`px-3 py-2 text-left rounded-lg transition-colors border cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-[#071322] hover:bg-[#102542] text-amber-100 border-amber-500/20'
                }`}
                title={`Set clock to ${cp.label} (${cp.desc})`}
              >
                <span className="block text-xs font-bold font-mono tabular-nums">{cp.label}</span>
                <span className={`text-[11px] block truncate ${active ? 'text-slate-900 font-medium' : 'text-slate-400'}`}>
                  {cp.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Main Split View: Calendar Grid on Left, Selected Day Schedule & Reward Cards on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols): Monthly Calendar */}
        <div className="lg:col-span-7 bg-[#0B1B30] rounded-xl border border-amber-500/20 p-4 sm:p-5 text-white">
          <div className="flex items-center justify-between pb-3.5 border-b border-amber-500/15">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4.5 h-4.5 text-amber-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-white font-serif">{monthName}</h2>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg text-amber-300 hover:bg-white/10 transition-colors cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToday}
                className="px-2.5 py-1 text-xs font-semibold text-amber-200 hover:bg-white/10 rounded-lg border border-amber-500/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg text-amber-300 hover:bg-white/10 transition-colors cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center py-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-amber-500/10">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 pt-2.5">
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-14 sm:h-20 rounded-lg bg-[#071322]/40" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = dateStr === selectedDateStr;
              const dayOfWeek = new Date(year, month, dayNum).getDay();

              const dayChores = relevantChores.filter((c) => {
                if (c.scheduledDays && c.scheduledDays.length > 0) {
                  return c.scheduledDays.includes(dayOfWeek);
                }
                return true;
              });

              const dayCards = getRewardCardsForDate(dateStr, dayChores);
              const isToday = dateStr === todayLocalStr;
              const hasRewardCards = dayCards.length > 0;

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(dateStr)}
                  className={`h-14 sm:h-20 p-1.5 sm:p-2 rounded-lg border text-left transition-colors flex flex-col justify-between cursor-pointer overflow-hidden ${
                    isSelected
                      ? 'bg-[#122D50] border-amber-400 ring-1 ring-amber-400/50'
                      : isToday
                      ? 'bg-[#0E2440] border-amber-400/50 hover:border-amber-300'
                      : 'bg-[#081526] border-amber-500/15 hover:border-amber-400/35 hover:bg-[#0C1E35]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-0.5">
                    <span className={`text-xs font-bold tabular-nums ${isSelected || isToday ? 'text-amber-300' : 'text-slate-200'}`}>
                      {dayNum}
                    </span>
                    {hasRewardCards && (
                      <span
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[9px] shrink-0"
                        title={`${dayCards.length} Reward Card(s) Earned`}
                      >
                        ★
                      </span>
                    )}
                  </div>

                  {/* Mobile compact indicator (prevents text clipping on narrow columns) */}
                  <div className="flex sm:hidden items-center gap-1">
                    {dayChores.length > 0 && (
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                        {dayChores.length}
                      </span>
                    )}
                  </div>

                  {/* Desktop/tablet crisp counts */}
                  <div className="hidden sm:block space-y-0.5 w-full">
                    {dayChores.length > 0 && (
                      <div className="text-[10px] text-slate-400 font-mono tabular-nums truncate">
                        {dayChores.length} due
                      </div>
                    )}
                    {dayCards.length > 0 && (
                      <div className="text-[10px] font-semibold text-amber-300 font-mono tabular-nums truncate">
                        +{dayCards.reduce((acc, c) => acc + c.pointsEarned, 0)} DP
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column (5 cols): Selected Day Timeline & Completion Reward Cards */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#0B1B30] rounded-xl border border-amber-500/20 p-4 sm:p-5 text-white">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-amber-500/15">
              <div className="min-w-0">
                <span className="text-[11px] font-mono uppercase tracking-wider text-amber-400/90 block">
                  Selected Date
                </span>
                <h3 className="text-base font-bold text-white font-serif mt-0.5 truncate">
                  {selectedDateObj.toLocaleDateString('default', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </h3>
              </div>
              <span className="text-xs font-mono text-amber-300 whitespace-nowrap shrink-0 tabular-nums">
                {selectedDayChores.length} chore{selectedDayChores.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="pt-3.5 space-y-2.5">
              {selectedDayChores.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No chores scheduled for this date.
                </p>
              ) : (
                selectedDayChores.map((chore) => {
                  const choreTimeMin = timeToMinutes(chore.scheduledClockTime);
                  const isPassed = currentClockMinutes >= choreTimeMin;
                  const isDone = chore.status === 'completed';

                  return (
                    <div
                      key={chore.id}
                      className={`p-3 rounded-lg border transition-colors ${
                        isDone
                          ? 'bg-[#081526] border-emerald-500/25 text-slate-300'
                          : isPassed
                          ? 'bg-[#0E223D] border-amber-400/40 text-white'
                          : 'bg-[#081526] border-amber-500/15 text-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-mono">
                            <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                            <span className="font-semibold text-amber-200 tabular-nums">
                              {formatClockTime(chore.scheduledClockTime || '08:00')}
                            </span>
                            {isDone && (
                              <>
                                <span className="text-slate-600">·</span>
                                <span className="text-emerald-400 font-semibold">Completed</span>
                              </>
                            )}
                            {!isDone && isPassed && (
                              <>
                                <span className="text-slate-600">·</span>
                                <span className="text-amber-300 font-semibold">Due Now</span>
                              </>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-white mt-0.5 truncate">
                            {chore.title}
                          </h4>
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                            {chore.description}
                          </p>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          {!isDone && (
                            <button
                              type="button"
                              onClick={() => onOpenProofModal(chore)}
                              className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                activeProfile.role === 'parent'
                                  ? 'bg-[#0C1D33] hover:bg-[#142F52] text-amber-200 border border-amber-500/30'
                                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold'
                              }`}
                              title="Take Photo Proof"
                            >
                              {activeProfile.role === 'parent' ? 'Proof' : 'Send Photo'}
                            </button>
                          )}
                          {!isDone && activeProfile.role === 'parent' && (
                            <button
                              type="button"
                              onClick={() => onMarkChoreDone(chore.id)}
                              className="px-2.5 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                              title={`Mark "${chore.title}" as done`}
                            >
                              Done
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Completion Reward Cards */}
          <div className="bg-[#0B1B30] rounded-xl border border-amber-500/20 p-4 sm:p-5 text-white space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-amber-500/15">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <h3 className="text-sm font-bold text-white font-serif">
                  Completion Reward Cards
                </h3>
              </div>
              <span className="text-xs font-mono text-amber-300 tabular-nums">
                {selectedDayRewardCards.length}
              </span>
            </div>

            {selectedDayRewardCards.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">
                No completion reward cards for this date yet. Mark chores done or approve photo proofs to generate them.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedDayRewardCards.map((rc) => (
                  <div
                    key={rc.id}
                    onClick={() => onSelectRewardCard(rc)}
                    className="p-3 rounded-lg bg-[#081526] border border-amber-500/25 hover:border-amber-400/55 transition-colors cursor-pointer flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center font-bold text-xs shrink-0">
                        ★
                      </div>
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-white truncate">
                          {rc.choreTitle}
                        </h5>
                        <span className="text-[11px] text-slate-400 block truncate">
                          {rc.timeCompleted} · {rc.goldSealTier}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-amber-300 block font-mono tabular-nums">
                        +{rc.pointsEarned} DP
                      </span>
                      <span className="text-[10px] text-slate-400">Inspect</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Classic Car Goal Modal (When clicking notification on calendar) */}
      {showCarGoalModal && (() => {
        const targetCarId = activeProfile.targetCarId || 'mercedes_300sl_1957';
        const targetCar = CLASSIC_CARS_COLLECTION.find((c) => c.id === targetCarId) || CLASSIC_CARS_COLLECTION[0];
        const pointsNeededTotal = 225; // 8 parts totaling 225 Dragon points
        const pointsAccumulated = activeProfile.points;
        const progressPct = Math.min(100, Math.round((pointsAccumulated / pointsNeededTotal) * 100));
        const pointsRemaining = Math.max(0, pointsNeededTotal - pointsAccumulated);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
            <div className="relative w-full max-w-xl bg-[#071322] border-2 border-amber-400 rounded-2xl overflow-hidden shadow-2xl text-white flex flex-col max-h-[90vh]">
              {/* Header */}
              <div className="px-6 py-4 bg-[#0A1A30] border-b border-amber-500/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🏆</span>
                  <div>
                    <h3 className="text-base font-bold text-white font-serif">
                      {activeProfile.name}'s Classic Car Project
                    </h3>
                    <p className="text-xs text-amber-300">
                      Target Goal: {targetCar.name} ({targetCar.year})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCarGoalModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {/* Car Photo Banner */}
                <div className="relative h-48 rounded-xl overflow-hidden border border-amber-400/50 shadow-lg">
                  <img
                    src={targetCar.image}
                    alt={targetCar.name}
                    className="w-full h-full object-cover filter contrast-115"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 font-mono block">
                        Concours Heritage Icon
                      </span>
                      <h4 className="text-base font-bold text-white font-serif">{targetCar.name}</h4>
                    </div>
                    <span className="text-xs font-mono font-bold bg-amber-400 text-slate-950 px-2.5 py-1 rounded">
                      {targetCar.horsepower}
                    </span>
                  </div>
                </div>

                {/* Dragon Points Goal Progress */}
                <div className="p-4 rounded-xl bg-[#0C1E36] border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
                      Dragon Points Invested
                    </span>
                    <span className="text-xs font-black font-mono text-white">
                      {pointsAccumulated} / {pointsNeededTotal} pts ({progressPct}%)
                    </span>
                  </div>

                  <div className="w-full bg-[#050D18] h-3 rounded-full overflow-hidden border border-amber-500/30 p-0.5">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <p className="text-xs text-slate-300 mt-1">
                    {pointsRemaining === 0 ? (
                      <span className="text-emerald-300 font-bold">
                        🎉 All Dragon Points needed have been earned! Assemble your car in the workshop!
                      </span>
                    ) : (
                      <span>
                        Need <strong className="text-amber-300 font-mono">{pointsRemaining} more Dragon Points</strong> to complete the entire build this week!
                      </span>
                    )}
                  </p>
                </div>

                {/* Scheduled Chores to Reach Goal */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono block">
                    Chores on Calendar That Will Earn Points:
                  </span>
                  <div className="space-y-1.5">
                    {chores
                      .filter((c) => c.assignedToProfileId === activeProfile.id || c.assignedToProfileId === 'all')
                      .slice(0, 3)
                      .map((c) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-lg bg-[#091526] border border-amber-500/20 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            <span className="font-semibold text-white">{c.title}</span>
                          </div>
                          <span className="font-mono font-bold text-amber-300">+{c.points} pts</span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 bg-[#0A1A30] border-t border-amber-500/20 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCarGoalModal(false)}
                  className="px-4 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-md transition-colors cursor-pointer"
                >
                  Got It!
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
