(function (FR) {
  const PHASES = Object.freeze({
    CYAN: 'CYAN',
    AMBER: 'AMBER',
    RED: 'RED',
  });

  const PHASE_CONFIG = Object.freeze({
    CYAN: {
      label: 'OPEN',
      rgb: [91, 200, 248],
      solid: false,
    },
    AMBER: {
      label: 'WARN',
      rgb: [255, 168, 46],
      solid: false,
    },
    RED: {
      label: 'LOCK',
      rgb: [255, 75, 75],
      solid: true,
    },
  });

  /**
   * Thermionic energy barrier cycling through CYAN (open), AMBER (warning),
   * and RED (solid/locked) phases with smooth color transitions and timing gauges.
   */
  class PhaseBarrier {
    constructor({
      x,
      y,
      width = 22,
      height = 92,
      cyanDuration = 2.6,
      amberDuration = 1.2,
      redDuration = 2.2,
      phaseOffset = 0,
      label = '',
    }) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.label = label;

      this.durations = {
        CYAN: cyanDuration,
        AMBER: amberDuration,
        RED: redDuration,
      };

      this.cycleDuration = cyanDuration + amberDuration + redDuration;
      this.phaseOffset = phaseOffset;
      this._elapsed = phaseOffset % this.cycleDuration;
      if (this._elapsed < 0) this._elapsed += this.cycleDuration;

      this.phase = PHASES.CYAN;
      this.phaseProgress = 0; // 0..1 elapsed within current phase
      this.phaseRemaining = 1; // 1..0 remaining within current phase

      this._currentRgb = [...PHASE_CONFIG.CYAN.rgb];
      this._pulseTimer = 0;
      this._syncPhaseState();
    }

    get left() {
      return this.x;
    }

    get right() {
      return this.x + this.width;
    }

    get top() {
      return this.y;
    }

    get bottom() {
      return this.y + this.height;
    }

    get isSolid() {
      return PHASE_CONFIG[this.phase].solid;
    }

    reset() {
      this._elapsed = this.phaseOffset % this.cycleDuration;
      if (this._elapsed < 0) this._elapsed += this.cycleDuration;
      this._syncPhaseState();
      this._currentRgb = [...PHASE_CONFIG[this.phase].rgb];
    }

    update(dt) {
      this._elapsed = (this._elapsed + dt) % this.cycleDuration;
      this._pulseTimer += dt;
      this._syncPhaseState();

      // Smoothly interpolate active RGB toward target phase color
      const targetRgb = PHASE_CONFIG[this.phase].rgb;
      const blend = Math.min(1, dt * 11);
      for (let i = 0; i < 3; i++) {
        this._currentRgb[i] += (targetRgb[i] - this._currentRgb[i]) * blend;
      }
    }

    _syncPhaseState() {
      const t = this._elapsed;
      const cDur = this.durations.CYAN;
      const aDur = this.durations.AMBER;
      const rDur = this.durations.RED;

      if (t < cDur) {
        this.phase = PHASES.CYAN;
        this.phaseProgress = t / cDur;
      } else if (t < cDur + aDur) {
        this.phase = PHASES.AMBER;
        this.phaseProgress = (t - cDur) / aDur;
      } else {
        this.phase = PHASES.RED;
        this.phaseProgress = (t - cDur - aDur) / rDur;
      }

      this.phaseRemaining = Math.max(0, 1 - this.phaseProgress);
    }

    render(ctx, glowQuality = 'high') {
      const [r, g, b] = this._currentRgb.map((v) => Math.round(v));
      const colorStr = `rgb(${r}, ${g}, ${b})`;
      const centerX = this.x + this.width * 0.5;

      // Faster flicker during AMBER warning phase
      const flickerFreq = this.phase === PHASES.AMBER ? 14 : 4;
      const flicker =
        this.phase === PHASES.AMBER
          ? 0.55 + 0.45 * Math.sin(this._pulseTimer * flickerFreq)
          : 0.86 + 0.14 * Math.sin(this._pulseTimer * flickerFreq);

      ctx.save();

      // Energy field column
      const fieldAlpha = this.isSolid ? 0.55 * flicker : this.phase === PHASES.AMBER ? 0.34 * flicker : 0.14;
      const fieldGrad = ctx.createLinearGradient(this.x, this.y, this.right, this.y);
      fieldGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.05)`);
      fieldGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${fieldAlpha})`);
      fieldGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.05)`);

      ctx.fillStyle = fieldGrad;
      ctx.fillRect(this.x + 2, this.y + 10, this.width - 4, this.height - 20);

      // Core plasma beam (solid when RED, dashed/thin when CYAN/AMBER)
      ctx.save();
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${this.isSolid ? 0.95 : 0.65 * flicker})`;
      ctx.lineWidth = this.isSolid ? 4 : 2;
      if (!this.isSolid) {
        ctx.setLineDash(this.phase === PHASES.AMBER ? [6, 5] : [3, 8]);
      }
      if (glowQuality !== 'low') {
        ctx.shadowColor = colorStr;
        ctx.shadowBlur = this.isSolid ? 18 : 10;
      }
      ctx.beginPath();
      ctx.moveTo(centerX, this.y + 10);
      ctx.lineTo(centerX, this.bottom - 10);
      ctx.stroke();
      ctx.restore();

      // Top & bottom brass/bakelite emitter caps
      this._drawEmitterCap(ctx, this.x - 2, this.y, this.width + 4, 11, colorStr);
      this._drawEmitterCap(ctx, this.x - 2, this.bottom - 11, this.width + 4, 11, colorStr);

      // Timing indicator bar & phase badge above top emitter
      const gaugeW = 42;
      const gaugeH = 5;
      const gaugeX = centerX - gaugeW * 0.5;
      const gaugeY = this.y - 12;

      ctx.fillStyle = '#0d1014';
      ctx.strokeStyle = '#3b4350';
      ctx.lineWidth = 1;
      ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);
      ctx.strokeRect(gaugeX, gaugeY, gaugeW, gaugeH);

      ctx.fillStyle = colorStr;
      ctx.fillRect(gaugeX + 1, gaugeY + 1, Math.max(0, (gaugeW - 2) * this.phaseRemaining), gaugeH - 2);

      ctx.fillStyle = colorStr;
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(PHASE_CONFIG[this.phase].label, centerX, gaugeY - 4);

      ctx.restore();
    }

    _drawEmitterCap(ctx, x, y, w, h, accentColor) {
      ctx.fillStyle = '#1b2028';
      ctx.strokeStyle = '#6f5732';
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      // Indicator LED strip
      ctx.fillStyle = accentColor;
      ctx.fillRect(x + 4, y + h * 0.5 - 1.5, w - 8, 3);
    }
  }

  FR.BARRIER_PHASES = PHASES;
  FR.PhaseBarrier = PhaseBarrier;
})(window.FR = window.FR || {});
