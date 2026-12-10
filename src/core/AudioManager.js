(function (FR) {
  const MUSIC_VARIATIONS = Object.freeze({
    1: {
      // Intake & Amplifier Wing (CH-01..03, Menu): Warm A-minor thermionic pad
      intervalMs: 720,
      notes: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 196.0],
      bass: 110.0,
      wave: 'sine',
    },
    2: {
      // Power Bank & Vault (CH-04..07): Deeper D-Dorian pulse
      intervalMs: 600,
      notes: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 261.63],
      bass: 146.83,
      wave: 'triangle',
    },
    3: {
      // Oscillator Core & Master Transformer (CH-08..10): Intense E-Phrygian drive
      intervalMs: 480,
      notes: [329.63, 349.23, 493.88, 523.25, 440.0, 392.0, 349.23, 246.94],
      bass: 164.81,
      wave: 'triangle',
    },
  });

  /**
   * Procedural Web Audio synthesizer for vacuum-tube hum, progressive laboratory
   * background music, and rate-limited gameplay sound effects.
   */
  class AudioManager {
    constructor(settingsManager) {
      this._settings = settingsManager;
      this._ctx = null;
      this._masterGain = null;
      this._ambienceGain = null;
      this._musicGain = null;
      this._sfxGain = null;
      this._humRunning = false;

      this._musicTier = 1;
      this._musicStep = 0;
      this._musicTimer = null;
      this._lastPlayed = new Map();

      this._settings.subscribe((cfg) => this._applyVolumes(cfg));
    }

    unlock() {
      if (!this._ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        this._ctx = new AudioCtx();
        this._masterGain = this._ctx.createGain();
        this._ambienceGain = this._ctx.createGain();
        this._musicGain = this._ctx.createGain();
        this._sfxGain = this._ctx.createGain();

        const limiter = this._ctx.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.knee.value = 18;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.12;

        this._ambienceGain.connect(this._masterGain);
        this._musicGain.connect(this._masterGain);
        this._sfxGain.connect(this._masterGain);
        this._masterGain.connect(limiter);
        limiter.connect(this._ctx.destination);

        this._applyVolumes(this._settings.getAll());
        this._startTubeHum();
        this._startMusicSequencer();
      }

      if (this._ctx && this._ctx.state === 'suspended') {
        this._ctx.resume().catch(() => {});
      }
    }

    setMusicTierForChamber(chamberId = 1) {
      const nextTier = chamberId >= 8 ? 3 : chamberId >= 4 ? 2 : 1;
      if (this._musicTier !== nextTier) {
        this._musicTier = nextTier;
        this._musicStep = 0;
        if (this._ctx) {
          this._startMusicSequencer();
        }
      }
    }

    _applyVolumes(cfg) {
      if (!this._ctx || !this._masterGain) return;
      const now = this._ctx.currentTime;
      const master = cfg.muted ? 0 : cfg.masterVolume / 100;
      this._masterGain.gain.setTargetAtTime(master, now, 0.03);
      this._ambienceGain.gain.setTargetAtTime((cfg.ambienceVolume / 100) * 0.09, now, 0.05);
      this._musicGain.gain.setTargetAtTime((cfg.ambienceVolume / 100) * 0.18, now, 0.06);
      this._sfxGain.gain.setTargetAtTime((cfg.sfxVolume / 100) * 0.34, now, 0.03);
    }

    _canPlay(key, cooldownMs) {
      if (!this._ctx || !this._sfxGain || this._settings.get('muted')) return false;
      const now = performance.now();
      const prev = this._lastPlayed.get(key) || 0;
      if (now - prev < cooldownMs) return false;
      this._lastPlayed.set(key, now);
      return true;
    }

    _startTubeHum() {
      if (!this._ctx || this._humRunning) return;
      this._humRunning = true;

      const osc60 = this._ctx.createOscillator();
      osc60.type = 'sine';
      osc60.frequency.value = 60;

      const osc120 = this._ctx.createOscillator();
      osc120.type = 'triangle';
      osc120.frequency.value = 120;

      const humFilter = this._ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 220;

      const subGain = this._ctx.createGain();
      subGain.gain.value = 0.25;

      osc60.connect(humFilter);
      osc120.connect(subGain);
      subGain.connect(humFilter);
      humFilter.connect(this._ambienceGain);

      osc60.start();
      osc120.start();
    }

    _startMusicSequencer() {
      if (this._musicTimer) {
        clearInterval(this._musicTimer);
        this._musicTimer = null;
      }
      const variation = MUSIC_VARIATIONS[this._musicTier] || MUSIC_VARIATIONS[1];
      this._musicTimer = setInterval(() => this._playMusicStep(variation), variation.intervalMs);
    }

    _playMusicStep(variation) {
      if (!this._ctx || !this._musicGain || this._ctx.state !== 'running') return;
      if (this._settings.get('muted') || this._settings.get('ambienceVolume') === 0) return;

      const now = this._ctx.currentTime;
      const freq = variation.notes[this._musicStep % variation.notes.length];

      // Soft melodic pad note
      const osc = this._ctx.createOscillator();
      const filter = this._ctx.createBiquadFilter();
      const gain = this._ctx.createGain();

      osc.type = variation.wave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);

      const dur = (variation.intervalMs / 1000) * 1.45;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._musicGain);

      osc.start(now);
      osc.stop(now + dur + 0.04);

      // Subtle bass root every 4 steps
      if (this._musicStep % 4 === 0) {
        const bassOsc = this._ctx.createOscillator();
        const bassGain = this._ctx.createGain();
        bassOsc.type = 'sine';
        bassOsc.frequency.setValueAtTime(variation.bass, now);
        bassGain.gain.setValueAtTime(0.001, now);
        bassGain.gain.linearRampToValueAtTime(0.24, now + 0.12);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 1.8);
        bassOsc.connect(bassGain);
        bassGain.connect(this._musicGain);
        bassOsc.start(now);
        bassOsc.stop(now + dur * 1.85);
      }

      this._musicStep = (this._musicStep + 1) % variation.notes.length;
    }

    _tone({ freqStart, freqEnd, duration = 0.08, type = 'triangle', gainPeak = 0.3, delay = 0 }) {
      if (!this._ctx || !this._sfxGain) return;
      const start = this._ctx.currentTime + delay;
      const osc = this._ctx.createOscillator();
      const gain = this._ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, start);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
      }

      gain.gain.setValueAtTime(gainPeak, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(this._sfxGain);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playRelayClick(pitch = 680) {
      if (!this._canPlay(`click_${pitch}`, 35)) return;
      this._tone({ freqStart: pitch, freqEnd: 160, duration: 0.048, type: 'triangle', gainPeak: 0.35 });
    }

    playFootstep() {
      if (!this._canPlay('footstep', 190)) return;
      const jitter = 210 + Math.random() * 50;
      this._tone({ freqStart: jitter, freqEnd: 95, duration: 0.032, type: 'sine', gainPeak: 0.12 });
    }

    playJump() {
      if (!this._canPlay('jump', 100)) return;
      this._tone({ freqStart: 310, freqEnd: 640, duration: 0.09, type: 'sine', gainPeak: 0.25 });
    }

    playLand() {
      if (!this._canPlay('land', 120)) return;
      this._tone({ freqStart: 145, freqEnd: 62, duration: 0.065, type: 'sine', gainPeak: 0.22 });
    }

    playRheostatAdjust(isIncrease) {
      if (!this._canPlay('rheostat', 85)) return;
      this._tone({
        freqStart: isIncrease ? 540 : 760,
        freqEnd: isIncrease ? 420 : 880,
        duration: 0.045,
        type: 'triangle',
        gainPeak: 0.28,
      });
    }

    playConveyorHum(speedRatio = 0.5) {
      if (!this._canPlay('conveyor', 220)) return;
      const pitch = 130 + speedRatio * 120;
      this._tone({ freqStart: pitch, freqEnd: pitch * 1.05, duration: 0.07, type: 'sawtooth', gainPeak: 0.06 });
    }

    playLaserWarning() {
      if (!this._canPlay('laser_warn', 1100)) return;
      this._tone({ freqStart: 1050, freqEnd: 980, duration: 0.05, type: 'sine', gainPeak: 0.12 });
      this._tone({ freqStart: 1050, freqEnd: 980, duration: 0.05, type: 'sine', gainPeak: 0.12, delay: 0.08 });
    }

    playOverheatWarning() {
      if (!this._canPlay('overheat_warn', 1100)) return;
      this._tone({ freqStart: 420, freqEnd: 510, duration: 0.08, type: 'triangle', gainPeak: 0.14 });
    }

    playFailure() {
      if (!this._canPlay('failure', 300)) return;
      this._tone({ freqStart: 340, freqEnd: 75, duration: 0.28, type: 'sawtooth', gainPeak: 0.32 });
    }

    playCheckpointChime() {
      if (!this._canPlay('checkpoint', 300)) return;
      this._tone({ freqStart: 740, freqEnd: 740, duration: 0.08, type: 'sine', gainPeak: 0.26 });
      this._tone({ freqStart: 1046, freqEnd: 1046, duration: 0.12, type: 'sine', gainPeak: 0.28, delay: 0.075 });
    }

    playSkinSelect() {
      if (!this._canPlay('skin', 80)) return;
      this._tone({ freqStart: 620, freqEnd: 880, duration: 0.075, type: 'triangle', gainPeak: 0.26 });
    }

    playLevelComplete() {
      if (!this._canPlay('complete', 500)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this._tone({
          freqStart: n,
          freqEnd: n,
          duration: 0.16,
          type: 'sine',
          gainPeak: 0.24,
          delay: idx * 0.085,
        });
      });
    }

    destroy() {
      if (this._musicTimer) {
        clearInterval(this._musicTimer);
        this._musicTimer = null;
      }
      this._lastPlayed.clear();
      if (this._ctx && this._ctx.state !== 'closed') {
        this._ctx.close().catch(() => {});
      }
      this._ctx = null;
    }
  }

  FR.AudioManager = AudioManager;
})(window.FR = window.FR || {});
