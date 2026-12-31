/**
 * Custom Background Music Player (uses ONLY the user's exact uploaded audio: assets/music.mp3).
 *
 * Features:
 * - Zero AI-generated/synthetic music: plays assets/music.mp3 verbatim.
 * - Sample-accurate gapless looping via Web Audio API AudioBufferSourceNode (with HTMLAudio fallback).
 * - Strict single-instance playback lock (impossible to overlap two copies).
 * - Browser & mobile autoplay compliant: starts ONLY after user gesture (Enter Garden / Play click).
 * - Smooth dynamic volume & warm filter transitions synchronized with the butterfly & 2027 timeline.
 * - Play/Pause, Mute/Unmute, and continuous volume slider.
 */
export class ButterflySoundscape {
  constructor(src = 'assets/music.mp3') {
    this.src = src;
    this.ctx = null;
    this.masterGain = null;
    this.stageGain = null;
    this.filter = null;
    this.buffer = null;
    this.loadingPromise = null;

    this.source = null;
    this.htmlAudio = null;
    this.useFallback = false;

    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.80;
    this.stageLevel = 0.85;
    this.stageFilterHz = 18000;

    // Sample-accurate playback offset tracking for clean pause/resume
    this.startedAtCtx = 0;
    this.offsetSec = 0;
    this.durationSec = 0;
    this.listeners = new Set();
    this._starting = false;
    this._pendingTransition = null;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const state = this.getState();
    for (const fn of this.listeners) {
      try { fn(state); } catch (_) {}
    }
  }

