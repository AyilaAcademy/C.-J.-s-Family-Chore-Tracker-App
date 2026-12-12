import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Users,
  Home,
  Car,
  KeyRound,
  RefreshCw,
  Clock,
  Droplets,
  ShieldCheck,
  Smartphone,
  UserPlus,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { AppVisitorRecord, DEFAULT_HOUSEHOLD_ID } from '../utils/firebaseSync';
import { OwnerTrafficOverview } from '../utils/trafficMonitor';
import { Chore, Profile } from '../types';
import { getCompletedWaterSlotsForToday } from './WaterHydrationTracker';
import { MAX_DAILY_WATER_GLASSES } from '../constants/initialData';

interface OwnerMonitorDashboardProps {
  ownerName: string;
  ownerEmail?: string | null;
  googleVisitors: AppVisitorRecord[];
  trafficOverview: OwnerTrafficOverview | null;
  isLoadingTraffic: boolean;
  trafficError?: string | null;
  myFamilyProfiles: Profile[];
  myFamilyChores: Chore[];
  onRefreshTraffic: () => Promise<void>;
  onSwitchBackToFamily: () => void;
  onInviteVisitorAsChild: (email: string, role: 'parent' | 'child', linkedProfileId?: string) => Promise<void>;
  onInspectMyChild?: (kidId: string) => void;
}

type MonitorTab = 'all_traffic' | 'google_visitors' | 'linked_families' | 'my_family';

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

function getModeLabel(mode: string): { label: string; style: string } {
  switch (mode) {
    case 'family_code':
      return {
        label: 'Family Code Linked',
        style: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
      };
    case 'guest_adult':
      return {
        label: 'Guest Parent Family',
        style: 'bg-amber-400/15 text-amber-300 border-amber-400/35',
      };
    case 'guest_child':
      return {
        label: 'Guest Child Profile',
        style: 'bg-cyan-400/15 text-cyan-300 border-cyan-400/35',
      };
    case 'google':
      return {
        label: 'Google Account',
        style: 'bg-indigo-400/15 text-indigo-300 border-indigo-400/35',
      };
    default:
      return {
        label: 'App Visitor',
        style: 'bg-slate-700/60 text-slate-300 border-slate-600/50',
      };
  }
}

