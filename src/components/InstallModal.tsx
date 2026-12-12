import React, { useState, useEffect } from 'react';
import { Download, X, Check, Smartphone, Sparkles, Share, ArrowUpRight } from 'lucide-react';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt?: any;
}

export const InstallModal: React.FC<InstallModalProps> = ({ isOpen, onClose, deferredPrompt }) => {
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const ua = window.navigator.userAgent.toLowerCase();
      setIsIOS(/iphone|ipad|ipod/.test(ua));
    }
  }, []);

  useEffect(() => {
    // If deferredPrompt is available when modal opens, immediately invoke native prompt
    if (isOpen && deferredPrompt) {
      try {
        deferredPrompt.prompt();
        deferredPrompt.userChoice
          .then((choice: any) => {
            if (choice && choice.outcome === 'accepted') {
              sound.playApprovalFanfare();
              setInstalled(true);
              try {
                confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
              } catch {}
              setTimeout(() => onClose(), 1500);
            }
          })
          .catch(() => {});
      } catch {}
    }
  }, [isOpen, deferredPrompt, onClose]);

  if (!isOpen) return null;

  const handleDirectInstall = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          sound.playApprovalFanfare();
          setInstalled(true);
          try {
            confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
          } catch {}
          setTimeout(() => onClose(), 1500);
        }
      } catch {}
    } else {
      // Trigger native share if supported (allows quick Add to Home Screen on mobile)
      if (typeof navigator !== 'undefined' && (navigator as any).share) {
        try {
          await (navigator as any).share({
            title: "C. J.'s Family Chore Tracker",
            text: "C. J.'s Family Chore Tracker by AyilaAcademy Inc.",
            url: window.location.href,
          });
        } catch {}
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-sm bg-[#0C1E36] rounded-2xl shadow-2xl border-2 border-amber-500/50 overflow-hidden flex flex-col p-6 text-center text-white">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Official Gold Crest App Icon */}
        <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-amber-400 shadow-2xl mx-auto mb-3 bg-[#081325] ring-4 ring-amber-400/20 p-1">
          <img
            src="/assets/images/cj_official_logo.png"
            alt="C. J.'s Family Chore Tracker Official Icon"
            className="w-full h-full object-contain"
          />
        </div>

        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 bg-amber-950/70 border border-amber-400/30 px-2.5 py-0.5 rounded-full inline-block mx-auto mb-1">
          AyilaAcademy Inc. · Offline Ready
        </span>

        <h3 className="text-base font-bold text-white font-serif">Save Icon to Home Screen</h3>
        <p className="text-xs text-slate-300 mt-1">
          Save the official <strong className="text-amber-200">C. J.'s Family Chore Tracker</strong> gold icon straight to your home screen!
        </p>

        {/* Note on updating existing home screen icon */}
        <div className="my-2.5 p-2.5 bg-amber-500/10 rounded-xl border border-amber-400/40 text-amber-200 text-[11px] text-left leading-relaxed">
          <strong className="text-white block font-sans">💡 Updating from an old icon?</strong>
          Phones keep the icon saved from when it was first added. If your home screen still shows an older icon, <strong>remove/delete the old icon from your home screen first</strong>, then tap the install button below!
        </div>

        {/* Quick Instructions according to OS */}
        {isIOS ? (
          <div className="my-2 p-3 bg-[#071322] rounded-xl border border-amber-500/30 text-left text-xs space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <Share className="w-4 h-4 text-amber-400" />
              <span>Apple iPhone / iPad:</span>
            </div>
            <p className="text-slate-200 leading-relaxed text-[11px]">
              Tap Safari's <strong>Share</strong> button (box with arrow ↑) at the bottom, then tap <strong>"Add to Home Screen"</strong> (+). The official gold crest icon will be saved!
            </p>
          </div>
        ) : !deferredPrompt ? (
          <div className="my-2 p-3 bg-[#071322] rounded-xl border border-amber-500/30 text-left text-xs space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <Smartphone className="w-4 h-4 text-amber-400" />
              <span>Android / Chrome:</span>
            </div>
            <p className="text-slate-200 leading-relaxed text-[11px]">
              Tap Chrome's <strong>three dots (⋮)</strong> at top right, then tap <strong>"Add to Home screen"</strong> or <strong>"Install app"</strong>.
            </p>
          </div>
        ) : null}

        {/* Action Button */}
        <div className="my-2">
          <button
            type="button"
            onClick={handleDirectInstall}
            className="w-full py-3 px-4 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            {installed ? (
              <>
                <Check className="w-4 h-4 text-slate-950" />
                <span>Icon Saved to Home Screen!</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-slate-950" />
                <span>{deferredPrompt ? 'Install App Directly' : 'Save App Icon Now'}</span>
              </>
            )}
          </button>
        </div>

        <div className="text-[10px] text-slate-400 font-mono flex items-center justify-between border-t border-amber-500/15 pt-2 mt-2">
          <span>Package: net.ayilaacademy.choretracker</span>
          <span className="text-emerald-400">Offline PWA</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-slate-400 hover:text-white pt-2 cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};
