import React, { useState, useEffect } from 'react';
import { AppNotification } from '../types';
import { Bell, X, BellRing, ExternalLink, ShieldCheck, Pencil, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { getNotificationPermission, requestBrowserNotificationPermission, triggerSystemNotification } from '../utils/notifications';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAllAsRead: () => void;
  onSelectNotificationChore: (choreId: string) => void;
  onClearAll: () => void;
  isParent?: boolean;
  momEmail?: string;
  momPhone?: string;
  onUpdateMomContact?: (email: string, phone: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead,
  onSelectNotificationChore,
  onClearAll,
  isParent = true,
  momEmail = '',
  momPhone = '',
  onUpdateMomContact,
}) => {
  const [browserPermission, setBrowserPermission] = useState(getNotificationPermission());
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [isRoutingExpanded, setIsRoutingExpanded] = useState(false);
  const [draftEmail, setDraftEmail] = useState(momEmail);
  const [draftPhone, setDraftPhone] = useState(momPhone);

  useEffect(() => {
    setDraftEmail(momEmail);
    setDraftPhone(momPhone);
  }, [momEmail, momPhone]);

  useEffect(() => {
    if (isOpen) {
      setBrowserPermission(getNotificationPermission());
      setTestFeedback(null);
    }
  }, [isOpen]);

  const handleEnableBrowserNotifications = async () => {
    const granted = await requestBrowserNotificationPermission();
    const updated = getNotificationPermission();
    setBrowserPermission(updated);
    if (granted) {
      triggerSystemNotification(
        'Phone Alerts Activated!',
        'You will now get pop-up alerts as soon as family chore photos are submitted!'
      );
      setTestFeedback('Phone alerts turned on for this device.');
    } else if (updated === 'denied') {
      setTestFeedback('Notifications are blocked in your browser site settings. In-app bell alerts still work.');
    }
  };

  const handleSendTestAlert = async () => {
    let currentPerm = getNotificationPermission();
    if (currentPerm === 'default') {
      await requestBrowserNotificationPermission();
      currentPerm = getNotificationPermission();
      setBrowserPermission(currentPerm);
    }

    await triggerSystemNotification(
      'Test Alert: Chore Proof Uploaded!',
      'A new chore photo proof is ready for review.',
      { tag: 'test-alert' }
    );

    if (currentPerm === 'granted') {
      setTestFeedback('Test alert sent — chime played & device notification triggered!');
    } else if (currentPerm === 'denied') {
      setTestFeedback('In-app chime played. Pop-ups are blocked in browser site settings.');
    } else {
      setTestFeedback('In-app chime played. Tap "Turn On Phone Alerts" for device pop-ups.');
    }
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateMomContact) {
      onUpdateMomContact(draftEmail.trim() || momEmail, draftPhone.trim() || momPhone);
    }
    setIsEditingContact(false);
    setTestFeedback('Saved parent contact details.');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md bg-[#0C1E36] text-slate-100 h-[100dvh] max-h-[100dvh] shadow-2xl border-l border-amber-500/35 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-amber-500/20 bg-[#081525]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white font-serif leading-tight">Notifications Hub</h2>
              <p className="text-xs text-slate-400">
                {isParent ? 'Live alerts for Parent Manager' : 'Your personal chore alerts & cheers'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="w-9 h-9 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Collapsible Alert Routing Strip (Parent Only) */}
        {isParent && (
        <div className="shrink-0 px-4 py-2.5 bg-[#091629] border-b border-amber-500/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsRoutingExpanded((prev) => !prev)}
              className="flex items-center gap-1.5 text-left text-xs font-bold text-amber-200 hover:text-amber-300 transition-colors min-w-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Alert Routing</span>
              {momPhone && <span className="text-[11px] font-mono font-normal text-slate-300">· {momPhone}</span>}
              {isRoutingExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              )}
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleSendTestAlert}
                className="text-[11px] font-semibold text-amber-300 hover:text-white bg-[#0E223D] hover:bg-[#132D52] px-2.5 py-1 rounded-lg border border-amber-500/35 shadow-xs cursor-pointer transition-colors"
              >
                Test Alert 🔔
              </button>
            </div>
          </div>

          {isRoutingExpanded && (
            <div className="space-y-2.5 pt-2 border-t border-amber-500/20">
              {isEditingContact ? (
                <form onSubmit={handleSaveContact} className="space-y-2 bg-[#081525] p-2.5 rounded-lg border border-amber-500/30">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-amber-300 uppercase">Primary Email</label>
                    <input
                      type="email"
                      value={draftEmail}
                      onChange={(e) => setDraftEmail(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/30 rounded text-white focus:outline-none focus:border-amber-400"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-amber-300 uppercase">Parent Phone</label>
                    <input
                      type="tel"
                      value={draftPhone}
                      onChange={(e) => setDraftPhone(e.target.value)}
                      placeholder="(347) 878-1026"
                      className="w-full px-2.5 py-1.5 text-xs bg-[#0C1E36] border border-amber-500/30 rounded text-white focus:outline-none focus:border-amber-400"
                      required
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingContact(false);
                        setDraftEmail(momEmail);
                        setDraftPhone(momPhone);
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-1 text-[11px] font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-[11px] space-y-1.5 text-slate-300">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-slate-400">Primary Email:</span>
                    <span className="font-mono font-medium text-white break-all">{momEmail}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-slate-400">Parent Phone:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-medium text-white">{momPhone}</span>
                      {onUpdateMomContact && (
                        <button
                          type="button"
                          onClick={() => setIsEditingContact(true)}
                          className="text-[10px] font-semibold text-amber-300 hover:text-white bg-[#0E223D] px-1.5 py-0.5 rounded border border-amber-500/30 flex items-center gap-1 cursor-pointer"
                          title="Edit parent email & phone"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                          <span>Edit</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-slate-400">Phone / Device Pop-Up Alerts:</span>
                    <span className="font-semibold text-right">
                      {browserPermission === 'granted' ? (
                        <span className="text-emerald-400">On for This Device</span>
                      ) : browserPermission === 'denied' ? (
                        <span className="text-amber-400">Blocked in Browser Settings</span>
                      ) : browserPermission === 'unsupported' ? (
                        <span className="text-slate-400">In-App Bell Only</span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleEnableBrowserNotifications}
                          className="text-amber-300 hover:text-amber-200 underline font-bold cursor-pointer"
                        >
                          Turn On Phone Alerts
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              )}

              <p className="text-[10px] text-slate-400 leading-relaxed">
                Device alerts chime &amp; pop up on this phone when your family uploads chore photos. Email &amp; phone are stored privately on your parent account.
              </p>
            </div>
          )}

          {testFeedback && (
            <div className="text-[11px] font-medium text-amber-200 bg-[#081525] border border-amber-400/35 rounded-lg px-2.5 py-1.5 break-words">
              {testFeedback}
            </div>
          )}
        </div>
        )}

        {/* Action strip */}
        <div className="shrink-0 px-4 sm:px-6 py-2 bg-[#081525] border-b border-amber-500/15 flex items-center justify-between text-xs text-slate-400">
          <span>{notifications.length} alerts</span>
          <div className="flex items-center gap-3">
            {notifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="text-amber-300 hover:text-amber-200 font-medium cursor-pointer"
              >
                Mark all read
              </button>
            )}
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-slate-400 hover:text-rose-400 font-medium cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Notifications Feed */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-400 space-y-2">
              <BellRing className="w-10 h-10 mx-auto text-amber-400/50" />
              <p className="text-sm font-semibold text-white">All caught up!</p>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                {isParent
                  ? 'When your kids submit photo proof of their chores, alerts will appear here instantly.'
                  : 'Approvals, touch-up notes, and family cheers for your chores will appear here.'}
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const isUnread = !notif.read;
              const formattedTime = new Date(notif.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={notif.id}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isUnread
                      ? 'bg-[#102644] border-amber-400/55 shadow-md'
                      : 'bg-[#081525] border-amber-500/20'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="text-lg shrink-0 mt-0.5">📸</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-amber-300 break-words">
                          {notif.senderProfileName}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono shrink-0">
                          {formattedTime}
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-slate-100 mt-1 break-words whitespace-pre-wrap">
                        {notif.message}
                      </p>
                    </div>
                  </div>

                  {/* Thumbnail and direct action */}
                  {notif.photoUrl && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-amber-500/20">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <img
                          src={notif.photoUrl}
                          alt="Chore proof thumbnail"
                          className="w-11 h-11 rounded-lg object-cover border border-amber-400/40 shrink-0"
                        />
                        <span className="text-xs font-semibold text-amber-100 break-words whitespace-normal leading-snug">
                          {notif.choreTitle}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onSelectNotificationChore(notif.choreId);
                          onClose();
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-lg transition-colors shadow-xs shrink-0 cursor-pointer"
                      >
                        <span>Review Photo</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
