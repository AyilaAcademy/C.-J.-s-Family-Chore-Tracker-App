import React, { useEffect } from 'react';
import { AppNotification } from '../types';
import { Bell, X, ExternalLink } from 'lucide-react';

interface NotificationToastProps {
  notification: AppNotification | null;
  onDismiss: () => void;
  onReview: (choreId: string) => void;
}

export const NotificationToast: React.FC<NotificationToastProps> = ({
  notification,
  onDismiss,
  onReview,
}) => {
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 6000);
    return () => clearTimeout(timer);
  }, [notification, onDismiss]);

  if (!notification) return null;

  return (
    <div className="fixed top-3 left-3 right-3 sm:left-auto sm:right-4 sm:top-4 z-[60] sm:max-w-sm sm:w-full bg-[#0C1E36] text-white rounded-xl shadow-2xl p-4 border-2 border-amber-500/45 animate-in slide-in-from-top-4 duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {notification.photoUrl ? (
            <img
              src={notification.photoUrl}
              alt="Proof"
              className="w-11 h-11 rounded-lg object-cover shrink-0 border border-amber-400/50"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0 text-amber-300">
              <Bell className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                New Mother Alert
              </span>
              <span className="text-[10px] text-slate-400">· Just now</span>
            </div>
            <p className="text-xs font-semibold text-white mt-0.5 break-words whitespace-normal leading-relaxed">
              {notification.message}
            </p>
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {notification.choreId && (
        <div className="mt-3 pt-2.5 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-amber-100 break-words whitespace-normal flex-1 min-w-0">
            {notification.choreTitle}
          </span>
          <button
            type="button"
            onClick={() => {
              onReview(notification.choreId);
              onDismiss();
            }}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-lg transition-colors shadow-xs shrink-0 cursor-pointer"
          >
            <span>Inspect Photo</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
