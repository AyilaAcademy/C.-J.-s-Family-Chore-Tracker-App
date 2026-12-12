import React, { useState } from 'react';
import { Eye, Users, Car, Home, Clock, UserPlus, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { AppVisitorRecord, DEFAULT_HOUSEHOLD_ID } from '../utils/firebaseSync';
import { Profile } from '../types';

interface AppVisitorsPanelProps {
  visitors: AppVisitorRecord[];
  ownerEmail?: string | null;
  childProfiles: Profile[];
  onInviteVisitorAsChild: (email: string, role: 'parent' | 'child', linkedProfileId?: string) => Promise<void>;
}

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Recently';
  const diffMs = Date.now() - ts;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export const AppVisitorsPanel: React.FC<AppVisitorsPanelProps> = ({
  visitors,
  ownerEmail,
  childProfiles,
  onInviteVisitorAsChild,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [selectedProfileMap, setSelectedProfileMap] = useState<Record<string, string>>({});
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [invitedEmails, setInvitedEmails] = useState<Record<string, boolean>>({});

  const ownerLower = (ownerEmail || '').trim().toLowerCase();
  const otherVisitors = visitors.filter((v) => v.email.trim().toLowerCase() !== ownerLower);
  const adultCount = otherVisitors.filter((v) => v.accountType === 'adult').length;
  const childCount = otherVisitors.filter((v) => v.accountType === 'child').length;
  const totalVisits = otherVisitors.reduce((sum, v) => sum + (v.visitCount || 1), 0);

  const handleLinkAsChild = async (visitor: AppVisitorRecord) => {
    const targetProfileId =
      selectedProfileMap[visitor.uid] || childProfiles[0]?.id || undefined;
    setInvitingUid(visitor.uid);
    try {
      await onInviteVisitorAsChild(visitor.email, 'child', targetProfileId);
      setInvitedEmails((prev) => ({ ...prev, [visitor.email.toLowerCase()]: true }));
    } catch (err) {
      console.error('[AppVisitorsPanel] Invite error:', err);
    } finally {
      setInvitingUid(null);
    }
  };

  return (
    <div className="bg-[#0B1B30] rounded-2xl border border-amber-500/35 shadow-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-4 bg-[#081525] border-b border-amber-500/20 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#0B1C32] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold text-white font-serif">
                App Visitors &amp; Sign-Ups
              </h3>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                Owner Only · Live
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              See everyone who opens &amp; signs into your launched app, and link your kids into your family if needed.
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-amber-300 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-amber-300 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="p-5 space-y-4">
          {/* Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#081525] border border-amber-500/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Users className="w-3 h-3 text-amber-400" />
                Unique Visitors
              </span>
              <span className="text-lg font-black font-mono text-white block mt-0.5 tabular-nums">
                {otherVisitors.length}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#081525] border border-amber-500/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Home className="w-3 h-3 text-amber-400" />
                Adult Families
              </span>
              <span className="text-lg font-black font-mono text-amber-300 block mt-0.5 tabular-nums">
                {adultCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#081525] border border-amber-500/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Car className="w-3 h-3 text-cyan-400" />
                Child Profiles
              </span>
              <span className="text-lg font-black font-mono text-cyan-300 block mt-0.5 tabular-nums">
                {childCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#081525] border border-amber-500/20">
              <span className="text-[10px] font-mono uppercase text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-400" />
                Total Visits
              </span>
              <span className="text-lg font-black font-mono text-emerald-300 block mt-0.5 tabular-nums">
                {totalVisits}
              </span>
            </div>
          </div>

          {/* Live Visitor Feed */}
          {otherVisitors.length === 0 ? (
            <div className="p-5 rounded-xl bg-[#081525] border border-amber-500/20 text-center space-y-1.5">
              <p className="text-xs font-semibold text-white">No outside visitors recorded yet</p>
              <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                As soon as C. J., K. K., or any guest opens the app link and signs in with Google, they will appear right here live with their profile type and last visit time.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {otherVisitors.map((visitor) => {
                const isInAyilaHouse = visitor.householdId === DEFAULT_HOUSEHOLD_ID;
                const isAlreadyInvited = invitedEmails[visitor.email.toLowerCase()];
                const selectedChildId =
                  selectedProfileMap[visitor.uid] || childProfiles[0]?.id || '';

                return (
                  <div
                    key={visitor.uid}
                    className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white truncate">
                          {visitor.displayName}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${
                            visitor.accountType === 'child'
                              ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400/40'
                              : 'bg-amber-400/15 text-amber-300 border-amber-400/40'
                          }`}
                        >
                          {visitor.accountType === 'child' ? 'Child Profile' : 'Adult Family'}
                        </span>
                        {isInAyilaHouse && (
                          <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                            In Your Family
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 truncate">
                        {visitor.email} · {visitor.householdName || 'Private Household'}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400">
                        {visitor.visitCount} visit{visitor.visitCount === 1 ? '' : 's'} · Last seen{' '}
                        <span className="text-amber-200">{formatRelativeTime(visitor.lastVisitedAt)}</span>
                      </p>
                    </div>

                    {/* Quick 1-click move into Ashley's family as Child (fixes C. J. / K. K. adult signups!) */}
                    {!isInAyilaHouse && childProfiles.length > 0 && (
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {isAlreadyInvited ? (
                          <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Linked! Next reload joins as Child</span>
                          </span>
                        ) : (
                          <>
                            <select
                              value={selectedChildId}
                              onChange={(e) =>
                                setSelectedProfileMap((prev) => ({
                                  ...prev,
                                  [visitor.uid]: e.target.value,
                                }))
                              }
                              className="px-2.5 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-lg text-white cursor-pointer"
                            >
                              {childProfiles.map((cp) => (
                                <option key={cp.id} value={cp.id} className="bg-[#081525]">
                                  Link as {cp.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={invitingUid === visitor.uid}
                              onClick={() => handleLinkAsChild(visitor)}
                              className="px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{invitingUid === visitor.uid ? 'Linking...' : 'Move to My Family'}</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
