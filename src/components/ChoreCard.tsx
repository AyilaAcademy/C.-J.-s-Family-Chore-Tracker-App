import React from 'react';
import { Chore, Profile } from '../types';
import { Camera, CheckCircle2, Clock, Sparkles, AlertTriangle, Eye, RotateCcw, Calendar, Award } from 'lucide-react';
import { CATEGORY_DEFINITIONS } from '../constants/initialData';
import { DriverBadge } from './DriverBadge';

interface ChoreCardProps {
  chore: Chore;
  activeProfile: Profile;
  assignedProfile?: Profile;
  onOpenProofModal: (chore: Chore) => void;
  onOpenReviewModal: (chore: Chore) => void;
  onMarkSimpleDone: (choreId: string) => void;
  onToggleDone?: (choreId: string) => void;
  onViewHistory?: (chore: Chore) => void;
}

export const ChoreCard: React.FC<ChoreCardProps> = ({
  chore,
  activeProfile,
  assignedProfile,
  onOpenProofModal,
  onOpenReviewModal,
  onMarkSimpleDone,
  onToggleDone,
  onViewHistory,
}) => {
  const isMom = activeProfile.role === 'parent';
  const categoryMeta =
    CATEGORY_DEFINITIONS.find((c) => c.id === chore.category) || CATEGORY_DEFINITIONS[0];
  const isDone = chore.status === 'completed';

  const handleToggle = () => {
    if (onToggleDone) {
      onToggleDone(chore.id);
    } else {
      onMarkSimpleDone(chore.id);
    }
  };

  return (
    <div className="bg-[#0C1E36] rounded-xl border border-amber-500/30 shadow-lg hover:border-amber-400/60 transition-all overflow-hidden flex flex-col justify-between text-white group">
      {/* Top Gold Trim Accent Line */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-amber-400/40 to-transparent group-hover:via-amber-400 transition-all" />

      {/* Main Content Area */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <span className="text-2xl p-2.5 rounded-lg bg-[#071322] border border-amber-500/20 shrink-0">
              {categoryMeta.icon}
            </span>
            <div className="flex-1 min-w-0">
              {/* Category & Photo Proof Indicator (No bubble pills! Crisp tailored typography) */}
              <div className="flex items-center gap-2 flex-wrap mb-1 text-[11px]">
                <span className="text-amber-300 font-bold uppercase tracking-wider font-mono">
                  {categoryMeta.name}
                </span>

                {chore.requiresPhoto && (
                  <>
                    <span className="text-slate-500">·</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-200/90 font-medium">
                      <Camera className="w-3 h-3 text-amber-400" />
                      <span>Photo Proof Required</span>
                    </span>
                  </>
                )}
              </div>

              <h3 className="text-sm sm:text-base font-bold text-white font-serif leading-snug truncate">
                {chore.title}
              </h3>

              <p className="text-xs text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                {chore.description}
              </p>

              {/* Scheduled Clock Time & Assignee */}
              <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2.5 flex-wrap">
                {chore.dueTimeText && (
                  <span className="flex items-center gap-1 font-mono text-amber-300">
                    <Clock className="w-3 h-3 text-amber-400" />
                    <span>{chore.dueTimeText}</span>
                  </span>
                )}
                {assignedProfile && (
                  <span className="flex items-center gap-1">
                    <DriverBadge profile={assignedProfile} size="xs" />
                    <span>Driver: <strong className="text-white font-semibold">{assignedProfile.name}</strong></span>
                  </span>
                )}
                {chore.assignedToProfileId === 'all' && (
                  <span className="text-amber-300 font-medium">All Family Crew</span>
                )}
              </div>
            </div>
          </div>

          {/* Status & Points Tag (Direct Done / Not Done toggle + Dragon points) */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {/* Status indicator: Parent can click to toggle Done/Not Done; Child sees status badge only */}
            {isMom ? (
              <button
                type="button"
                onClick={handleToggle}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-md border transition-all cursor-pointer shadow-xs ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30'
                    : chore.status === 'pending_approval'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 hover:bg-amber-500/30'
                    : 'bg-[#0E2440] text-slate-200 border-amber-500/40 hover:bg-[#15345B] hover:text-white hover:border-amber-400'
                }`}
                title={isDone ? 'Mark Not Done (Revert to To Do)' : 'Mark as Done'}
              >
                {isDone ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Done</span>
                  </>
                ) : chore.status === 'pending_approval' ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>In Review</span>
                  </>
                ) : (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full border-2 border-slate-400 inline-block" />
                    <span>Not Done</span>
                  </>
                )}
              </button>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-md border ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : chore.status === 'pending_approval'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    : 'bg-[#0E2440] text-slate-300 border-amber-500/25'
                }`}
              >
                {isDone ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Approved</span>
                  </>
                ) : chore.status === 'pending_approval' ? (
                  <>
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>In Review</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                    <span>To Do</span>
                  </>
                )}
              </span>
            )}

            <span className="inline-flex items-center gap-1 text-xs font-black text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded-md font-mono shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>+{chore.points} pts</span>
            </span>
            {chore.rewardAmount > 0 && (
              <p className="text-[10px] text-emerald-300 font-bold font-mono">
                +${chore.rewardAmount.toFixed(2)} Allowance
              </p>
            )}
          </div>
        </div>

        {/* Current Pending Proof Callout */}
        {chore.status === 'pending_approval' && chore.currentSubmission && (
          <div className="mt-3.5 p-3 bg-[#0A1A2F] border border-amber-400/40 rounded-lg flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src={chore.currentSubmission.photoUrl}
                alt="Submitted proof preview"
                className="w-12 h-12 rounded-md object-cover border border-amber-400/50 shrink-0"
              />
              <div>
                <span className="text-xs font-bold text-amber-200 flex items-center gap-1">
                  <span>📸 Photo Verification In Review</span>
                </span>
                <p className="text-[11px] text-slate-300 line-clamp-1">
                  {chore.currentSubmission.notes
                    ? `"${chore.currentSubmission.notes}"`
                    : 'Awaiting Mother review & point award'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenReviewModal(chore)}
              className="px-3 py-1.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isMom ? 'Review & Award' : 'View Photo'}</span>
            </button>
          </div>
        )}

        {/* Needs Redo Alert */}
        {chore.status === 'needs_redo' && (
          <div className="mt-3.5 p-3 bg-rose-950/40 border border-rose-500/40 rounded-lg space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Mother requested a quick touch-up:</span>
            </div>
            {chore.currentSubmission?.reviewNotes && (
              <p className="text-xs text-rose-200 italic bg-black/40 p-2 rounded border border-rose-500/20">
                "{chore.currentSubmission.reviewNotes}"
              </p>
            )}
          </div>
        )}

        {/* Completed Alert with Gold Seal */}
        {chore.status === 'completed' && (
          <div className="mt-3.5 p-2.5 bg-emerald-950/40 border border-emerald-500/40 rounded-lg flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Pristine Completion Verified · +{chore.points} Dragon Points!</span>
            </div>
            {chore.currentSubmission?.photoUrl && (
              <button
                type="button"
                onClick={() => onOpenReviewModal(chore)}
                className="text-[11px] text-amber-300 hover:text-white underline font-medium cursor-pointer"
              >
                View Photo
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Footer */}
      <div className="px-4 py-3 bg-[#081527] border-t border-amber-500/20 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {chore.history && chore.history.length > 0 && (
            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
              <Calendar className="w-3 h-3 text-amber-400" />
              <span>{chore.history.length} inspection record{chore.history.length === 1 ? '' : 's'}</span>
            </span>
          )}
        </div>

        {/* Action Button depending on user role and chore status */}
        {chore.status === 'todo' && (
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {isMom && (
              <button
                type="button"
                onClick={handleToggle}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black text-slate-950 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 active:scale-[0.98] rounded-md shadow-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-slate-950" />
                <span>✓ Mark as Done (+{chore.points} pts)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenProofModal(chore)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-md transition-all cursor-pointer ${
                isMom
                  ? 'text-amber-200 bg-[#0E2440] hover:bg-[#132F52] hover:text-white border border-amber-500/30'
                  : 'text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-xs'
              }`}
            >
              <Camera className={`w-3.5 h-3.5 ${isMom ? 'text-amber-400' : 'text-slate-950'}`} />
              <span>{isMom ? 'Photo Proof' : 'Send Photo to Mom'}</span>
            </button>
          </div>
        )}

        {chore.status === 'needs_redo' && (
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {isMom && (
              <button
                type="button"
                onClick={handleToggle}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black text-slate-950 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 active:scale-[0.98] rounded-md shadow-xs transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-slate-950" />
                <span>✓ Mark as Done</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenProofModal(chore)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] rounded-md shadow-xs transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Photo</span>
            </button>
          </div>
        )}

        {chore.status === 'pending_approval' && (
          isMom ? (
            <button
              type="button"
              onClick={() => onOpenReviewModal(chore)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-md shadow-xs transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verify & Award +{chore.points} pts</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-amber-300 bg-amber-500/20 border border-amber-400/30 px-2.5 py-1 rounded-md">
                Awaiting Mother Review
              </span>
            </div>
          )
        )}

        {chore.status === 'completed' && (
          <div className="flex items-center gap-2 flex-wrap justify-between w-full">
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5 font-mono bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-1.5 rounded-md">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Done (+{chore.points} pts)</span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-200 font-sans font-semibold">
                {chore.currentSubmission?.photoUrl ? 'Photo Verified 📸' : 'Parent Verified'}
              </span>
            </span>

            {isMom && (
              <button
                type="button"
                onClick={handleToggle}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-200 bg-[#0E2440] hover:bg-[#15345B] hover:text-white border border-amber-500/40 rounded-md transition-all cursor-pointer shadow-xs"
                title="Toggle chore back to Not Done / To Do"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                <span>Mark Not Done</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
