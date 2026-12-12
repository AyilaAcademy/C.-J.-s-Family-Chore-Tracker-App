import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { WifiOff, Database } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-amber-500/95 text-slate-950 px-3.5 py-2 text-xs font-bold shadow-2xl border border-amber-300 animate-in fade-in slide-in-from-bottom-2 duration-200">
      <span className="w-2.5 h-2.5 rounded-full bg-slate-950 animate-ping" />
      <WifiOff className="w-4 h-4 text-slate-950 shrink-0" />
      <span>Offline Mode Active — Chores & Car parts saved locally to device</span>
      <Database className="w-3.5 h-3.5 text-slate-950/70" />
    </div>
  );
};
