import React from 'react';
import { ClassicCarItem } from '../constants/initialData';
import { X, Sparkles, Zap, Award, Wrench, ShieldCheck, Flame, ChevronRight, Check } from 'lucide-react';
import { sound } from '../utils/sound';

interface ClassicCarDetailModalProps {
  car: ClassicCarItem | null;
  isOpen: boolean;
  onClose: () => void;
  driverPoints?: number;
  onSelectForWorkshop?: (carId: string) => void;
}

export const ClassicCarDetailModal: React.FC<ClassicCarDetailModalProps> = ({
  car,
  isOpen,
  onClose,
  driverPoints = 350,
  onSelectForWorkshop,
}) => {
  if (!isOpen || !car) return null;

  const totalPoints = car.requiredDragonPoints || 225;
  const canAfford = driverPoints >= totalPoints;

  // Default parts breakdown if not specifically populated
  const parts = car.partsList || [
    { name: 'Race-Tuned Powerplant & Block', slot: 'engine', cost: 35, icon: '⚙️' },
    { name: 'Forged Knock-Off Spoke Rims', slot: 'wheels', cost: 30, icon: '🛞' },
    { name: 'Polished Radiator Front Grille', slot: 'grille', cost: 25, icon: '✨' },
    { name: 'Twin Free-Flow Chrome Exhaust', slot: 'exhaust', cost: 25, icon: '💨' },
    { name: 'Hand-Stitched Connolly Leather Seats', slot: 'interior', cost: 25, icon: '🛋️' },
    { name: 'Classic Woodrim Steering Wheel', slot: 'steering', cost: 25, icon: '🎯' },
    { name: 'Aerodynamic Fins & Body Trim', slot: 'aero', cost: 25, icon: '🚘' },
    { name: '7-Layer Diamond Mirror Lacquer Coat', slot: 'paint', cost: 35, icon: '🎨' },
  ];

  const handleOpenInWorkshop = () => {
    sound.playApprovalFanfare();
    if (onSelectForWorkshop) {
      onSelectForWorkshop(car.id);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#0A1728] rounded-2xl shadow-2xl border-2 border-amber-500/50 text-white overflow-hidden flex flex-col max-h-[92vh]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-950/80 text-slate-300 hover:text-white border border-amber-500/30 hover:border-amber-400 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hero Photo Header */}
        <div className="relative h-60 sm:h-72 w-full overflow-hidden bg-black/80 shrink-0">
          <img
            src={car.image}
            alt={car.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover filter contrast-115 brightness-95"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1728] via-[#0A1728]/40 to-transparent" />
          <div className="absolute bottom-4 left-6 right-6">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300 bg-black/60 px-2.5 py-1 rounded border border-amber-400/40 inline-block mb-1">
              {car.year} · {car.origin}
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white font-serif tracking-tight leading-tight">
              {car.name}
            </h2>
            <p className="text-xs text-slate-300 italic mt-0.5 max-w-xl truncate">
              "{car.tagline}"
            </p>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Key Mechanical Specs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-[#071322] rounded-xl border border-amber-500/30">
            <div>
              <span className="text-[9px] uppercase font-mono text-slate-400 block">Power output</span>
              <span className="text-sm font-black font-mono text-amber-300">{car.horsepower.split('@')[0]}</span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-mono text-slate-400 block">Top speed</span>
              <span className="text-sm font-black font-mono text-cyan-300">{car.topSpeed.split(' ')[0]} MPH</span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-mono text-slate-400 block">Historic Value</span>
              <span className="text-sm font-black font-mono text-emerald-400 truncate block">{car.historicValue.split(' ')[0]}</span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-mono text-slate-400 block">Total Dragon Points</span>
              <span className="text-sm font-black font-mono text-amber-400">{totalPoints} pts</span>
            </div>
          </div>

          {/* Engine & Heritage Overview */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
              Engine & Heritage Architecture
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed bg-[#071322]/60 p-3 rounded-lg border border-amber-500/15">
              <strong className="text-white block mb-0.5">Powerplant: {car.engine}</strong>
              {car.historySnippet}
            </p>
          </div>

          {/* PARTS NEEDED & DRAGON POINTS BREAKDOWN */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold text-white font-serif">
                  Restoration Parts Needed to Build This Car
                </h4>
              </div>
              <span className="text-xs font-mono font-bold text-amber-300">
                {parts.length} Parts · {totalPoints} Total Points
              </span>
            </div>

            {/* 8 Parts Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {parts.map((part, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-[#071322] border border-amber-500/25 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl p-1 rounded bg-[#0A1728] border border-amber-500/20 shrink-0">
                      {part.icon}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[9px] uppercase font-mono text-amber-400/80 block leading-tight">
                        {part.slot}
                      </span>
                      <span className="text-xs font-bold text-white block truncate leading-tight">
                        {part.name}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-amber-300 bg-amber-400/10 border border-amber-400/30 px-2 py-0.5 rounded shrink-0">
                    {part.cost} pts
                  </span>
                </div>
              ))}
            </div>

            {/* Dragon Points Comparison Banner */}
            <div className="p-3 bg-[#081525] rounded-xl border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Your Driver Bank: <strong className="text-amber-300 font-mono font-bold">{driverPoints} Dragon pts</strong>
                </span>
              </div>
              <span className={`font-mono font-bold text-[11px] ${canAfford ? 'text-emerald-400' : 'text-amber-300'}`}>
                {canAfford ? '✓ Full Build Fund Ready!' : `Need ${totalPoints - driverPoints} more pts`}
              </span>
            </div>
          </div>

          {/* Pristine Polish Highlight */}
          <div className="p-3.5 bg-gradient-to-r from-[#0C1E36] to-[#081525] rounded-xl border border-amber-500/30 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block font-bold">
              Showroom Concours Polish Highlight
            </span>
            <p className="text-xs text-slate-200">
              {car.polishHighlight}
            </p>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-[#071322] border-t border-amber-500/25 flex items-center justify-between gap-3 flex-wrap shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Close Dossier
          </button>

          <button
            type="button"
            onClick={handleOpenInWorkshop}
            className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <Wrench className="w-4 h-4 text-slate-950" />
            <span>Customize & Build in Workshop</span>
            <ChevronRight className="w-4 h-4 text-slate-950" />
          </button>
        </div>
      </div>
    </div>
  );
};
