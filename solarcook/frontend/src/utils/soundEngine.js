/**
 * SolarCook Web Audio Telemetry Synthesizer
 * Grounded in Silva et al. (2025) Solar Box Cooker Telemetry Interface
 *
 * Zero-dependency Web Audio API hardware synthesis engine providing tactile
 * acoustic feedback for parameter exploration, cloud perturbation, meal commits,
 * and viva defense choreography transitions.
 *
 * 100% offline-ready, runs in PWA mode, persists mute state in localStorage,
 * and gracefully no-ops in headless test environments.
 */

const STORAGE_KEY = 'solarcook_audio_muted';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuteState();
    this.listeners = new Set();
    this.lastTickTime = 0;
  }

  _loadMuteState() {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      return stored === 'true';
    } catch {
      return false;
    }
  }

  _saveMuteState(muted) {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, muted ? 'true' : 'false');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  _initContext() {
    if (typeof window === 'undefined') return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      return this.ctx;
    } catch {
      return null;
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this._saveMuteState(this.muted);
    this._notifyListeners();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this._initContext();
      this.playTick(true); // Confirmation sound
    }
    return this.muted;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  _notifyListeners() {
    this.listeners.forEach((listener) => {
      try {
        listener(this.muted);
      } catch {
        // Safe dispatch
      }
    });
  }

  /**
   * Ultra-subtle 4 ms filtered click (1200 Hz sine burst, gain 0.025)
   * Triggered when scrubbing physical sliders (food mass, insulation, steel, households, CAD).
   */
  playTick(bypassThrottle = false) {
    if (this.muted) return;
    const nowMs = Date.now();
    // Throttle slider scrubbing clicks to prevent audio buffer congestion
    if (!bypassThrottle && nowMs - this.lastTickTime < 35) {
      return;
    }
    this.lastTickTime = nowMs;

    const ctx = this._initContext();
    if (!ctx) return;

    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, t);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, t);
      filter.Q.setValueAtTime(3.0, t);

      gain.gain.setValueAtTime(0.025, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.004);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.006);

      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    } catch {
      // Ignore audio synthesis errors gracefully
    }
  }

  /**
   * Soft low-pass sweep:
   * 440 Hz -> 220 Hz when cloud drop engages (interruption dip);
   * 220 Hz -> 520 Hz when clear sky restores, gain 0.04.
   */
  playCloudPerturbation(active) {
    if (this.muted) return;
    const ctx = this._initContext();
    if (!ctx) return;

    try {
      const t = ctx.currentTime;
      const duration = 0.22; // 220 ms
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';

      if (active) {
        // Cloud drops down
        osc.frequency.setValueAtTime(440, t);
        osc.frequency.exponentialRampToValueAtTime(220, t + duration);
      } else {
        // Clear sky restores
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.exponentialRampToValueAtTime(520, t + duration);
      }

      // Smooth gain envelope (attack 10ms, decay to 0)
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.04, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + duration + 0.01);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    } catch {
      // Safe no-op
    }
  }

  /**
   * Warm harmonic major-ninth chime (C5 - E5 - G5 - B5 - D6)
   * Soft exponential decay over 650 ms, gain 0.05.
   * Triggered when a solar meal is logged to SQLite.
   */
  playMealLoggedChord() {
    if (this.muted) return;
    const ctx = this._initContext();
    if (!ctx) return;

    try {
      const t = ctx.currentTime;
      const notes = [
        { freq: 523.25, delay: 0.00 },  // C5
        { freq: 659.25, delay: 0.025 }, // E5
        { freq: 783.99, delay: 0.05 },  // G5
        { freq: 987.77, delay: 0.075 }, // B5
        { freq: 1174.66, delay: 0.10 }, // D6
      ];
      const duration = 0.65; // 650 ms

      notes.forEach(({ freq, delay }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + delay);

        const noteStart = t + delay;
        const noteEnd = noteStart + duration;

        gain.gain.setValueAtTime(0.0001, noteStart);
        gain.gain.linearRampToValueAtTime(0.012, noteStart + 0.02); // ~0.05 total gain across 5 notes
        gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(noteStart);
        osc.stop(noteEnd + 0.01);

        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      });
    } catch {
      // Safe no-op
    }
  }

  /**
   * Crisp dual-tone telemetry blip (587.33 Hz -> 880 Hz, 90 ms, gain 0.03)
   * Triggered when advancing stages in Viva Choreography Mode.
   */
  playVivaStepTransition() {
    if (this.muted) return;
    const ctx = this._initContext();
    if (!ctx) return;

    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      // Step 1: D5 (587.33 Hz) for 45ms
      osc.frequency.setValueAtTime(587.33, t);
      // Step 2: A5 (880.00 Hz) for 45ms
      osc.frequency.setValueAtTime(880.0, t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.03, t + 0.008);
      gain.gain.setValueAtTime(0.03, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.10);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    } catch {
      // Safe no-op
    }
  }

  playClick() {
    this.playTick(true);
  }

  playSuccess() {
    this.playMealLoggedChord();
  }

  playCloudDrop(active = true) {
    this.playCloudPerturbation(active);
  }
}

export const soundEngine = new SoundEngine();

export const playTick = () => soundEngine.playTick();
export const playCloudPerturbation = (active) => soundEngine.playCloudPerturbation(active);
export const playMealLoggedChord = () => soundEngine.playMealLoggedChord();
export const playVivaStepTransition = () => soundEngine.playVivaStepTransition();
export const toggleSoundMute = () => soundEngine.toggleMute();
export const isSoundMuted = () => soundEngine.isMuted();
export const subscribeSoundMute = (listener) => soundEngine.subscribe(listener);

export default soundEngine;
