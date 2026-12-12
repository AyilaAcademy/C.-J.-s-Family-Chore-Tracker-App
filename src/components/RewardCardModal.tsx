import React from 'react';
import { CompletionRewardCard } from '../types';
import { X, Award, Sparkles, Clock, Calendar, CheckCircle2, Share2, Download } from 'lucide-react';
import confetti from 'canvas-confetti';

interface RewardCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  card: CompletionRewardCard | null;
}

export const RewardCardModal: React.FC<RewardCardModalProps> = ({ isOpen, onClose, card }) => {
  if (!isOpen || !card) return null;

  const handleCelebrate = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#D4AF37', '#F59E0B', '#1E3A8A', '#F8FAFC'],
      });
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-[#0F2442] via-[#0B1A30] to-[#071322] rounded-2xl shadow-2xl border-2 border-amber-400/50 p-6 sm:p-8 text-white overflow-hidden">
        {/* Gold Corner Ornaments */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-400/60" />
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-400/60" />
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-400/60" />
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-400/60" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-amber-200/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Certificate Frame */}
        <div className="border border-amber-400/30 rounded-xl p-5 bg-[#091526]/80 text-center space-y-4">
          {/* Gold Seal Header */}
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-200 text-slate-950 shadow-lg shadow-amber-500/20 border-2 border-white/40">
            <Award className="w-8 h-8" />
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-amber-300 block">
              Concours d'Elegance · Pristine Polish Award
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-amber-100 tracking-tight mt-1 font-serif">
              Certificate of Chore Completion
            </h2>
            <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent mx-auto mt-2" />
          </div>

          {/* Recipient & Chore */}
          <div className="py-2">
            <p className="text-xs text-slate-300">This official award certifies that</p>
            <p className="text-lg font-bold text-white tracking-wide mt-0.5">
              {card.profileName}
            </p>
            <p className="text-xs text-slate-300 mt-1">
              has completed with pristine excellence:
            </p>
            <div className="mt-2 p-3 bg-[#0D213B] rounded-lg border border-amber-400/20">
              <p className="text-sm font-extrabold text-amber-200">{card.choreTitle}</p>
              {card.notes && <p className="text-xs text-slate-300 mt-1 italic">"{card.notes}"</p>}
            </div>
          </div>

          {/* Photo Proof if present */}
          {card.photoUrl && (
            <div className="relative rounded-lg overflow-hidden border border-amber-400/30 max-h-40 mx-auto">
              <img
                src={card.photoUrl}
                alt={card.choreTitle}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-1 right-2 bg-black/70 backdrop-blur-xs text-[10px] text-amber-300 px-2 py-0.5 rounded border border-amber-400/30">
                Pristine Photo Verified
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-3 text-left pt-2 border-t border-amber-500/20">
            <div className="flex items-center gap-2 p-2 bg-[#0C1E36] rounded-lg border border-amber-400/10">
              <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 block">Date Awarded</span>
                <span className="text-xs font-semibold text-white">{card.date}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 p-2 bg-[#0C1E36] rounded-lg border border-amber-400/10">
              <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 block">Clock Completed</span>
                <span className="text-xs font-semibold text-white">{card.timeCompleted}</span>
              </div>
            </div>
          </div>

          {/* Dragon Points & Allowance */}
          <div className="flex items-center justify-between p-3 bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-amber-500/10 rounded-lg border border-amber-400/40">
            <div className="flex items-center gap-2">
              <span className="text-xl">🐉</span>
              <div className="text-left">
                <span className="text-[10px] text-amber-300 font-bold uppercase tracking-wider block">
                  Reward Points Deposited
                </span>
                <span className="text-base font-extrabold text-amber-200">
                  +{card.pointsEarned} Dragon Points
                </span>
              </div>
            </div>
            {card.rewardAmount > 0 && (
              <span className="text-xs font-bold text-emerald-300 bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-500/30">
                +${card.rewardAmount.toFixed(2)} Allowance
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleCelebrate}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs rounded-lg transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>Celebrate Pristine Polish</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-[#0B1A30] hover:bg-[#0E2342] text-amber-200 font-bold text-xs rounded-lg border border-amber-500/30 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
