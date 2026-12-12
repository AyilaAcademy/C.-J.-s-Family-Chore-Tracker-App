import React, { useState, useMemo } from 'react';
import { Chore, ChoreCategory, Profile, AppNotification, CompletionRewardCard } from '../types';
import {
  Plus,
  CheckCircle2,
  Camera,
  RefreshCw,
  Flame,
  Car,
  Clock,
  Eye,
  X,
  ChevronRight,
  Wrench,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  Droplets,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../utils/sound';
import { getWeeklyAllowanceSummary } from '../utils/choreRecurrence';
import { isStockMockPhoto } from '../utils/storage';
import {
  CATEGORY_DEFINITIONS,
  CHORE_CATEGORY_GROUPS,
  CAR_IMAGES,
  CLASSIC_CARS_COLLECTION,
  MAX_DAILY_WATER_GLASSES,
} from '../constants/initialData';
import { WaterHydrationTracker, getCompletedWaterSlotsForToday } from './WaterHydrationTracker';

interface ParentDashboardProps {
  momProfile: Profile;
  profiles: Profile[];
  chores: Chore[];
  rewardCards?: CompletionRewardCard[];
  notifications?: AppNotification[];
  inspectedChildId?: string | null;
  onSelectInspectChild?: (kidId: string | null) => void;
  onViewChildStable?: (kidId: string) => void;
  onOpenProofModal: (chore: Chore) => void;
  onOpenReviewModal: (chore: Chore) => void;
  onQuickApproveChore?: (choreId: string, feedback?: string) => void;
  onQuickRejectChore?: (choreId: string, feedback: string) => void;
  onResetDailyChores?: () => void;
  onOpenAddChoreModal: () => void;
  onOpenAssignGroupModal?: (category: ChoreCategory) => void;
  onOpenCreateRewardModal: () => void;
  onMarkSimpleDone: (choreId: string) => void;
  onToggleDone?: (choreId: string) => void;
  onToggleWaterGlass?: (profileId: string, slotId: string) => void;
  onDeleteChore: (choreId: string) => void;
  onSwitchToKidProfile: (kidId: string) => void;
  onSwitchToGallery: () => void;
  onCashOutAllowance?: (kidId: string, amount: number) => void;
  onUpdateKidAllowance?: (kidId: string, weeklyAllowance: number, allowanceEnabled: boolean) => void;
  onAdjustChildPoints?: (kidId: string, newPoints: number) => void;
  onOpenProfileModal?: () => void;
}

function getChildStableSnapshot(kid: Profile) {
  let targetCarId = kid.targetCarId || 'mercedes_300sl_1957';
  let mountedCount = 0;
  try {
    const savedTarget = localStorage.getItem(`choresnap_workshop_target_${kid.id}`);
    if (savedTarget) targetCarId = savedTarget;
    const rawEquipped =
      localStorage.getItem(`choresnap_workshop_equipped_${kid.id}_${targetCarId}`) ||
      localStorage.getItem(`choresnap_workshop_equipped_${kid.id}`);
    if (rawEquipped) {
      const parsed = JSON.parse(rawEquipped) as Record<string, string | null>;
      mountedCount = Object.values(parsed).filter(Boolean).length;
    }
  } catch {}
  const targetCar = CLASSIC_CARS_COLLECTION.find((c) => c.id === targetCarId) || CLASSIC_CARS_COLLECTION[0];
  const assemblyPct = Math.round((mountedCount / 8) * 100);
  return { targetCar, mountedCount, assemblyPct };
}

function isChoreAssignedToKid(chore: Chore, kid: Profile): boolean {
  if (chore.assignedToProfileId === kid.id || chore.assignedToProfileId === 'all') return true;
  const kidNameLower = kid.name.toLowerCase();
  if (
    (kid.id === 'profile_kk' || kidNameLower.includes('k. k') || kidNameLower === 'kk') &&
    (chore.assignedToProfileId === 'profile_kk' || chore.assignedToProfileId === 'profile_maya')
  ) {
    return true;
  }
  if (
    (kid.id === 'profile_cj' || kidNameLower.includes('c. j') || kidNameLower === 'cj') &&
    (chore.assignedToProfileId === 'profile_cj' || !chore.assignedToProfileId)
  ) {
    return true;
  }
  return false;
}

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  profiles,
  chores,
  rewardCards = [],
  notifications = [],
  inspectedChildId: controlledInspectedChildId,
  onSelectInspectChild,
  onViewChildStable,
  onOpenProofModal,
  onOpenReviewModal,
  onQuickApproveChore,
  onQuickRejectChore,
  onResetDailyChores,
  onOpenAddChoreModal,
  onOpenAssignGroupModal,
  onMarkSimpleDone,
  onToggleDone,
  onToggleWaterGlass,
  onSwitchToGallery,
  onCashOutAllowance,
  onUpdateKidAllowance,
  onAdjustChildPoints,
  onOpenProfileModal,
}) => {
  const kids = profiles.filter((p) => p.role === 'child' && !p.isGuest);
  const defaultChild = kids[0];

  const [localInspectedChildId, setLocalInspectedChildId] = useState<string | null>(null);
  const [inspectSubTab, setInspectSubTab] = useState<'todo' | 'done' | 'proofs'>('todo');
  const [editingPointsKidId, setEditingPointsKidId] = useState<string | null>(null);
  const [pointsInput, setPointsInput] = useState<string>('');

  const activeInspectedChildId =
    controlledInspectedChildId !== undefined ? controlledInspectedChildId : localInspectedChildId;

  const setActiveInspectChild = (kidId: string | null, initialTab: 'todo' | 'done' | 'proofs' = 'todo') => {
    setInspectSubTab(initialTab);
    if (onSelectInspectChild) {
      onSelectInspectChild(kidId);
    } else {
      setLocalInspectedChildId(kidId);
    }
  };

  const inspectedKid = useMemo(
    () => (activeInspectedChildId ? kids.find((k) => k.id === activeInspectedChildId) || null : null),
    [activeInspectedChildId, kids]
  );

  // Pending photo reviews: check status, currentSubmission, history, AND submitted notifications
  const rawPendingReviews: Chore[] = chores.filter(
    (c) =>
      c.status === 'pending_approval' ||
      (c.currentSubmission && c.currentSubmission.status === 'pending' && !isStockMockPhoto(c.currentSubmission.photoUrl)) ||
      (c.history && c.history.length > 0 && c.history[0]?.status === 'pending' && !isStockMockPhoto(c.history[0]?.photoUrl))
  );

  // Ingest any submitted photo proofs from notifications that haven't been completed yet
  if (notifications && notifications.length > 0) {
    notifications.forEach((notif) => {
      if (notif.type === 'chore_submitted' && notif.photoUrl && !isStockMockPhoto(notif.photoUrl) && notif.choreId) {
        const existingChore = chores.find((c) => c.id === notif.choreId);
        const submitter =
          profiles.find((p) => p.name === notif.senderProfileName) ||
          profiles.find((p) => p.id === existingChore?.assignedToProfileId) ||
          defaultChild;

        if (existingChore) {
          if (existingChore.status !== 'completed' && !rawPendingReviews.some((p) => p.id === existingChore.id)) {
            rawPendingReviews.push({
              ...existingChore,
              status: 'pending_approval',
              currentSubmission: {
                photoUrl: notif.photoUrl,
                submittedAt: notif.timestamp,
                submittedByProfileId: submitter?.id || 'all',
                status: 'pending',
                notes: notif.message,
              },
            });
          }
        } else if (!rawPendingReviews.some((p) => p.id === notif.choreId)) {
          rawPendingReviews.push({
            id: notif.choreId,
            title: notif.choreTitle || 'Chore Verification Proof',
            description: notif.message,
            category: 'morning_routine',
            points: 50,
            rewardAmount: 2.5,
            status: 'pending_approval',
            requiresPhoto: true,
            frequency: 'daily',
            assignedToProfileId: submitter?.id || 'all',
            currentSubmission: {
              photoUrl: notif.photoUrl,
              submittedAt: notif.timestamp,
              submittedByProfileId: submitter?.id || 'all',
              status: 'pending',
              notes: notif.message,
            },
            history: [],
          });
        }
      }
    });
  }

  const seenPendingIds = new Set<string>();
  const pendingReviews = rawPendingReviews.filter((c) => {
    if (!c || !c.id || seenPendingIds.has(c.id)) return false;
    seenPendingIds.add(c.id);
    return true;
  });

  // Helper to collect chores Done, To-Do, and all Photo Proofs for a given child
  const getKidBreakdown = (kid: Profile) => {
    const assignedChores = chores.filter((c) => isChoreAssignedToKid(c, kid));
    const doneChores = assignedChores.filter((c) => c.status === 'completed');
    const todoChores = assignedChores.filter((c) => c.status !== 'completed');

    const proofs: {
      id: string;
      choreId: string;
      choreTitle: string;
      photoUrl: string;
      submittedAt: string;
      status: 'pending' | 'approved' | 'rejected';
      notes?: string;
      feedback?: string;
      points: number;
      rawChore: Chore;
    }[] = [];

    chores.forEach((chore) => {
      const submittedByKid = chore.currentSubmission?.submittedByProfileId === kid.id;
      const belongsToKid = isChoreAssignedToKid(chore, kid);

      if (
        (submittedByKid || belongsToKid) &&
        chore.currentSubmission?.photoUrl &&
        !isStockMockPhoto(chore.currentSubmission.photoUrl)
      ) {
        proofs.push({
          id: `cur_${chore.id}_${kid.id}`,
          choreId: chore.id,
          choreTitle: chore.title,
          photoUrl: chore.currentSubmission.photoUrl,
          submittedAt: chore.currentSubmission.submittedAt,
          status: chore.currentSubmission.status,
          notes: chore.currentSubmission.notes,
          feedback: chore.currentSubmission.reviewNotes,
          points: chore.points,
          rawChore: chore,
        });
      }

      (chore.history || []).forEach((h) => {
        const histMatch = h.profileId === kid.id || (!h.profileId && belongsToKid);
        if (
          histMatch &&
          h.photoUrl &&
          !isStockMockPhoto(h.photoUrl) &&
          h.submittedAt !== chore.currentSubmission?.submittedAt
        ) {
          proofs.push({
            id: `hist_${h.id}_${kid.id}`,
            choreId: chore.id,
            choreTitle: h.choreTitle || chore.title,
            photoUrl: h.photoUrl,
            submittedAt: h.submittedAt,
            status: h.status,
            notes: h.notes,
            feedback: h.reviewFeedback,
            points: h.pointsEarned || chore.points,
            rawChore: {
              ...chore,
              currentSubmission: {
                photoUrl: h.photoUrl,
                submittedAt: h.submittedAt,
                submittedByProfileId: kid.id,
                status: h.status,
                notes: h.notes,
                reviewNotes: h.reviewFeedback,
                reviewedAt: h.reviewedAt,
              },
            },
          });
        }
      });
    });

    // Include notification photo submissions by this kid not yet present
    notifications.forEach((n) => {
      if (n.type === 'chore_submitted' && n.photoUrl && !isStockMockPhoto(n.photoUrl)) {
        const matchesName = n.senderProfileName === kid.name;
        const matchedChore = chores.find((c) => c.id === n.choreId);
        if (!matchesName && (!matchedChore || !isChoreAssignedToKid(matchedChore, kid))) return;
        if (proofs.some((p) => p.photoUrl === n.photoUrl)) return;

        const synthChore: Chore = matchedChore
          ? {
              ...matchedChore,
              status: matchedChore.status === 'completed' ? 'completed' : 'pending_approval',
              currentSubmission: matchedChore.currentSubmission?.photoUrl
                ? matchedChore.currentSubmission
                : {
                    photoUrl: n.photoUrl,
                    submittedAt: n.timestamp,
                    submittedByProfileId: kid.id,
                    status: matchedChore.status === 'completed' ? 'approved' : 'pending',
                    notes: n.message,
                  },
            }
          : {
              id: n.choreId || `chore_${n.id}`,
              title: n.choreTitle || 'Chore Verification Proof',
              description: n.message,
              category: 'morning_routine',
              points: 50,
              rewardAmount: 2.5,
              status: 'pending_approval',
              requiresPhoto: true,
              frequency: 'daily',
              assignedToProfileId: kid.id,
              currentSubmission: {
                photoUrl: n.photoUrl,
                submittedAt: n.timestamp,
                submittedByProfileId: kid.id,
                status: 'pending',
                notes: n.message,
              },
              history: [],
            };

        proofs.push({
          id: `notif_${n.id}`,
          choreId: synthChore.id,
          choreTitle: synthChore.title,
          photoUrl: n.photoUrl,
          submittedAt: n.timestamp,
          status: synthChore.status === 'completed' ? 'approved' : 'pending',
          notes: n.message,
          points: synthChore.points,
          rawChore: synthChore,
        });
      }
    });

    proofs.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    return { assignedChores, doneChores, todoChores, proofs };
  };

  return (
    <div className="space-y-6">
      {/* 1. Clean Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-amber-500/15">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-400/90 block">
            Chief Concours Inspection
          </span>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-serif mt-0.5">
            Parent Driveway &amp; Inspection
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Verify chore photo proofs, allocate Dragon Points, and manage weekly allowances.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onResetDailyChores && (
            <button
              type="button"
              onClick={onResetDailyChores}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#0C1D33] hover:bg-[#132C4B] text-amber-200 border border-amber-500/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Reset completed daily chores back to To-Do for today while keeping all photo history"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Reset Daily</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddChoreModal}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 text-slate-950 shrink-0" />
            <span>Assign Chore Group</span>
          </button>
        </div>
      </div>

      {/* 2. Photo Review Queue — Compact sleek bar when empty, full crisp grid when proofs await review */}
      {pendingReviews.length === 0 ? (
        <div className="rounded-xl bg-[#0B1B30] border border-amber-500/20 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">All chore photos reviewed</p>
              <p className="text-xs text-slate-400 truncate">
                Tap any child below to inspect Done chores, To-Do items, and photo proofs.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSwitchToGallery}
            className="text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Photo Archive →
          </button>
        </div>
      ) : (
        <div className="relative rounded-xl overflow-hidden border border-amber-500/30 bg-[#0B1B30] text-white p-5 sm:p-6">
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img
              src={CAR_IMAGES.garageShowroom}
              alt="Showroom Garage"
              className="w-full h-full object-cover object-center opacity-15"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B1B30]/85 via-[#0B1B30]/95 to-[#0B1B30]" />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
                  <Camera className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="uppercase tracking-wider font-bold">
                    {pendingReviews.length} Photo{pendingReviews.length === 1 ? '' : 's'} Waiting for Approval
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white font-serif mt-0.5">
                  Photo Verification Queue
                </h3>
              </div>

              <button
                type="button"
                onClick={onSwitchToGallery}
                className="text-xs text-amber-300 hover:text-amber-200 font-semibold cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                Full Photo Archive →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingReviews.map((chore) => {
                const submitter = profiles.find((p) => p.id === chore.currentSubmission?.submittedByProfileId) || defaultChild;
                const cat = CATEGORY_DEFINITIONS.find((c) => c.id === chore.category) || CATEGORY_DEFINITIONS[0];
                const proofImg = chore.currentSubmission?.photoUrl || (chore.history && chore.history[0]?.photoUrl);

                return (
                  <div
                    key={chore.id}
                    className="bg-[#081526] text-slate-100 rounded-xl p-4 border border-amber-500/25 flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-xl shrink-0">{submitter?.avatar || '🚗'}</span>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-white font-serif truncate">{chore.title}</h4>
                            <p className="text-xs text-slate-400 truncate">
                              {submitter?.name || 'Family Driver'} · {cat.name}
                            </p>
                          </div>
                        </div>

                        <span className="text-xs font-bold text-amber-300 font-mono tabular-nums whitespace-nowrap shrink-0">
                          +{chore.points} DP
                        </span>
                      </div>

                      {proofImg ? (
                        <div className="relative rounded-lg overflow-hidden aspect-16/9 bg-slate-950 border border-white/10">
                          <img
                            src={proofImg}
                            alt="Chore proof submitted"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="p-3 bg-[#0C1D33] rounded-lg border border-amber-500/15 flex items-center gap-2 text-xs text-amber-200">
                          <Camera className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>Photo proof ready — tap Inspect to view</span>
                        </div>
                      )}

                      {chore.currentSubmission?.notes && (
                        <p className="text-xs text-slate-300 italic line-clamp-2">
                          &ldquo;{chore.currentSubmission.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-white/10 space-y-2.5">
                      <div className="flex items-center gap-2">
                        {onQuickApproveChore && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playApprovalFanfare();
                              try {
                                confetti({ particleCount: 75, spread: 60, origin: { y: 0.6 } });
                              } catch {}
                              onQuickApproveChore(chore.id, 'Approved with 1-Tap Concours Inspection!');
                            }}
                            className="flex-1 py-2 px-3 text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-amber-400 hover:from-emerald-300 hover:to-amber-300 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-950 shrink-0" />
                            <span>Approve (+{chore.points} DP)</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onOpenReviewModal(chore)}
                          className="py-2 px-3 text-xs font-semibold text-amber-200 bg-[#0D213B] hover:bg-[#142F52] border border-amber-500/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          title="Open full-size zoom & inspection dialog"
                        >
                          Inspect
                        </button>
                      </div>

                      {onQuickRejectChore && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                          <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">Send back:</span>
                          {[
                            { label: 'Clearer Photo', note: 'Please take a clearer, well-lit photo so Mom can inspect!' },
                            { label: 'Finish Corners', note: 'Almost there! Please tidy the corners and snap another photo.' },
                            { label: 'Second Pass', note: 'Needs one more polish pass before earning full Dragon Points.' },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                sound.playNeedsFixTone();
                                onQuickRejectChore(chore.id, preset.note);
                              }}
                              className="px-2 py-1 rounded text-[11px] font-medium bg-rose-950/50 hover:bg-rose-900/70 text-rose-200 border border-rose-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. Weekly Allowance & Cash Out Station (Clean 2-Column Layout) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white font-serif">
              Weekly Allowance &amp; Cash Out
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Tap a driver card to inspect Done chores, To-Do tasks, and Photo Proofs.
            </p>
          </div>
          <span className="text-xs font-mono text-amber-300/90 whitespace-nowrap shrink-0">
            {kids.length} Driver{kids.length === 1 ? '' : 's'}
          </span>
        </div>

        {kids.length === 0 ? (
          <div className="bg-[#0B1B30] rounded-xl border border-amber-500/30 p-6 sm:p-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center text-2xl">
              🚗
            </div>
            <h4 className="text-base font-bold text-white font-serif">
              Create Your First Child Driver Profile
            </h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              Your private family household is ready. Add your children to assign chores, track weekly allowances, and unlock their 3D classic car garage.
            </p>
            {onOpenProfileModal && (
              <button
                type="button"
                onClick={onOpenProfileModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Child Profile</span>
              </button>
            )}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {kids.map((kid) => {
            const isEnabled = kid.allowanceEnabled !== false;
            const allowance = kid.weeklyAllowance ?? (kid.id === 'profile_cj' ? 20 : kid.id === 'profile_kk' ? 10 : 0);
            const weeklyStats = getWeeklyAllowanceSummary(kid, chores, rewardCards);
            const breakdown = getKidBreakdown(kid);
            const stable = getChildStableSnapshot(kid);
            const isCurrentlyInspected = inspectedKid?.id === kid.id;

            return (
              <div
                key={kid.id}
                onClick={() => setActiveInspectChild(kid.id, 'todo')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveInspectChild(kid.id, 'todo');
                  }
                }}
                className={`bg-[#0B1B30] hover:bg-[#0E223D] rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer text-left ${
                  isCurrentlyInspected
                    ? 'border-amber-400 ring-1 ring-amber-400/40'
                    : 'border-amber-500/20 hover:border-amber-400/45'
                }`}
              >
                {/* Top Row: Avatar, Name, Unboxed Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-xl bg-[#071322] border border-amber-500/20 flex items-center justify-center text-2xl shrink-0">
                      {kid.avatar}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-base font-bold text-white font-serif truncate">{kid.name}</h4>
                        <span className="inline-flex items-center gap-0.5 text-xs font-mono text-amber-300 shrink-0 tabular-nums">
                          <Flame className="w-3.5 h-3.5 text-amber-400" />
                          {kid.streakDays}d
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-1.5 text-xs text-slate-300 font-mono tabular-nums mt-0.5">
                        <span className="text-amber-300 font-semibold">{kid.points} DP</span>
                        {onAdjustChildPoints && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (editingPointsKidId === kid.id) {
                                setEditingPointsKidId(null);
                              } else {
                                setEditingPointsKidId(kid.id);
                                setPointsInput(String(kid.points));
                              }
                            }}
                            className="text-[10px] font-sans font-semibold text-amber-300/90 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
                            title={`Adjust ${kid.name}'s Dragon Points`}
                          >
                            {editingPointsKidId === kid.id ? 'Close' : 'Adjust DP'}
                          </button>
                        )}
                        <span className="text-slate-500">·</span>
                        <span className="text-emerald-400 font-semibold">${(kid.balance || 0).toFixed(2)} bank</span>
                      </div>
                      {onAdjustChildPoints && editingPointsKidId === kid.id && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="mt-2 p-2 rounded-lg bg-[#071322] border border-amber-500/30 flex items-center flex-wrap gap-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const next = Math.max(0, kid.points - 25);
                              onAdjustChildPoints(kid.id, next);
                              setPointsInput(String(next));
                            }}
                            className="px-2 py-1 text-[11px] font-mono font-bold text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/35 rounded cursor-pointer"
                            title="Subtract 25 Dragon Points"
                          >
                            -25
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={1000000}
                            value={pointsInput}
                            onChange={(e) => setPointsInput(e.target.value)}
                            className="w-20 px-2 py-1 text-xs font-mono text-white bg-[#0B1B30] border border-amber-500/35 rounded focus:outline-none focus:border-amber-400"
                            aria-label={`${kid.name} Dragon Points`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = parseInt(pointsInput, 10);
                              const safeVal = Number.isFinite(parsed) ? Math.max(0, parsed) : kid.points;
                              onAdjustChildPoints(kid.id, safeVal);
                              setEditingPointsKidId(null);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                      isEnabled
                        ? weeklyStats.settledThisWeek
                          ? 'text-emerald-300'
                          : 'text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {isEnabled ? (weeklyStats.settledThisWeek ? '✓ Settled' : '● Active') : 'Paused'}
                  </span>
                </div>

                {/* Middle Row: Clickable 3-Column Hairline Stat Strip (Done | To Do | Proofs) */}
                <div className="grid grid-cols-3 divide-x divide-amber-500/15 border-y border-amber-500/15 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveInspectChild(kid.id, 'done');
                    }}
                    className="px-2 py-0.5 hover:bg-white/[0.03] rounded-l transition-colors cursor-pointer"
                  >
                    <span className="text-base font-bold font-mono text-emerald-400 tabular-nums block leading-tight">
                      {breakdown.doneChores.length}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Done</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveInspectChild(kid.id, 'todo');
                    }}
                    className="px-2 py-0.5 hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <span className="text-base font-bold font-mono text-amber-300 tabular-nums block leading-tight">
                      {breakdown.todoChores.length}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">To Do</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveInspectChild(kid.id, 'proofs');
                    }}
                    className="px-2 py-0.5 hover:bg-white/[0.03] rounded-r transition-colors cursor-pointer"
                  >
                    <span className="text-base font-bold font-mono text-cyan-300 tabular-nums block leading-tight">
                      {breakdown.proofs.length}
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Proofs</span>
                  </button>
                </div>

                {/* Clean 2x2 Key-Value Metadata */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-400 block">Weekly Rate</span>
                    <span className="font-mono font-semibold text-white tabular-nums">
                      ${allowance.toFixed(2)}/wk
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-400 block">This Week</span>
                    <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                      {weeklyStats.completedThisWeekCount} done · +{weeklyStats.weeklyPointsEarned} DP
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-400 block">Stable Build</span>
                    <span className="font-mono text-amber-200 truncate block" title={stable.targetCar.name}>
                      {stable.targetCar.name.split(' ').slice(0, 3).join(' ')} ({stable.assemblyPct}%)
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-400 block">Today&apos;s Water</span>
                    <span className="font-mono font-semibold text-sky-300 tabular-nums inline-flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-sky-400 shrink-0" />
                      {getCompletedWaterSlotsForToday(kid).length}/{MAX_DAILY_WATER_GLASSES} glasses
                    </span>
                  </div>
                </div>

                {/* Action Footer — Clean Single-Line Non-Wrapping Buttons */}
                <div
                  className="pt-3 border-t border-amber-500/15 flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (onCashOutAllowance) {
                        onCashOutAllowance(kid.id, allowance);
                      }
                    }}
                    disabled={!isEnabled || allowance <= 0}
                    className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      isEnabled && allowance > 0
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <span>Cash Out ${allowance.toFixed(2)}</span>
                  </button>

                  {onViewChildStable && (
                    <button
                      type="button"
                      onClick={() => onViewChildStable(kid.id)}
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#071322] hover:bg-[#112746] text-amber-200 border border-amber-500/25 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      title={`View ${kid.name}'s Classic Stable from Mom's Parent Account`}
                    >
                      <Car className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Stable</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateKidAllowance) {
                        onUpdateKidAllowance(kid.id, allowance, !isEnabled);
                      }
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg bg-[#071322] hover:bg-[#112746] text-slate-300 hover:text-white border border-amber-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title={isEnabled ? 'Pause allowance' : 'Enable allowance'}
                  >
                    {isEnabled ? 'Pause' : 'Enable'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* 3B. Chore Category Groups — 1-Tap Parent Assignment */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-white font-serif flex items-center gap-2">
              <Layers className="w-4.5 h-4.5 text-amber-400 shrink-0" />
              <span>Chore Category Groups</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Assign an entire group of chores (like Morning Polish or Weekend Concours) to show on your child&apos;s checklist.
            </p>
          </div>
          <span className="text-xs font-mono text-amber-300/90 whitespace-nowrap shrink-0">
            {CATEGORY_DEFINITIONS.length} Groups
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORY_DEFINITIONS.map((cat) => {
            const groupItems = CHORE_CATEGORY_GROUPS[cat.id] || [];
            const assignedInCat = chores.filter((c) => c.category === cat.id).length;
            return (
              <div
                key={cat.id}
                className="rounded-xl bg-[#0B1B30] border border-amber-500/20 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white font-serif truncate">
                        {cat.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {cat.description}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-amber-300 shrink-0 tabular-nums">
                      {assignedInCat} active
                    </span>
                  </div>

                  <ul className="space-y-1 pt-2 border-t border-white/10">
                    {groupItems.map((item) => (
                      <li
                        key={item.templateId}
                        className="flex items-center justify-between gap-2 text-xs text-slate-200"
                      >
                        <span className="truncate">· {item.title}</span>
                        <span className="text-[11px] font-mono text-amber-300/90 tabular-nums shrink-0">
                          +{item.points} DP
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onOpenAssignGroupModal) {
                      onOpenAssignGroupModal(cat.id);
                    } else {
                      onOpenAddChoreModal();
                    }
                  }}
                  className="w-full min-h-[40px] py-2 px-3 rounded-lg bg-[#071322] hover:bg-amber-400 text-amber-200 hover:text-slate-950 border border-amber-500/30 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Assign {cat.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Child Driver Dossier Modal (Done / To-Do / Photo Proofs) */}
      {inspectedKid && (() => {
        const breakdown = getKidBreakdown(inspectedKid);
        const stable = getChildStableSnapshot(inspectedKid);
        const allowance =
          inspectedKid.weeklyAllowance ?? (inspectedKid.id === 'profile_cj' ? 20 : inspectedKid.id === 'profile_kk' ? 10 : 0);
        const isEnabled = inspectedKid.allowanceEnabled !== false;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setActiveInspectChild(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl max-h-[90dvh] flex flex-col bg-[#081525] border border-amber-400/40 rounded-2xl shadow-2xl overflow-hidden text-white"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 bg-[#0C1D33] border-b border-amber-500/20 flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#071322] border border-amber-400/30 flex items-center justify-center text-2xl shrink-0">
                    {inspectedKid.avatar}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white font-serif truncate">
                        {inspectedKid.name}&apos;s Driver Dossier
                      </h3>
                      <span className="text-xs font-mono text-amber-300 shrink-0 tabular-nums">
                        · 🔥 {inspectedKid.streakDays}d
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                      <span className="text-amber-300 font-semibold">{inspectedKid.points} DP</span>
                      <span className="text-slate-600">·</span>
                      <span>Bank <strong className="text-emerald-400">${(inspectedKid.balance || 0).toFixed(2)}</strong></span>
                      <span className="text-slate-600">·</span>
                      <span>${allowance.toFixed(2)}/wk</span>
                      <span className="text-slate-600">·</span>
                      <span className="truncate text-amber-200">{stable.targetCar.name} ({stable.assemblyPct}%)</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveInspectChild(null)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  aria-label="Close child profile inspection"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Sub-tab & Action Bar */}
              <div className="px-4 sm:px-5 py-2.5 bg-[#09182D] border-b border-amber-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'todo' as const, label: 'To Do', count: breakdown.todoChores.length },
                    { id: 'done' as const, label: 'Done', count: breakdown.doneChores.length },
                    { id: 'proofs' as const, label: 'Photo Proofs', count: breakdown.proofs.length },
                  ].map((tab) => {
                    const active = inspectSubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setInspectSubTab(tab.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                          active
                            ? 'bg-amber-400 text-slate-950 font-bold'
                            : 'text-slate-300 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {tab.label} ({tab.count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {onViewChildStable && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveInspectChild(null);
                        onViewChildStable(inspectedKid.id);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#0C2240] hover:bg-[#133058] text-amber-200 border border-amber-400/30 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Wrench className="w-3.5 h-3.5 text-amber-400" />
                      <span>View Stable</span>
                    </button>
                  )}

                  {onCashOutAllowance && (
                    <button
                      type="button"
                      disabled={!isEnabled || allowance <= 0}
                      onClick={() => onCashOutAllowance(inspectedKid.id, allowance)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                        isEnabled && allowance > 0
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Cash Out ${allowance.toFixed(2)}
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
                {/* Daily 8-Glass Water Tracker Summary */}
                <WaterHydrationTracker
                  profile={inspectedKid}
                  onToggleWaterGlass={onToggleWaterGlass}
                  compact
                />

                {inspectSubTab === 'todo' && (
                  <>
                    {breakdown.todoChores.length === 0 ? (
                      <div className="p-8 rounded-xl bg-[#0C1D33] border border-emerald-500/20 text-center space-y-1.5">
                        <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto" />
                        <h4 className="text-sm font-bold text-white font-serif">
                          All chores completed for {inspectedKid.name}
                        </h4>
                        <p className="text-xs text-slate-400">
                          Ready for Weekly Cash Out or bonus Dragon Points.
                        </p>
                      </div>
                    ) : (
                      breakdown.todoChores.map((chore) => {
                        const isPending = chore.status === 'pending_approval';
                        const isNeedsRedo = chore.status === 'needs_redo';

                        return (
                          <div
                            key={chore.id}
                            className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                              isPending
                                ? 'bg-[#102440] border-amber-400/40'
                                : isNeedsRedo
                                ? 'bg-rose-950/25 border-rose-500/35'
                                : 'bg-[#0C1D33] border-amber-500/15'
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2 text-[11px] font-mono">
                                <span
                                  className={
                                    isPending
                                      ? 'text-amber-300 font-bold'
                                      : isNeedsRedo
                                      ? 'text-rose-300 font-bold'
                                      : 'text-slate-400'
                                  }
                                >
                                  {isPending ? 'Waiting Approval' : isNeedsRedo ? 'Needs Redo' : 'To Do'}
                                </span>
                                {chore.scheduledClockTime && (
                                  <>
                                    <span className="text-slate-600">·</span>
                                    <span className="text-slate-300 flex items-center gap-1 tabular-nums">
                                      <Clock className="w-3 h-3 text-amber-400" />
                                      {chore.scheduledClockTime}
                                    </span>
                                  </>
                                )}
                                <span className="text-slate-600">·</span>
                                <span className="text-amber-300 font-semibold tabular-nums">
                                  +{chore.points} DP
                                </span>
                              </div>
                              <h5 className="text-sm font-bold text-white font-serif">{chore.title}</h5>
                              <p className="text-xs text-slate-400 line-clamp-2">{chore.description}</p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {isPending && onQuickApproveChore && (
                                <button
                                  type="button"
                                  onClick={() => onQuickApproveChore(chore.id, 'Approved by Mom from Child Dossier!')}
                                  className="px-3 py-1.5 text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg cursor-pointer whitespace-nowrap"
                                >
                                  Approve
                                </button>
                              )}
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={() => onOpenReviewModal(chore)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#081525] hover:bg-[#102948] text-amber-200 border border-amber-400/35 rounded-lg cursor-pointer whitespace-nowrap"
                                >
                                  Inspect
                                </button>
                              )}
                              {!isPending && chore.requiresPhoto && (
                                <button
                                  type="button"
                                  onClick={() => onOpenProofModal(chore)}
                                  className="px-3 py-1.5 text-xs font-semibold bg-[#081525] hover:bg-[#102948] text-cyan-300 border border-cyan-500/30 rounded-lg cursor-pointer whitespace-nowrap"
                                >
                                  Photo
                                </button>
                              )}
                              {!isPending && (
                                <button
                                  type="button"
                                  onClick={() => onMarkSimpleDone(chore.id)}
                                  className="px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg cursor-pointer whitespace-nowrap"
                                >
                                  Mark Done
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                )}

                {inspectSubTab === 'done' && (
                  <>
                    {breakdown.doneChores.length === 0 ? (
                      <div className="p-8 rounded-xl bg-[#0C1D33] border border-amber-500/15 text-center space-y-1.5">
                        <AlertTriangle className="w-7 h-7 text-amber-400 mx-auto" />
                        <p className="text-sm font-semibold text-white">No chores completed yet today for {inspectedKid.name}.</p>
                      </div>
                    ) : (
                      breakdown.doneChores.map((chore) => (
                        <div
                          key={chore.id}
                          className="p-3.5 rounded-xl bg-[#0C1D33] border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 text-[11px] font-mono">
                              <span className="text-emerald-400 font-bold">✓ Completed</span>
                              <span className="text-slate-600">·</span>
                              <span className="text-amber-300 font-semibold tabular-nums">+{chore.points} DP</span>
                              {chore.currentSubmission?.reviewedAt && (
                                <>
                                  <span className="text-slate-600">·</span>
                                  <span className="text-slate-400 tabular-nums">
                                    {new Date(chore.currentSubmission.reviewedAt).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </>
                              )}
                            </div>
                            <h5 className="text-sm font-bold text-white font-serif">{chore.title}</h5>
                            {chore.currentSubmission?.reviewNotes && (
                              <p className="text-xs text-emerald-300/90 italic">
                                &ldquo;{chore.currentSubmission.reviewNotes}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {chore.currentSubmission?.photoUrl && !isStockMockPhoto(chore.currentSubmission.photoUrl) && (
                              <button
                                type="button"
                                onClick={() => onOpenReviewModal(chore)}
                                className="px-3 py-1.5 text-xs font-semibold bg-[#081525] hover:bg-[#102948] text-cyan-300 border border-cyan-500/30 rounded-lg cursor-pointer whitespace-nowrap"
                              >
                                View Photo
                              </button>
                            )}
                            {onToggleDone && (
                              <button
                                type="button"
                                onClick={() => onToggleDone(chore.id)}
                                className="px-3 py-1.5 text-xs font-semibold bg-[#081525] hover:bg-rose-950/60 text-slate-300 hover:text-rose-200 border border-amber-500/20 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                title="Mark back to To-Do"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Undo</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </>
                )}

                {inspectSubTab === 'proofs' && (
                  <>
                    {breakdown.proofs.length === 0 ? (
                      <div className="p-8 rounded-xl bg-[#0C1D33] border border-amber-500/15 text-center space-y-1.5">
                        <Camera className="w-8 h-8 text-amber-400 mx-auto" />
                        <h4 className="text-sm font-bold text-white">No photo proofs uploaded by {inspectedKid.name} yet</h4>
                        <p className="text-xs text-slate-400">
                          When {inspectedKid.name} submits a chore photo proof, it appears here for Mom to inspect and approve.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {breakdown.proofs.map((proof) => (
                          <div
                            key={proof.id}
                            onClick={() => onOpenReviewModal(proof.rawChore)}
                            className="bg-[#0C1D33] hover:bg-[#112744] rounded-xl border border-amber-500/20 hover:border-amber-400/50 overflow-hidden cursor-pointer transition-colors flex flex-col justify-between"
                          >
                            <div className="relative aspect-16/10 bg-black/70 overflow-hidden">
                              <img
                                src={proof.photoUrl}
                                alt={proof.choreTitle}
                                className="w-full h-full object-cover"
                              />
                              <span
                                className={`absolute top-2 right-2 text-[10px] font-mono font-bold px-2 py-0.5 rounded backdrop-blur-md ${
                                  proof.status === 'approved'
                                    ? 'bg-emerald-950/85 text-emerald-300'
                                    : proof.status === 'rejected'
                                    ? 'bg-rose-950/85 text-rose-300'
                                    : 'bg-amber-950/85 text-amber-300'
                                }`}
                              >
                                {proof.status === 'approved'
                                  ? 'Approved'
                                  : proof.status === 'rejected'
                                  ? 'Needs Redo'
                                  : 'Pending'}
                              </span>
                            </div>

                            <div className="p-3 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="text-xs font-bold text-white font-serif truncate">{proof.choreTitle}</h5>
                                <span className="text-[11px] font-mono text-amber-300 font-semibold shrink-0 tabular-nums">
                                  +{proof.points} DP
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                                {new Date(proof.submittedAt).toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                              {proof.notes && (
                                <p className="text-xs text-slate-300 italic line-clamp-2">&ldquo;{proof.notes}&rdquo;</p>
                              )}
                              {proof.feedback && (
                                <p className="text-xs text-emerald-300 font-medium line-clamp-2">
                                  Mom: &ldquo;{proof.feedback}&rdquo;
                                </p>
                              )}
                              <div className="pt-1 flex items-center justify-between text-[11px] font-semibold text-amber-300">
                                <span>Zoom &amp; Review</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