export const OwnerMonitorDashboard: React.FC<OwnerMonitorDashboardProps> = ({
  ownerName,
  ownerEmail,
  googleVisitors,
  trafficOverview,
  isLoadingTraffic,
  trafficError,
  myFamilyProfiles,
  myFamilyChores,
  onRefreshTraffic,
  onSwitchBackToFamily,
  onInviteVisitorAsChild,
  onInspectMyChild,
}) => {
  const [activeMonitorTab, setActiveMonitorTab] = useState<MonitorTab>('all_traffic');
  const [selectedProfileMap, setSelectedProfileMap] = useState<Record<string, string>>({});
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [invitedEmails, setInvitedEmails] = useState<Record<string, boolean>>({});

  const ownerLower = (ownerEmail || '').trim().toLowerCase();
  const externalGoogleVisitors = googleVisitors.filter(
    (v) => v.email.trim().toLowerCase() !== ownerLower
  );
  const myChildren = myFamilyProfiles.filter((p) => p.role === 'child' && !p.isGuest);

  const summary = trafficOverview?.summary || {
    totalVisitors: 0,
    todayVisits: 0,
    activeLast24h: 0,
    guestSessions: 0,
    linkedFamilyRooms: 0,
    monitoredProfiles: 0,
  };

  const dailyTraffic = trafficOverview?.dailyTraffic || [];
  const maxDailyVisits = Math.max(1, ...dailyTraffic.map((d) => d.visits));
  const recentSessions = trafficOverview?.recentSessions || [];
  const linkedFamilies = trafficOverview?.linkedFamilies || [];

  const handleLinkAsChild = async (visitor: AppVisitorRecord) => {
    const targetProfileId = selectedProfileMap[visitor.uid] || myChildren[0]?.id || undefined;
    setInvitingUid(visitor.uid);
    try {
      await onInviteVisitorAsChild(visitor.email, 'child', targetProfileId);
      setInvitedEmails((prev) => ({ ...prev, [visitor.email.toLowerCase()]: true }));
    } catch (err) {
      console.error('[OwnerMonitorDashboard] Invite error:', err);
    } finally {
      setInvitingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Owner Console Banner with 1-Click Switch Back */}
      <div className="bg-[#0B1C33] rounded-2xl border-2 border-emerald-500/40 p-5 sm:p-6 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                <Activity className="w-3.5 h-3.5" />
                Owner Traffic &amp; Profile Monitor
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-[11px] font-mono text-amber-300">
                Private to {ownerName}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white font-serif tracking-tight">
              App Traffic &amp; Active Profiles
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Monitor live app visits, guest families, code-linked households, and Google sign-ups — then switch back to your family profile anytime.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onRefreshTraffic}
              disabled={isLoadingTraffic}
              className="h-10 px-3.5 rounded-xl bg-[#081525] hover:bg-[#102642] border border-emerald-500/40 text-emerald-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTraffic ? 'animate-spin' : ''}`} />
              <span>{isLoadingTraffic ? 'Updating...' : 'Refresh Live Data'}</span>
            </button>

            <button
              type="button"
              onClick={onSwitchBackToFamily}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Switch Back to My Family</span>
            </button>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="p-3.5 rounded-xl bg-[#081525] border border-emerald-500/25">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Visits Today
            </span>
            <p className="text-2xl font-black font-mono text-emerald-300 mt-1 tabular-nums">
              {summary.todayVisits}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {summary.activeLast24h} active in last 24h
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/25">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-amber-400" />
              Total Devices / Visitors
            </span>
            <p className="text-2xl font-black font-mono text-white mt-1 tabular-nums">
              {summary.totalVisitors + externalGoogleVisitors.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {externalGoogleVisitors.length} Google · {summary.totalVisitors} App sessions
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#081525] border border-cyan-500/25">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              Code-Linked Families
            </span>
            <p className="text-2xl font-black font-mono text-cyan-300 mt-1 tabular-nums">
              {summary.linkedFamilyRooms}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              No-Google linked households
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/25">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              Monitored Profiles
            </span>
            <p className="text-2xl font-black font-mono text-amber-300 mt-1 tabular-nums">
              {summary.monitoredProfiles + myFamilyProfiles.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              Across guest, linked &amp; your house
            </p>
          </div>
        </div>
      </div>

      {trafficError && (
        <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs">
          {trafficError}
        </div>
      )}

      {/* 7-Day Daily Traffic Activity Bar Chart */}
      {dailyTraffic.length > 0 && (
        <div className="bg-[#0B1C33] rounded-2xl border border-amber-500/25 p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-white font-serif">7-Day App Traffic</h2>
              <p className="text-xs text-slate-400">Daily app opens across guests, family codes, and Google users</p>
            </div>
            <span className="text-xs font-mono text-emerald-300 tabular-nums">
              {dailyTraffic.reduce((acc, d) => acc + d.visits, 0)} visits (7d)
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {dailyTraffic.map((day) => {
              const pct = Math.max(8, Math.round((day.visits / maxDailyVisits) * 100));
              return (
                <div key={day.date} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="text-[10px] font-mono font-bold text-amber-200 tabular-nums">
                    {day.visits}
                  </span>
                  <div className="w-full max-w-[36px] bg-[#081525] rounded-t-md h-16 flex items-end overflow-hidden border border-amber-500/15">
                    <div
                      className="w-full bg-gradient-to-t from-emerald-500 to-amber-400 rounded-t-sm transition-all duration-300"
                      style={{ height: `${day.visits === 0 ? 6 : pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Monitor Section Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all_traffic' as MonitorTab, label: `Live Traffic (${recentSessions.length})` },
          { id: 'google_visitors' as MonitorTab, label: `Google Sign-Ins (${externalGoogleVisitors.length})` },
          { id: 'linked_families' as MonitorTab, label: `Code-Linked Families (${linkedFamilies.length})` },
          { id: 'my_family' as MonitorTab, label: `My Family Roster (${myFamilyProfiles.length})` },
        ].map((tab) => {
          const active = activeMonitorTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveMonitorTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                active
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-[#0B1C33] text-slate-300 border-amber-500/25 hover:text-white hover:border-amber-400/50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIVE APP TRAFFIC (ALL VISITORS + GUEST PROFILES) */}
      {activeMonitorTab === 'all_traffic' && (
        <div className="bg-[#0B1C33] rounded-2xl border border-amber-500/25 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white font-serif">Recent App Visitors &amp; Guest Activity</h2>
            {isLoadingTraffic && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
          </div>

          {recentSessions.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#081525] border border-amber-500/20 text-center text-xs text-slate-400">
              No app traffic sessions logged yet. As guests or families open the app, their sessions appear here live.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentSessions.map((session) => {
                const badge = getModeLabel(session.mode);
                return (
                  <div
                    key={session.visitorId}
                    className="p-4 rounded-xl bg-[#081525] border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white">
                          {session.householdName || 'App Visitor'}
                        </span>
                        <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded border ${badge.style}`}>
                          {badge.label}
                        </span>
                        {session.familyCode && (
                          <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-500/30">
                            Code: {session.familyCode}
                          </span>
                        )}
                      </div>

                      {session.profilesSummary.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap">
                          {session.profilesSummary.map((pr, idx) => (
                            <span
                              key={`${session.visitorId}_p_${idx}`}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-200 bg-[#0C1E36] px-2 py-0.5 rounded border border-amber-500/20"
                            >
                              <span>{pr.avatar}</span>
                              <span className="font-semibold">{pr.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">({pr.role})</span>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Smartphone className="w-3 h-3 text-slate-500" />
                          {session.deviceType}
                        </span>
                        <span className="tabular-nums">
                          {session.visitCount} visit{session.visitCount === 1 ? '' : 's'}
                        </span>
                        <span className="flex items-center gap-1 text-amber-200">
                          <Clock className="w-3 h-3 text-amber-400" />
                          Last seen {formatRelativeTime(session.lastSeenAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GOOGLE SIGN-IN VISITORS (WITH 1-CLICK LINK TO MY FAMILY) */}
      {activeMonitorTab === 'google_visitors' && (
        <div className="bg-[#0B1C33] rounded-2xl border border-amber-500/25 p-5 space-y-3">
          <h2 className="text-sm font-bold text-white font-serif">Google Account Visitors &amp; Sign-Ups</h2>
          {externalGoogleVisitors.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#081525] border border-amber-500/20 text-center text-xs text-slate-400">
              No outside Google sign-ins recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {externalGoogleVisitors.map((visitor) => {
                const isInAyilaHouse = visitor.householdId === DEFAULT_HOUSEHOLD_ID;
                const isAlreadyInvited = invitedEmails[visitor.email.toLowerCase()];
                const selectedChildId = selectedProfileMap[visitor.uid] || myChildren[0]?.id || '';

                return (
                  <div
                    key={visitor.uid}
                    className="p-4 rounded-xl bg-[#081525] border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white truncate">{visitor.displayName}</span>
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
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {visitor.visitCount} visit{visitor.visitCount === 1 ? '' : 's'} · Last seen{' '}
                        <span className="text-amber-200">{formatRelativeTime(visitor.lastVisitedAt)}</span>
                      </p>
                    </div>

                    {!isInAyilaHouse && myChildren.length > 0 && (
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
                              {myChildren.map((cp) => (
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

      {/* TAB 3: CODE-LINKED FAMILIES MONITOR */}
      {activeMonitorTab === 'linked_families' && (
        <div className="bg-[#0B1C33] rounded-2xl border border-amber-500/25 p-5 space-y-3">
          <h2 className="text-sm font-bold text-white font-serif">Code-Linked Family Households (No Google)</h2>
          {linkedFamilies.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#081525] border border-amber-500/20 text-center text-xs text-slate-400">
              No families have created a Family Link Code yet. When families link devices by code, they appear here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {linkedFamilies.map((fam) => (
                <div
                  key={fam.code}
                  className="p-4 rounded-xl bg-[#081525] border border-emerald-500/25 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Home className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-sm font-bold text-white truncate">{fam.householdName}</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-950/70 px-2 py-0.5 rounded border border-emerald-500/30 shrink-0">
                      {fam.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    Parent: {fam.parentName} · {fam.childCount} child{fam.childCount === 1 ? '' : 'ren'} · {fam.choreCount} chores
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {fam.profiles.map((p, idx) => (
                      <span
                        key={`${fam.code}_${idx}`}
                        className="inline-flex items-center gap-1 text-[11px] bg-[#0C1E36] text-slate-200 px-2 py-1 rounded border border-amber-500/20"
                      >
                        <span>{p.avatar}</span>
                        <span className="font-semibold">{p.name}</span>
                        {p.role === 'child' && (
                          <span className="text-amber-300 font-mono text-[10px] tabular-nums">
                            {p.points ?? 0} DP
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] font-mono text-slate-500">
                    Updated {formatRelativeTime(fam.updatedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MY FAMILY ROSTER MONITOR */}
      {activeMonitorTab === 'my_family' && (
        <div className="bg-[#0B1C33] rounded-2xl border border-amber-500/25 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white font-serif">Your Family Profiles Snapshot</h2>
            <button
              type="button"
              onClick={onSwitchBackToFamily}
              className="text-xs font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              Open Full Family Driveway →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {myFamilyProfiles.map((p) => {
              const pChores = myFamilyChores.filter(
                (c) => c.assignedToProfileId === p.id || c.assignedToProfileId === 'all'
              );
              const done = pChores.filter((c) => c.status === 'completed').length;
              const pending = pChores.filter((c) => c.status === 'pending_approval').length;
              const waterCount = getCompletedWaterSlotsForToday(p).length;

              return (
                <div
                  key={p.id}
                  className="p-4 rounded-xl bg-[#081525] border border-amber-500/25 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#0C1E36] border border-amber-400/35 flex items-center justify-center text-2xl shrink-0">
                      {p.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{p.name}</p>
                      <p className="text-[11px] font-mono text-amber-300 uppercase">
                        {p.role === 'parent' ? 'Parent Owner' : `${p.points} DP · $${(p.balance || 0).toFixed(2)}`}
                      </p>
                    </div>
                  </div>

                  {p.role === 'child' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                        <span className="flex items-center gap-1 text-cyan-300">
                          <Droplets className="w-3.5 h-3.5" />
                          {waterCount}/{MAX_DAILY_WATER_GLASSES} water
                        </span>
                        <span className="text-emerald-300">{done} done</span>
                        {pending > 0 && <span className="text-amber-300">{pending} waiting</span>}
                      </div>
                      {onInspectMyChild && (
                        <button
                          type="button"
                          onClick={() => onInspectMyChild(p.id)}
                          className="w-full py-2 rounded-lg bg-[#0C1E36] hover:bg-[#132B4C] border border-amber-500/30 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Car className="w-3.5 h-3.5" />
                          <span>Inspect {p.name}&apos;s Dossier</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onSwitchBackToFamily}
                      className="w-full py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      Switch to Parent Driveway
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
