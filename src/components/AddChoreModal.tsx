import React, { useState, useEffect } from 'react';
import { Chore, ChoreCategory, ChoreFrequency, Profile } from '../types';
import { PlusCircle, X, Sparkles, Camera, Check, Layers, Plus } from 'lucide-react';
import { CATEGORY_DEFINITIONS, CHORE_CATEGORY_GROUPS } from '../constants/initialData';

interface GroupChoreDraft {
  draftId: string;
  selected: boolean;
  title: string;
  description: string;
  points: number;
  rewardAmount: number;
  frequency: ChoreFrequency;
  requiresPhoto: boolean;
  dueTimeText: string;
  scheduledClockTime?: string;
  scheduledDays?: number[];
}

interface AddChoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: Profile[];
  initialMode?: 'group' | 'single';
  initialCategory?: ChoreCategory;
  onAddChore: (newChore: Omit<Chore, 'id' | 'status' | 'history'>) => void;
  onAddChoreGroup?: (newChores: Omit<Chore, 'id' | 'status' | 'history'>[]) => void;
}

function buildDraftsForCategory(cat: ChoreCategory): GroupChoreDraft[] {
  const templates = CHORE_CATEGORY_GROUPS[cat] || [];
  return templates.map((t) => ({
    draftId: t.templateId,
    selected: true,
    title: t.title,
    description: t.description,
    points: t.points,
    rewardAmount: t.rewardAmount,
    frequency: t.frequency,
    requiresPhoto: t.requiresPhoto,
    dueTimeText: t.dueTimeText,
    scheduledClockTime: t.scheduledClockTime,
    scheduledDays: t.scheduledDays,
  }));
}

