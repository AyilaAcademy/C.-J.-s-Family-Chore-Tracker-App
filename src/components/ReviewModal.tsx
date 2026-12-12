import React, { useState } from 'react';
import { Chore, Profile } from '../types';
import { CheckCircle2, RotateCcw, X, Clock, Award, MessageSquare, AlertTriangle, Sparkles, ZoomIn, Camera, ShieldCheck } from 'lucide-react';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';
import { CATEGORY_DEFINITIONS } from '../constants/initialData';

interface ReviewModalProps {
  chore: Chore | null;
  childProfile?: Profile;
  isOpen: boolean;
  onClose: () => void;
  onApprove: (choreId: string, feedback?: string) => void;
  onReject: (choreId: string, feedback: string) => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  chore,
  childProfile,
  isOpen,
  onClose,
  onApprove,
  onReject,
}) => {
  const [feedback, setFeedback] = useState<string>('');
  const [isRequestingRedo, setIsRequestingRedo] = useState<boolean>(false);
  const [isZoomed, setIsZoomed] = useState<boolean>(false);

  if (!isOpen || !chore) return null;

  // Resolve submission from currentSubmission OR from the latest history record
  const submission = chore.currentSubmission || (chore.history && chore.history.length > 0 ? chore.history[0] : null) || {
    photoUrl: '',
    submittedAt: new Date().toISOString(),
    submittedByProfileId: childProfile?.id || '',
    notes: '',
    status: 'pending',
  };

  const photoProofUrl = submission.photoUrl || (chore.history && chore.history[0]?.photoUrl) || '';
  const childName = childProfile ? childProfile.name : 'Child Driver';
  const categoryMeta =
    CATEGORY_DEFINITIONS.find((c) => c.id === chore.category) || CATEGORY_DEFINITIONS[0];

  const handleApprove = () => {
    sound.playApprovalFanfare();

    try {
      confetti({
        particleCount: 85,
        spread: 65,
        origin: { y: 0.6 },
      });
    } catch {}

    onApprove(chore.id, feedback || 'Great work! Proof inspected and verified with Grand Distinction.');
    onClose();
  };

  const handleReject = () => {
    if (!feedback.trim()) {
      setIsRequestingRedo(true);
      return;
    }
    sound.playNeedsFixTone();
    onReject(chore.id, feedback);
    onClose();
  };

  const submittedTime = submission.submittedAt
    ? new Date(submission.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Just now';
  const submittedDate = submission.submittedAt
    ? new Date(submission.submittedAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Today';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-[#0C1E36] rounded-2xl shadow-2xl border-2 border-amber-500/50 text-white overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center justify-center font-bold text-lg">
              👑
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-rose-950 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded">
                  Parent Driver Concours Inspection
                </span>
                <span className="text-xs text-amber-300 font-bold">Queue Item</span>
              </div>
              <h2 className="text-base font-bold text-white font-serif mt-0.5">
                Review & Verify {childName}'s Chore Proof
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Chore Info Strip */}
          <div className="flex items-center justify-between p-3.5 bg-[#071322] rounded-xl border border-amber-500/30">
            <div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded border inline-block mb-1 bg-[#09182C] text-amber-300 border-amber-500/30 font-mono">
                {categoryMeta.icon} {categoryMeta.name}
              </span>
              <h3 className="text-sm font-bold text-white font-serif">{chore.title}</h3>
              <p className="text-xs text-slate-300 line-clamp-1">{chore.description}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-200 bg-amber-950/70 border border-amber-400/40 px-2.5 py-1 rounded font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>+{chore.points} Dragon pts</span>
              </span>
              {chore.rewardAmount > 0 && (
                <p className="text-xs text-emerald-400 font-bold mt-0.5 font-mono">+${chore.rewardAmount.toFixed(2)}</p>
              )}
            </div>
          </div>

          {/* Photo Proof Viewer */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>Uploaded Photo Proof from {childName}:</span>
              </span>
              <span className="flex items-center gap-1 font-mono text-[11px] text-slate-400">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {submittedDate} · {submittedTime}
              </span>
            </div>

            {/* High-Contrast Photo Container */}
            <div className="relative rounded-xl overflow-hidden border-2 border-amber-500/40 shadow-xl bg-slate-950 min-h-[220px] max-h-[360px] flex items-center justify-center">
              {photoProofUrl ? (
                <img
                  src={photoProofUrl}
                  alt={`Chore completed proof by ${childName}`}
                  className={`w-full h-full object-contain max-h-[360px] transition-transform ${isZoomed ? 'scale-125 cursor-zoom-out' : 'cursor-zoom-in'}`}
                  onClick={() => setIsZoomed(!isZoomed)}
                />
              ) : (
                <div className="p-8 text-center text-slate-400 space-y-2">
                  <Camera className="w-10 h-10 mx-auto text-slate-600" />
                  <p className="text-xs">No image attached for this submission.</p>
                </div>
              )}

              <div className="absolute bottom-2.5 left-2.5 bg-[#06101D]/90 backdrop-blur-md px-3 py-1 rounded-md text-amber-300 text-xs font-mono border border-amber-400/40 flex items-center gap-2">
                <span>📸 Verified Photo Proof · {submittedTime}</span>
              </div>

              {photoProofUrl && (
                <button
                  type="button"
                  onClick={() => setIsZoomed(!isZoomed)}
                  className="absolute top-2.5 right-2.5 p-1.5 rounded-md bg-slate-950/80 text-amber-300 border border-amber-500/30 hover:text-white cursor-pointer"
                  title="Toggle Zoom"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Child's Notes if any */}
          {submission.notes && (
            <div className="p-3 bg-[#071322] border border-amber-500/20 rounded-xl">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 mb-0.5">
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                <span>Note from {childName}:</span>
              </div>
              <p className="text-xs text-slate-200 italic">"{submission.notes}"</p>
            </div>
          )}

          {/* Request Redo feedback box if opened */}
          {isRequestingRedo && (
            <div className="p-4 bg-rose-950/40 border border-rose-500/50 rounded-xl space-y-2 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 text-rose-300 text-xs font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>Specify What Needs Touch-Up Before Awarding Dragon Points:</span>
              </div>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="e.g. Please sweep the corner behind the living room chair, then retake photo!"
                className="w-full p-2.5 text-xs bg-[#071322] border border-rose-500/40 rounded-lg focus:outline-none focus:border-rose-400 text-white placeholder:text-slate-500"
                rows={2}
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsRequestingRedo(false)}
                  className="px-3 py-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  className="px-3.5 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-md transition-colors cursor-pointer"
                >
                  Send Redo Notice to {childName}
                </button>
              </div>
            </div>
          )}

          {/* Mother Approval Note Option */}
          {!isRequestingRedo && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Inspection Praise & Feedback (Optional):
              </label>
              <input
                type="text"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="e.g. Pristine shine! Bedroom looks concours ready!"
                className="w-full px-3 py-2 text-xs bg-[#071322] border border-amber-500/30 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-amber-500/20 bg-[#081525] flex items-center justify-between gap-3">
          {!isRequestingRedo ? (
            <>
              <button
                type="button"
                onClick={() => setIsRequestingRedo(true)}
                className="py-2.5 px-4 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-950/60 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Request Touch-Up</span>
              </button>

              <button
                type="button"
                onClick={handleApprove}
                className="py-2.5 px-5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-black flex items-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-slate-950" />
                <span>Approve Photo & Release +{chore.points} Dragon Points</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsRequestingRedo(false)}
              className="py-2 px-3 text-xs text-slate-400 hover:text-white cursor-pointer ml-auto"
            >
              Back to Inspection
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
