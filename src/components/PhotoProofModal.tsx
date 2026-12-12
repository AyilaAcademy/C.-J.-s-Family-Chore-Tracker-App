import React, { useState, useRef, useEffect } from 'react';
import { Chore, Profile } from '../types';
import { Camera, Upload, CheckCircle2, X, Sparkles, Image as ImageIcon, Smartphone, Loader2 } from 'lucide-react';
import { LiveCameraModal } from './LiveCameraModal';
import { sound } from '../utils/sound';
import { compressImageFile } from '../utils/imageCompressor';

interface PhotoProofModalProps {
  chore: Chore | null;
  activeProfile: Profile;
  isOpen: boolean;
  onClose: () => void;
  onSubmitProof: (choreId: string, photoUrl: string, notes: string) => void;
  onCompleteNoPhoto?: (choreId: string) => void;
  isPolishMode?: boolean;
  availableChores?: Chore[];
  onSelectChore?: (chore: Chore) => void;
}

export const PhotoProofModal: React.FC<PhotoProofModalProps> = ({
  chore,
  activeProfile,
  isOpen,
  onClose,
  onSubmitProof,
  onCompleteNoPhoto,
  isPolishMode = false,
  availableChores,
  onSelectChore,
}) => {
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isLiveCameraOpen, setIsLiveCameraOpen] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const mobileCameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setPhotoDataUrl('');
      setNotes('');
      setErrorMessage(null);
      setIsLiveCameraOpen(false);
    }
  }, [isOpen]);

  if (!isOpen || !chore) return null;

  const handleProcessFile = async (file: File) => {
    try {
      setIsProcessing(true);
      setErrorMessage(null);
      const compressed = await compressImageFile(file, 800, 600, 0.68);
      setPhotoDataUrl(compressed);
      sound.playCameraClick();
    } catch (err) {
      console.error('Failed to process image file', err);
      setErrorMessage('Could not process image. Please try again or select a sample photo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
    // Reset input so user can pick the same file again if desired
    e.target.value = '';
  };

  const handleMobileCameraChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessFile(file);
    }
    e.target.value = '';
  };

  const handleSubmit = () => {
    if (!photoDataUrl) return;
    onSubmitProof(chore.id, photoDataUrl, notes);
    onClose();
    setPhotoDataUrl('');
    setNotes('');
  };

  const formattedTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const formattedDate = new Date().toLocaleDateString([], { month: 'short', day: 'numeric' });

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
        <div className="relative w-full max-w-lg bg-[#0C1E36] rounded-xl shadow-2xl border-2 border-amber-500/40 text-white overflow-hidden flex flex-col max-h-[92vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <h2 className="text-base font-bold text-white font-serif">
                  {isPolishMode ? '✨ Upload Detailing Check Photo' : 'Upload Chore Photo Proof'}
                </h2>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {isPolishMode
                  ? `${activeProfile.name} is submitting a detailing check photo for Mom's Concours inspection & Dragon Points`
                  : `${activeProfile.name} is submitting proof for Mother's review & Dragon Points`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto space-y-5">
            {/* Optional Polish Target Selector when in Polish Mode */}
            {isPolishMode && availableChores && availableChores.length > 1 && onSelectChore && (
              <div className="space-y-1.5">
                <label
                  htmlFor="polish-chore-select"
                  className="block text-[10px] font-bold text-amber-300 uppercase tracking-wider font-mono"
                >
                  Select Chore / Detailing Check Area
                </label>
                <select
                  id="polish-chore-select"
                  value={chore.id}
                  onChange={(e) => {
                    const found = availableChores.find((c) => c.id === e.target.value);
                    if (found) onSelectChore(found);
                  }}
                  className="w-full px-3 py-2 text-xs bg-[#081525] border border-amber-500/40 rounded-md text-white font-semibold focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {availableChores.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#081525] text-white">
                      {c.title} (+{c.points} pts{c.dueTimeText ? ` · ${c.dueTimeText}` : ''})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Chore Target Card */}
            <div className="p-3.5 bg-[#081525] rounded-lg border border-amber-500/30 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-amber-300 uppercase tracking-wider font-mono">
                  {isPolishMode ? '✨ Detailing Check Inspection' : 'Chore Verification'}
                </p>
                <h3 className="text-sm font-bold text-white font-serif mt-0.5">{chore.title}</h3>
                <p className="text-xs text-slate-300 line-clamp-1">{chore.description}</p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <span className="text-xs font-bold text-amber-300 bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 rounded font-mono flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>+{chore.points} Dragon pts</span>
                </span>
                {chore.rewardAmount > 0 && (
                  <p className="text-[11px] text-emerald-300 font-bold mt-0.5 font-mono">+${chore.rewardAmount.toFixed(2)}</p>
                )}
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/50 text-rose-200 text-xs">
                {errorMessage}
              </div>
            )}

            {/* Photo Capture / Preview Area */}
            {photoDataUrl ? (
              <div className="space-y-3">
                <div className="relative aspect-4/3 rounded-lg overflow-hidden border-2 border-amber-400/60 shadow-xl bg-slate-950 group">
                  <img
                    src={photoDataUrl}
                    alt="Chore completed proof"
                    className="w-full h-full object-cover"
                  />
                  {/* Photo Timestamp & Watermark */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                    <span className="text-[11px] font-mono text-white bg-black/70 backdrop-blur-md px-2.5 py-1 rounded border border-white/20">
                      📸 {activeProfile.name} · {formattedDate} {formattedTime}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-300 bg-black/70 backdrop-blur-md px-2 py-1 rounded border border-amber-400/30">
                      Ready for Mom
                    </span>
                  </div>

                  {/* Change photo button */}
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl('')}
                    className="absolute top-3 right-3 px-3 py-1.5 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded shadow-md transition-all cursor-pointer"
                  >
                    Retake / Change
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 3 Explicit Reliable Photo Input Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option 1: Live Viewfinder Camera Snap */}
                  <button
                    type="button"
                    onClick={() => setIsLiveCameraOpen(true)}
                    className="flex flex-col items-center justify-center p-4 rounded-lg border-2 border-dashed border-amber-400/40 hover:border-amber-400 bg-[#091629] hover:bg-[#0E2442] transition-all text-center cursor-pointer min-h-[110px]"
                  >
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center shadow-md mb-2">
                      <Camera className="w-5 h-5 text-slate-950" />
                    </div>
                    <span className="text-xs font-bold text-white">Live Camera Viewfinder</span>
                    <span className="text-[10px] text-amber-300/80 mt-0.5">Snap verification photo now</span>
                  </button>

                  {/* Option 2: Upload from Device Photo Gallery (Standard File Picker) */}
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex flex-col items-center justify-center p-4 rounded-lg border-2 border-dashed border-amber-400/40 hover:border-amber-400 bg-[#091629] hover:bg-[#0E2442] transition-all text-center cursor-pointer min-h-[110px]"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#0E2749] border border-amber-400/40 text-amber-300 flex items-center justify-center shadow-md mb-2">
                      <ImageIcon className="w-5 h-5 text-amber-400" />
                    </div>
                    <span className="text-xs font-bold text-white">Choose from Photo Gallery</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">Select photo from device library</span>
                  </button>
                </div>

                {/* Mobile Device Native Camera Direct Button */}
                <button
                  type="button"
                  onClick={() => mobileCameraInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-lg border border-amber-500/30 bg-[#071322] hover:bg-[#0A1A2F] text-amber-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-amber-400" />
                  <span>Direct Mobile Phone Camera (Instant Capture)</span>
                </button>

                {/* Hidden File Inputs */}
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleGalleryChange}
                  className="hidden"
                />
                <input
                  ref={mobileCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleMobileCameraChange}
                  className="hidden"
                />

                {isProcessing && (
                  <div className="flex items-center justify-center gap-2 py-3 text-xs text-amber-300 bg-[#081525] rounded-lg border border-amber-500/30">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>Optimizing and compressing photo for submission...</span>
                  </div>
                )}
              </div>
            )}

            {/* Note to Mom */}
            <div>
              <label htmlFor="chore-proof-notes" className="block text-xs font-bold text-amber-200 mb-1.5 font-serif">
                Note for Mom (optional)
              </label>
              <input
                id="chore-proof-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isPolishMode
                    ? 'e.g., Polished and ready for a spotless detailing check!'
                    : 'e.g., Vacuumed all rug corners and polished the surfaces!'
                }
                className="w-full px-3.5 py-2.5 text-xs bg-[#081525] border border-amber-500/30 rounded-md focus:outline-none focus:border-amber-400 text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-[#081525] border-t border-amber-500/20 flex items-center justify-between gap-3 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {onCompleteNoPhoto && !isPolishMode && (
              <button
                type="button"
                onClick={() => {
                  onCompleteNoPhoto(chore.id);
                  onClose();
                }}
                className="px-3.5 py-2 text-xs font-bold text-amber-300 bg-[#0E2440] hover:bg-[#132F52] hover:text-white border border-amber-500/30 rounded-md transition-colors cursor-pointer"
                title="Mark complete without uploading a photo"
              >
                Mark Done (No Photo)
              </button>
            )}

            <button
              type="button"
              disabled={!photoDataUrl || isProcessing}
              onClick={handleSubmit}
              className="flex-1 min-w-[200px] flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-md shadow-md transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-slate-950" />
              <span>
                {isPolishMode
                  ? `✨ Submit Detailing Check Photo (+${chore.points} pts)`
                  : `Send Photo to Mom (+${chore.points} pts)`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Camera Modal */}
      <LiveCameraModal
        isOpen={isLiveCameraOpen}
        onClose={() => setIsLiveCameraOpen(false)}
        onCapture={(dataUrl) => {
          setPhotoDataUrl(dataUrl);
          setIsLiveCameraOpen(false);
        }}
      />
    </>
  );
};
