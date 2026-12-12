import React, { useState } from 'react';
import { ClassicCarItem, CLASSIC_CARS_COLLECTION } from '../constants/initialData';
import {
  Sparkles,
  Award,
  Zap,
  Gauge,
  Calendar,
  CheckCircle2,
  Volume2,
  Maximize2,
  X,
  Shield,
  Heart,
  ChevronRight,
} from 'lucide-react';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';
import { ClassicCarDetailModal } from './ClassicCarDetailModal';

import { Profile } from '../types';

interface ClassicMotorcarGalleryProps {
  onSelectHeroCar?: (carImage: string) => void;
  activeHeroCarImage?: string;
  driverPoints?: number;
  onSwitchToWorkshop?: (carId: string) => void;
  activeProfile?: Profile;
  profiles?: Profile[];
  inspectedChildId?: string;
  onSelectInspectedChild?: (kidId: string) => void;
}

export const ClassicMotorcarGallery: React.FC<ClassicMotorcarGalleryProps> = ({
  onSelectHeroCar,
  activeHeroCarImage,
  driverPoints = 350,
  onSwitchToWorkshop,
  activeProfile,
  profiles = [],
  inspectedChildId,
  onSelectInspectedChild,
}) => {
  const isParent = activeProfile?.role === 'parent';
  const childDrivers = profiles.filter((p) => p.role === 'child');
  const selectedChild =
    isParent && childDrivers.length > 0
      ? childDrivers.find((c) => c.id === inspectedChildId) || childDrivers[0]
      : undefined;
  const effectiveDriverPoints = selectedChild ? selectedChild.points : driverPoints;

  const [selectedCar, setSelectedCar] = useState<ClassicCarItem>(CLASSIC_CARS_COLLECTION[0]);
  const [detailModalCar, setDetailModalCar] = useState<ClassicCarItem | null>(null);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [likedCars, setLikedCars] = useState<Record<string, boolean>>({
    mercedes_300sl_1957: true,
  });

  const handleToggleLike = (carId: string) => {
    setLikedCars((prev) => ({ ...prev, [carId]: !prev[carId] }));
  };

  const handleSetShowcase = (car: ClassicCarItem) => {
    if (onSelectHeroCar) {
      onSelectHeroCar(car.image);
    }
    sound.playApprovalFanfare();
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#D4AF37', '#1E3A8A', '#F8FAFC'],
      });
    } catch {}
  };

  const isCurrentHero = activeHeroCarImage === selectedCar.image;

  return (
    <div className="space-y-6">
      {/* 1. Header with Classic Gold & Navy Craftsmanship */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-amber-500/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl" title="Classic Motorcar">🚗</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-serif">
              Classic Motorcar Gallery & Heritage Showroom
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5 flex items-center gap-2">
            <span>Legendary Automotive Masterpieces</span>
            <span className="text-amber-500">·</span>
            <span className="text-amber-300 font-medium">Pristine Polish & Concours Entertainment</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isParent && childDrivers.length > 0 && (
            <div className="flex items-center gap-1.5 bg-[#081525] border border-amber-500/30 p-1 rounded-lg">
              <span className="text-[10px] font-mono text-slate-400 px-1.5">Viewing Stable:</span>
              {childDrivers.map((child) => {
                const isSelectedChild = selectedChild?.id === child.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => onSelectInspectedChild?.(child.id)}
                    className={`px-2.5 py-1 rounded text-xs font-bold transition-colors cursor-pointer ${
                      isSelectedChild
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-[#0E233F]'
                    }`}
                  >
                    {child.avatar} {child.name} ({child.points} pts)
                  </button>
                );
              })}
            </div>
          )}
          <span className="text-xs text-amber-300 font-semibold bg-[#0B1A30] px-3 py-1.5 rounded border border-amber-500/30">
            {CLASSIC_CARS_COLLECTION.length} Concours Icons Available
          </span>
        </div>
      </div>

      {/* 2. Hero Car Spotlight Banner */}
      <div className="relative rounded-xl overflow-hidden border-2 border-amber-400/40 bg-gradient-to-br from-[#0A1729] via-[#0E233F] to-[#071322] shadow-2xl text-white">
        {/* Background Classic Car Image with Elegant Scrim */}
        <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-black/60">
          <img
            src={selectedCar.image}
            alt={selectedCar.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center filter contrast-110 brightness-95 transition-transform duration-700 hover:scale-105"
          />
          {/* Subtle Polished Gold Hairline Highlight */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1729] via-[#0A1729]/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1729]/80 via-transparent to-[#0A1729]/60" />

          {/* Quick Enlarge Button */}
          <button
            type="button"
            onClick={() => setFullscreenImage(selectedCar.image)}
            className="absolute top-4 right-4 p-2 bg-black/60 hover:bg-black/80 text-amber-300 rounded-lg border border-amber-400/40 transition-colors backdrop-blur-xs flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Inspect high resolution photo"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pristine Zoom</span>
          </button>

          {/* Year & Origin Badge */}
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300 bg-[#071322]/80 px-2.5 py-1 rounded border border-amber-400/30">
              {selectedCar.year} · {selectedCar.origin}
            </span>
          </div>

          {/* Bottom Title on Image */}
          <div className="absolute bottom-4 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 block font-mono">
                {selectedCar.accent}
              </span>
              <h2 className="text-xl sm:text-3xl font-extrabold text-white font-serif tracking-tight mt-0.5">
                {selectedCar.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 italic mt-0.5 max-w-xl">
                "{selectedCar.tagline}"
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => handleToggleLike(selectedCar.id)}
                className={`p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  likedCars[selectedCar.id]
                    ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                    : 'bg-[#0B1A30] border-amber-500/30 text-amber-200 hover:text-white'
                }`}
                title="Favorite this motorcar"
              >
                <Heart className={`w-4 h-4 ${likedCars[selectedCar.id] ? 'fill-rose-400 text-rose-400' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setDetailModalCar(selectedCar);
                }}
                className="px-3.5 py-2.5 text-xs font-bold rounded-lg transition-all bg-[#081525] hover:bg-[#0E233F] text-amber-300 border border-amber-400/50 flex items-center gap-1.5 cursor-pointer"
                title="View parts needed and Dragon Points required"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Parts & Dragon Points</span>
              </button>

              <button
                type="button"
                onClick={() => handleSetShowcase(selectedCar)}
                className={`px-4 py-2.5 text-xs font-extrabold rounded-lg transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${
                  isCurrentHero
                    ? 'bg-emerald-600 text-white border border-emerald-400'
                    : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isCurrentHero ? 'Active Dashboard Car' : 'Set as Dashboard Car'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Technical Specs Strip (Clean, unboxed, straight tabular layout) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-amber-500/20 bg-[#081525] border-t border-amber-500/30 p-4">
          <div className="p-2 sm:px-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Engine</span>
            <span className="text-xs font-bold text-amber-200 mt-0.5 block truncate">{selectedCar.engine}</span>
          </div>
          <div className="p-2 sm:px-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Horsepower</span>
            <span className="text-xs font-bold text-white mt-0.5 block font-mono">{selectedCar.horsepower}</span>
          </div>
          <div className="p-2 sm:px-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Top Speed</span>
            <span className="text-xs font-bold text-white mt-0.5 block font-mono">{selectedCar.topSpeed}</span>
          </div>
          <div className="p-2 sm:px-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Concours Valuation</span>
            <span className="text-xs font-bold text-emerald-400 mt-0.5 block font-mono">{selectedCar.historicValue}</span>
          </div>
        </div>
      </div>

      {/* 3. Deep Dossier: Heritage History & Pristine Polish Secrets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (7 cols): Historical Dossier & C. J. Notes */}
        <div className="lg:col-span-7 bg-[#0C1E36] rounded-xl border border-amber-500/30 p-6 text-white shadow-xl space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h3 className="text-base font-bold text-amber-100 font-serif">
                Historical Heritage & Racing Pedigree
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-2.5">
              {selectedCar.historySnippet}
            </p>
          </div>

          <div className="p-4 bg-[#081527] rounded-lg border border-amber-500/20">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block font-mono">
              ★ C. J.'s Favorite Detail
            </span>
            <p className="text-xs text-white font-medium mt-1">
              "{selectedCar.cjFavoriteFeature}"
            </p>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/80 block font-mono mb-2">
              Concours Polish Highlight
            </span>
            <p className="text-xs text-slate-300">
              {selectedCar.polishHighlight}
            </p>
          </div>
        </div>

        {/* Right (5 cols): Pristine Polish Care Tips (Connecting to Chore Discipline!) */}
        <div className="lg:col-span-5 bg-[#0C1E36] rounded-xl border border-amber-500/30 p-6 text-white shadow-xl space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-amber-500/20">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-amber-100 font-serif">
              Pristine Polish & Detailing Secrets
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Real concours maintenance routines that inspire showroom clean room and chore habits:
          </p>

          <div className="space-y-2.5">
            {selectedCar.pristinePolishTips.map((tip, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 p-3 rounded-lg bg-[#081527] border border-amber-500/10"
              >
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
                  0{idx + 1}
                </span>
                <p className="text-xs text-slate-200 leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Complete Gallery Carousel / Grid of Legendary Classic Motorcars */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white font-serif flex items-center gap-2">
            <span>The Concours Showroom Fleet</span>
          </h3>
          <span className="text-xs text-slate-400">Click any classic to inspect full dossier</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CLASSIC_CARS_COLLECTION.map((car) => {
            const isSelected = selectedCar.id === car.id;
            return (
              <div
                key={car.id}
                onClick={() => {
                  setSelectedCar(car);
                  setDetailModalCar(car);
                }}
                className={`group rounded-xl overflow-hidden border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-amber-400 ring-2 ring-amber-400/40 bg-[#0F2643] shadow-lg'
                    : 'border-amber-500/20 bg-[#0A1729] hover:border-amber-400/40 hover:bg-[#0D213B]'
                }`}
              >
                {/* Thumbnail */}
                <div className="relative h-44 w-full overflow-hidden bg-black/60">
                  <img
                    src={car.image}
                    alt={car.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs text-[10px] text-amber-300 px-2 py-0.5 rounded border border-amber-400/30">
                    {car.year}
                  </div>
                  {activeHeroCarImage === car.image && (
                    <div className="absolute bottom-2 left-2 bg-emerald-950/80 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-400/40 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Active Dashboard</span>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-4 space-y-2">
                  <h4 className="text-sm font-bold text-white font-serif group-hover:text-amber-300 transition-colors truncate">
                    {car.name}
                  </h4>
                  <p className="text-xs text-slate-400 line-clamp-1 italic">
                    "{car.tagline}"
                  </p>

                  <div className="pt-2 border-t border-amber-500/10 flex items-center justify-between text-[11px] text-slate-300">
                    <span className="font-mono text-amber-300">{car.topSpeed.split(' ')[0]} MPH</span>
                    <span className="text-amber-400 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Parts & Specs</span>
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Classic Car Parts, Specs & Dragon Points Detail Modal */}
      <ClassicCarDetailModal
        car={detailModalCar}
        isOpen={!!detailModalCar}
        onClose={() => setDetailModalCar(null)}
        driverPoints={effectiveDriverPoints}
        onSelectForWorkshop={onSwitchToWorkshop}
      />

      {/* Fullscreen Photo Modal */}
      {fullscreenImage && (
        <div
          onClick={() => setFullscreenImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
        >
          <div className="relative max-w-5xl w-full">
            <button
              onClick={() => setFullscreenImage(null)}
              className="absolute top-2 right-2 p-2 bg-black/60 text-white rounded-lg hover:bg-black/90 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={fullscreenImage}
              alt="Classic Car Fullscreen"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-[85vh] object-contain rounded-xl border border-amber-400/40"
            />
          </div>
        </div>
      )}
    </div>
  );
};
