/**
 * High-Fidelity Synthesizer Sound Effects using Browser Web Audio API
 * Features multi-oscillator race-tuned classic motorcar engine rev
 * and authentic dual-trumpet vintage classic horn.
 */

export interface CarEngineSoundProfile {
  carId: string;
  label: string;
  engineType: string;
  redlineRpm: number;
  playbackRate: number;
  filterFreq: number;
  baseHz: number;
  peakHz: number;
  cylinders: 4 | 6 | 8 | 12;
  rasp: number;
}

export const CAR_ENGINE_SOUND_PROFILES: Record<string, CarEngineSoundProfile> = {
  mercedes_300sl_1957: {
    carId: 'mercedes_300sl_1957',
    label: 'Direct-Injection Inline-6 Howl',
    engineType: '3.0L M198 Inline-6',
    redlineRpm: 6200,
    playbackRate: 1.04,
    filterFreq: 2300,
    baseHz: 72,
    peakHz: 295,
    cylinders: 6,
    rasp: 0.25,
  },
  aston_martin_db4gt_1961: {
    carId: 'aston_martin_db4gt_1961',
    label: 'Twin-Spark Straight-6 Bark',
    engineType: '3.7L Twin-Spark I6',
    redlineRpm: 6500,
    playbackRate: 1.12,
    filterFreq: 2600,
    baseHz: 78,
    peakHz: 325,
    cylinders: 6,
    rasp: 0.35,
  },
  ferrari_250_tr_1958: {
    carId: 'ferrari_250_tr_1958',
    label: 'Colombo 60° V12 Crescendo',
    engineType: '3.0L Colombo V12',
    redlineRpm: 7800,
    playbackRate: 1.35,
    filterFreq: 3500,
    baseHz: 110,
    peakHz: 490,
    cylinders: 12,
    rasp: 0.45,
  },
  jaguar_etype_1963: {
    carId: 'jaguar_etype_1963',
    label: 'DOHC Triple-SU Straight-6 Growl',
    engineType: '3.8L XK Inline-6',
    redlineRpm: 5800,
    playbackRate: 0.96,
    filterFreq: 1950,
    baseHz: 66,
    peakHz: 260,
    cylinders: 6,
    rasp: 0.22,
  },
  corvette_stingray_1963: {
    carId: 'corvette_stingray_1963',
    label: 'Fuel-Injected 327 V8 Snarl',
    engineType: '327ci Small-Block V8',
    redlineRpm: 6500,
    playbackRate: 0.88,
    filterFreq: 1750,
    baseHz: 56,
    peakHz: 235,
    cylinders: 8,
    rasp: 0.42,
  },
  shelby_cobra_1965: {
    carId: 'shelby_cobra_1965',
    label: '427 Side-Pipe Big-Block Thunder',
    engineType: '427ci Side-Oiler V8',
    redlineRpm: 6800,
    playbackRate: 0.76,
    filterFreq: 1450,
    baseHz: 44,
    peakHz: 190,
    cylinders: 8,
    rasp: 0.62,
  },
  porsche_356_1954: {
    carId: 'porsche_356_1954',
    label: 'Air-Cooled Flat-4 Boxer Thrum',
    engineType: '1.5L Type 528 Flat-4',
    redlineRpm: 5500,
    playbackRate: 1.2,
    filterFreq: 2150,
    baseHz: 84,
    peakHz: 280,
    cylinders: 4,
    rasp: 0.3,
  },
  classic_cockpit_interior: {
    carId: 'classic_cockpit_interior',
    label: 'Concours Grand Tourer Purr',
    engineType: 'Atelier Chronograph GT',
    redlineRpm: 5200,
    playbackRate: 0.92,
    filterFreq: 1650,
    baseHz: 62,
    peakHz: 220,
    cylinders: 6,
    rasp: 0.16,
  },
  mustang_boss429_1969: {
    carId: 'mustang_boss429_1969',
    label: '429 Semi-Hemi Muscle Roar',
    engineType: '429ci Semi-Hemi V8',
    redlineRpm: 6200,
    playbackRate: 0.79,
    filterFreq: 1520,
    baseHz: 46,
    peakHz: 198,
    cylinders: 8,
    rasp: 0.56,
  },
  aston_martin_db5_1964: {
    carId: 'aston_martin_db5_1964',
    label: 'Superleggera Alloy Inline-6 Note',
    engineType: '4.0L DOHC Straight-6',
    redlineRpm: 6000,
    playbackRate: 1.06,
    filterFreq: 2250,
    baseHz: 70,
    peakHz: 285,
    cylinders: 6,
    rasp: 0.28,
  },
  dodge_charger_rt_1969: {
    carId: 'dodge_charger_rt_1969',
    label: '440 Magnum Big-Block Rumble',
    engineType: '440ci Magnum V8',
    redlineRpm: 5800,
    playbackRate: 0.74,
    filterFreq: 1380,
    baseHz: 42,
    peakHz: 184,
    cylinders: 8,
    rasp: 0.58,
  },
  toyota_2000gt_1967: {
    carId: 'toyota_2000gt_1967',
    label: 'Yamaha Twin-Cam Straight-6 Zing',
    engineType: '2.0L DOHC 3M Inline-6',
    redlineRpm: 7000,
    playbackRate: 1.18,
    filterFreq: 2750,
    baseHz: 82,
    peakHz: 350,
    cylinders: 6,
    rasp: 0.34,
  },
  lamborghini_miura_sv_1971: {
    carId: 'lamborghini_miura_sv_1971',
    label: 'Transverse 3.9L V12 Opera Scream',
    engineType: '3.9L Mid-Engine V12',
    redlineRpm: 8000,
    playbackRate: 1.38,
    filterFreq: 3650,
    baseHz: 114,
    peakHz: 510,
    cylinders: 12,
    rasp: 0.48,
  },
};

