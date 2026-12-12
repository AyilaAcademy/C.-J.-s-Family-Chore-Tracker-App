import React from 'react';
import { Profile } from '../types';
import {
  Bell,
  Volume2,
  VolumeX,
  Share2,
  Download,
  UserPlus,
  Camera,
  Clock,
  RefreshCw,
  Mail,
  Cloud,
  ChevronDown,
  Smartphone,
  Car,
  Calendar,
  Wrench,
  Sparkles,
  ArrowLeftRight,
  LogOut,
  Activity,
} from 'lucide-react';
import { sound } from '../utils/sound';
import { DriverBadge } from './DriverBadge';
import { getNotificationPermission } from '../utils/notifications';

export type ActiveNavTab = 'chores' | 'calendar' | 'workshop' | 'classic_cars' | 'proofs' | 'rewards' | 'contact' | 'profiles';

interface NavbarProps {
  activeProfile: Profile;
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  unreadCount: number;
  onOpenNotifications: () => void;
  onOpenProfileModal: () => void;
  onOpenShareModal: () => void;
  onOpenInstallModal: () => void;
  onQuickToggleRole: () => void;
  pendingProofCount: number;
  clockTime?: string;
  onRefresh?: () => void;
  onOpenSyncModal?: () => void;
  isCloudSignedIn?: boolean;
  familyLinkCode?: string | null;
  householdRole?: 'parent' | 'child' | null;
  householdName?: string;
  userEmail?: string | null;
  onSignOut?: () => void;
  isAppOwner?: boolean;
  isOwnerMonitorMode?: boolean;
  onToggleOwnerMonitorMode?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeProfile,
  activeTab,
  onSelectTab,
  unreadCount,
  onOpenNotifications,
  onOpenProfileModal,
  onOpenShareModal,
  onOpenInstallModal,
  onQuickToggleRole,
  pendingProofCount,
  clockTime = '08:30',
  onRefresh,
  onOpenSyncModal,
  isCloudSignedIn = false,
  familyLinkCode = null,
  householdRole = 'parent',
  householdName,
  userEmail,
  onSignOut,
  isAppOwner = false,
  isOwnerMonitorMode = false,
  onToggleOwnerMonitorMode,
}) => {
  const [isSoundOn, setIsSoundOn] = React.useState(sound.isEnabled());
  const [pushStatus, setPushStatus] = React.useState<string>(() => getNotificationPermission());
  const [isActionsMenuOpen, setIsActionsMenuOpen] = React.useState(false);
  const actionsMenuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const refreshPerm = () => setPushStatus(getNotificationPermission());
    window.addEventListener('focus', refreshPerm);
    return () => window.removeEventListener('focus', refreshPerm);
  }, []);

  React.useEffect(() => {
    if (!isActionsMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setIsActionsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsActionsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isActionsMenuOpen]);

  const handleToggleSound = () => {
    const nextState = !isSoundOn;
    sound.setSoundEnabled(nextState);
    setIsSoundOn(nextState);
  };

  const isMom = activeProfile.role === 'parent';
  const isChildAccount = householdRole === 'child';

  const formatClock = (time24: string) => {
    const [hStr, mStr] = time24.split(':');
    let h = parseInt(hStr, 10);
    const m = mStr || '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${m} ${ampm}`;
  };

  const navItems: {
    id: ActiveNavTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'chores', label: 'Driveway', icon: <Car className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'classic_cars', label: 'Classic Cars', icon: <Sparkles className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'workshop', label: '3D Workshop', icon: <Wrench className="w-3.5 h-3.5 shrink-0" /> },
    {
      id: 'proofs',
      label: 'Photo Proofs',
      icon: <Camera className="w-3.5 h-3.5 shrink-0" />,
      badge: pendingProofCount > 0 ? pendingProofCount : undefined,
    },
    { id: 'contact', label: 'Contact Us', icon: <Mail className="w-3.5 h-3.5 shrink-0" /> },
  ];

  return (
    <header className="relative md:sticky md:top-0 z-40 bg-[#091628]/95 backdrop-blur-md text-white border-b border-amber-500/20 shadow-lg w-full">
      {/* 1. TOP BAR: Brand + Utility Controls + Single Notification Bell */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 md:py-0 md:h-14 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
        {/* Brand Row (+ Mobile Bell & Sound) */}
        <div className="flex items-center justify-between gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTab('chores')}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
          >
            <img
              src="/assets/images/cj_official_logo.png"
              alt="C. J.'s Family Chore Tracker App Icon"
              className="w-8 h-8 object-contain rounded-lg border border-amber-400/45 shrink-0 bg-[#071222]"
            />
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-white group-hover:text-amber-200 transition-colors font-serif truncate block">
                {householdName || "C. J.'s Family Chore Tracker"}
              </span>
            </div>
          </button>

          {/* Mobile Bell + Sound */}
          <div className="flex md:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative w-9 h-9 flex items-center justify-center text-slate-200 hover:text-white rounded-lg bg-[#0E213B] hover:bg-[#132B4C] border border-amber-500/30 transition-colors cursor-pointer"
              title="Open Notifications"
              aria-label="Open Notifications"
            >
              <Bell className={`w-4 h-4 ${pushStatus === 'granted' ? 'text-emerald-400' : 'text-amber-400'}`} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              className="w-9 h-9 flex items-center justify-center text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title={isSoundOn ? 'Sound enabled' : 'Sound muted'}
              aria-label={isSoundOn ? 'Mute sound' : 'Enable sound'}
            >
              {isSoundOn ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
          </div>
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center justify-between md:justify-end gap-2 min-w-0">
          <div className="flex items-center gap-2">
            {/* Clock Shortcut (desktop) */}
            <button
              type="button"
              onClick={() => onSelectTab('calendar')}
              className="hidden lg:flex items-center gap-1.5 h-8 px-2.5 text-xs font-mono font-semibold tabular-nums bg-[#071222] text-amber-200 border border-amber-500/25 rounded-lg hover:border-amber-400/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Open Schedule & Clock"
            >
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>{formatClock(clockTime)}</span>
            </button>

            {/* Refresh */}
            <button
              type="button"
              onClick={onRefresh}
              className="flex items-center gap-1.5 h-8 px-3 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Refresh Chores & Sync"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Unified Share · Install · Sync Dropdown */}
            <div ref={actionsMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsActionsMenuOpen((prev) => !prev)}
                aria-expanded={isActionsMenuOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isCloudSignedIn || familyLinkCode
                    ? 'bg-emerald-950/60 text-emerald-200 border-emerald-500/40 hover:bg-emerald-900/50'
                    : 'bg-[#0E213B] hover:bg-[#142D50] text-amber-100 border-amber-500/30'
                }`}
                title="Share App, Install & Family Sync"
              >
                {isCloudSignedIn || familyLinkCode ? (
                  <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                )}
                <span>
                  {isCloudSignedIn ? 'Account · Sync' : familyLinkCode ? 'Family Linked' : 'Link Family'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isActionsMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isActionsMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-xl bg-[#0B1B30] border border-amber-500/35 shadow-2xl p-1.5 z-50"
                >
                  {userEmail ? (
                    <div className="px-3 py-2 mb-1 border-b border-amber-500/15">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300/80">
                        Signed In ({isChildAccount ? 'Child Account' : 'Parent Account'})
                      </p>
                      <p className="text-xs font-semibold text-white truncate mt-0.5">{userEmail}</p>
                    </div>
                  ) : familyLinkCode ? (
                    <div className="px-3 py-2 mb-1 border-b border-amber-500/15">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                        Family Code Linked ({isChildAccount ? 'Child' : 'Parent'})
                      </p>
                      <p className="text-xs font-mono font-bold text-white tracking-wider mt-0.5">
                        Code: {familyLinkCode}
                      </p>
                    </div>
                  ) : (
                    <div className="px-3 py-2 mb-1 border-b border-amber-500/15">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300/90">
                        Guest Mode ({isChildAccount ? 'Child Profile' : 'Parent Family'})
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Link devices by Family Code or optional Google Sign-In
                      </p>
                    </div>
                  )}

                  {onOpenSyncModal && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        onOpenSyncModal();
                      }}
                      className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-left hover:bg-[#122947] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isCloudSignedIn || familyLinkCode
                              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400'
                              : 'bg-[#081525] border-amber-500/25 text-amber-400'
                          }`}
                        >
                          <Cloud className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-white block">
                            {isCloudSignedIn
                              ? isChildAccount
                                ? 'Cloud Sync Status'
                                : 'Family Cloud & Invites'
                              : familyLinkCode
                                ? 'Family Code & Google Sync'
                                : 'Link Family / Google Sync'}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {isCloudSignedIn
                              ? isChildAccount
                                ? 'Private family cloud connected'
                                : 'Invite kids & sync devices'
                              : familyLinkCode
                                ? `Code ${familyLinkCode} · Optional Google`
                                : 'Family Code (no Google) or Google'}
                          </span>
                        </div>
                      </div>
                      {(isCloudSignedIn || familyLinkCode) && (
                        <span className="text-[10px] font-mono font-bold text-emerald-300 shrink-0">
                          Live
                        </span>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      onOpenInstallModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left hover:bg-[#122947] transition-colors cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#081525] border border-amber-500/25 text-amber-400 flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block">Install App</span>
                      <span className="text-[11px] text-slate-400 block truncate">
                        Add icon to home screen
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsActionsMenuOpen(false);
                      onOpenShareModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left hover:bg-[#122947] transition-colors cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#081525] border border-amber-500/25 text-amber-400 flex items-center justify-center shrink-0">
                      <Share2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block">Share App</span>
                      <span className="text-[11px] text-slate-400 block truncate">
                        Copy link or QR for family
                      </span>
                    </div>
                  </button>

                  {onSignOut && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        onSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 mt-1 border-t border-amber-500/15 rounded-lg text-left hover:bg-rose-950/60 transition-colors cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#081525] border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                        <LogOut className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-rose-200 block">
                          {isCloudSignedIn ? 'Sign Out' : 'Back to Start Screen'}
                        </span>
                        <span className="text-[11px] text-slate-400 block truncate">
                          {isCloudSignedIn ? 'Switch Google account' : 'Switch Parent/Child or Sign In'}
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Notification Bell */}
            <button
              type="button"
              onClick={onOpenNotifications}
              className="hidden md:flex relative items-center gap-1.5 h-8 px-2.5 text-xs font-semibold text-slate-200 hover:text-white rounded-lg bg-[#0E213B] hover:bg-[#142D50] border border-amber-500/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Open Notifications Hub"
            >
              <Bell className={`w-3.5 h-3.5 ${pushStatus === 'granted' ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span className="hidden lg:inline">Alerts</span>
              {unreadCount > 0 && (
                <span className="min-w-4 h-4 px-1 bg-amber-400 text-slate-950 text-[10px] font-black rounded-full flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Desktop Sound Toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              className="hidden md:flex w-8 h-8 items-center justify-center text-slate-300 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title={isSoundOn ? 'Sound effects enabled' : 'Sound effects muted'}
            >
              {isSoundOn ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>
          </div>
        </div>
      </div>

      {/* 2. SECOND BAR: Active Profile + Profile Controls */}
      <div className="bg-[#071323] border-t border-amber-500/15 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          {/* Active Profile Selector */}
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer py-0.5 pr-2 rounded-lg hover:bg-white/5 transition-colors"
            title={isChildAccount ? 'Customize your driver profile' : 'Switch or manage your household profiles'}
          >
            <DriverBadge profile={activeProfile} size="xs" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-bold text-white group-hover:text-amber-200 transition-colors truncate">
                  {activeProfile.name}
                </span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="text-amber-300/90 font-mono text-[11px] tabular-nums truncate">
                  {isMom ? 'Parent Driver' : `${activeProfile.points} DP`}
                </span>
              </div>
            </div>
          </button>

          {/* Profile Button + Owner Monitor Switch + Parent-Only View Switch */}
          <div className="flex items-center gap-2 shrink-0">
            {isAppOwner && onToggleOwnerMonitorMode && (
              <button
                type="button"
                onClick={onToggleOwnerMonitorMode}
                className={`flex items-center gap-1.5 h-8 px-3 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isOwnerMonitorMode
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300 shadow-sm'
                    : 'bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200 border-emerald-500/45'
                }`}
                title={
                  isOwnerMonitorMode
                    ? 'Switch back to your Family Profile'
                    : 'Switch to Owner Traffic & Profile Monitor'
                }
              >
                {isOwnerMonitorMode ? (
                  <>
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>My Family</span>
                  </>
                ) : (
                  <>
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Monitor Traffic</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenProfileModal}
              className="flex items-center gap-1.5 h-8 px-3 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#0E213B] hover:bg-[#142D50] text-amber-100 border border-amber-500/30"
              title={isChildAccount ? 'Edit your own profile' : 'Manage profiles in your house'}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{isChildAccount ? 'My Profile' : 'My House Profiles'}</span>
              <span className="xs:hidden">{isChildAccount ? 'Profile' : 'Profiles'}</span>
            </button>

            {!isChildAccount && !isOwnerMonitorMode && (
              <button
                type="button"
                onClick={onQuickToggleRole}
                className="hidden sm:flex items-center gap-1.5 h-8 px-3 text-xs font-medium rounded-lg text-slate-300 hover:text-white hover:bg-white/5 border border-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title={isMom ? 'Preview a Child Driver view' : 'Return to Parent Driver view'}
              >
                <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400/80" />
                <span>{isMom ? 'Child View' : 'Parent View'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. THIRD BAR: Clean Single-Line Navigation Rail + Contact Us */}
      <div className="bg-[#060F1C] border-t border-amber-500/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Main Navigation"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar -mx-1 px-1"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-amber-300 border-amber-400'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-amber-500/30'
                  }`}
                >
                  <span className={isActive ? 'text-amber-400' : 'text-slate-400'}>{item.icon}</span>
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="ml-0.5 min-w-4 h-4 px-1 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 font-mono tabular-nums flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
