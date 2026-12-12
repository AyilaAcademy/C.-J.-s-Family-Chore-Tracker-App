import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';

interface ParentPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  expectedPin?: string;
  title?: string;
  subtitle?: string;
}

export const ParentPinModal: React.FC<ParentPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  expectedPin = '1234',
  title = 'Parent Access',
  subtitle = "Enter Mom's 4-digit PIN to access parent controls",
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleDigit = (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setError(false);

      if (nextPin.length === 4) {
        if (nextPin === expectedPin) {
          setTimeout(() => {
            onSuccess();
            setPin('');
          }, 150);
        } else {
          setError(true);
          setTimeout(() => setPin(''), 500);
        }
      }
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
    setError(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-xs bg-[#0C1E36] text-slate-100 rounded-2xl shadow-2xl border-2 border-amber-500/40 overflow-hidden flex flex-col p-6 text-center">
        <button
          type="button"
          onClick={() => {
            setPin('');
            setError(false);
            onClose();
          }}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 mx-auto flex items-center justify-center mb-3">
          <Lock className="w-6 h-6" />
        </div>

        <h3 className="text-base font-bold text-white font-serif">{title}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>

        {/* PIN Dots */}
        <div className="flex justify-center items-center gap-3 my-5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full transition-all ${
                idx < pin.length
                  ? error
                    ? 'bg-rose-500 scale-110'
                    : 'bg-amber-400 scale-110'
                  : 'bg-[#081525] border border-amber-500/35'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs text-rose-400 font-semibold mb-3">
            Incorrect PIN. Please try again.
          </p>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((val, idx) => {
            if (val === '') return <div key={idx} />;
            if (val === '⌫') {
              return (
                <button
                  type="button"
                  key={idx}
                  onClick={handleBackspace}
                  className="w-14 h-12 rounded-xl bg-[#081525] hover:bg-[#102644] border border-amber-500/25 text-amber-300 text-sm font-semibold flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
                >
                  ⌫
                </button>
              );
            }
            return (
              <button
                type="button"
                key={idx}
                onClick={() => handleDigit(val)}
                className="w-14 h-12 rounded-xl bg-[#081525] hover:bg-[#102644] border border-amber-500/25 text-white text-base font-bold flex items-center justify-center transition-colors active:scale-95 cursor-pointer"
              >
                {val}
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-[11px] text-slate-400">
          Mom can update her 4-digit PIN anytime in My House Profiles.
        </p>
      </div>
    </div>
  );
};