export function resolveCarSoundProfile(carId?: string): CarEngineSoundProfile {
  if (!carId) return CAR_ENGINE_SOUND_PROFILES.mercedes_300sl_1957;
  if (CAR_ENGINE_SOUND_PROFILES[carId]) return CAR_ENGINE_SOUND_PROFILES[carId];
  if (carId === 'jaguar_etype_1961') return CAR_ENGINE_SOUND_PROFILES.jaguar_etype_1963;
  return CAR_ENGINE_SOUND_PROFILES.mercedes_300sl_1957;
}

class SoundEffects {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private revAudio: HTMLAudioElement | null = null;
  private revBuffer: AudioBuffer | null = null;
  private revBufferLoading = false;
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private activeSynthGain: GainNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private activeEndedCallback: (() => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.revAudio = new Audio('/assets/aistudio/carrev_09bc1c40.mp3');
        this.revAudio.preload = 'auto';
      } catch {}
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private async ensureRevBuffer(): Promise<AudioBuffer | null> {
    if (this.revBuffer) return this.revBuffer;
    if (this.revBufferLoading) return null;
    const ctx = this.getContext();
    if (!ctx) return null;

    this.revBufferLoading = true;
    try {
      const response = await fetch('/assets/aistudio/carrev_09bc1c40.mp3');
      if (!response.ok) return null;
      const arr = await response.arrayBuffer();
      this.revBuffer = await ctx.decodeAudioData(arr);
      return this.revBuffer;
    } catch {
      return null;
    } finally {
      this.revBufferLoading = false;
    }
  }

