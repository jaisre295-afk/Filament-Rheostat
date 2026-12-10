(function (FR) {
  // 4-bar harmonic progressions per tier (frequencies in Hz)
  const SOUNDTRACK_TIERS = Object.freeze({
    1: {
      // CH-01..03 & Menu: 116 BPM Cyberpunk / Synthwave Groove (A minor)
      bpm: 116,
      bars: [
        { bass: 55.0, pad: [220.0, 261.63, 329.63], arp: [440.0, 523.25, 659.25, 523.25, 783.99, 659.25, 523.25, 440.0] },
        { bass: 43.65, pad: [174.61, 220.0, 261.63], arp: [349.23, 440.0, 523.25, 440.0, 659.25, 523.25, 440.0, 349.23] },
        { bass: 49.0, pad: [196.0, 246.94, 293.66], arp: [392.0, 493.88, 587.33, 493.88, 783.99, 587.33, 493.88, 392.0] },
        { bass: 41.2, pad: [164.81, 196.0, 246.94], arp: [329.63, 392.0, 493.88, 392.0, 659.25, 493.88, 392.0, 329.63] },
      ],
      doubleHat: false,
    },
    2: {
      // CH-04..07: 124 BPM Driving Industrial Electronic (D minor)
      bpm: 124,
      bars: [
        { bass: 73.42, pad: [293.66, 349.23, 440.0], arp: [587.33, 698.46, 880.0, 698.46, 1046.5, 880.0, 698.46, 587.33] },
        { bass: 58.27, pad: [233.08, 293.66, 349.23], arp: [466.16, 587.33, 698.46, 587.33, 880.0, 698.46, 587.33, 466.16] },
        { bass: 65.41, pad: [261.63, 329.63, 392.0], arp: [523.25, 659.25, 783.99, 659.25, 987.77, 783.99, 659.25, 523.25] },
        { bass: 55.0, pad: [220.0, 277.18, 329.63], arp: [440.0, 554.37, 659.25, 554.37, 880.0, 659.25, 554.37, 440.0] },
      ],
      doubleHat: true,
    },
    3: {
      // CH-08..10: 132 BPM High-Energy Sci-Fi Climax (E Phrygian)
      bpm: 132,
      bars: [
        { bass: 82.41, pad: [329.63, 392.0, 493.88], arp: [659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 698.46, 659.25] },
        { bass: 87.31, pad: [349.23, 440.0, 523.25], arp: [698.46, 880.0, 1046.5, 1174.66, 1046.5, 880.0, 698.46, 659.25] },
        { bass: 98.0, pad: [392.0, 493.88, 587.33], arp: [783.99, 987.77, 1174.66, 987.77, 783.99, 698.46, 659.25, 587.33] },
        { bass: 73.42, pad: [293.66, 349.23, 440.0], arp: [587.33, 698.46, 880.0, 987.77, 880.0, 698.46, 587.33, 493.88] },
      ],
      doubleHat: true,
    },
  });

  /**
   * Procedural Web Audio synthesizer for vacuum-tube ambience, sample-accurate
   * sci-fi electronic soundtrack, and rate-limited gameplay sound effects.
   */
  class AudioManager {
    constructor(settingsManager) {
      this._settings = settingsManager;
      this._ctx = null;
      this._masterGain = null;
      this._ambienceGain = null;
      this._musicGain = null;
      this._sfxGain = null;
      this._noiseBuffer = null;
      this._humRunning = false;

      this._musicTier = 1;
      this._stepIndex = 0; // 0..63 across 4 bars of 16th notes
      this._nextNoteTime = 0;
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
        limiter.threshold.value = -12;
        limiter.knee.value = 16;
        limiter.ratio.value = 6;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.12;

        this._ambienceGain.connect(this._masterGain);
        this._musicGain.connect(this._masterGain);
        this._sfxGain.connect(this._masterGain);
        this._masterGain.connect(limiter);
        limiter.connect(this._ctx.destination);

        this._noiseBuffer = this._createNoiseBuffer();
        this._applyVolumes(this._settings.getAll());
        this._startTubeHum();
        this._startMusicSequencer();
      }

      if (this._ctx && this._ctx.state === 'suspended') {
        this._ctx.resume().catch(() => {});
      }
    }

    _createNoiseBuffer() {
      const length = this._ctx.sampleRate * 0.5;
      const buffer = this._ctx.createBuffer(1, length, this._ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setMusicTierForChamber(chamberId = 1) {
      const nextTier = chamberId >= 8 ? 3 : chamberId >= 4 ? 2 : 1;
      if (this._musicTier !== nextTier) {
        this._musicTier = nextTier;
        this._stepIndex = 0;
        if (this._ctx) {
          this._nextNoteTime = this._ctx.currentTime + 0.05;
        }
      }
    }

    _applyVolumes(cfg) {
      if (!this._ctx || !this._masterGain) return;
      const now = this._ctx.currentTime;
      const master = cfg.muted ? 0 : cfg.masterVolume / 100;
      this._masterGain.gain.setTargetAtTime(master, now, 0.03);
      this._ambienceGain.gain.setTargetAtTime((cfg.ambienceVolume / 100) * 0.06, now, 0.05);
      this._musicGain.gain.setTargetAtTime((cfg.ambienceVolume / 100) * 0.32, now, 0.05);
      this._sfxGain.gain.setTargetAtTime((cfg.sfxVolume / 100) * 0.36, now, 0.03);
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
      humFilter.frequency.value = 200;

      const subGain = this._ctx.createGain();
      subGain.gain.value = 0.22;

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
      this._nextNoteTime = this._ctx.currentTime + 0.05;
      this._musicTimer = setInterval(() => this._scheduleAhead(), 35);
    }

    _scheduleAhead() {
      if (!this._ctx || !this._musicGain || this._ctx.state !== 'running') return;
      const tier = SOUNDTRACK_TIERS[this._musicTier] || SOUNDTRACK_TIERS[1];
      const stepDur = 60 / tier.bpm / 4; // 16th note duration

      if (this._nextNoteTime < this._ctx.currentTime - 0.2) {
        this._nextNoteTime = this._ctx.currentTime + 0.04;
      }

      while (this._nextNoteTime < this._ctx.currentTime + 0.12) {
        this._scheduleStep(this._stepIndex, this._nextNoteTime, stepDur, tier);
        this._nextNoteTime += stepDur;
        this._stepIndex = (this._stepIndex + 1) % 64;
      }
    }

    _scheduleStep(step, time, stepDur, tier) {
      if (this._settings.get('muted') || this._settings.get('ambienceVolume') === 0) return;

      const barIndex = Math.floor(step / 16);
      const stepInBar = step % 16;
      const bar = tier.bars[barIndex];

      // 1. Kick drum (4-on-the-floor + syncopated pickup on tier 2/3)
      if (stepInBar % 4 === 0 || (this._musicTier >= 2 && stepInBar === 14)) {
        this._playKick(time);
      }

      // 2. Snare / Clap on beats 2 & 4
      if (stepInBar === 4 || stepInBar === 12) {
        this._playSnare(time);
      }

      // 3. Crisp Hi-Hat (off-beats, or driving 16ths in higher tiers)
      if (stepInBar % 2 === 1 || (tier.doubleHat && stepInBar % 4 === 2)) {
        this._playHiHat(time, stepInBar % 4 === 2 ? 0.09 : 0.055);
      }

      // 4. Driving Synthwave Bassline (8th-note pulse)
      if (stepInBar % 2 === 0) {
        const octaveMult = stepInBar % 4 === 2 ? 2 : 1;
        this._playBass(time, bar.bass * octaveMult, stepDur * 1.7);
      }

      // 5. Energetic Arpeggiated Synth Lead (8th-note pattern)
      if (stepInBar % 2 === 0) {
        const arpNote = bar.arp[(stepInBar / 2) % bar.arp.length];
        this._playLeadArp(time, arpNote, stepDur * 1.6);
      }

      // 6. Atmospheric Pad Chord on downbeat of each bar
      if (stepInBar === 0) {
        this._playPadChord(time, bar.pad, stepDur * 15.5);
      }
    }

    _playKick(time) {
      const osc = this._ctx.createOscillator();
      const gain = this._ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, time);
      osc.frequency.exponentialRampToValueAtTime(40, time + 0.11);

      gain.gain.setValueAtTime(0.42, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

      osc.connect(gain);
      gain.connect(this._musicGain);
      osc.start(time);
      osc.stop(time + 0.17);
    }

    _playSnare(time) {
      if (this._noiseBuffer) {
        const noise = this._ctx.createBufferSource();
        noise.buffer = this._noiseBuffer;

        const filter = this._ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1850, time);
        filter.Q.value = 1.1;

        const gain = this._ctx.createGain();
        gain.gain.setValueAtTime(0.16, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this._musicGain);
        noise.start(time);
        noise.stop(time + 0.14);
      }

      const body = this._ctx.createOscillator();
      const bodyGain = this._ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(195, time);
      body.frequency.exponentialRampToValueAtTime(95, time + 0.07);
      bodyGain.gain.setValueAtTime(0.14, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      body.connect(bodyGain);
      bodyGain.connect(this._musicGain);
      body.start(time);
      body.stop(time + 0.09);
    }

    _playHiHat(time, peak) {
      if (!this._noiseBuffer) return;
      const noise = this._ctx.createBufferSource();
      noise.buffer = this._noiseBuffer;

      const filter = this._ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6800, time);

      const gain = this._ctx.createGain();
      gain.gain.setValueAtTime(peak, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this._musicGain);
      noise.start(time);
      noise.stop(time + 0.05);
    }

    _playBass(time, freq, dur) {
      const osc = this._ctx.createOscillator();
      const filter = this._ctx.createBiquadFilter();
      const gain = this._ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(180, time);
      filter.frequency.exponentialRampToValueAtTime(680, time + 0.025);
      filter.frequency.exponentialRampToValueAtTime(210, time + dur);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.24, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _playLeadArp(time, freq, dur) {
      const osc = this._ctx.createOscillator();
      const filter = this._ctx.createBiquadFilter();
      const gain = this._ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, time);
      filter.frequency.exponentialRampToValueAtTime(850, time + dur);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.11, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this._musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    _playPadChord(time, freqs, dur) {
      const filter = this._ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(950, time);

      const gain = this._ctx.createGain();
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.075, time + 0.35);
      gain.gain.setValueAtTime(0.065, time + dur - 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      filter.connect(gain);
      gain.connect(this._musicGain);

      for (const f of freqs) {
        const osc = this._ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, time);
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + dur + 0.04);
      }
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
      this._tone({ freqStart: jitter, freqEnd: 95, duration: 0.032, type: 'sine', gainPeak: 0.14 });
    }

    playJump() {
      if (!this._canPlay('jump', 100)) return;
      this._tone({ freqStart: 310, freqEnd: 640, duration: 0.09, type: 'sine', gainPeak: 0.28 });
    }

    playLand() {
      if (!this._canPlay('land', 120)) return;
      this._tone({ freqStart: 145, freqEnd: 62, duration: 0.065, type: 'sine', gainPeak: 0.24 });
    }

    playRheostatAdjust(isIncrease) {
      if (!this._canPlay('rheostat', 85)) return;
      this._tone({
        freqStart: isIncrease ? 540 : 760,
        freqEnd: isIncrease ? 420 : 880,
        duration: 0.045,
        type: 'triangle',
        gainPeak: 0.3,
      });
    }

    playConveyorHum(speedRatio = 0.5) {
      if (!this._canPlay('conveyor', 220)) return;
      const pitch = 130 + speedRatio * 120;
      this._tone({ freqStart: pitch, freqEnd: pitch * 1.05, duration: 0.07, type: 'sawtooth', gainPeak: 0.07 });
    }

    playLaserWarning() {
      if (!this._canPlay('laser_warn', 1100)) return;
      this._tone({ freqStart: 1050, freqEnd: 980, duration: 0.05, type: 'sine', gainPeak: 0.14 });
      this._tone({ freqStart: 1050, freqEnd: 980, duration: 0.05, type: 'sine', gainPeak: 0.14, delay: 0.08 });
    }

    playOverheatWarning() {
      if (!this._canPlay('overheat_warn', 1100)) return;
      this._tone({ freqStart: 420, freqEnd: 510, duration: 0.08, type: 'triangle', gainPeak: 0.16 });
    }

    playFailure() {
      if (!this._canPlay('failure', 300)) return;
      this._tone({ freqStart: 340, freqEnd: 75, duration: 0.28, type: 'sawtooth', gainPeak: 0.34 });
    }

    playCheckpointChime() {
      if (!this._canPlay('checkpoint', 300)) return;
      this._tone({ freqStart: 740, freqEnd: 740, duration: 0.08, type: 'sine', gainPeak: 0.28 });
      this._tone({ freqStart: 1046, freqEnd: 1046, duration: 0.12, type: 'sine', gainPeak: 0.3, delay: 0.075 });
    }

    playSkinSelect() {
      if (!this._canPlay('skin', 80)) return;
      this._tone({ freqStart: 620, freqEnd: 880, duration: 0.075, type: 'triangle', gainPeak: 0.28 });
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
          gainPeak: 0.26,
          delay: idx * 0.085,
        });
      });
    }

    playVictoryFanfare() {
      if (!this._canPlay('victory', 800)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
      notes.forEach((n, idx) => {
        this._tone({
          freqStart: n,
          freqEnd: n,
          duration: idx === notes.length - 1 ? 0.42 : 0.18,
          type: idx >= 3 ? 'triangle' : 'sine',
          gainPeak: 0.25,
          delay: idx * 0.095,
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
