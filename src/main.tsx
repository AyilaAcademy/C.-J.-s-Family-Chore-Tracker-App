import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[AppErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#060F1D] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0B1C33] border border-amber-500/40 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <h1 className="text-xl font-bold text-amber-300 font-serif">
              Garage Display Needs a Quick Reset
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Something interrupted the screen after your last selection. Tap below to reload cleanly — your family data is safely saved.
            </p>
            <p className="text-[11px] font-mono text-rose-300/90 bg-rose-950/50 border border-rose-500/30 rounded-lg p-2 break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer"
            >
              Reload Family Garage
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Clean up any stale legacy Service Worker caches so updated JS modules never freeze
if (typeof window !== 'undefined') {
  if ('caches' in window) {
    caches
      .keys()
      .then((names) => {
        names.forEach((name) => {
          if (name.startsWith('cj-chore-tracker-') && name !== 'cj-chore-tracker-v12') {
            caches.delete(name).catch(() => {});
          }
        });
      })
      .catch(() => {});
  }

  if ('serviceWorker' in navigator) {
    const isDevHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.startsWith('ais-dev-');

    window.addEventListener('load', () => {
      if (isDevHost) {
        // Unregister any old SW on dev preview hosts so Vite dev modules are never served stale
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => reg.unregister().catch(() => {}));
          })
          .catch(() => {});
      } else {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/' })
          .then((reg) => {
            reg.update().catch(() => {});
          })
          .catch((err) => {
            console.warn('[PWA] Service Worker registration failed:', err);
          });
      }
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