  public stopEngineRev() {
    if (this.activeBufferSource) {
      try {
        this.activeBufferSource.onended = null;
        this.activeBufferSource.stop();
        this.activeBufferSource.disconnect();
      } catch {}
      this.activeBufferSource = null;
    }
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {}
      this.activeHtmlAudio = null;
    }
    if (this.activeSynthGain) {
      try {
        this.activeSynthGain.disconnect();
      } catch {}
      this.activeSynthGain = null;
    }
    this.activeEndedCallback = null;
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
  }

  public isEnabled(): boolean {
    return this.soundEnabled;
  }

  // Camera shutter click sound
  public playCameraClick() {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.08);

      // Second mechanical tap for shutter realism
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        const now2 = ctx.currentTime;

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(450, now2);
        osc2.frequency.exponentialRampToValueAtTime(80, now2 + 0.06);

        gain2.gain.setValueAtTime(0.2, now2);
        gain2.gain.exponentialRampToValueAtTime(0.001, now2 + 0.06);

        osc2.connect(gain2);
        gain2.connect(ctx.destination);

        osc2.start(now2);
        osc2.stop(now2 + 0.06);
      }, 70);
    } catch {
      // Audio errors ignored gracefully
    }
  }

  // Cheerful chime when chore is submitted with photo
  public playChoreSubmitted() {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = now + idx * 0.08;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.25);
      });
    } catch {}
  }

  // Mom Notification bell ding (silenced to eliminate annoying button press sounds)
  public playNotificationDing() {
    // Disabled/silenced: routine button presses are silent per user preference.
    // Explicit action sounds (engine rev, horn, fanfare) remain active.
    return;
  }

  // Triumphant fanfare when chore is approved by Mom & stars/allowance awarded
  public playApprovalFanfare() {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [
        { f: 523.25, t: 0, d: 0.12 }, // C5
        { f: 659.25, t: 0.12, d: 0.12 }, // E5
        { f: 783.99, t: 0.24, d: 0.12 }, // G5
        { f: 1046.5, t: 0.36, d: 0.35 }, // C6
      ];

      notes.forEach(({ f, t, d }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = now + t;

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, startTime);

        gain.gain.setValueAtTime(0.25, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + d);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + d);
      });
    } catch {}
  }

  // Gentle tone when revision requested
  public playNeedsFixTone() {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      [440, 370].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = now + idx * 0.15;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.18, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.2);
      });
    } catch {}
  }

  /**
   * Authentic Classic Motorcar Engine Rev tailored for each specific car model!
   * Plays the real recorded engine rev audio shaped/tuned to that car's cylinder count,
   * pitch resonance, and induction signature, with seamless synthesis fallback.
   */
  public playEngineRevForCar(
    carId?: string,
    onEnded?: () => void
  ): { profile: CarEngineSoundProfile; durationMs: number; stop: () => void } {
    const profile = resolveCarSoundProfile(carId);
    this.stopEngineRev();
    if (!this.soundEnabled) {
      onEnded?.();
      return { profile, durationMs: 0, stop: () => {} };
    }

    this.activeEndedCallback = onEnded || null;
    const ctx = this.getContext();

    // Kick off decoding in background for subsequent plays if not ready yet
    if (ctx && !this.revBuffer) {
      void this.ensureRevBuffer();
    }

    if (ctx && this.revBuffer) {
      try {
        const source = ctx.createBufferSource();
        source.buffer = this.revBuffer;
        source.playbackRate.value = profile.playbackRate;

        // Car-specific exhaust resonance filter
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(profile.filterFreq, ctx.currentTime);
        filter.Q.setValueAtTime(profile.cylinders === 8 ? 2.4 : profile.cylinders === 12 ? 1.8 : 1.4, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.95, ctx.currentTime);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        // Layer subtle engine-specific harmonic signature underneath for distinct mechanical character
        this.playCarHarmonicAccent(ctx, profile);

        this.activeBufferSource = source;
        source.onended = () => {
          if (this.activeBufferSource === source) {
            this.activeBufferSource = null;
            const cb = this.activeEndedCallback;
            this.activeEndedCallback = null;
            cb?.();
          }
        };
        source.start(0);

        const durationMs = Math.round((this.revBuffer.duration / profile.playbackRate) * 1000);
        return {
          profile,
          durationMs,
          stop: () => this.stopEngineRev(),
        };
      } catch {}
    }

    // Fallback path 1: HTMLAudioElement with preservesPitch disabled so each car has its true pitch
    try {
      const audio = new Audio('/assets/aistudio/carrev_09bc1c40.mp3') as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      audio.preservesPitch = false;
      audio.webkitPreservesPitch = false;
      audio.mozPreservesPitch = false;
      audio.playbackRate = profile.playbackRate;
      audio.volume = 0.95;
      audio.currentTime = 0;

      this.activeHtmlAudio = audio;
      audio.onended = () => {
        if (this.activeHtmlAudio === audio) {
          this.activeHtmlAudio = null;
          const cb = this.activeEndedCallback;
          this.activeEndedCallback = null;
          cb?.();
        }
      };

      if (ctx) {
        this.playCarHarmonicAccent(ctx, profile);
      }

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          this.playEngineRevSynthesized(profile, onEnded);
        });
      }

      const estDurationMs = Math.round((6800 / profile.playbackRate));
      return {
        profile,
        durationMs: estDurationMs,
        stop: () => this.stopEngineRev(),
      };
    } catch {
      this.playEngineRevSynthesized(profile, onEnded);
      return {
        profile,
        durationMs: 1450,
        stop: () => this.stopEngineRev(),
      };
    }
  }

  private playCarHarmonicAccent(ctx: AudioContext, profile: CarEngineSoundProfile) {
    try {
      const now = ctx.currentTime;
      const accentGain = ctx.createGain();
      accentGain.gain.setValueAtTime(0.005, now);
      accentGain.gain.linearRampToValueAtTime(0.11, now + 0.35);
      accentGain.gain.exponentialRampToValueAtTime(0.06, now + 1.4);
      accentGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(profile.filterFreq * 0.65, now);
      filter.Q.setValueAtTime(3.2, now);
      filter.connect(accentGain);
      accentGain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = profile.cylinders === 4 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(profile.baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(profile.peakHz, now + 0.55);
      osc.frequency.exponentialRampToValueAtTime(profile.baseHz * 1.15, now + 2.4);
      osc.connect(filter);

      osc.start(now);
      osc.stop(now + 2.4);
      this.activeSynthGain = accentGain;
    } catch {}
  }

  /**
   * Authentic Classic Motorcar Engine Rev
   * Plays the real recorded engine rev audio (/assets/aistudio/carrev_09bc1c40.mp3),
   * with seamless fallback to multi-oscillator synthesis if audio is prevented.
   */
  public playEngineRev(): HTMLAudioElement | null {
    if (!this.soundEnabled) return null;
    this.stopEngineRev();

    try {
      const audio = this.revAudio || new Audio('/assets/aistudio/carrev_09bc1c40.mp3');
      audio.currentTime = 0;
      audio.volume = 0.95;
      this.activeHtmlAudio = audio;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          this.playEngineRevSynthesized();
        });
      }
      return audio;
    } catch {
      this.playEngineRevSynthesized();
      return null;
    }
  }

  /**
   * High-Fidelity Race-Tuned Engine Rev Synthesizer (Fallback)
   * Combines sub-bass chassis rumble, dual detuned cylinder pulse oscillators,
   * induction air rush filter sweep, and exhaust overrun crackle.
   */
  public playEngineRevSynthesized(profile?: CarEngineSoundProfile, onEnded?: () => void) {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const p = profile || CAR_ENGINE_SOUND_PROFILES.mercedes_300sl_1957;

    try {
      const now = ctx.currentTime;
      const duration = 1.45;

      // Master bus for engine
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.01, now);
      masterGain.gain.linearRampToValueAtTime(0.38, now + 0.25);
      masterGain.gain.exponentialRampToValueAtTime(0.25, now + 0.7);
      masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      masterGain.connect(ctx.destination);
      this.activeSynthGain = masterGain;

      // Lowpass resonant filter for throttle opening & induction roar
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(4.5, now);
      filter.frequency.setValueAtTime(240, now);
      filter.frequency.exponentialRampToValueAtTime(p.filterFreq, now + 0.38);
      filter.frequency.exponentialRampToValueAtTime(380, now + duration);
      filter.connect(masterGain);

      // 1. Sub-Bass Chassis Rumble (Cylinder thump)
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'triangle';
      subOsc.frequency.setValueAtTime(p.baseHz * 0.7, now);
      subOsc.frequency.exponentialRampToValueAtTime(p.peakHz * 0.55, now + 0.38);
      subOsc.frequency.exponentialRampToValueAtTime(p.baseHz * 0.8, now + duration);
      subGain.gain.setValueAtTime(0.45, now);
      subOsc.connect(subGain);
      subGain.connect(masterGain);
      subOsc.start(now);
      subOsc.stop(now + duration);

      // 2. Primary Cylinder Pulse (Sawtooth engine roar)
      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(p.baseHz, now);
      osc1.frequency.exponentialRampToValueAtTime(p.peakHz, now + 0.38);
      osc1.frequency.exponentialRampToValueAtTime(p.baseHz * 1.15, now + duration);
      osc1.connect(filter);
      osc1.start(now);
      osc1.stop(now + duration);

      // 3. Detuned Secondary Cylinder Pulse (Cylinder Rasp & Beat Frequencies)
      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      const detuneRatio = p.cylinders === 8 ? 1.05 : p.cylinders === 12 ? 1.5 : 1.03;
      osc2.frequency.setValueAtTime(p.baseHz * detuneRatio, now);
      osc2.frequency.exponentialRampToValueAtTime(p.peakHz * detuneRatio, now + 0.38);
      osc2.frequency.exponentialRampToValueAtTime(p.baseHz * 1.18, now + duration);
      osc2.connect(filter);
      osc2.start(now);
      osc2.stop(now + duration);

      // 4. Square wave upper harmonic (Mechanical valvetrain chatter)
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'square';
      osc3.frequency.setValueAtTime(p.baseHz * 2, now);
      osc3.frequency.exponentialRampToValueAtTime(p.peakHz * 2, now + 0.38);
      osc3.frequency.exponentialRampToValueAtTime(p.baseHz * 2.2, now + duration);
      gain3.gain.setValueAtTime(0.08 * (0.5 + p.rasp), now);
      osc3.connect(gain3);
      gain3.connect(filter);
      osc3.start(now);
      osc3.stop(now + duration);

      // 5. White Noise Carburetor Intake Rush
      const bufferSize = Math.floor(ctx.sampleRate * 0.5);
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(600, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(p.filterFreq, now + 0.38);
      noiseFilter.Q.setValueAtTime(2.0, now);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.01, now);
      noiseGain.gain.linearRampToValueAtTime(0.09, now + 0.25);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      whiteNoise.start(now);
      whiteNoise.stop(now + 0.55);

      // 6. Overrun Exhaust Burble / Crackle (Deceleration pops)
      const popTimes = [0.76, 0.94, 1.12];
      popTimes.forEach((pt, i) => {
        const popOsc = ctx.createOscillator();
        const popGain = ctx.createGain();
        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(110 - i * 15, now + pt);
        popOsc.frequency.exponentialRampToValueAtTime(35, now + pt + 0.05);

        popGain.gain.setValueAtTime(0.18 + p.rasp * 0.1, now + pt);
        popGain.gain.exponentialRampToValueAtTime(0.001, now + pt + 0.05);

        popOsc.connect(popGain);
        popGain.connect(masterGain);
        popOsc.start(now + pt);
        popOsc.stop(now + pt + 0.05);
      });

      if (onEnded) {
        setTimeout(() => {
          onEnded();
        }, Math.round(duration * 1000));
      }
    } catch {
      onEnded?.();
    }
  }

  /**
   * Authentic Dual-Trumpet Vintage Classic Motorcar Horn
   * Plays classic acoustic minor-third dual trumpet chord (370Hz F#4 + 440Hz A4)
   * with brass harmonics, natural electro-pneumatic diaphragm vibrato, and punchy dual honk!
   */
  public playClassicHorn() {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Play authentic classic dual honk: Beep 1 (170ms) + brief pause + Beep 2 (280ms)
      const honks = [
        { start: 0, duration: 0.17 },
        { start: 0.22, duration: 0.28 },
      ];

      honks.forEach(({ start, duration }) => {
        const hStart = now + start;
        const hEnd = hStart + duration;

        const hornBus = ctx.createGain();
        hornBus.gain.setValueAtTime(0.01, hStart);
        hornBus.gain.linearRampToValueAtTime(0.34, hStart + 0.02); // Punchy brass attack
        hornBus.gain.setValueAtTime(0.32, hEnd - 0.03);
        hornBus.gain.exponentialRampToValueAtTime(0.001, hEnd);
        hornBus.connect(ctx.destination);

        // Low trumpet tone: 370 Hz (F#4)
        const lowTrumpet = ctx.createOscillator();
        lowTrumpet.type = 'sawtooth';
        lowTrumpet.frequency.setValueAtTime(370, hStart);
        // Slight frequency scoop at horn onset
        lowTrumpet.frequency.exponentialRampToValueAtTime(370, hStart + 0.02);

        // High trumpet tone: 440 Hz (A4)
        const highTrumpet = ctx.createOscillator();
        highTrumpet.type = 'sawtooth';
        highTrumpet.frequency.setValueAtTime(440, hStart);
        highTrumpet.frequency.exponentialRampToValueAtTime(440, hStart + 0.02);

        // Sub harmonic warmth (Triangle 185 Hz)
        const subTone = ctx.createOscillator();
        subTone.type = 'triangle';
        subTone.frequency.setValueAtTime(185, hStart);

        // Diaphragm vibrato (LFO at 14Hz simulating vintage mechanical horn reed wobble)
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(14, hStart);
        lfoGain.gain.setValueAtTime(4.0, hStart); // 4Hz modulation depth
        lfo.connect(lowTrumpet.frequency);
        lfo.connect(highTrumpet.frequency);
        lfo.start(hStart);
        lfo.stop(hEnd);

        // Acoustic brass filter
        const brassFilter = ctx.createBiquadFilter();
        brassFilter.type = 'bandpass';
        brassFilter.frequency.setValueAtTime(1100, hStart);
        brassFilter.Q.setValueAtTime(1.8, hStart);

        lowTrumpet.connect(brassFilter);
        highTrumpet.connect(brassFilter);
        subTone.connect(hornBus);
        brassFilter.connect(hornBus);

        lowTrumpet.start(hStart);
        lowTrumpet.stop(hEnd);
        highTrumpet.start(hStart);
        highTrumpet.stop(hEnd);
        subTone.start(hStart);
        subTone.stop(hEnd);
      });
    } catch {}
  }
}

export const sound = new SoundEffects();
