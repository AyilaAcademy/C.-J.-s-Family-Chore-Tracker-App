import React, { useState, useEffect } from 'react';
import { Profile, Role } from '../types';
import { UserPlus, X, Trash2, Check, UserCheck, Lock, Unlock, LogOut } from 'lucide-react';
import { CLASSIC_CARS_COLLECTION } from '../constants/initialData';
import { DriverBadge } from './DriverBadge';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: Profile[];
  activeProfileId: string;
  householdRole?: 'parent' | 'child' | null;
  householdName?: string;
  deviceLockedProfileId?: string | null;
  onToggleDeviceLock?: (profileId: string | null) => void;
  onSelectProfile: (profileId: string) => void;
  onAddProfile: (profile: Omit<Profile, 'id' | 'balance' | 'points' | 'streakDays'>) => void;
  onUpdateProfile?: (profileId: string, updates: Partial<Profile>) => void;
  onDeleteProfile: (profileId: string) => void;
  onSignOut?: () => void;
}

const AVATAR_OPTIONS = ['🚗', '🚙', '🚘', '🏁', '🐉', '🏆', '👦', '👧', '🧒', '🧑', '🦁'];
const COLOR_OPTIONS = [
  { name: 'Red', value: 'red', bg: 'bg-red-500' },
  { name: 'Blue', value: 'blue', bg: 'bg-blue-500' },
  { name: 'Purple', value: 'purple', bg: 'bg-purple-500' },
  { name: 'Emerald', value: 'emerald', bg: 'bg-emerald-500' },
  { name: 'Amber', value: 'amber', bg: 'bg-amber-500' },
  { name: 'Rose', value: 'rose', bg: 'bg-rose-500' },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profiles,
  activeProfileId,
  householdRole = 'parent',
  householdName,
  deviceLockedProfileId = null,
  onToggleDeviceLock,
  onSelectProfile,
  onAddProfile,
  onUpdateProfile,
  onDeleteProfile,
  onSignOut,
}) => {
  const isChildAccount = householdRole === 'child';
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const isParentSession = householdRole === 'parent' && activeProfile?.role === 'parent';
  const parentProfile = profiles.find((p) => p.role === 'parent');

  const [mode, setMode] = useState<'list' | 'create'>('list');
  const [newParentPin, setNewParentPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState<string | null>(null);

  // Create form state (Parent only)
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('child');
  const [avatar, setAvatar] = useState('🚗');
  const [color, setColor] = useState('red');
  const [pin, setPin] = useState('1234');
  const [age, setAge] = useState<number>(10);
  const [targetCarId, setTargetCarId] = useState<string>('mercedes_300sl_1957');
  const [weeklyAllowance, setWeeklyAllowance] = useState<number>(15);

  // Own profile edit state (Child self-service)
  const [editName, setEditName] = useState(activeProfile?.name || '');
  const [editAvatar, setEditAvatar] = useState(activeProfile?.avatar || '🚗');
  const [editColor, setEditColor] = useState(activeProfile?.color || 'blue');
  const [editTargetCarId, setEditTargetCarId] = useState(activeProfile?.targetCarId || 'mercedes_300sl_1957');

  useEffect(() => {
    if (isOpen && activeProfile) {
      setEditName(activeProfile.name);
      setEditAvatar(activeProfile.avatar || '🚗');
      setEditColor(activeProfile.color || 'blue');
      setEditTargetCarId(activeProfile.targetCarId || 'mercedes_300sl_1957');
      setNewParentPin('');
      setPinSavedMsg(null);
      setMode('list');
    }
  }, [isOpen, activeProfile]);

  if (!isOpen) return null;

  const handleChildSaveOwnProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile || !editName.trim() || !onUpdateProfile) return;
    onUpdateProfile(activeProfile.id, {
      name: editName.trim(),
      avatar: editAvatar,
      color: editColor,
      targetCarId: editTargetCarId,
    });
    onClose();
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddProfile({
      name: name.trim(),
      role,
      avatar,
      color,
      pin: role === 'parent' ? pin : undefined,
      age: role === 'child' ? age : undefined,
      targetCarId: role === 'child' ? targetCarId : undefined,
      weeklyAllowance: role === 'child' ? weeklyAllowance : 0,
      allowanceEnabled: role === 'child' && weeklyAllowance > 0,
    });

    setName('');
    setMode('list');
    onClose();
  };

  const visibleHouseProfiles = profiles.filter((p) => p.id !== 'profile_guest' && !p.isGuest);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[#0C1E36] text-slate-100 rounded-2xl shadow-2xl border-2 border-amber-500/40 overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
          <div>
            <h2 className="text-base font-bold text-white font-serif">
              {isChildAccount ? 'My Driver Profile' : householdName || 'My House Profiles'}
            </h2>
            <p className="text-xs text-slate-400">
              {isChildAccount
                ? 'Customize your own badge, avatar, and classic car'
                : 'Private to your household — manage your family drivers'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* CHILD VIEW: ONLY THEIR OWN PROFILE — NEVER OTHER FAMILY MEMBERS */}
          {isChildAccount && activeProfile ? (
            <form onSubmit={handleChildSaveOwnProfile} className="space-y-4">
              <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#081525] border border-amber-500/30">
                <DriverBadge
                  profile={{ ...activeProfile, name: editName || activeProfile.name, avatar: editAvatar, color: editColor }}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{activeProfile.name}</p>
                  <p className="text-xs text-amber-300 font-mono tabular-nums mt-0.5">
                    {activeProfile.points} DP · ${activeProfile.balance.toFixed(2)} Bank · {activeProfile.streakDays}d Streak
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">Target Classic Car</label>
                <select
                  value={editTargetCarId}
                  onChange={(e) => setEditTargetCarId(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white font-semibold cursor-pointer"
                >
                  {CLASSIC_CARS_COLLECTION.map((car) => (
                    <option key={car.id} value={car.id} className="bg-[#081525] text-white">
                      {car.name} ({car.year})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">Choose Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setEditAvatar(em)}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg transition-transform cursor-pointer ${
                        editAvatar === em
                          ? 'bg-amber-400/20 ring-2 ring-amber-400 scale-105'
                          : 'bg-[#081525] border border-amber-500/25 hover:border-amber-400/50'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-200 mb-1">Badge Color</label>
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      type="button"
                      key={c.value}
                      onClick={() => setEditColor(c.value)}
                      className={`w-6 h-6 rounded-full ${c.bg} flex items-center justify-center transition-transform cursor-pointer ${
                        editColor === c.value ? 'ring-2 ring-offset-2 ring-offset-[#0C1E36] ring-amber-400 scale-110' : ''
                      }`}
                    >
                      {editColor === c.value && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs rounded-lg shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <UserCheck className="w-4 h-4 text-slate-950" />
                <span>Save My Profile</span>
              </button>

              {onSignOut && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSignOut();
                  }}
                  className="w-full py-2.5 bg-[#081525] hover:bg-rose-950/60 border border-rose-500/30 text-rose-200 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </form>
          ) : mode === 'list' ? (
            /* PARENT VIEW: OWN HOUSEHOLD PROFILES ONLY */
            <div className="space-y-4">
              {isParentSession && onToggleDeviceLock && (
                <div className="p-3 rounded-xl bg-[#081525] text-white border border-amber-400/35 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="truncate text-slate-200">
                      {deviceLockedProfileId
                        ? `Default on this device: ${visibleHouseProfiles.find((pr) => pr.id === deviceLockedProfileId)?.name || 'Pinned Driver'}`
                        : 'Pin a default driver for this device'}
                    </span>
                  </div>
                  {deviceLockedProfileId && (
                    <button
                      type="button"
                      onClick={() => onToggleDeviceLock(null)}
                      className="text-[11px] font-bold text-amber-300 hover:text-white underline shrink-0 cursor-pointer"
                    >
                      Unlock
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                {visibleHouseProfiles.map((p) => {
                  const isActive = p.id === activeProfileId;
                  const isOnlyParent =
                    p.role === 'parent' && visibleHouseProfiles.filter((x) => x.role === 'parent').length <= 1;
                  const isDeviceLocked = deviceLockedProfileId === p.id;

                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                        isActive
                          ? 'border-amber-400 bg-[#102644] shadow-md'
                          : 'border-amber-500/20 hover:border-amber-400/45 bg-[#081525]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProfile(p.id);
                          onClose();
                        }}
                        className="flex items-center gap-3 flex-1 text-left cursor-pointer min-w-0"
                      >
                        <DriverBadge profile={p} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-white">{p.name}</span>
                            {p.age ? (
                              <span className="text-[10px] text-slate-300 font-mono">Age {p.age}</span>
                            ) : null}
                            <span className="text-[10px] font-mono text-amber-300">
                              · {p.role === 'parent' ? 'Parent' : 'Child'}
                            </span>
                            {isActive && (
                              <span className="text-[10px] text-emerald-300 font-bold">· Active</span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                            {p.role === 'child'
                              ? `${p.points} DP · ${p.streakDays}d streak${p.weeklyAllowance ? ` · $${p.weeklyAllowance.toFixed(2)}/wk` : ''}`
                              : 'Parent Manager · Reviews & Rewards'}
                          </p>
                        </div>
                      </button>

                      {isParentSession && (
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                          {onToggleDeviceLock && (
                            <button
                              type="button"
                              onClick={() => onToggleDeviceLock(isDeviceLocked ? null : p.id)}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isDeviceLocked
                                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                                  : 'text-slate-400 hover:text-amber-300 hover:bg-white/10'
                              }`}
                              title={isDeviceLocked ? 'Unlock default profile' : 'Pin as default on this device'}
                            >
                              {isDeviceLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </button>
                          )}
                          {!isOnlyParent && (
                            <button
                              type="button"
                              onClick={() => onDeleteProfile(p.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Remove Profile"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {isParentSession && parentProfile && onUpdateProfile && (
                <div className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/25 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                      Mom&apos;s 4-Digit Security PIN
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Protects Parent view &amp; bonus points
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={newParentPin}
                      onChange={(e) => {
                        const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setNewParentPin(cleaned);
                        setPinSavedMsg(null);
                      }}
                      placeholder="New 4-digit PIN"
                      className="flex-1 px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white font-mono tracking-widest placeholder:tracking-normal placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      disabled={newParentPin.length !== 4}
                      onClick={() => {
                        if (newParentPin.length !== 4) return;
                        onUpdateProfile(parentProfile.id, { pin: newParentPin });
                        setNewParentPin('');
                        setPinSavedMsg('New Parent PIN saved!');
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                        newParentPin.length === 4
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      Save PIN
                    </button>
                  </div>
                  {pinSavedMsg && (
                    <p className="text-[11px] text-emerald-400 font-semibold">{pinSavedMsg}</p>
                  )}
                </div>
              )}

              {isParentSession && (
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-amber-500/35 hover:border-amber-400 bg-[#081525] hover:bg-[#0E223D] text-xs font-bold text-amber-300 transition-all cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>+ Add Child or Parent to My House</span>
                </button>
              )}
            </div>
          ) : (
            /* PARENT CREATE NEW PROFILE FORM */
            <form onSubmit={handleCreateSubmit} className="p-4 bg-[#081525] rounded-xl border border-amber-500/30 space-y-3.5 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-200">Add Family Driver</span>
                <button
                  type="button"
                  onClick={() => setMode('list')}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">Driver Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jordan, Alex, or Dad"
                  className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">Account Role</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('child')}
                    className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      role === 'child'
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-[#0C1E36] text-slate-300 border-amber-500/25'
                    }`}
                  >
                    Child Driver
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('parent')}
                    className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      role === 'parent'
                        ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-400 font-bold'
                        : 'bg-[#0C1E36] text-slate-300 border-amber-500/25'
                    }`}
                  >
                    Parent Driver
                  </button>
                </div>
              </div>

              {role === 'child' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-200 mb-1">Age *</label>
                      <input
                        type="number"
                        min={1}
                        max={18}
                        value={age}
                        onChange={(e) => setAge(parseInt(e.target.value, 10) || 1)}
                        className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-200 mb-1">Weekly Allowance ($)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={5}
                        value={weeklyAllowance}
                        onChange={(e) => setWeeklyAllowance(parseFloat(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-amber-200 mb-1">Target Classic Car *</label>
                    <select
                      value={targetCarId}
                      onChange={(e) => setTargetCarId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white cursor-pointer"
                    >
                      {CLASSIC_CARS_COLLECTION.map((car) => (
                        <option key={car.id} value={car.id} className="bg-[#081525] text-white">
                          {car.name} ({car.year})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">Choose Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setAvatar(em)}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg transition-transform cursor-pointer ${
                        avatar === em
                          ? 'bg-amber-400/20 ring-2 ring-amber-400 scale-105'
                          : 'bg-[#0C1E36] border border-amber-500/25 hover:border-amber-400/50'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">Badge Color</label>
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      type="button"
                      key={c.value}
                      onClick={() => setColor(c.value)}
                      className={`w-6 h-6 rounded-full ${c.bg} flex items-center justify-center transition-transform cursor-pointer ${
                        color === c.value ? 'ring-2 ring-offset-2 ring-offset-[#081525] ring-amber-400 scale-110' : ''
                      }`}
                    >
                      {color === c.value && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                Create Driver Profile
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
