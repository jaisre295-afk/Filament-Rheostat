(function (FR) {
  /**
   * Procedural Web Audio synthesizer for vacuum-tube hum and mechanical relay clicks.
   * Activates cleanly on first user gesture to respect browser autoplay policies.
   */
  class AudioManager {
  constructor(settingsManager) {
    this._settings = settingsManager;
    this._ctx = null;
    this._masterGain = null;
    this._ambienceGain = null;
    this._sfxGain = null;
    this._humRunning = false;

    this._settings.subscribe((cfg) => this._applyVolumes(cfg));
  }

  unlock() {
    if (!this._ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this._ctx = new AudioCtx();
      this._masterGain = this._ctx.createGain();
      this._ambienceGain = this._ctx.createGain();
      this._sfxGain = this._ctx.createGain();

      this._ambienceGain.connect(this._masterGain);
      this._sfxGain.connect(this._masterGain);
      this._masterGain.connect(this._ctx.destination);

      this._applyVolumes(this._settings.getAll());
      this._startTubeHum();
    }

    if (this._ctx && this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
    }
  }

  _applyVolumes(cfg) {
    if (!this._ctx || !this._masterGain) return;
    const now = this._ctx.currentTime;
    this._masterGain.gain.setTargetAtTime(cfg.masterVolume / 100, now, 0.03);
    this._ambienceGain.gain.setTargetAtTime((cfg.ambienceVolume / 100) * 0.14, now, 0.05);
    this._sfxGain.gain.setTargetAtTime((cfg.sfxVolume / 100) * 0.35, now, 0.03);
  }

  _startTubeHum() {
    if (!this._ctx || this._humRunning) return;
    this._humRunning = true;

    // Subtle 60Hz + 120Hz transformer/heater hum
    const osc60 = this._ctx.createOscillator();
    osc60.type = 'sine';
    osc60.frequency.value = 60;

    const osc120 = this._ctx.createOscillator();
    osc120.type = 'triangle';
    osc120.frequency.value = 120;

    const humFilter = this._ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 240;

    const subGain = this._ctx.createGain();
    subGain.gain.value = 0.28;

    osc60.connect(humFilter);
    osc120.connect(subGain);
    subGain.connect(humFilter);
    humFilter.connect(this._ambienceGain);

    osc60.start();
    osc120.start();
  }

  playRelayClick(pitch = 680) {
    if (!this._ctx || !this._sfxGain) return;
    const now = this._ctx.currentTime;

    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.045);

    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this._sfxGain);

    osc.start(now);
    osc.stop(now + 0.055);
  }

  playCheckpointChime() {
    this.playRelayClick(740);
    setTimeout(() => this.playRelayClick(1040), 75);
  }
}

  FR.AudioManager = AudioManager;
})(window.FR = window.FR || {});
