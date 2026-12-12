import React, { useMemo, useState } from 'react';
import { Chore, ChoreCategory } from '../types';
import { CATEGORY_DEFINITIONS } from '../constants/initialData';
import {
  Camera,
  CheckCircle2,
  Clock,
  Check,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface ChoreCategoryGroupListProps {
  childName: string;
  chores: Chore[];
  isParentView?: boolean;
  onOpenProofModal: (chore: Chore) => void;
  onChildQuickSubmit?: (choreId: string) => void;
  onMarkSimpleDone?: (choreId: string) => void;
  onQuickApproveChore?: (choreId: string, feedback?: string) => void;
}

const CATEGORY_ORDER: ChoreCategory[] = [
  'morning_routine',
  'weekend_chores',
  'after_school',
  'kitchen_help',
  'evening_routine',
  'other',
];

export const ChoreCategoryGroupList: React.FC<ChoreCategoryGroupListProps> = ({
  childName,
  chores,
  isParentView = false,
  onOpenProofModal,
  onChildQuickSubmit,
  onMarkSimpleDone,
  onQuickApproveChore,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ChoreCategory>('all');

  const groupedCategories = useMemo(() => {
    const map = new Map<ChoreCategory, Chore[]>();
    for (const c of chores) {
      const cat: ChoreCategory = c.category || 'other';
      const arr = map.get(cat) || [];
      arr.push(c);
      map.set(cat, arr);
    }

    return CATEGORY_ORDER.filter((catId) => (map.get(catId)?.length || 0) > 0).map((catId) => {
      const def = CATEGORY_DEFINITIONS.find((d) => d.id === catId) || {
        id: catId,
        name: 'Family Tasks',
        icon: '✨',
        description: 'Assigned household chores',
        badgeClass: '',
      };
      const items = (map.get(catId) || []).slice().sort((a, b) => {
        const orderRank = (s: Chore['status']) =>
          s === 'needs_redo' ? 0 : s === 'todo' ? 1 : s === 'pending_approval' ? 2 : 3;
        const diff = orderRank(a.status) - orderRank(b.status);
        if (diff !== 0) return diff;
        return (a.scheduledClockTime || '99:99').localeCompare(b.scheduledClockTime || '99:99');
      });
      const completedCount = items.filter((i) => i.status === 'completed').length;
      const pendingCount = items.filter((i) => i.status === 'pending_approval').length;
      const totalPoints = items.reduce((acc, i) => acc + (i.points || 0), 0);
      return {
        id: catId,
        def,
        items,
        completedCount,
        pendingCount,
        totalPoints,
        isGroupComplete: items.length > 0 && completedCount === items.length,
      };
    });
  }, [chores]);

  const visibleGroups = useMemo(() => {
    if (selectedCategory === 'all') return groupedCategories;
    return groupedCategories.filter((g) => g.id === selectedCategory);
  }, [groupedCategories, selectedCategory]);

  if (chores.length === 0) {
    return (
      <section className="rounded-2xl bg-[#0B1B30] border border-amber-500/20 p-6 text-center space-y-2">
        <Sparkles className="w-7 h-7 text-amber-400 mx-auto" />
        <h3 className="text-base font-bold text-white font-serif">
          No Chore Groups Assigned Yet
        </h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Once a parent assigns a chore group like Morning Polish or Weekend Concours for {childName}, every chore in that group will show up right here.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Assigned Chore Groups" className="space-y-4">
      {/* Section Header + Functional Category Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h3 className="text-lg sm:text-xl font-bold text-white font-serif tracking-tight">
            {childName}&apos;s Chore Groups
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Complete each group of chores assigned by your parent to earn Dragon Points.
          </p>
        </div>

        {groupedCategories.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'bg-[#0B1B30] text-slate-300 hover:text-white border border-amber-500/20'
              }`}
            >
              All Groups ({groupedCategories.length})
            </button>
            {groupedCategories.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedCategory(g.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                  selectedCategory === g.id
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'bg-[#0B1B30] text-slate-300 hover:text-white border border-amber-500/20'
                }`}
              >
                {g.def.name} ({g.completedCount}/{g.items.length})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Group Cards */}
      <div className="space-y-4">
        {visibleGroups.map((group) => {
          const pct =
            group.items.length > 0
              ? Math.round((group.completedCount / group.items.length) * 100)
              : 0;

          return (
            <div
              key={group.id}
              className={`rounded-2xl bg-[#0B1B30] border p-5 sm:p-6 space-y-4 ${
                group.isGroupComplete
                  ? 'border-emerald-400/45'
                  : 'border-amber-500/25'
              }`}
            >
              {/* Group Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-base sm:text-lg font-bold text-white font-serif truncate">
                      {group.def.name}
                    </h4>
                    {group.isGroupComplete && (
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Group Complete</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {group.def.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                  <span className={group.isGroupComplete ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                    {group.completedCount}/{group.items.length} done
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-amber-200">{group.totalPoints} DP total</span>
                </div>
              </div>

              {/* Group Progress Bar */}
              <div className="w-full h-1.5 bg-[#071322] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    group.isGroupComplete ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Chores Inside This Category Group */}
              <div className="divide-y divide-white/10">
                {group.items.map((chore) => {
                  const isDone = chore.status === 'completed';
                  const isPending = chore.status === 'pending_approval';
                  const isRedo = chore.status === 'needs_redo';

                  return (
                    <div
                      key={chore.id}
                      className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div
                          className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                            isDone
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : isPending
                              ? 'bg-amber-400/15 border-amber-400/60 text-amber-300'
                              : isRedo
                              ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                              : 'bg-[#071322] border-slate-600 text-slate-500'
                          }`}
                        >
                          {isDone ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : isRedo ? (
                            <AlertCircle className="w-3.5 h-3.5" />
                          ) : (
                            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                            <h5
                              className={`text-sm font-bold leading-snug ${
                                isDone ? 'text-slate-400 line-through' : 'text-white'
                              }`}
                            >
                              {chore.title}
                            </h5>
                            <span className="text-xs font-mono font-semibold text-amber-300 tabular-nums">
                              +{chore.points} DP
                            </span>
                            {chore.rewardAmount > 0 && (
                              <span className="text-xs font-mono text-emerald-400 tabular-nums">
                                · ${chore.rewardAmount.toFixed(2)}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                            {chore.description}
                          </p>

                          <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-400 mt-1">
                            {chore.dueTimeText && (
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3 text-amber-400/80 shrink-0" />
                                {chore.dueTimeText}
                              </span>
                            )}
                            {isPending && (
                              <span className="text-amber-300 font-medium">
                                · Waiting for Parent Approval
                              </span>
                            )}
                            {isRedo && (
                              <span className="text-rose-300 font-medium">
                                · Touch-up requested: {chore.currentSubmission?.reviewNotes || 'Please try once more'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Interactive Action Controls (44px min touch height) */}
                      <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                        {isDone ? (
                          <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 px-2 py-1 whitespace-nowrap">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Done</span>
                          </span>
                        ) : isPending ? (
                          isParentView && onQuickApproveChore ? (
                            <button
                              type="button"
                              onClick={() => onQuickApproveChore(chore.id, 'Approved! Great job!')}
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Approve (+{chore.points} DP)
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-amber-300 px-2.5 py-1.5 whitespace-nowrap">
                              Sent for Review
                            </span>
                          )
                        ) : isParentView && onMarkSimpleDone ? (
                          <button
                            type="button"
                            onClick={() => onMarkSimpleDone(chore.id)}
                            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Mark Done
                          </button>
                        ) : chore.requiresPhoto ? (
                          <button
                            type="button"
                            onClick={() => onOpenProofModal(chore)}
                            className="min-h-[42px] px-3.5 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Camera className="w-3.5 h-3.5 shrink-0" />
                            <span>{isRedo ? 'Retake Photo' : 'Photo Proof'}</span>
                          </button>
                        ) : (
                          <div className="flex items-center gap-2">
                            {onChildQuickSubmit && (
                              <button
                                type="button"
                                onClick={() => onChildQuickSubmit(chore.id)}
                                className="min-h-[42px] px-3.5 py-2 rounded-lg bg-gradient-to-r from-emerald-400 to-amber-400 hover:from-emerald-300 hover:to-amber-300 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>Mark Done</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenProofModal(chore)}
                              className="min-h-[42px] px-2.5 py-2 rounded-lg bg-[#071322] hover:bg-[#102542] text-amber-200 border border-amber-500/25 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                              title="Add optional photo"
                            >
                              <Camera className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
