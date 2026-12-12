import React, { useState } from 'react';
import { Chore, Profile, ChoreCategory, AppNotification } from '../types';
import { CATEGORY_DEFINITIONS } from '../constants/initialData';
import { isStockMockPhoto } from '../utils/storage';
import { Camera, Calendar, Clock, CheckCircle2, AlertTriangle, Eye, Filter, User, Sparkles, Wrench, X, ThumbsUp } from 'lucide-react';
import { DriverBadge } from './DriverBadge';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';

interface PhotoProofGalleryProps {
  chores: Chore[];
  profiles: Profile[];
  activeProfile: Profile;
  notifications?: AppNotification[];
  onOpenReviewModal: (chore: Chore) => void;
  onOpenProofModal: (chore: Chore) => void;
}

export const PhotoProofGallery: React.FC<PhotoProofGalleryProps> = ({
  chores,
  profiles,
  activeProfile,
  notifications = [],
  onOpenReviewModal,
  onOpenProofModal,
}) => {
  const [selectedKid, setSelectedKid] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cheeredIds, setCheeredIds] = useState<Record<string, number>>({});
  const [inspectPhotoUrl, setInspectPhotoUrl] = useState<{
    url: string;
    title: string;
    date: string;
    notes?: string;
    feedback?: string;
    points: number;
    status: string;
    kidName: string;
  } | null>(null);

  const isMom = activeProfile.role === 'parent';

  // Gather all photo records: ONLY real uploaded photos from current submissions, history records, and submitted notifications
  const allPhotoItems: {
    id: string;
    choreId: string;
    choreTitle: string;
    category: ChoreCategory;
    profileId: string;
    profileName: string;
    photoUrl: string;
    notes?: string;
    submittedAt: string;
    status: 'pending' | 'approved' | 'rejected';
    feedback?: string;
    points: number;
    rawChore: Chore;
  }[] = [];

  chores.forEach((chore) => {
    // Current submission if present and not a stock mock photo
    if (chore.currentSubmission?.photoUrl && !isStockMockPhoto(chore.currentSubmission.photoUrl)) {
      const submitter = profiles.find((p) => p.id === chore.currentSubmission?.submittedByProfileId);
      allPhotoItems.push({
        id: `current_${chore.id}`,
        choreId: chore.id,
        choreTitle: chore.title,
        category: chore.category,
        profileId: chore.currentSubmission.submittedByProfileId,
        profileName: submitter?.name || 'Family Driver',
        photoUrl: chore.currentSubmission.photoUrl,
        notes: chore.currentSubmission.notes,
        submittedAt: chore.currentSubmission.submittedAt,
        status: chore.currentSubmission.status,
        feedback: chore.currentSubmission.reviewNotes,
        points: chore.points,
        rawChore: chore,
      });
    }

    // Archived history photos (real uploaded photos only)
    if (chore.history && chore.history.length > 0) {
      chore.history.forEach((hist) => {
        if (
          hist.photoUrl &&
          !isStockMockPhoto(hist.photoUrl) &&
          hist.submittedAt !== chore.currentSubmission?.submittedAt
        ) {
          allPhotoItems.push({
            id: hist.id,
            choreId: chore.id,
            choreTitle: hist.choreTitle || chore.title,
            category: hist.category || chore.category,
            profileId: hist.profileId,
            profileName: hist.profileName,
            photoUrl: hist.photoUrl,
            notes: hist.notes,
            submittedAt: hist.submittedAt,
            status: hist.status,
            feedback: hist.reviewFeedback,
            points: hist.pointsEarned || chore.points,
            rawChore: chore,
          });
        }
      });
    }
  });

  // Also ingest any photo proof submissions from notifications so Mom never misses any proof
  if (notifications && notifications.length > 0) {
    notifications.forEach((notif) => {
      if (notif.type === 'chore_submitted' && notif.photoUrl && !isStockMockPhoto(notif.photoUrl)) {
        const notifChore = chores.find((c) => c.id === notif.choreId);
        const submitter =
          profiles.find((p) => p.name === notif.senderProfileName) ||
          profiles.find((p) => p.id === notifChore?.assignedToProfileId) ||
          profiles.find((p) => p.role === 'child') || {
            name: notif.senderProfileName || 'Child Driver',
            id: notif.choreId || 'child',
          };

        const alreadyExists = allPhotoItems.some(
          (item) => item.photoUrl === notif.photoUrl || (item.choreId === notif.choreId && item.status === 'pending')
        );

        if (!alreadyExists && (!notifChore || notifChore.status !== 'completed')) {
          const rawChore: Chore = notifChore
            ? {
                ...notifChore,
                status: 'pending_approval',
                currentSubmission: notifChore.currentSubmission?.photoUrl
                  ? notifChore.currentSubmission
                  : {
                      photoUrl: notif.photoUrl,
                      submittedAt: notif.timestamp,
                      submittedByProfileId: submitter.id,
                      status: 'pending',
                      notes: notif.message,
                    },
              }
            : {
                id: notif.choreId || `chore_${Date.now()}`,
                title: notif.choreTitle || 'Chore Verification Proof',
                description: notif.message,
                category: 'morning_routine',
                points: 50,
                rewardAmount: 2.5,
                status: 'pending_approval',
                requiresPhoto: true,
                frequency: 'daily',
                assignedToProfileId: submitter.id,
                currentSubmission: {
                  photoUrl: notif.photoUrl,
                  submittedAt: notif.timestamp,
                  submittedByProfileId: submitter.id,
                  status: 'pending',
                  notes: notif.message,
                },
                history: [],
              };

          allPhotoItems.push({
            id: `notif_${notif.id}`,
            choreId: notif.choreId || rawChore.id,
            choreTitle: notif.choreTitle || rawChore.title,
            category: rawChore.category,
            profileId: submitter.id,
            profileName: submitter.name,
            photoUrl: notif.photoUrl,
            notes: notif.message,
            submittedAt: notif.timestamp,
            status: 'pending',
            points: rawChore.points,
            rawChore,
          });
        }
      }
    });
  }

  // Sort descending by date & deduplicate by item id
  allPhotoItems.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  const seenPhotoIds = new Set<string>();
  const uniquePhotoItems = allPhotoItems.filter((item) => {
    if (!item.id || seenPhotoIds.has(item.id) || isStockMockPhoto(item.photoUrl)) return false;
    seenPhotoIds.add(item.id);
    return true;
  });

  // Filter items
  const filtered = uniquePhotoItems.filter((item) => {
    if (selectedKid !== 'all' && item.profileId !== selectedKid) return false;
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    return true;
  });

  const getCategoryMeta = (catId: ChoreCategory) => {
    return CATEGORY_DEFINITIONS.find((c) => c.id === catId) || CATEGORY_DEFINITIONS[0];
  };

  return (
    <div className="space-y-6">
      {/* 1. Clean Header & Scrollable Filters */}
      <div className="space-y-3 pb-4 border-b border-amber-500/15">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-400/90 block">
              Family Verification Archive
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-serif mt-0.5">
              Photo Proofs Gallery
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Review submitted chore photos and celebrate each driver&apos;s work.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {filtered.length} photo{filtered.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#0B1B30] rounded-lg border border-amber-500/20 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedKid('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedKid === 'all'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All Drivers
            </button>
            {profiles
              .filter((p) => p.role === 'child')
              .map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setSelectedKid(p.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedKid === p.id
                      ? 'bg-amber-400 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p.name}
                </button>
              ))}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 text-xs bg-[#0B1B30] border border-amber-500/25 rounded-lg font-semibold text-amber-100 focus:outline-none focus:border-amber-400 shrink-0"
          >
            <option value="all" className="bg-[#0B1B30]">All Routines</option>
            <option value="morning_routine" className="bg-[#0B1B30]">Morning Warm-Up</option>
            <option value="after_school" className="bg-[#0B1B30]">After School Inspection</option>
            <option value="weekend_chores" className="bg-[#0B1B30]">Weekend Detailing</option>
            <option value="kitchen_help" className="bg-[#0B1B30]">Kitchen Polish</option>
          </select>
        </div>
      </div>

      {/* Pending Proofs Strip for Parent Driver */}
      {isMom && uniquePhotoItems.filter((i) => i.status === 'pending').length > 0 && (
        <div className="p-4 bg-[#0D213B] border border-amber-400/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Camera className="w-4.5 h-4.5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">
                {uniquePhotoItems.filter((i) => i.status === 'pending').length} Photo{uniquePhotoItems.filter((i) => i.status === 'pending').length === 1 ? '' : 's'} Waiting for Approval
              </h3>
              <p className="text-xs text-slate-300 mt-0.5 truncate">
                Inspect submitted photo proofs and release Dragon Points.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const firstPending = filtered.find((i) => i.status === 'pending') || uniquePhotoItems.find((i) => i.status === 'pending');
              if (firstPending) onOpenReviewModal(firstPending.rawChore);
            }}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 text-slate-950" />
            <span>Verify Next Proof</span>
          </button>
        </div>
      )}

      {/* Photos Grid */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center bg-[#0B1B30] rounded-xl border border-amber-500/20">
          <Camera className="w-10 h-10 text-amber-400/50 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white font-serif">No verification photos yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Uploaded chore photo proofs appear here with timestamps and Mom&apos;s review status.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const cat = getCategoryMeta(item.category);
            const dateStr = new Date(item.submittedAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            const timeStr = new Date(item.submittedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={item.id}
                className="bg-[#0B1B30] rounded-xl border border-amber-500/20 hover:border-amber-400/45 transition-colors overflow-hidden flex flex-col justify-between"
              >
                {/* Photo Viewer */}
                <div
                  className="relative aspect-4/3 bg-slate-950 cursor-pointer group overflow-hidden"
                  onClick={() =>
                    setInspectPhotoUrl({
                      url: item.photoUrl,
                      title: item.choreTitle,
                      date: `${dateStr} at ${timeStr}`,
                      notes: item.notes,
                      feedback: item.feedback,
                      points: item.points,
                      status: item.status,
                      kidName: item.profileName,
                    })
                  }
                >
                  <img
                    src={item.photoUrl}
                    alt={item.choreTitle}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  <div className="absolute top-2.5 left-2.5">
                    <span className="text-[10px] font-mono text-white bg-black/70 backdrop-blur-md px-2 py-0.5 rounded tabular-nums">
                      {dateStr} · {timeStr}
                    </span>
                  </div>

                  <div className="absolute top-2.5 right-2.5">
                    {item.status === 'approved' && (
                      <span className="text-[10px] font-bold text-white bg-emerald-600/90 backdrop-blur-md px-2 py-0.5 rounded">
                        Approved
                      </span>
                    )}
                    {item.status === 'pending' && (
                      <span className="text-[10px] font-bold text-slate-950 bg-amber-400 px-2 py-0.5 rounded">
                        Pending
                      </span>
                    )}
                    {item.status === 'rejected' && (
                      <span className="text-[10px] font-bold text-white bg-rose-600/90 backdrop-blur-md px-2 py-0.5 rounded">
                        Redo
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Section */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-slate-400 truncate">{cat.name}</span>
                      <span className="text-amber-300 font-semibold tabular-nums shrink-0">
                        +{item.points} DP
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white font-serif leading-snug">{item.choreTitle}</h4>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <DriverBadge profile={profiles.find((p) => p.id === item.profileId) || { name: item.profileName, id: item.profileId }} size="xs" />
                        <span className="text-xs text-slate-300 truncate">{item.profileName}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCheeredIds((prev) => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }));
                          sound.playApprovalFanfare();
                          try {
                            confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
                          } catch {}
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#071322] hover:bg-[#102542] border border-amber-500/25 text-[11px] font-semibold text-amber-300 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                        title="Cheer on your sibling's hard work"
                      >
                        <span>🔥</span>
                        <span>Pristine{cheeredIds[item.id] ? ` (${cheeredIds[item.id]})` : ''}</span>
                      </button>
                    </div>

                    {item.notes && (
                      <p className="text-xs text-slate-300 italic pt-1 line-clamp-2">
                        &ldquo;{item.notes}&rdquo;
                      </p>
                    )}

                    {item.feedback && (
                      <p className="text-xs text-emerald-300/90 pt-1 line-clamp-2">
                        Mom: &ldquo;{item.feedback}&rdquo;
                      </p>
                    )}
                  </div>

                  {item.status === 'pending' && isMom && (
                    <div className="pt-3 border-t border-amber-500/15">
                      <button
                        type="button"
                        onClick={() => onOpenReviewModal(item.rawChore)}
                        className="w-full py-2 px-3 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-slate-950" />
                        <span>Inspect &amp; Approve</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* High Res Inspector Modal */}
      {inspectPhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-[#0C1E36] rounded-xl overflow-hidden shadow-2xl border-2 border-amber-500/40 flex flex-col max-h-[92vh] text-white">
            <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
              <div>
                <h3 className="text-base font-bold text-white font-serif">{inspectPhotoUrl.title}</h3>
                <p className="text-xs text-slate-400">
                  {inspectPhotoUrl.kidName} · {inspectPhotoUrl.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectPhotoUrl(null)}
                className="w-8 h-8 rounded-md bg-[#091628] hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center font-bold text-sm cursor-pointer border border-amber-500/20"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-black flex items-center justify-center overflow-hidden">
              <img
                src={inspectPhotoUrl.url}
                alt="Verification Photo Full"
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>

            <div className="p-5 bg-[#081525] space-y-2 border-t border-amber-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 font-mono">
                  Reward Value: <strong className="text-amber-300 font-extrabold">+{inspectPhotoUrl.points} Dragon Points</strong>
                </span>
                <span className="text-xs font-bold text-amber-200 capitalize font-mono">
                  Status: {inspectPhotoUrl.status}
                </span>
              </div>
              {inspectPhotoUrl.notes && (
                <p className="text-xs text-slate-300 italic">
                  Note from {inspectPhotoUrl.kidName}: "{inspectPhotoUrl.notes}"
                </p>
              )}
              {inspectPhotoUrl.feedback && (
                <p className="text-xs text-amber-200 bg-amber-950/50 p-2.5 rounded border border-amber-500/30">
                  Mom's Feedback: "{inspectPhotoUrl.feedback}"
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
