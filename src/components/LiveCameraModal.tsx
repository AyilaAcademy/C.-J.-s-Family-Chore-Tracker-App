import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, RefreshCw, AlertCircle, Smartphone } from 'lucide-react';
import { sound } from '../utils/sound';
import { compressImageFile } from '../utils/imageCompressor';

interface LiveCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (dataUrl: string) => void;
}

export const LiveCameraModal: React.FC<LiveCameraModalProps> = ({ isOpen, onClose, onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fallbackInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isCapturing, setIsCapturing] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setIsVideoReady(false);
      return;
    }

    startCamera(facingMode);

    return () => {
      stopCamera();
      setIsVideoReady(false);
    };
  }, [isOpen, facingMode]);

  const startCamera = async (mode: 'environment' | 'user') => {
    stopCamera();
    setCameraError(null);
    setIsVideoReady(false);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera stream not supported in this browser window. Use Native Camera below.');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.onloadedmetadata = () => {
          setIsVideoReady(true);
          videoRef.current?.play().catch(() => {});
        };
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Camera access was blocked or not found.';
      setCameraError(message);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const handleCapture = () => {
    if (!videoRef.current) return;
    setIsCapturing(true);
    sound.playCameraClick();

    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      const rawW = video.videoWidth || 800;
      const rawH = video.videoHeight || 600;
      const scale = Math.min(1, 800 / rawW, 600 / rawH);
      const targetW = Math.round(rawW * scale);
      const targetH = Math.round(rawH * scale);
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        stopCamera();
        onCapture(dataUrl);
      }
    } catch (err) {
      console.error('Failed to capture frame', err);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImageFile(file, 800, 600, 0.68);
        stopCamera();
        onCapture(compressed);
      } catch (err) {
        console.error('Failed fallback photo capture', err);
      }
    }
    e.target.value = '';
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#0C1E36] text-white rounded-xl overflow-hidden shadow-2xl border-2 border-amber-500/40 flex flex-col">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-500/20 bg-[#081525]">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white font-serif">Live Camera Viewfinder</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/10 transition-colors cursor-pointer"
            title="Close camera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder */}
        <div className="relative w-full aspect-4/3 bg-black flex items-center justify-center overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center text-slate-300 max-w-sm space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="font-bold text-white font-serif">Camera Stream Unavailable</p>
              <p className="text-xs text-slate-300">{cameraError}</p>
              <p className="text-xs text-amber-300">
                Tap the button below to use your phone's native camera directly!
              </p>
              <button
                type="button"
                onClick={() => fallbackInputRef.current?.click()}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs font-bold rounded-md shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-slate-950" />
                <span>Snap with Device Camera</span>
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover"
              />

              {/* Viewfinder crosshairs */}
              <div className="absolute inset-8 pointer-events-none border border-amber-400/30 rounded-lg flex items-center justify-center">
                <div className="w-8 h-8 border-t-2 border-l-2 border-amber-400 absolute top-2 left-2 rounded-tl" />
                <div className="w-8 h-8 border-t-2 border-r-2 border-amber-400 absolute top-2 right-2 rounded-tr" />
                <div className="w-8 h-8 border-b-2 border-l-2 border-amber-400 absolute bottom-2 left-2 rounded-bl" />
                <div className="w-8 h-8 border-b-2 border-r-2 border-amber-400 absolute bottom-2 right-2 rounded-br" />
                <span className="text-xs font-mono text-amber-200 bg-black/60 px-3 py-1 rounded-md border border-amber-400/30 backdrop-blur-sm">
                  Point at completed chore
                </span>
              </div>
            </>
          )}
        </div>

        {/* Hidden Fallback Camera Input */}
        <input
          ref={fallbackInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFallbackFile}
          className="hidden"
        />

        {/* Controls */}
        <div className="p-5 bg-[#081525] border-t border-amber-500/20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={toggleCameraFacing}
            disabled={!!cameraError}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white bg-[#0C1E36] hover:bg-[#122A4C] border border-amber-500/30 rounded-md transition-colors disabled:opacity-40 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-amber-400" />
            <span>Flip Lens</span>
          </button>

          {/* Shutter Button - Always functional */}
          <button
            type="button"
            onClick={() => {
              if (cameraError || !isVideoReady) {
                fallbackInputRef.current?.click();
              } else {
                handleCapture();
              }
            }}
            disabled={isCapturing}
            className="w-16 h-16 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-95 flex items-center justify-center shadow-lg transition-transform cursor-pointer border-2 border-amber-300"
            title="Take Photo Proof"
          >
            <div className="w-13 h-13 rounded-full border-2 border-[#081525] bg-white flex items-center justify-center">
              <Camera className="w-6 h-6 text-slate-950" />
            </div>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
