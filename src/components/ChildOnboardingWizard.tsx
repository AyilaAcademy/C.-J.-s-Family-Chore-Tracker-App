import React, { useState } from 'react';
import { Car, CheckCircle2, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { Profile } from '../types';
import { CLASSIC_CARS_COLLECTION } from '../constants/initialData';

export interface ChildSetupPayload {
  name: string;
  avatar: string;
  color: string;
  targetCarId: string;
}

interface ChildOnboardingWizardProps {
  childProfile: Profile;
  userEmail?: string | null;
  isLocalGuest?: boolean;
  onCompleteChildSetup: (payload: ChildSetupPayload) => Promise<void>;
  onSkip: () => void;
  onSignOut: () => Promise<void>;
}

const CHILD_AVATARS = ['🚗', '🏎️', '👦', '👧', '🧒', '🐉', '⭐', '🏆'];
const BADGE_COLORS = [
  { id: 'blue', label: 'Blue', dot: 'bg-blue-500' },
  { id: 'red', label: 'Red', dot: 'bg-rose-500' },
  { id: 'purple', label: 'Purple', dot: 'bg-purple-500' },
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-500' },
  { id: 'amber', label: 'Gold', dot: 'bg-amber-400' },
  { id: 'cyan', label: 'Cyan', dot: 'bg-cyan-400' },
];

export const ChildOnboardingWizard: React.FC<ChildOnboardingWizardProps> = ({
  childProfile,
  userEmail,
  isLocalGuest = false,
  onCompleteChildSetup,
  onSkip,
  onSignOut,
}) => {
  const [name, setName] = useState(childProfile.name || '');
  const [avatar, setAvatar] = useState(childProfile.avatar || '🚗');
  const [color, setColor] = useState(childProfile.color || 'blue');
  const [targetCarId, setTargetCarId] = useState(
    childProfile.targetCarId || CLASSIC_CARS_COLLECTION[0]?.id || 'mercedes_300sl_1957'
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Please enter your Driver Name to open your garage.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onCompleteChildSetup({
        name: cleanName,
        avatar,
        color,
        targetCarId,
      });
    } catch (err) {
      console.error('[ChildOnboardingWizard] Save error:', err);
      setError('Could not save your child profile right now. Please try again.');
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#060F1D] text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg bg-[#0B1C33] border border-cyan-400/40 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-[#081525] border-b border-cyan-400/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-cyan-400/15 border-2 border-cyan-400/50 flex items-center justify-center text-2xl shrink-0">
              {avatar}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300 font-bold">
                Child Driver Profile
              </p>
              <h1 className="text-lg sm:text-xl font-bold text-white font-serif truncate">
                Set Up Your Private Child Profile
              </h1>
              {userEmail ? (
                <p className="text-[11px] text-slate-400 truncate">{userEmail}</p>
              ) : (
                <p className="text-[11px] text-slate-400 truncate">
                  Saved on this device · Sign in with Google anytime to save history
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="px-3 py-1.5 rounded-lg bg-[#0C1E36] hover:bg-[#122A4C] border border-cyan-400/25 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isLocalGuest ? 'Back to Start' : 'Switch Account'}</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#081525] border border-cyan-400/25 flex items-start gap-2.5 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isLocalGuest ? (
                <>
                  This is your private <strong className="text-white">Child Driver</strong> garage on this device (no sign-in needed). Tap <strong className="text-amber-300">Save · Google</strong> anytime to save your history or join Mom or Dad&apos;s family invite!
                </>
              ) : (
                <>
                  This is your private <strong className="text-white">Child Driver</strong> account (not an adult parent account). Want to connect with Mom or Dad? Have your parent invite{' '}
                  <span className="text-cyan-300 font-mono">{userEmail || 'your email'}</span> from their Family Sync screen!
                </>
              )}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1.5">
              Your Driver Name *
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Jordan or Alex"
              className="w-full px-3.5 py-2.5 text-sm bg-[#081525] border border-cyan-400/35 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                Choose Your Avatar
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CHILD_AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatar(av)}
                    className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center border cursor-pointer ${
                      avatar === av
                        ? 'bg-cyan-400/20 border-cyan-300 ring-2 ring-cyan-400/30'
                        : 'bg-[#081525] border-amber-500/20 hover:border-cyan-400/50'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                Badge Color
              </label>
              <div className="flex items-center gap-2 pt-1.5">
                {BADGE_COLORS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    title={col.label}
                    onClick={() => setColor(col.id)}
                    className={`w-6 h-6 rounded-full ${col.dot} transition-transform cursor-pointer ${
                      color === col.id
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0B1C33] scale-110'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-amber-200 mb-1.5 flex items-center gap-1.5">
              <Car className="w-4 h-4 text-cyan-400" />
              <span>Pick Your Dream 3D Classic Car</span>
            </label>
            <select
              value={targetCarId}
              onChange={(e) => setTargetCarId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-[#081525] border border-cyan-400/35 rounded-xl text-white focus:outline-none focus:border-cyan-300 cursor-pointer"
            >
              {CLASSIC_CARS_COLLECTION.map((car) => (
                <option key={car.id} value={car.id} className="bg-[#081525]">
                  {car.year} {car.name}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3 border-t border-cyan-400/20">
            <button
              type="button"
              onClick={onSkip}
              disabled={isSaving}
              className="text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-amber-400 hover:from-cyan-300 hover:to-amber-300 text-slate-950 font-black text-sm shadow-lg flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                  <span>Opening Garage...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Enter My Car Garage</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
