(function () {
  window.FilamentApp = window.FilamentApp || {};

  class LabAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.humGain = null;
      this.humOsc = null;
      this.masterGain = null;
      this.musicTimer = null;
      this.musicStep = 0;
      this.musicTier = 1;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.enabled ? 0.35 : 0;
        this.masterGain.connect(this.ctx.destination);
        this.startAmbientHum();
        this.startMusicLoop();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    setMusicTier(tier) {
      this.musicTier = Math.max(1, Math.min(3, tier || 1));
    }

    startMusicLoop() {
      if (this.musicTimer) return;
      const bassNotes = [55, 55, 65.41, 49, 55, 73.42, 65.41, 49];
      const arpNotes = [220, 261.63, 329.63, 392, 440, 392, 329.63, 261.63];

      const tick = () => {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        if (this.ctx.state !== "running") return;

        const step = this.musicStep % 8;
        const tier = this.musicTier;
        const bass = bassNotes[step];
        const arp = arpNotes[(step + (tier - 1) * 2) % arpNotes.length];

        // Synth bass pulse (all tiers)
        this.playTone({
          freq: bass * (tier === 3 ? 1.122 : 1),
          endFreq: bass * 0.96,
          duration: 0.22,
          type: tier >= 2 ? "sawtooth" : "triangle",
          volume: 0.055,
          attack: 0.01,
        });

        // Crystalline scientific synth arpeggio (all tiers)
        this.playTone({
          freq: arp * (tier === 3 ? 1.25 : 1),
          duration: 0.14,
          type: "sine",
          volume: 0.032,
          attack: 0.01,
        });

        // Tier 2 & 3: kick drum on even beats
        if (tier >= 2 && step % 2 === 0) {
          this.playTone({
            freq: 140,
            endFreq: 42,
            duration: 0.11,
            type: "sine",
            volume: 0.075,
            attack: 0.004,
          });
        }

        // Tier 3: energetic high-register lead shimmer
        if (tier >= 3 && step % 2 === 1) {
          this.playTone({
            freq: arp * 2,
            duration: 0.1,
            type: "triangle",
            volume: 0.025,
            attack: 0.008,
          });
        }

        this.musicStep++;
      };

      this.musicTimer = setInterval(tick, 240);
    }

    startAmbientHum() {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.value = 58;
      filter.type = "lowpass";
      filter.frequency.value = 140;
      gain.gain.value = 0.035;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();

      this.humOsc = osc;
      this.humGain = gain;
    }

    setVoltageHum(voltage) {
      if (!this.ctx || !this.humOsc || !this.humGain) return;
      const norm = Math.max(0, Math.min(1, voltage / 100));
      const now = this.ctx.currentTime;
      this.humOsc.frequency.setTargetAtTime(52 + norm * 38, now, 0.08);
      this.humGain.gain.setTargetAtTime(0.02 + norm * 0.035, now, 0.08);
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.enabled ? 0.35 : 0, this.ctx.currentTime, 0.04);
      }
      return this.enabled;
    }

    playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", volume = 0.16, attack = 0.008 }) {
      if (!this.enabled || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    click() {
      this.playTone({ freq: 520, endFreq: 180, duration: 0.055, type: "triangle", volume: 0.12 });
    }

    jump(voltage = 60) {
      const pitch = 210 + voltage * 1.4;
      this.playTone({ freq: pitch, endFreq: pitch * 1.85, duration: 0.15, type: "sine", volume: 0.13 });
    }

    land(intensity = 0.6) {
      const vol = Math.min(0.18, 0.06 + intensity * 0.1);
      this.playTone({ freq: 115, endFreq: 48, duration: 0.09, type: "triangle", volume: vol });
    }

    step() {
      this.playTone({ freq: 190 + Math.random() * 40, endFreq: 95, duration: 0.04, type: "triangle", volume: 0.045 });
    }

    dialTick(isCyan = false) {
      const base = isCyan ? 660 : 480;
      this.playTone({ freq: base, endFreq: base * 0.72, duration: 0.045, type: "sine", volume: 0.09 });
    }

    checkpoint() {
      this.playTone({ freq: 523.25, duration: 0.14, type: "sine", volume: 0.13 });
      setTimeout(() => {
        this.playTone({ freq: 659.25, duration: 0.16, type: "triangle", volume: 0.12 });
      }, 70);
      setTimeout(() => {
        this.playTone({ freq: 783.99, duration: 0.24, type: "sine", volume: 0.11 });
      }, 145);
    }

    laserWarning() {
      this.playTone({ freq: 740, endFreq: 520, duration: 0.09, type: "sine", volume: 0.07 });
    }

    coil(power = 1) {
      this.playTone({ freq: 180, endFreq: 680 * power, duration: 0.24, type: "sawtooth", volume: 0.1 });
      this.playTone({ freq: 360, endFreq: 960, duration: 0.18, type: "sine", volume: 0.12 });
    }

    collect() {
      this.playTone({ freq: 660, duration: 0.11, type: "sine", volume: 0.14 });
      setTimeout(() => {
        this.playTone({ freq: 990, duration: 0.18, type: "triangle", volume: 0.12 });
      }, 65);
    }

    relay() {
      this.playTone({ freq: 330, endFreq: 660, duration: 0.16, type: "triangle", volume: 0.15 });
      setTimeout(() => {
        this.playTone({ freq: 784, duration: 0.28, type: "sine", volume: 0.14 });
      }, 80);
    }

    zap() {
      this.playTone({ freq: 160, endFreq: 48, duration: 0.22, type: "sawtooth", volume: 0.18 });
    }

    valveOpen() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        setTimeout(() => {
          this.playTone({ freq: f, duration: 0.28, type: "triangle", volume: 0.12 });
        }, idx * 75);
      });
    }
  }

  window.FilamentApp.audio = new LabAudio();
})();
