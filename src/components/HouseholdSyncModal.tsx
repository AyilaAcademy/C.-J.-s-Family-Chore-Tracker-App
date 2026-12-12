import React, { useState, useEffect } from 'react';
import { Chore, Profile, RewardItem, CompletionRewardCard } from '../types';
import {
  X,
  Copy,
  Check,
  UploadCloud,
  Smartphone,
  RefreshCw,
  Cloud,
  LogIn,
  LogOut,
  UserPlus,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  KeyRound,
  Link2,
  Loader2,
} from 'lucide-react';
import { sound } from '../utils/sound';
import { HouseholdInviteRecord } from '../utils/firebaseSync';
import { buildFamilyJoinUrl } from '../utils/familyCodeSync';

interface HouseholdSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  chores: Chore[];
  profiles: Profile[];
  rewards: RewardItem[];
  rewardCards: CompletionRewardCard[];
  onImportHouseholdData: (importedData: {
    chores?: Chore[];
    profiles?: Profile[];
    rewards?: RewardItem[];
    rewardCards?: CompletionRewardCard[];
  }) => void;
  onTriggerCloudSync?: () => Promise<void>;
  firebaseUserEmail?: string | null;
  householdName?: string;
  householdRole?: 'parent' | 'child' | null;
  householdAuthorized?: boolean;
  cloudAuthError?: string | null;
  isSigningIn?: boolean;
  onGoogleSignIn?: (intent?: 'adult' | 'child') => Promise<void>;
  onGoogleSignOut?: () => Promise<void>;
  invites?: HouseholdInviteRecord[];
  onAddInvite?: (email: string, role: 'parent' | 'child', linkedProfileId?: string) => Promise<void>;
  onRemoveInvite?: (email: string) => Promise<void>;
  onRefreshInvites?: () => Promise<void>;
  // Family Link Code (No Google Sign-In Required)
  familyLinkCode?: string | null;
  onCreateFamilyLinkCode?: () => Promise<string | null>;
  onSyncFamilyCodeNow?: () => Promise<void>;
}

