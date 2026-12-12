import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Users,
  Camera,
  Wrench,
  LogIn,
  LogOut,
  Loader2,
  AlertTriangle,
  Lock,
  RefreshCw,
  Car,
  ChevronRight,
  Home,
  Cloud,
  KeyRound,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';
import {
  FamilyCodeJoinResult,
  FamilyCodeLookupResult,
  joinFamilyLinkRoom,
  lookupFamilyLinkRoom,
  normalizeFamilyLinkCode,
} from '../utils/familyCodeSync';

export type SignInAccountIntent = 'adult' | 'child';

interface AuthGateProps {
  isLoading: boolean;
  isSigningIn: boolean;
  activeIntent?: SignInAccountIntent | null;
  errorMessage?: string | null;
  signedInEmail?: string | null;
  onStartGuestMode: (intent: SignInAccountIntent) => void;
  onJoinFamilyByCode?: (joined: FamilyCodeJoinResult) => void;
  onGoogleSignIn: (intent?: SignInAccountIntent) => Promise<void>;
  onCancelSignIn?: () => void;
  onSignOut?: () => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  isLoading,
  isSigningIn,
  activeIntent,
  errorMessage,
  signedInEmail,
  onStartGuestMode,
  onJoinFamilyByCode,
  onGoogleSignIn,
  onCancelSignIn,
  onSignOut,
}) => {
  const [slowLoading, setSlowLoading] = useState(false);

  // Join Family with Code (No Google Needed) state
  const [showJoinPanel, setShowJoinPanel] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<FamilyCodeLookupResult | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [showParentPinEntry, setShowParentPinEntry] = useState(false);
  const [parentPinInput, setParentPinInput] = useState('');

  useEffect(() => {
    if (!isLoading) {
      setSlowLoading(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowLoading(true), 3000);
    return () => window.clearTimeout(timer);
  }, [isLoading]);

  // Auto-open & lookup if user arrived via a shared ?familyCode=XXXX-XXXX link
  useEffect(() => {
    if (typeof window === 'undefined' || signedInEmail || !onJoinFamilyByCode) return;
    const rawCode = new URLSearchParams(window.location.search).get('familyCode');
    if (!rawCode) return;
    const formatted = normalizeFamilyLinkCode(rawCode);
    if (formatted.length < 9) return;

    setShowJoinPanel(true);
    setCodeInput(formatted);
    setIsLookingUp(true);
    setJoinError(null);
    lookupFamilyLinkRoom(formatted)
      .then((res) => {
        setLookupResult(res);
      })
      .catch((err) => {
        setJoinError(err instanceof Error ? err.message : 'Family Code not found.');
      })
      .finally(() => {
        setIsLookingUp(false);
      });
  }, [signedInEmail, onJoinFamilyByCode]);

  const handleLookupCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = normalizeFamilyLinkCode(codeInput);
    if (formatted.length < 9) {
      setJoinError('Enter the full 8-character Family Code (example: K7M9-P4R2).');
      return;
    }
    setIsLookingUp(true);
    setJoinError(null);
    setLookupResult(null);
    setShowParentPinEntry(false);
    setParentPinInput('');
    try {
      const res = await lookupFamilyLinkRoom(formatted);
      setLookupResult(res);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not find that Family Code.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleJoinAsChild = async (childProfileId: string) => {
    if (!lookupResult || !onJoinFamilyByCode) return;
    setIsJoining(true);
    setJoinError(null);
    try {
      const joined = await joinFamilyLinkRoom({
        code: lookupResult.code,
        role: 'child',
        childProfileId,
      });
      onJoinFamilyByCode(joined);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not link to this child profile.');
    } finally {
      setIsJoining(false);
    }
  };

  const handleJoinAsParent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!lookupResult || !onJoinFamilyByCode) return;
    if (lookupResult.hasParentPin && !showParentPinEntry) {
      setShowParentPinEntry(true);
      return;
    }
    setIsJoining(true);
    setJoinError(null);
    try {
      const joined = await joinFamilyLinkRoom({
        code: lookupResult.code,
        role: 'parent',
        parentPin: parentPinInput.trim(),
      });
      onJoinFamilyByCode(joined);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Incorrect Parent PIN.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#060F1D] text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#0B1C33] border border-amber-500/35 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top Concours Brand Header */}
        <div className="px-6 pt-7 pb-5 bg-[#081525] border-b border-amber-500/20 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#060F1D] border-2 border-amber-400/50 p-1.5 shadow-lg flex items-center justify-center">
            <img
              src="/assets/images/cj_official_logo.png"
              alt="C. J.'s Family Chore Tracker"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400 font-bold">
              AyilaAcademy Inc.
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white font-serif mt-0.5">
              C. J.&apos;s Family Chore Tracker
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Link family devices by code · Optional Google Cloud sync
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {isLoading ? (
            <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 text-amber-400 animate-spin" />
              <p className="text-sm font-semibold text-white">Opening your private family garage...</p>
              <p className="text-xs text-slate-400">
                {signedInEmail
                  ? `Connecting ${signedInEmail} to your private household`
                  : 'Verifying your account & household permissions'}
              </p>

              {slowLoading && (
                <div className="w-full pt-3 space-y-2">
                  <p className="text-[11px] text-amber-300/90">
                    Taking longer than usual — tap below to refresh or switch account:
                  </p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reload Garage</span>
                  </button>
                  {onSignOut && signedInEmail && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="w-full py-2 px-4 rounded-xl bg-[#081525] hover:bg-[#102642] border border-amber-500/25 text-slate-300 hover:text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out &amp; Switch Account</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <p className="font-semibold text-rose-100">Could not finish opening your garage</p>
                    <p className="break-words">{errorMessage}</p>
                  </div>
                </div>
              )}

              {/* TOP SECTION: Instant Guest Selection (No Google Sign-In Required!) */}
              {signedInEmail ? (
                <div className="space-y-2.5">
                  <div className="px-3 py-2 rounded-lg bg-[#081525] border border-amber-500/25 text-xs text-slate-300 text-center">
                    Signed in as <span className="font-bold text-amber-300">{signedInEmail}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="w-full py-3 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-sm rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 text-slate-950" />
                    <span>Retry Opening Garage</span>
                  </button>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="w-full py-2.5 px-4 bg-[#081525] hover:bg-[#102642] border border-amber-500/25 text-slate-300 hover:text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Switch Google Account</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-0.5">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                        Start Right Away
                      </p>
                      <span className="text-[11px] text-emerald-300 font-semibold">No Sign-In Needed</span>
                    </div>

                    {/* Clickable Option 1: Adults / Parents (Instant Local Guest) */}
                    <button
                      type="button"
                      onClick={() => onStartGuestMode('adult')}
                      disabled={isSigningIn}
                      className="w-full text-left p-3.5 rounded-xl bg-gradient-to-r from-amber-400/15 via-[#0E2440] to-[#081525] hover:from-amber-400/25 hover:to-[#0E2440] border-2 border-amber-400/60 hover:border-amber-300 shadow-lg flex items-center gap-3.5 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer group"
                    >
                      <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                        <Home className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white leading-tight">
                            Create Your Own Private Family
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                            For Adults
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                          Parents &amp; guardians — create your family right now and link kids&apos; devices with a Family Code or optional Google sync.
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-amber-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>

                    {/* Clickable Option 2: Children / Kids (Instant Local Guest) */}
                    <button
                      type="button"
                      onClick={() => onStartGuestMode('child')}
                      disabled={isSigningIn}
                      className="w-full text-left p-3.5 rounded-xl bg-gradient-to-r from-cyan-400/15 via-[#0E2440] to-[#081525] hover:from-cyan-400/25 hover:to-[#0E2440] border-2 border-cyan-400/55 hover:border-cyan-300 shadow-lg flex items-center gap-3.5 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer group"
                    >
                      <div className="w-11 h-11 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                        <Car className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white leading-tight">
                            Create Your Own Private Child Profile
                          </span>
                          <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950">
                            For Children
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                          Kids &amp; teens — start your own Child Driver profile &amp; 3D classic car right away without signing in.
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-cyan-300 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>

                    {/* Clickable Option 3: Join Existing Family via Family Link Code (No Google Needed) */}
                    {onJoinFamilyByCode && (
                      <div className="rounded-xl bg-[#081525] border border-emerald-500/40 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setShowJoinPanel((prev) => !prev);
                            setJoinError(null);
                          }}
                          className="w-full text-left p-3.5 flex items-center gap-3 hover:bg-[#0D213A] transition-colors cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 flex items-center justify-center shrink-0">
                            <KeyRound className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-white leading-tight">
                                Join a Family with a Code
                              </span>
                              <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-300 border border-emerald-400/40">
                                No Google Needed
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Have an 8-character Family Code from your parent? Enter it here to link devices.
                            </p>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-emerald-300 shrink-0 transition-transform ${
                              showJoinPanel ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {showJoinPanel && (
                          <div className="px-3.5 pb-4 pt-2 border-t border-emerald-500/20 space-y-3 bg-[#061120]">
                            <form onSubmit={handleLookupCode} className="flex gap-2">
                              <input
                                type="text"
                                value={codeInput}
                                onChange={(e) => {
                                  setCodeInput(normalizeFamilyLinkCode(e.target.value));
                                  setJoinError(null);
                                }}
                                placeholder="XXXX-XXXX"
                                maxLength={9}
                                autoCapitalize="characters"
                                spellCheck={false}
                                className="flex-1 px-3 py-2.5 bg-[#0B1E36] border border-emerald-500/40 rounded-lg text-sm font-mono font-bold tracking-widest text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 uppercase"
                              />
                              <button
                                type="submit"
                                disabled={isLookingUp || codeInput.length < 9}
                                className="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0"
                              >
                                {isLookingUp ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <span>Find</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </button>
                            </form>

                            {joinError && (
                              <p className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-lg px-3 py-2">
                                {joinError}
                              </p>
                            )}

                            {lookupResult && (
                              <div className="p-3 rounded-lg bg-[#0B1E36] border border-emerald-400/40 space-y-3">
                                <div>
                                  <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                                    Family Found · {lookupResult.code}
                                  </p>
                                  <p className="text-sm font-bold text-white font-serif mt-0.5">
                                    {lookupResult.householdName}
                                  </p>
                                </div>

                                {lookupResult.childProfiles.length > 0 && (
                                  <div className="space-y-1.5">
                                    <p className="text-[11px] font-semibold text-slate-300">
                                      Tap your Child Driver name to join:
                                    </p>
                                    <div className="grid grid-cols-1 gap-1.5">
                                      {lookupResult.childProfiles.map((child) => (
                                        <button
                                          key={child.id}
                                          type="button"
                                          disabled={isJoining}
                                          onClick={() => handleJoinAsChild(child.id)}
                                          className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#081525] hover:bg-emerald-500/15 border border-cyan-400/40 text-left transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                          <span className="flex items-center gap-2 text-xs font-bold text-white">
                                            <span className="text-base">{child.avatar}</span>
                                            <span>{child.name}</span>
                                          </span>
                                          <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1">
                                            Join <ChevronRight className="w-3.5 h-3.5" />
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                <div className="pt-2 border-t border-slate-700/60 space-y-2">
                                  {showParentPinEntry ? (
                                    <form onSubmit={handleJoinAsParent} className="space-y-2">
                                      <label className="block text-[11px] font-semibold text-amber-200">
                                        Enter Parent PIN for {lookupResult.parentName}:
                                      </label>
                                      <div className="flex gap-2">
                                        <input
                                          type="password"
                                          inputMode="numeric"
                                          value={parentPinInput}
                                          onChange={(e) => setParentPinInput(e.target.value)}
                                          placeholder="4-digit PIN"
                                          maxLength={8}
                                          className="flex-1 px-3 py-2 bg-[#081525] border border-amber-400/50 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-amber-300"
                                        />
                                        <button
                                          type="submit"
                                          disabled={isJoining || !parentPinInput.trim()}
                                          className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs disabled:opacity-40 cursor-pointer"
                                        >
                                          {isJoining ? 'Joining...' : 'Join Parent'}
                                        </button>
                                      </div>
                                    </form>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isJoining}
                                      onClick={() => handleJoinAsParent()}
                                      className="w-full py-2 px-3 rounded-lg bg-[#081525] hover:bg-[#102642] border border-amber-400/35 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                                      <span>Join as Co-Parent ({lookupResult.parentName})</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Optional Google Cloud Sync / Save History / Returning Users */}
                  <div className="p-3.5 rounded-xl bg-[#081525] border border-amber-500/25 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-white">
                          Or Sign In with Google (Optional Cloud History)
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Back up permanent history to Google or open an existing Google household
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onGoogleSignIn('adult')}
                        disabled={isSigningIn}
                        className="py-2.5 px-3 rounded-lg bg-[#0E223C] hover:bg-[#143054] border border-amber-400/40 text-amber-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        {isSigningIn && activeIntent === 'adult' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <LogIn className="w-3.5 h-3.5 text-amber-400" />
                        )}
                        <span>Parent Google Sign-In</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onGoogleSignIn('child')}
                        disabled={isSigningIn}
                        className="py-2.5 px-3 rounded-lg bg-[#0E223C] hover:bg-[#143054] border border-cyan-400/40 text-cyan-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        {isSigningIn && activeIntent === 'child' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <LogIn className="w-3.5 h-3.5 text-cyan-400" />
                        )}
                        <span>Child Google Sign-In</span>
                      </button>
                    </div>

                    {isSigningIn && (
                      <div className="space-y-1.5 pt-0.5">
                        <p className="text-center text-[11px] text-amber-200 font-medium">
                          Waiting for Google Sign-In popup...
                        </p>
                        {onCancelSignIn && (
                          <button
                            type="button"
                            onClick={onCancelSignIn}
                            className="w-full py-1.5 px-3 rounded-lg bg-[#0C1E36] hover:bg-[#102642] border border-amber-500/25 text-[11px] text-slate-300 hover:text-white font-semibold cursor-pointer"
                          >
                            Popup didn&apos;t open? Tap to reset &amp; try again
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* BOTTOM SECTION: Good to Know Feature List */}
              <div className="pt-3 border-t border-amber-500/20 space-y-2.5 text-xs text-slate-300">
                <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-bold px-0.5">
                  Good to Know
                </p>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#081525] border border-amber-500/20">
                  <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Create Your Own Private Family</p>
                    <p className="text-slate-400 mt-0.5 leading-relaxed">
                      Every family gets its own isolated workspace. You&apos;ll never see anyone else&apos;s profiles or chores.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#081525] border border-amber-500/20">
                  <Users className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Parent PIN &amp; Child Privacy</p>
                    <p className="text-slate-400 mt-0.5 leading-relaxed">
                      Parents manage chores, allowances, and approvals with a PIN. Children join by Family Code or Google to see only their own profile &amp; garage.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-xl bg-[#081525] border border-amber-500/20">
                  <Camera className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-white">Shared Family Photo Proofs &amp; 3D Workshop</p>
                    <p className="text-slate-400 mt-0.5 leading-relaxed">
                      Everyone inside the same family cheers on each other&apos;s work in Photo Proofs and builds custom 3D classic cars.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Private Code &amp; Google Options
                </span>
                <span className="flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  3D Classic Car Workshop
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
