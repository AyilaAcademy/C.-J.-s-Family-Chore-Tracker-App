import React, { useState } from 'react';
import { RewardItem, Profile } from '../types';
import { Gift, X, Sparkles, Plus, DollarSign, Gamepad2, Film, IceCream, Moon, Trophy } from 'lucide-react';

interface CreateRewardModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: Profile[];
  onCreateReward: (newReward: Omit<RewardItem, 'id' | 'claimedCount'>) => void;
}

const REWARD_ICONS = [
  { name: 'Gamepad2', label: 'Gaming', icon: <Gamepad2 className="w-5 h-5 text-indigo-500" /> },
  { name: 'Film', label: 'Movies', icon: <Film className="w-5 h-5 text-purple-500" /> },
  { name: 'IceCream', label: 'Treats', icon: <IceCream className="w-5 h-5 text-amber-500" /> },
  { name: 'DollarSign', label: 'Cash', icon: <DollarSign className="w-5 h-5 text-emerald-500" /> },
  { name: 'Moon', label: 'Bedtime', icon: <Moon className="w-5 h-5 text-blue-500" /> },
  { name: 'Trophy', label: 'Adventure', icon: <Trophy className="w-5 h-5 text-yellow-500" /> },
];

export const CreateRewardModal: React.FC<CreateRewardModalProps> = ({
  isOpen,
  onClose,
  profiles,
  onCreateReward,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pointCost, setPointCost] = useState<number>(100);
  const [icon, setIcon] = useState('Gamepad2');
  const [assignedTo, setAssignedTo] = useState('all');
  const [category, setCategory] = useState('Entertainment');

  if (!isOpen) return null;

  const childProfiles = profiles.filter((p) => p.role === 'child' && !p.isGuest);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onCreateReward({
      title: title.trim(),
      description: description.trim() || 'Parent custom reward redeemed with chore points.',
      pointCost: Number(pointCost) || 50,
      assignedToProfileId: assignedTo,
      icon,
      category,
    });

    setTitle('');
    setDescription('');
    setPointCost(100);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[#0C1E36] text-slate-100 rounded-2xl shadow-2xl border-2 border-amber-500/40 overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-white font-serif">Set Up New Reward</h2>
              <p className="text-xs text-slate-400">Create rewards redeemable with Dragon points</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1">
              Reward Name *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Friday Pizza & Arcade Trip"
              className="w-full px-3.5 py-2.5 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1">
              Description / Terms
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Winner picks any large pizza and gets 25 game tokens!"
              className="w-full px-3.5 py-2 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
            />
          </div>

          {/* Point Cost */}
          <div className="p-3.5 bg-[#081525] rounded-xl border border-amber-500/30">
            <label className="block text-xs font-bold text-amber-300 mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Points Required to Redeem</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="10"
                step="10"
                required
                value={pointCost}
                onChange={(e) => setPointCost(parseInt(e.target.value, 10) || 10)}
                className="w-32 px-3 py-2 text-sm bg-[#0C1E36] border border-amber-500/35 rounded-lg text-white font-mono font-bold focus:outline-none focus:border-amber-400"
              />
              <span className="text-xs text-amber-200 font-medium">Points</span>
            </div>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {[50, 100, 150, 200, 300, 500].map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setPointCost(preset)}
                  className={`text-[11px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                    pointCost === preset
                      ? 'bg-amber-400 text-slate-950 font-bold border-amber-400'
                      : 'bg-[#0C1E36] text-amber-200 border-amber-500/30 hover:border-amber-400'
                  }`}
                >
                  {preset}p
                </button>
              ))}
            </div>
          </div>

          {/* Icon Choice */}
          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1.5">
              Reward Category & Icon
            </label>
            <div className="grid grid-cols-3 gap-2">
              {REWARD_ICONS.map((item) => (
                <button
                  type="button"
                  key={item.name}
                  onClick={() => {
                    setIcon(item.name);
                    setCategory(item.label);
                  }}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    icon === item.name
                      ? 'bg-[#102644] border-amber-400 text-amber-200 font-bold'
                      : 'border-amber-500/20 bg-[#081525] text-slate-300 hover:border-amber-400/50'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Assigned To */}
          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1">
              Who Can Redeem?
            </label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white cursor-pointer"
            >
              <option value="all" className="bg-[#081525]">All Child Drivers</option>
              {childProfiles.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#081525]">
                  {p.name} Only
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-amber-500/20">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-lg shadow-md transition-colors cursor-pointer"
            >
              Create Reward
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
