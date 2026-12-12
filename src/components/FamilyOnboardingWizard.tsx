import React, { useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Car,
  Lock,
  LogOut,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Chore, Profile } from '../types';
import { CLASSIC_CARS_COLLECTION } from '../constants/initialData';

export interface ChildDraft {
  tempId: string;
  name: string;
  age: string;
  avatar: string;
  color: string;
  targetCarId: string;
  weeklyAllowance: string;
}

export interface FamilySetupPayload {
  householdName: string;
  parentName: string;
  parentAvatar: string;
  parentPin: string;
  children: Array<{
    name: string;
    age?: number;
    avatar: string;
    color: string;
    targetCarId: string;
    weeklyAllowance: number;
  }>;
  includeStarterChores: boolean;
}

interface FamilyOnboardingWizardProps {
  initialHouseholdName: string;
  parentProfile: Profile;
  userEmail?: string | null;
  isLocalGuest?: boolean;
  onCompleteSetup: (payload: FamilySetupPayload) => Promise<void>;
  onSkip: () => void;
  onSignOut: () => Promise<void>;
}

const PARENT_AVATARS = ['👩‍👧', '👨‍👦', '👩', '👨', '👑', '🛡️'];
const CHILD_AVATARS = ['🚗', '🏎️', '👦', '👧', '🧒', '🐉', '⭐', '🏆'];
const BADGE_COLORS = [
  { id: 'blue', label: 'Blue', dot: 'bg-blue-500' },
  { id: 'red', label: 'Red', dot: 'bg-rose-500' },
  { id: 'purple', label: 'Purple', dot: 'bg-purple-500' },
  { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-500' },
  { id: 'amber', label: 'Gold', dot: 'bg-amber-400' },
  { id: 'cyan', label: 'Cyan', dot: 'bg-cyan-400' },
];

export function buildGenericStarterChoresForChildren(childProfiles: Profile[]): Chore[] {
  const created: Chore[] = [];
  const baseTs = Date.now();

  childProfiles.forEach((child, idx) => {
    const suffix = `${child.id}_${baseTs}_${idx}`;
    created.push(
      {
        id: `chore_starter_bed_${suffix}`,
        title: 'Make Up Bed',
        description: 'Pull sheets and blanket up straight, fluff pillows, and keep your bed looking crisp and tidy.',
        category: 'morning_routine',
        assignedToProfileId: child.id,
        points: 25,
        rewardAmount: 1.0,
        frequency: 'daily',
        requiresPhoto: true,
        status: 'todo',
        dueTimeText: 'Morning Polish · 7:45 AM',
        scheduledClockTime: '07:45',
        scheduledDays: [0, 1, 2, 3, 4, 5, 6],
        history: [],
      },
      {
        id: `chore_starter_teeth_${suffix}`,
        title: 'Brush Teeth',
        description: 'Brush thoroughly for 2 full minutes, rinse well, and leave the bathroom sink spotless.',
        category: 'morning_routine',
        assignedToProfileId: child.id,
        points: 20,
        rewardAmount: 0.5,
        frequency: 'daily',
        requiresPhoto: false,
        status: 'todo',
        dueTimeText: 'Morning Polish · 8:00 AM',
        scheduledClockTime: '08:00',
        scheduledDays: [0, 1, 2, 3, 4, 5, 6],
        history: [],
      },
      {
        id: `chore_starter_water_${suffix}`,
        title: 'Drink Water (Wake-Up Glass)',
        description: 'Drink a fresh glass of water when you wake up! Keep going toward your 8 daily glasses.',
        category: 'morning_routine',
        assignedToProfileId: child.id,
        points: 15,
        rewardAmount: 0.5,
        frequency: 'daily',
        requiresPhoto: false,
        status: 'todo',
        dueTimeText: 'Morning Polish · 7:30 AM',
        scheduledClockTime: '07:30',
        scheduledDays: [0, 1, 2, 3, 4, 5, 6],
        history: [],
      },
      {
        id: `chore_starter_wc_dishes_${suffix}`,
        title: 'Dishes',
        description: 'Wash plates, bowls, cups, and utensils, rinse clean, and neatly stack in the drying rack.',
        category: 'weekend_chores',
        assignedToProfileId: child.id,
        points: 35,
        rewardAmount: 2.0,
        frequency: 'weekend',
        requiresPhoto: true,
        status: 'todo',
        dueTimeText: 'Weekend Concours · 10:00 AM',
        scheduledClockTime: '10:00',
        scheduledDays: [6, 0],
        history: [],
      },
      {
        id: `chore_starter_wc_counters_${suffix}`,
        title: 'Wipe Counters',
        description: 'Clear items off the counters and wipe every surface clean and sanitized.',
        category: 'weekend_chores',
        assignedToProfileId: child.id,
        points: 25,
        rewardAmount: 1.5,
        frequency: 'weekend',
        requiresPhoto: true,
        status: 'todo',
        dueTimeText: 'Weekend Concours · 10:30 AM',
        scheduledClockTime: '10:30',
        scheduledDays: [6, 0],
        history: [],
      },
      {
        id: `chore_starter_wc_sweep_${suffix}`,
        title: 'Sweep',
        description: 'Sweep living room, hallways, and corners thoroughly and empty dustpan neatly.',
        category: 'weekend_chores',
        assignedToProfileId: child.id,
        points: 30,
        rewardAmount: 1.5,
        frequency: 'weekend',
        requiresPhoto: true,
        status: 'todo',
        dueTimeText: 'Weekend Concours · 11:00 AM',
        scheduledClockTime: '11:00',
        scheduledDays: [6, 0],
        history: [],
      },
      {
        id: `chore_starter_wc_floors_${suffix}`,
        title: 'Clear Floors',
        description: 'Pick up all loose items, toys, and shoes so every room floor is completely clear.',
        category: 'weekend_chores',
        assignedToProfileId: child.id,
        points: 25,
        rewardAmount: 1.0,
        frequency: 'weekend',
        requiresPhoto: true,
        status: 'todo',
        dueTimeText: 'Weekend Concours · 11:30 AM',
        scheduledClockTime: '11:30',
        scheduledDays: [6, 0],
        history: [],
      }
    );
  });

  return created;
}

function makeEmptyChild(index: number): ChildDraft {
  const defaultCar = CLASSIC_CARS_COLLECTION[index % CLASSIC_CARS_COLLECTION.length];
  const defaultColor = BADGE_COLORS[index % BADGE_COLORS.length].id;
  return {
    tempId: `draft_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    age: '',
    avatar: CHILD_AVATARS[index % CHILD_AVATARS.length],
    color: defaultColor,
    targetCarId: defaultCar?.id || 'mercedes_300sl_1957',
    weeklyAllowance: '10',
  };
}

export const FamilyOnboardingWizard: React.FC<FamilyOnboardingWizardProps> = ({
  initialHouseholdName,
  parentProfile,
  userEmail,
  isLocalGuest = false,
  onCompleteSetup,
  onSkip,
  onSignOut,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [householdName, setHouseholdName] = useState(
    initialHouseholdName || `${(parentProfile.name || 'My').split(/\s+/)[0]}'s Family Household`
  );
  const [parentName, setParentName] = useState(parentProfile.name || 'Parent');
  const [parentAvatar, setParentAvatar] = useState(parentProfile.avatar || '👩‍👧');
  const [parentPin, setParentPin] = useState(parentProfile.pin || '');
  const [children, setChildren] = useState<ChildDraft[]>([makeEmptyChild(0)]);
  const [includeStarterChores, setIncludeStarterChores] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleUpdateChild = (tempId: string, patch: Partial<ChildDraft>) => {
    setChildren((prev) => prev.map((c) => (c.tempId === tempId ? { ...c, ...patch } : c)));
    if (error) setError(null);
  };

  const handleAddChildRow = () => {
    setChildren((prev) => [...prev, makeEmptyChild(prev.length)]);
  };

  const handleRemoveChildRow = (tempId: string) => {
    setChildren((prev) => (prev.length > 1 ? prev.filter((c) => c.tempId !== tempId) : prev));
  };

  const handleNextStep = () => {
    if (!householdName.trim()) {
      setError('Please enter a name for your family household.');
      return;
    }
    if (!parentName.trim()) {
      setError('Please enter your parent display name.');
      return;
    }
    const cleanPin = parentPin.trim();
    if (cleanPin && !/^\d{4,6}$/.test(cleanPin)) {
      setError('Parent PIN should be 4 to 6 digits (or leave it blank to set later).');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    const validChildren = children
      .map((c) => ({
        ...c,
        name: c.name.trim(),
      }))
      .filter((c) => c.name.length > 0);

    if (validChildren.length === 0) {
      setError('Please add at least one child profile name to launch your family garage.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onCompleteSetup({
        householdName: householdName.trim(),
        parentName: parentName.trim(),
        parentAvatar,
        parentPin: parentPin.trim(),
        children: validChildren.map((c) => {
          const parsedAge = parseInt(c.age, 10);
          const parsedAllowance = parseFloat(c.weeklyAllowance);
          return {
            name: c.name,
            age: !Number.isNaN(parsedAge) && parsedAge > 0 && parsedAge <= 120 ? parsedAge : undefined,
            avatar: c.avatar,
            color: c.color,
            targetCarId: c.targetCarId,
            weeklyAllowance: !Number.isNaN(parsedAllowance) && parsedAllowance >= 0 ? parsedAllowance : 0,
          };
        }),
        includeStarterChores,
      });
    } catch (err) {
      console.error('[FamilyOnboardingWizard] Setup save error:', err);
      setError('Could not save your family profiles right now. Please try again.');
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#060F1D] text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-[#0B1C33] border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Banner */}
        <div className="px-6 py-5 bg-[#081525] border-b border-amber-500/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#060F1D] border-2 border-amber-400/50 p-1 shrink-0 flex items-center justify-center">
              <img
                src="/assets/images/cj_official_logo.png"
                alt="AyilaAcademy Family Chore Tracker"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-400 font-bold">
                Private Family Setup · Step {step} of 2
              </p>
              <h1 className="text-lg sm:text-xl font-bold text-white font-serif truncate">
                Create Your Family Profiles
              </h1>
              {userEmail ? (
                <p className="text-[11px] text-slate-400 truncate">
                  Private household for <span className="text-amber-300 font-medium">{userEmail}</span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-400 truncate">
                  Saved privately on this device · Link Google anytime
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="px-3 py-1.5 rounded-lg bg-[#0C1E36] hover:bg-[#122A4C] border border-amber-500/25 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isLocalGuest ? 'Back to Start' : 'Switch Account'}</span>
          </button>
        </div>

        {/* Step Progress Strip */}
        <div className="px-6 py-3 bg-[#09182B] border-b border-amber-500/15 flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 font-semibold transition-colors cursor-pointer ${
              step === 1 ? 'text-amber-300' : 'text-emerald-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border ${
                step === 1
                  ? 'bg-amber-400 text-slate-950 border-amber-400'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
              }`}
            >
              {step > 1 ? <CheckCircle2 className="w-3.5 h-3.5" /> : '1'}
            </span>
            <span>Parent &amp; Household</span>
          </button>

          <div className="flex-1 h-px bg-amber-500/25" />

          <div
            className={`flex items-center gap-2 font-semibold ${
              step === 2 ? 'text-amber-300' : 'text-slate-400'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border ${
                step === 2
                  ? 'bg-amber-400 text-slate-950 border-amber-400'
                  : 'bg-[#0C1E36] text-slate-400 border-slate-600'
              }`}
            >
              2
            </span>
            <span>Child Driver Profiles</span>
          </div>
        </div>

        {/* Form Content */}
        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs font-medium">
              {error}
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/20 flex items-start gap-3 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {isLocalGuest
                    ? 'Your family workspace stays private on this device with no sign-in required. Whenever you want to save history in the cloud or link family phones, tap Save · Google in the top bar!'
                    : 'Your household is completely private and separate from every other family. Customize your parent account below, then add your children in Step 2.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                    Family Household Name *
                  </label>
                  <input
                    type="text"
                    value={householdName}
                    onChange={(e) => {
                      setHouseholdName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g., The Johnson Family"
                    maxLength={80}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#081525] border border-amber-500/35 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                    Your Parent Display Name *
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => {
                      setParentName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g., Mom, Dad, or Jordan"
                    maxLength={60}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#081525] border border-amber-500/35 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Parent Avatar */}
              <div>
                <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                  Parent Profile Icon
                </label>
                <div className="flex flex-wrap gap-2">
                  {PARENT_AVATARS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setParentAvatar(av)}
                      className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center border transition-all cursor-pointer ${
                        parentAvatar === av
                          ? 'bg-amber-400/20 border-amber-400 ring-2 ring-amber-400/30 scale-105'
                          : 'bg-[#081525] border-amber-500/20 hover:border-amber-400/50'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>

              {/* Parent PIN */}
              <div className="p-4 rounded-xl bg-[#081525] border border-amber-500/25 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Parent Control PIN (4–6 Digits, Recommended)</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={parentPin}
                  onChange={(e) => setParentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="e.g., 1234"
                  className="w-full sm:w-48 px-3.5 py-2 text-sm font-mono tracking-widest bg-[#0C1E36] border border-amber-500/35 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <p className="text-[11px] text-slate-400">
                  Locks Parent Mode, chore approvals, and bonus points so kids can&apos;t award themselves points.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/20">
                <button
                  type="button"
                  onClick={onSkip}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-200 underline underline-offset-4 cursor-pointer"
                >
                  Skip setup for now
                </button>
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  <span>Next: Add Your Kids</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFinish} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    <span>Add Your Child Driver Profiles</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Each child gets their own chore checklist, Dragon Points, and 3D classic car garage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddChildRow}
                  className="px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Child</span>
                </button>
              </div>

              <div className="space-y-3 max-h-[46vh] overflow-y-auto pr-1">
                {children.map((child, idx) => (
                  <div
                    key={child.tempId}
                    className="p-4 rounded-xl bg-[#081525] border border-amber-500/30 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                        Child Driver #{idx + 1}
                      </span>
                      {children.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveChildRow(child.tempId)}
                          className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                          Child&apos;s Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={child.name}
                          onChange={(e) => handleUpdateChild(child.tempId, { name: e.target.value })}
                          placeholder="e.g., Maya or Liam"
                          maxLength={50}
                          className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                          Age
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={25}
                          value={child.age}
                          onChange={(e) => handleUpdateChild(child.tempId, { age: e.target.value })}
                          placeholder="e.g., 10"
                          className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 font-mono"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                          Allowance ($/wk)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={child.weeklyAllowance}
                          onChange={(e) =>
                            handleUpdateChild(child.tempId, { weeklyAllowance: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg text-white focus:outline-none focus:border-amber-400 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                          Avatar &amp; Badge Color
                        </label>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {CHILD_AVATARS.map((av) => (
                            <button
                              key={av}
                              type="button"
                              onClick={() => handleUpdateChild(child.tempId, { avatar: av })}
                              className={`w-8 h-8 rounded-lg text-base flex items-center justify-center border cursor-pointer ${
                                child.avatar === av
                                  ? 'bg-amber-400/20 border-amber-400'
                                  : 'bg-[#0C1E36] border-amber-500/20 hover:border-amber-400/40'
                              }`}
                            >
                              {av}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1.5 mt-2">
                          {BADGE_COLORS.map((col) => (
                            <button
                              key={col.id}
                              type="button"
                              title={col.label}
                              onClick={() => handleUpdateChild(child.tempId, { color: col.id })}
                              className={`w-5 h-5 rounded-full ${col.dot} transition-transform cursor-pointer ${
                                child.color === col.id
                                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#081525] scale-110'
                                  : 'opacity-65 hover:opacity-100'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-amber-200 mb-1 flex items-center gap-1">
                          <Car className="w-3.5 h-3.5 text-amber-400" />
                          <span>Dream 3D Classic Car</span>
                        </label>
                        <select
                          value={child.targetCarId}
                          onChange={(e) =>
                            handleUpdateChild(child.tempId, { targetCarId: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                        >
                          {CLASSIC_CARS_COLLECTION.map((car) => (
                            <option key={car.id} value={car.id} className="bg-[#081525]">
                              {car.year} {car.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Starter Chores Option */}
              <label className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/25 flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Include 5 Starter Daily Chores per Child
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Make Bed, Morning Ready, Homework, Kitchen Help &amp; Room Reset (editable anytime)
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeStarterChores}
                  onChange={(e) => setIncludeStarterChores(e.target.checked)}
                  className="w-4 h-4 accent-amber-400 rounded shrink-0 cursor-pointer"
                />
              </label>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/20">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl bg-[#081525] hover:bg-[#102642] border border-amber-500/25 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                <div className="flex items-center gap-3">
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
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm shadow-lg flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                        <span>Creating Your Garage...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Launch My Family Garage</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