  getState() {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.volume,
      enabled: this.isPlaying && !this.isMuted,
    };
  }

  /** Preload audio bytes quietly before user clicks (no playback!). */
  preload() {
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = fetch(this.src)
      .then((res) => {
        if (!res.ok) throw new Error(`Audio HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((ab) => {
        this._rawBytes = ab;
        return ab;
      })
      .catch((err) => {
        console.warn('WebAudio preload fallback to HTMLAudio:', err);
        this.useFallback = true;
        return null;
      });
    return this.loadingPromise;
  }

  _ensureAudioContext() {
    if (this.ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      this.useFallback = true;
      return false;
    }
    this.ctx = new AC();
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = this.stageFilterHz;
    this.filter.Q.value = 0.55;

    this.stageGain = this.ctx.createGain();
    this.stageGain.gain.value = 0.0001;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0.0 : this.volume;

    this.filter.connect(this.stageGain);
    this.stageGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    return true;
  }

  async _ensureDecodedBuffer() {
    if (this.buffer) return this.buffer;
    if (!this._rawBytes) {
      await this.preload();
    }
    if (!this._rawBytes || !this.ctx) return null;
    try {
      // Slice a fresh copy because decodeAudioData detaches the passed ArrayBuffer
      const copy = this._rawBytes.slice(0);
      this.buffer = await this.ctx.decodeAudioData(copy);
      this.durationSec = this.buffer.duration;
      return this.buffer;
    } catch (err) {
      console.warn('decodeAudioData failed, using HTMLAudio fallback:', err);
      this.useFallback = true;
      return null;
    }
  }

  _ensureHtmlAudio() {
    if (this.htmlAudio) return this.htmlAudio;
    const a = new Audio(this.src);
    a.loop = true;
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    a.volume = this.isMuted ? 0 : this.volume * this.stageLevel;
    a.addEventListener('play', () => { this.isPlaying = true; this._emit(); });
    a.addEventListener('pause', () => { this.isPlaying = false; this._emit(); });
    this.htmlAudio = a;
    return a;
  }

  _stopActiveSource() {
    if (this.source) {
      try {
        this.source.onended = null;
        this.source.stop();
        this.source.disconnect();
      } catch (_) {}
      this.source = null;
    }
  }

  /** Start/resume playback strictly on user gesture (single instance guaranteed). */
  async start() {
    if (this._starting || this.isPlaying) return true;
    this._starting = true;
    try {
      if (!this.useFallback && this._ensureAudioContext()) {
        // Unlock iOS/Android/Chrome audio context immediately inside gesture
        if (this.ctx.state === 'suspended') {
          await this.ctx.resume();
        }
        const buf = await this._ensureDecodedBuffer();
        if (buf && !this.useFallback) {
          this._stopActiveSource();
          if (this.htmlAudio) this.htmlAudio.pause();

          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.loopStart = 0;
          src.loopEnd = buf.duration;
          src.connect(this.filter);

          const startOffset = this.durationSec > 0 ? (this.offsetSec % this.durationSec) : 0;
          this.startedAtCtx = this.ctx.currentTime - startOffset;
          src.start(0, startOffset);
          this.source = src;
          this.isPlaying = true;

          // Gentle velvety fade-in on start
          const now = this.ctx.currentTime;
          this.stageGain.gain.cancelScheduledValues(now);
          this.stageGain.gain.setValueAtTime(Math.max(0.0001, this.stageGain.gain.value), now);
          this.stageGain.gain.linearRampToValueAtTime(this.stageLevel, now + 1.15);
          this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, now, 0.08);
          this._emit();
          return true;
        }
      }

      // Fallback single HTMLAudio element
      this._stopActiveSource();
      const a = this._ensureHtmlAudio();
      a.volume = this.isMuted ? 0 : Math.max(0, Math.min(1, this.volume * this.stageLevel));
      await a.play();
      this.isPlaying = true;
      this._emit();
      return true;
    } catch (err) {
      console.warn('Music playback requires user interaction:', err);
      this.isPlaying = false;
      this._emit();
      return false;
    } finally {
      this._starting = false;
    }
  }

  pause() {
    if (!this.isPlaying && !this.source && (!this.htmlAudio || this.htmlAudio.paused)) return;
    if (this.source && this.ctx) {
      const elapsed = this.ctx.currentTime - this.startedAtCtx;
      this.offsetSec = this.durationSec > 0 ? (elapsed % this.durationSec) : elapsed;
      const now = this.ctx.currentTime;
      this.stageGain.gain.cancelScheduledValues(now);
      this.stageGain.gain.setTargetAtTime(0.0001, now, 0.06);
      const old = this.source;
      this.source = null;
      setTimeout(() => {
        try { old.stop(); old.disconnect(); } catch (_) {}
      }, 140);
    }
    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
    this.isPlaying = false;
    this._emit();
  }

  stop() {
    this.pause();
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.start();
    }
    return this.isPlaying;
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0.0 : this.volume, this.ctx.currentTime, 0.05);
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.isMuted ? 0.0 : Math.max(0, Math.min(1, this.volume * this.stageLevel));
    }
    this._emit();
    return this.isMuted;
  }

  toggleMute() {
    return this.setMuted(!this.isMuted);
  }

  setVolume(val) {
    const v = Math.max(0, Math.min(1, Number(val)));
    this.volume = Number.isFinite(v) ? v : 0.8;
    if (this.volume > 0.005 && this.isMuted) {
      this.isMuted = false;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0.0 : this.volume, this.ctx.currentTime, 0.05);
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = this.isMuted ? 0.0 : Math.max(0, Math.min(1, this.volume * this.stageLevel));
    }
    this._emit();
    return this.volume;
  }

  /**
   * Subtle musical swell & warmth filter synced smoothly to the visual animation timeline.
   * Preserves the user's exact song while giving emotional lift at the giant butterfly reveal!
   */
  syncStage(stageName) {
    if (this._lastStage === stageName) return;
    this._lastStage = stageName;

    let targetGain = 0.84;
    let targetHz = 16000;
    let timeConst = 0.9;

    switch (stageName) {
      case 'garden':
        targetGain = 0.72;
        targetHz = 10500;
        timeConst = 1.1;
        break;
      case 'gather':
        targetGain = 0.82;
        targetHz = 14500;
        timeConst = 0.8;
        break;
      case 'spiral':
        targetGain = 0.90;
        targetHz = 17500;
        timeConst = 0.7;
        break;
      case 'transition':
        // Emotional breath right as countdown/formation hits zero!
        targetGain = 0.98;
        targetHz = 20000;
        timeConst = 0.45;
        break;
      case 'giant':
        // Peak clarity & emotional fullness when the giant butterfly appears!
        targetGain = 1.00;
        targetHz = 20000;
        timeConst = 0.6;
        break;
      case 'flight':
        targetGain = 0.96;
        targetHz = 19500;
        timeConst = 0.8;
        break;
      case 'release':
        targetGain = 0.95;
        targetHz = 20000;
        timeConst = 0.8;
        break;
    }

    this.stageLevel = targetGain;
    this.stageFilterHz = targetHz;

    if (this.ctx && this.stageGain && this.filter && this.isPlaying) {
      const now = this.ctx.currentTime;
      this.stageGain.gain.cancelScheduledValues(now);
      if (stageName === 'transition') {
        // Gentle lyrical dip-and-bloom transition into the giant butterfly arrival
        const cur = Math.max(0.05, this.stageGain.gain.value);
        this.stageGain.gain.setValueAtTime(cur, now);
        this.stageGain.gain.linearRampToValueAtTime(0.68, now + 0.35);
        this.stageGain.gain.linearRampToValueAtTime(1.00, now + 1.45);
      } else {
        this.stageGain.gain.setTargetAtTime(targetGain, now, timeConst);
      }
      this.filter.frequency.setTargetAtTime(targetHz, now, timeConst);
    }

    if (this.htmlAudio) {
      this.htmlAudio.volume = this.isMuted ? 0 : Math.max(0, Math.min(1, this.volume * targetGain));
    }
  }
}
