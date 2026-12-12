import React, { useState, useEffect } from 'react';
import { Share2, Copy, Check, X, QrCode, Smartphone, Globe, Sparkles } from 'lucide-react';
import QRCode from 'qrcode';
import { sound } from '../utils/sound';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Primary shareable URL - default to the production shared app URL or current window origin
  const getShareUrl = () => {
    if (typeof window !== 'undefined') {
      // If running inside AI Studio preview or cloud run
      const hostname = window.location.hostname;
      if (hostname.includes('ais-dev-')) {
        return window.location.href.replace('ais-dev-', 'ais-pre-');
      }
      return window.location.href;
    }
    return 'https://ais-pre-iuvjv7htm4atyrfgb43n6z-667612216.us-west1.run.app';
  };

  const appUrl = getShareUrl();

  useEffect(() => {
    if (isOpen && appUrl) {
      QRCode.toDataURL(appUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: '#081325',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error('Failed to generate QR code', err));
    }
  }, [isOpen, appUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(appUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      const input = document.createElement('input');
      input.value = appUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: "C. J.'s Family Chore Tracker",
          text: "Check out C. J.'s Family Chore Tracker with photo proof verification and Dragon Points!",
          url: appUrl,
        });
        sound.playApprovalFanfare();
        onClose();
      } catch {
        // User cancelled share dialog
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-sm bg-[#0C1E36] rounded-2xl shadow-2xl border-2 border-amber-500/40 overflow-hidden flex flex-col p-6 text-center text-white">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Badge */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-9 h-9 rounded-lg bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
            Share & QR Code
          </span>
        </div>

        <h3 className="text-base font-bold text-white font-serif">Share C. J.'s Family Chore Tracker</h3>
        <p className="text-xs text-slate-300 mt-0.5">
          Scan the QR code with any phone camera or copy the link below.
        </p>

        {/* QR Code Container */}
        <div className="my-4 p-3 bg-white rounded-xl shadow-lg border-2 border-amber-400/70 mx-auto inline-block">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Scan to open C. J.'s Family Chore Tracker"
              className="w-48 h-48 sm:w-52 sm:h-52 object-contain mx-auto"
            />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center bg-slate-100 text-slate-400 text-xs font-mono">
              Generating QR Code...
            </div>
          )}
          <span className="block text-[11px] font-mono text-slate-800 font-bold pt-1 text-center">
            📸 Scan with Phone Camera
          </span>
        </div>

        {/* Link Copy Box */}
        <div className="mb-4 p-2.5 bg-[#071322] rounded-lg border border-amber-500/30 flex items-center justify-between gap-2 text-left">
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <Globe className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-[11px] font-mono text-slate-200 truncate">{appUrl}</span>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-all shrink-0 flex items-center gap-1 cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-slate-950 font-black'
                : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        {/* Device Share Button */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleNativeShare}
            className="w-full py-2.5 px-4 bg-[#0A1A2F] hover:bg-[#0E2442] border border-amber-500/40 text-amber-200 font-bold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-amber-400" />
            <span>Send via Phone Share Menu</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-white pt-1 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
