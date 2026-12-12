import React, { useState } from 'react';
import { Profile, RewardItem } from '../types';
import {
  Sparkles,
  DollarSign,
  Gift,
  Check,
  Gamepad2,
  Film,
  IceCream,
  Plus,
  Moon,
  Trophy,
  Wrench,
  ArrowRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';
import { CAR_IMAGES } from '../constants/initialData';
import { WORKSHOP_PARTS } from './ClassicCarWorkshop';

interface RewardsStoreProps {
  activeProfile: Profile;
  rewards: RewardItem[];
  onRedeemReward: (rewardId: string) => void;
  onOpenCreateRewardModal: () => void;
  onSwitchToWorkshop?: () => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Gamepad2: <Gamepad2 className="w-5 h-5 text-indigo-400" />,
  DollarSign: <DollarSign className="w-5 h-5 text-emerald-400" />,
  Film: <Film className="w-5 h-5 text-purple-400" />,
  IceCream: <IceCream className="w-5 h-5 text-amber-400" />,
  Moon: <Moon className="w-5 h-5 text-blue-400" />,
  Trophy: <Trophy className="w-5 h-5 text-amber-400" />,
  Sparkles: <Sparkles className="w-5 h-5 text-amber-400" />,
};

export const RewardsStore: React.FC<RewardsStoreProps> = ({
  activeProfile,
  rewards,
  onRedeemReward,
  onOpenCreateRewardModal,
  onSwitchToWorkshop,
}) => {
  const isMom = activeProfile.role === 'parent';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [redemptionSuccessMsg, setRedemptionSuccessMsg] = useState<string | null>(null);

  const handleRedeem = (reward: RewardItem) => {
    if (activeProfile.points < reward.pointCost) return;

    sound.playApprovalFanfare();
    try {
      confetti({
        particleCount: 80,
        spread: 65,
        origin: { y: 0.6 },
      });
    } catch {}

    onRedeemReward(reward.id);
    setRedemptionSuccessMsg(`🎉 You redeemed "${reward.title}" for ${reward.pointCost} Dragon Points!`);
    setTimeout(() => setRedemptionSuccessMsg(null), 5000);
  };

  const categories = Array.from(new Set(rewards.map((r) => r.category || 'General')));

  const filteredRewards = rewards.filter((r) => {
    if (selectedCategory !== 'all' && (r.category || 'General') !== selectedCategory) {
      return false;
    }
    return true;
  });

  const nextGoal = rewards.find((r) => r.pointCost > activeProfile.points) || rewards[rewards.length - 1];
  const goalProgress = nextGoal ? Math.min(100, Math.round((activeProfile.points / nextGoal.pointCost) * 100)) : 100;

  return (
    <div className="space-y-6">
      {/* 1. Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-amber-500/15">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-amber-400/90 block">
            Dragon Points Vault
          </span>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white font-serif mt-0.5">
            Rewards Store
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Redeem earned Dragon Points for family privileges or classic car parts.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateRewardModal}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-slate-950 shrink-0" />
          <span>New Reward</span>
        </button>
      </div>

      {/* 2. Classic Cockpit Points Vault Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/25 bg-[#06101D] text-white p-5 sm:p-7">
        <div className="absolute inset-0 z-0">
          <img
            src={CAR_IMAGES.classicCockpit}
            alt="Classic Cockpit"
            className="w-full h-full object-cover object-center opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#06101D] via-[#06101D]/80 to-[#06101D]/40" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 flex-1">
            <span className="text-[11px] uppercase tracking-[0.14em] font-mono text-amber-300/90 block">
              {activeProfile.name}&apos;s Available Balance
            </span>

            <div className="flex items-baseline gap-2">
              <h2 className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-white">
                {activeProfile.points}
              </h2>
              <span className="text-amber-300 text-base sm:text-lg font-mono">Dragon Points</span>
            </div>

            {nextGoal && nextGoal.pointCost > activeProfile.points && (
              <div className="pt-2 max-w-md space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-300 gap-2">
                  <span className="truncate">
                    Next goal: <strong className="text-white">{nextGoal.title}</strong>
                  </span>
                  <span className="font-mono font-semibold text-amber-300 tabular-nums shrink-0">
                    {activeProfile.points} / {nextGoal.pointCost} DP
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${goalProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {onSwitchToWorkshop && (
            <button
              type="button"
              onClick={onSwitchToWorkshop}
              className="px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-4 h-4 text-slate-950 shrink-0" />
              <span>Classic Car Workshop</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Redemption success banner */}
      {redemptionSuccessMsg && (
        <div className="p-3.5 bg-emerald-600/90 text-white rounded-xl font-semibold text-xs flex items-center justify-between animate-in slide-in-from-top-2">
          <span>{redemptionSuccessMsg}</span>
          <button
            type="button"
            onClick={() => setRedemptionSuccessMsg(null)}
            className="text-white/80 hover:text-white ml-2 text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Catalog & Scrollable Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white font-serif">
              Rewards Catalog
            </h3>
            <p className="text-xs text-slate-400">
              {filteredRewards.length} reward{filteredRewards.length === 1 ? '' : 's'} available
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0B1B30] rounded-lg border border-amber-500/20 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All Rewards
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Rewards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRewards.map((reward) => {
            const canAfford = activeProfile.points >= reward.pointCost;
            const iconElement = ICON_MAP[reward.icon] || <Gift className="w-5 h-5 text-amber-400" />;

            return (
              <div
                key={reward.id}
                className="p-5 bg-[#0B1B30] rounded-xl border border-amber-500/20 hover:border-amber-400/45 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#071322] border border-amber-500/20 flex items-center justify-center shrink-0">
                        {iconElement}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-slate-400 block truncate">
                          {reward.category || 'Privilege'}
                        </span>
                        <h4 className="text-sm font-bold text-white font-serif truncate">{reward.title}</h4>
                      </div>
                    </div>

                    <span className="text-amber-300 font-bold text-xs font-mono tabular-nums whitespace-nowrap shrink-0">
                      {reward.pointCost} DP
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {reward.description}
                  </p>

                  {reward.claimedCount > 0 && (
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                      Redeemed {reward.claimedCount} time{reward.claimedCount === 1 ? '' : 's'}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-amber-500/15">
                  <button
                    type="button"
                    onClick={() => handleRedeem(reward)}
                    disabled={!canAfford}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums ${
                      canAfford
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                        : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {canAfford
                        ? `Claim (${reward.pointCost} DP)`
                        : `Need ${reward.pointCost - activeProfile.points} More DP`}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