export const HouseholdSyncModal: React.FC<HouseholdSyncModalProps> = ({
  isOpen,
  onClose,
  chores,
  profiles,
  rewards,
  rewardCards,
  onImportHouseholdData,
  onTriggerCloudSync,
  firebaseUserEmail,
  householdName = 'Family Household',
  householdRole,
  householdAuthorized = false,
  cloudAuthError,
  isSigningIn = false,
  onGoogleSignIn,
  onGoogleSignOut,
  invites = [],
  onAddInvite,
  onRemoveInvite,
  onRefreshInvites,
  familyLinkCode,
  onCreateFamilyLinkCode,
  onSyncFamilyCodeNow,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedJoinLink, setCopiedJoinLink] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [isSyncingCode, setIsSyncingCode] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'child' | 'parent'>('child');
  const [inviteProfileId, setInviteProfileId] = useState<string>('');
  const [isAddingInvite, setIsAddingInvite] = useState(false);

  const childProfiles = profiles.filter((p) => p.role === 'child' && !p.isGuest);

  useEffect(() => {
    if (isOpen && householdAuthorized && householdRole === 'parent' && onRefreshInvites) {
      onRefreshInvites().catch(() => {});
    }
  }, [isOpen, householdAuthorized, householdRole, onRefreshInvites]);

  useEffect(() => {
    if (inviteRole === 'child' && !inviteProfileId && childProfiles.length > 0) {
      setInviteProfileId(childProfiles[0].id);
    }
  }, [inviteRole, inviteProfileId, childProfiles]);

  if (!isOpen) return null;

  const isParent = householdRole === 'parent';

  const handleGenerateFamilyCode = async () => {
    if (!onCreateFamilyLinkCode) return;
    setIsGeneratingCode(true);
    setStatusMessage(null);
    try {
      const code = await onCreateFamilyLinkCode();
      if (code) {
        sound.playApprovalFanfare();
        setStatusMessage(`✅ Private Family Link Code ${code} created! Share it with your family to link devices without Google.`);
      }
    } catch (err) {
      setStatusMessage(
        `❌ ${err instanceof Error ? err.message : 'Could not generate a Family Link Code right now.'}`
      );
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleCopyCode = () => {
    if (!familyLinkCode) return;
    navigator.clipboard.writeText(familyLinkCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2200);
    });
  };

  const handleCopyJoinLink = () => {
    if (!familyLinkCode) return;
    const url = buildFamilyJoinUrl(familyLinkCode);
    navigator.clipboard.writeText(url).then(() => {
      setCopiedJoinLink(true);
      setTimeout(() => setCopiedJoinLink(false), 2200);
    });
  };

  const handleSyncCodeClick = async () => {
    if (!onSyncFamilyCodeNow) return;
    setIsSyncingCode(true);
    try {
      await onSyncFamilyCodeNow();
      sound.playApprovalFanfare();
      setStatusMessage('✅ Linked family devices synced via Family Code!');
      setTimeout(() => setStatusMessage(null), 2400);
    } catch {
      setStatusMessage('❌ Could not sync right now. Check your internet connection.');
    } finally {
      setIsSyncingCode(false);
    }
  };

  const handleCloudSyncClick = async () => {
    if (onTriggerCloudSync) {
      setIsCloudSyncing(true);
      try {
        await onTriggerCloudSync();
        setStatusMessage('✅ Cloud household is up to date across all devices.');
        setTimeout(() => setStatusMessage(null), 2400);
      } catch {
        setStatusMessage('❌ Could not refresh right now. Check your internet connection.');
      } finally {
        setIsCloudSyncing(false);
      }
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inviteEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@') || !onAddInvite) return;
    setIsAddingInvite(true);
    try {
      await onAddInvite(
        cleaned,
        inviteRole,
        inviteRole === 'child' && inviteProfileId ? inviteProfileId : undefined
      );
      setInviteEmail('');
      sound.playApprovalFanfare();
      setStatusMessage(`✅ Invited ${cleaned} into ${householdName}! When they sign in with Google, they will land directly in your household.`);
    } catch {
      setStatusMessage('❌ Could not send invite. Please verify the Google email address.');
    } finally {
      setIsAddingInvite(false);
    }
  };

  const householdPayload = {
    app: "C. J.'s Family Chore Tracker",
    householdName,
    timestamp: new Date().toISOString(),
    profiles,
    chores,
    rewards,
    rewardCards,
  };

  const payloadString = JSON.stringify(householdPayload, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(payloadString).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleApplyImport = () => {
    try {
      const parsed = JSON.parse(importJson.trim());
      if (!parsed.profiles && !parsed.chores) {
        throw new Error('Invalid household sync data format.');
      }
      onImportHouseholdData(parsed);
      sound.playApprovalFanfare();
      setStatusMessage('✅ Imported household backup successfully!');
      setTimeout(() => {
        onClose();
        setStatusMessage(null);
        setImportJson('');
      }, 1500);
    } catch {
      sound.playNeedsFixTone();
      setStatusMessage('❌ Invalid backup code. Please copy and paste the full backup payload.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-[#0C1E36] rounded-xl shadow-2xl border-2 border-amber-500/40 text-white overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
          <div className="flex items-center gap-2 min-w-0">
            <Cloud className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base font-bold text-white font-serif truncate">
              {householdName} · Link Family &amp; Sync
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {statusMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-semibold ${
                statusMessage.startsWith('✅')
                  ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/80 border border-rose-500/50 text-rose-300'
              }`}
            >
              {statusMessage}
            </div>
          )}

          {/* OPTION 1: FAMILY LINK CODE (NO GOOGLE SIGN-IN REQUIRED) */}
          {!householdAuthorized && (
            <div className="p-4 bg-[#081525] rounded-lg border-2 border-emerald-500/45 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider font-mono">
                    Option 1 · Family Link Code (No Google Needed)
                  </span>
                </div>
                {familyLinkCode && (
                  <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                    Linked
                  </span>
                )}
              </div>

              {familyLinkCode ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Your family devices are linked privately with this code — no Google Sign-In required. Share the code or join link so children or a co-parent can connect their phone or tablet.
                  </p>

                  <div className="p-3 rounded-lg bg-[#0C1E36] border border-emerald-400/40 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
                        Private Family Code
                      </span>
                      <span className="text-xl font-black font-mono tracking-[0.2em] text-emerald-300 tabular-nums">
                        {familyLinkCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyJoinLink}
                      className="py-2.5 px-3 rounded-lg bg-[#0C1E36] hover:bg-[#122947] border border-emerald-500/35 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedJoinLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5 text-emerald-400" />}
                      <span>{copiedJoinLink ? 'Join Link Copied!' : 'Copy Family Join Link'}</span>
                    </button>

                    {onSyncFamilyCodeNow && (
                      <button
                        type="button"
                        onClick={handleSyncCodeClick}
                        disabled={isSyncingCode}
                        className="py-2.5 px-3 rounded-lg bg-[#0C1E36] hover:bg-[#122947] border border-amber-500/35 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isSyncingCode ? 'animate-spin' : ''}`} />
                        <span>{isSyncingCode ? 'Syncing...' : 'Sync Family Now'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : isParent && onCreateFamilyLinkCode ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Link your children&apos;s phones or a co-parent&apos;s device <strong className="text-emerald-300">without signing into Google</strong>. Tap below to create a private 8-character Family Code that syncs chores, photo proofs, water glasses, and points automatically.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateFamilyCode}
                    disabled={isGeneratingCode}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 text-slate-950 font-black text-xs rounded-md shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingCode ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4 text-slate-950" />
                    )}
                    <span>{isGeneratingCode ? 'Creating Family Link Code...' : 'Generate Family Link Code (No Google Needed)'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-300 leading-relaxed">
                  Want to connect to a parent&apos;s family without Google? Tap <strong className="text-white">Back to Start Screen</strong> in the menu and enter your parent&apos;s 8-character Family Code.
                </p>
              )}
            </div>
          )}

          {/* OPTION 2: GOOGLE ACCOUNT LINK & CLOUD HISTORY (OPTIONAL) */}
          <div className="p-4 bg-[#081525] rounded-lg border-2 border-amber-500/40 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
                  {householdAuthorized
                    ? 'Private Google Cloud Household'
                    : 'Option 2 · Google Account Link (Optional)'}
                </span>
              </div>
              {householdAuthorized && (
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                  Connected
                </span>
              )}
            </div>

            {firebaseUserEmail ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#0C1E36] border border-amber-500/25">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{firebaseUserEmail}</p>
                    <p className="text-[11px] text-amber-300/90 mt-0.5">
                      {householdAuthorized
                        ? `${isParent ? 'Parent Manager' : 'Child Member'} · Isolated to ${householdName}`
                        : 'Pending family access'}
                    </p>
                  </div>
                  {onGoogleSignOut && (
                    <button
                      type="button"
                      onClick={onGoogleSignOut}
                      className="px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:text-white bg-[#081525] border border-slate-600/60 rounded flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>

                {cloudAuthError && (
                  <div className="p-3 rounded-md bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{cloudAuthError}</span>
                  </div>
                )}

                {/* Parent Only: Invite Children or Co-Parents to THIS Private House */}
                {householdAuthorized && isParent && onAddInvite && (
                  <div className="pt-2 border-t border-amber-500/20 space-y-2.5">
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Invite your children or co-parent by their Google email. Children invited below will <strong className="text-amber-300">only see their own profile</strong> and your shared Photo Proofs tab.
                    </p>
                    <form onSubmit={handleInviteSubmit} className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="email"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                          placeholder="child-or-parent@gmail.com"
                          className="flex-1 min-w-[160px] px-3 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-md text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                        />
                        <select
                          value={inviteRole}
                          onChange={(e) => setInviteRole(e.target.value as 'child' | 'parent')}
                          className="px-2.5 py-2 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-md text-amber-200 font-semibold"
                        >
                          <option value="child">Child Account</option>
                          <option value="parent">Co-Parent</option>
                        </select>
                      </div>

                      {inviteRole === 'child' && childProfiles.length > 0 && (
                        <div className="flex items-center gap-2">
                          <label className="text-[11px] text-slate-400 shrink-0">Assign to profile:</label>
                          <select
                            value={inviteProfileId}
                            onChange={(e) => setInviteProfileId(e.target.value)}
                            className="flex-1 px-2.5 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/30 rounded-md text-white"
                          >
                            {childProfiles.map((cp) => (
                              <option key={cp.id} value={cp.id}>
                                {cp.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isAddingInvite || !inviteEmail.trim()}
                        className="w-full py-2 px-3.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-xs rounded-md flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{isAddingInvite ? 'Inviting...' : 'Authorize Family Member'}</span>
                      </button>
                    </form>

                    {invites.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[10px] font-bold text-amber-300/80 uppercase font-mono">
                          Invited Members in {householdName}
                        </p>
                        {invites.map((inv) => {
                          const linkedChild = inv.linkedProfileId
                            ? profiles.find((p) => p.id === inv.linkedProfileId)
                            : undefined;
                          return (
                            <div
                              key={inv.email}
                              className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#0C1E36] border border-amber-500/20 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="text-white font-medium break-all">{inv.email}</span>
                                <span className="ml-2 text-[10px] text-amber-300 font-mono uppercase">
                                  ({inv.role}{linkedChild ? ` · ${linkedChild.name}` : ''})
                                </span>
                              </div>
                              {onRemoveInvite && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveInvite(inv.email)}
                                  className="p-1 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                                  title="Remove invite"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isParent
                    ? 'Prefer permanent Google Cloud history or inviting family members by Gmail? Sign in with Google anytime — your existing profiles, chores, and water progress will carry over automatically.'
                    : 'Prefer saving your Dragon Points, water streak & 3D car build permanently to your Google account? Sign in with Google anytime.'}
                </p>
                {onGoogleSignIn && (
                  <button
                    type="button"
                    onClick={() => onGoogleSignIn(isParent ? 'adult' : 'child')}
                    disabled={isSigningIn}
                    className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs rounded-md shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <LogIn className="w-4 h-4 text-slate-950" />
                    <span>
                      {isSigningIn
                        ? 'Opening Google Sign-In...'
                        : isParent
                          ? 'Link with Google for Cloud History (Optional)'
                          : 'Sign In with Google (Optional)'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Direct Cloud Refresh Option (when Google Cloud is active) */}
          {householdAuthorized && onTriggerCloudSync && (
            <div className="p-4 bg-gradient-to-r from-[#0C2442] to-[#0A1A2F] rounded-lg border border-emerald-500/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Instant Cloud Refresh</span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleCloudSyncClick}
                disabled={isCloudSyncing}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-slate-950 font-black text-xs rounded-md shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 text-slate-950 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                <span>{isCloudSyncing ? 'Synchronizing...' : 'Refresh Household Cloud Now'}</span>
              </button>
            </div>
          )}

          {/* Parent Only: Manual JSON Backup */}
          {isParent && (
            <div className="space-y-2 pt-2 border-t border-amber-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
                  Household Backup Code
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {chores.length} Chores · {profiles.length} Profiles
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full py-2 px-4 bg-[#081525] hover:bg-[#0E2440] border border-amber-500/30 text-amber-200 font-bold text-xs rounded-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
                <span>{copied ? 'Copied Household Backup!' : 'Copy Household Backup JSON'}</span>
              </button>

              <textarea
                id="sync-input"
                rows={2}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder="Paste household backup JSON here to restore..."
                className="w-full p-2.5 text-xs bg-[#081525] border border-amber-500/30 rounded-md focus:outline-none focus:border-amber-400 text-slate-200 placeholder:text-slate-500 font-mono"
              />
              <button
                type="button"
                onClick={handleApplyImport}
                disabled={!importJson.trim()}
                className="w-full py-2 px-4 bg-[#0E2440] hover:bg-[#132F55] border border-amber-400/50 text-amber-300 font-bold text-xs rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4 text-amber-400" />
                <span>Restore Backup</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#081525] border-t border-amber-500/20 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