export const AddChoreModal: React.FC<AddChoreModalProps> = ({
  isOpen,
  onClose,
  profiles,
  initialMode = 'group',
  initialCategory = 'morning_routine',
  onAddChore,
  onAddChoreGroup,
}) => {
  const childProfiles = profiles.filter((p) => p.role === 'child' && !p.isGuest);
  const [mode, setMode] = useState<'group' | 'single'>(initialMode);
  const [category, setCategory] = useState<ChoreCategory>(initialCategory);
  const [assignedTo, setAssignedTo] = useState<string>(childProfiles[0]?.id || 'all');

  // Group assignment state
  const [groupDrafts, setGroupDrafts] = useState<GroupChoreDraft[]>(() =>
    buildDraftsForCategory(initialCategory)
  );
  const [customGroupItemTitle, setCustomGroupItemTitle] = useState('');

  // Single custom chore state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState<number>(30);
  const [rewardAmount, setRewardAmount] = useState<number>(1.0);
  const [frequency, setFrequency] = useState<ChoreFrequency>('daily');
  const [requiresPhoto, setRequiresPhoto] = useState<boolean>(true);
  const [dueTimeText, setDueTimeText] = useState('Morning Polish · 8:00 AM');

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setCategory(initialCategory);
    setGroupDrafts(buildDraftsForCategory(initialCategory));
    setCustomGroupItemTitle('');
    const validTarget =
      assignedTo === 'all' || childProfiles.some((p) => p.id === assignedTo);
    if (!validTarget) {
      setAssignedTo(childProfiles[0]?.id || 'all');
    }
  }, [isOpen, initialMode, initialCategory]);

  if (!isOpen) return null;

  const activeCategoryDef =
    CATEGORY_DEFINITIONS.find((c) => c.id === category) || CATEGORY_DEFINITIONS[0];

  const handleSelectCategory = (nextCat: ChoreCategory) => {
    setCategory(nextCat);
    setGroupDrafts(buildDraftsForCategory(nextCat));
  };

  const handleToggleDraft = (draftId: string) => {
    setGroupDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, selected: !d.selected } : d))
    );
  };

  const handleToggleDraftPhoto = (draftId: string) => {
    setGroupDrafts((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, requiresPhoto: !d.requiresPhoto } : d))
    );
  };

  const handleAddExtraToGroup = () => {
    const cleaned = customGroupItemTitle.trim();
    if (!cleaned) return;
    const isWeekend = category === 'weekend_chores';
    setGroupDrafts((prev) => [
      ...prev,
      {
        draftId: `custom_${Date.now()}`,
        selected: true,
        title: cleaned,
        description: `Complete "${cleaned}" as part of ${activeCategoryDef.name}.`,
        points: 25,
        rewardAmount: 1.0,
        frequency: isWeekend ? 'weekend' : 'daily',
        requiresPhoto: true,
        dueTimeText: activeCategoryDef.name,
        scheduledClockTime: isWeekend ? '11:00' : '08:00',
        scheduledDays: isWeekend ? [6, 0] : [0, 1, 2, 3, 4, 5, 6],
      },
    ]);
    setCustomGroupItemTitle('');
  };

  const selectedGroupCount = groupDrafts.filter((d) => d.selected).length;

  const handleAssignGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = groupDrafts.filter((d) => d.selected);
    if (chosen.length === 0) return;

    const payloads: Omit<Chore, 'id' | 'status' | 'history'>[] = chosen.map((d) => ({
      title: d.title,
      description: d.description,
      category,
      assignedToProfileId: assignedTo,
      points: d.points,
      rewardAmount: d.rewardAmount,
      frequency: d.frequency,
      requiresPhoto: d.requiresPhoto,
      dueTimeText: d.dueTimeText,
      scheduledClockTime: d.scheduledClockTime,
      scheduledDays: d.scheduledDays,
    }));

    if (onAddChoreGroup) {
      onAddChoreGroup(payloads);
    } else {
      payloads.forEach((p) => onAddChore(p));
    }

    onClose();
  };

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onAddChore({
      title: title.trim(),
      description:
        description.trim() ||
        'Complete chore and submit proof for Parent Driver review.',
      category,
      assignedToProfileId: assignedTo,
      points: Number(points) || 25,
      rewardAmount: Number(rewardAmount) || 0,
      frequency,
      requiresPhoto,
      dueTimeText: dueTimeText.trim(),
    });

    onClose();
    setTitle('');
    setDescription('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-[#0C1E36] text-slate-100 rounded-2xl shadow-2xl border border-amber-500/40 overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-amber-500/20 bg-[#081525] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
              {mode === 'group' ? <Layers className="w-4.5 h-4.5" /> : <PlusCircle className="w-4.5 h-4.5" />}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white font-serif truncate">
                {mode === 'group' ? 'Assign Chore Category Group' : 'Add Single Custom Chore'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {mode === 'group'
                  ? 'Assign a whole group (like Morning Polish or Weekend Concours) to your child'
                  : 'Create one custom chore inside any category group'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 sm:px-6 pt-4 pb-2 bg-[#0A1A30] border-b border-white/10 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#071322] rounded-xl border border-amber-500/20">
            <button
              type="button"
              onClick={() => setMode('group')}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'group'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Assign Chore Group
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'single'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Single Custom Chore
            </button>
          </div>
        </div>

        {mode === 'group' ? (
          <form onSubmit={handleAssignGroup} className="p-5 sm:p-6 overflow-y-auto space-y-5">
            {/* Step 1: Choose Category Group */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-amber-200">
                1. Choose Chore Category Group
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CATEGORY_DEFINITIONS.map((cat) => {
                  const count = (CHORE_CATEGORY_GROUPS[cat.id] || []).length;
                  const active = category === cat.id;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#102849] border-amber-400 text-white'
                          : 'bg-[#081525] border-amber-500/20 text-slate-300 hover:border-amber-400/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {cat.name}
                        </span>
                        <span className="text-[11px] font-mono text-amber-300 shrink-0 tabular-nums">
                          {count} chores
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                        {cat.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Assign To Child */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-amber-200">
                2. Assign Group to Child Driver
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white cursor-pointer"
              >
                {childProfiles.map((p) => (
                  <option key={p.id} value={p.id} className="bg-[#081525]">
                    {p.name} (Child Driver)
                  </option>
                ))}
                <option value="all" className="bg-[#081525]">
                  All Child Drivers (Shared Family List)
                </option>
              </select>
            </div>

            {/* Step 3: Chores in This Group */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-amber-200">
                  3. Chores Included in {activeCategoryDef.name}
                </label>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {selectedGroupCount} selected
                </span>
              </div>

              <div className="rounded-xl bg-[#081525] border border-amber-500/20 divide-y divide-white/10">
                {groupDrafts.map((item) => (
                  <div
                    key={item.draftId}
                    className="p-3 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleDraft(item.draftId)}
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          item.selected
                            ? 'bg-amber-400 border-amber-400 text-slate-950'
                            : 'bg-[#0C1E36] border-slate-600 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-x-2">
                          <span
                            className={`text-xs font-bold ${
                              item.selected ? 'text-white' : 'text-slate-500 line-through'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                            +{item.points} DP
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleDraftPhoto(item.draftId)}
                      title="Toggle photo proof requirement for this chore"
                      className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                        item.requiresPhoto
                          ? 'bg-amber-400/15 border-amber-400/40 text-amber-200'
                          : 'bg-[#0C1E36] border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Camera className="w-3 h-3" />
                      <span>{item.requiresPhoto ? 'Photo' : 'Quick'}</span>
                    </button>
                  </div>
                ))}
              </div>

              {/* Add extra chore to this group before assigning */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customGroupItemTitle}
                  onChange={(e) => setCustomGroupItemTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddExtraToGroup();
                    }
                  }}
                  placeholder={`Add another chore to ${activeCategoryDef.name}...`}
                  className="flex-1 min-h-[40px] px-3 py-2 text-xs bg-[#081525] border border-amber-500/25 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={handleAddExtraToGroup}
                  disabled={!customGroupItemTitle.trim()}
                  className="min-h-[40px] px-3 py-2 rounded-lg bg-[#081525] hover:bg-[#102849] disabled:opacity-40 border border-amber-500/30 text-amber-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Item</span>
                </button>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-3 flex items-center justify-end gap-3 border-t border-amber-500/20">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={selectedGroupCount === 0}
                className="min-h-[42px] px-5 py-2.5 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-40 rounded-lg shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Assign {activeCategoryDef.name} ({selectedGroupCount} {selectedGroupCount === 1 ? 'Chore' : 'Chores'})
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmitSingle} className="p-5 sm:p-6 overflow-y-auto space-y-4">
            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1">
                Chore Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Make Up Bed, Brush Teeth, or Wipe Counters"
                className="w-full min-h-[42px] px-3.5 py-2.5 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1">
                Instructions &amp; Checkpoint
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Pull quilt up straight, fluff pillows, clear floor."
                className="w-full px-3.5 py-2 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-amber-200 mb-1.5">
                Chore Category Group
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CATEGORY_DEFINITIONS.map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`min-h-[40px] flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border text-left transition-colors cursor-pointer ${
                      category === cat.id
                        ? 'bg-[#102644] border-amber-400 text-amber-200 font-bold'
                        : 'border-amber-500/20 bg-[#081525] text-slate-300 hover:border-amber-400/50'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-amber-200 mb-1">
                  Assign to Child Driver
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white cursor-pointer"
                >
                  {childProfiles.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[#081525]">
                      {p.name} (Child Driver)
                    </option>
                  ))}
                  <option value="all" className="bg-[#081525]">All Child Drivers (Shared)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-200 mb-1">
                  Schedule / Clock
                </label>
                <input
                  type="text"
                  value={dueTimeText}
                  onChange={(e) => setDueTimeText(e.target.value)}
                  placeholder="e.g. Morning Polish · 8:00 AM"
                  className="w-full min-h-[40px] px-3 py-2 text-xs bg-[#081525] border border-amber-500/30 rounded-lg focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="p-3.5 bg-[#081525] rounded-xl border border-amber-500/30 space-y-3">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Chore Reward: Points &amp; Allowance</span>
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                    Point Value *
                  </label>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    required
                    value={points}
                    onChange={(e) => setPoints(parseInt(e.target.value, 10) || 5)}
                    className="w-full px-3 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/35 rounded-lg text-white font-mono font-bold focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                    Allowance Cash ($ USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-xs text-amber-400 font-bold">$</span>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={rewardAmount}
                      onChange={(e) => setRewardAmount(parseFloat(e.target.value) || 0)}
                      className="w-full pl-6 pr-3 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/35 rounded-lg text-white font-mono focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                  Repeat Schedule
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as ChoreFrequency)}
                  className="w-full px-3 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/35 rounded-lg text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="daily">Daily</option>
                  <option value="school_days">School Days (Mon–Fri)</option>
                  <option value="weekend">Weekend (Sat–Sun)</option>
                  <option value="as_needed">As Needed</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 bg-[#081525] rounded-xl border border-amber-500/25 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">
                    Require Photo Verification
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Parent receives photo proof before points are awarded
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={requiresPhoto}
                  onChange={(e) => setRequiresPhoto(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-400 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-amber-500/20">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2.5 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-lg shadow-md transition-colors cursor-pointer"
              >
                Create Chore
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
