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
   * Ceiling-to-floor thermionic laser barrier cycling through CYAN (open),
   * AMBER (pre-activation warning), and RED (solid locked laser) phases.
   */
  class PhaseBarrier {
    constructor({
      x,
      y = 58,
      width = 22,
      height = 538,
      indicatorY = 395,
      cyanDuration = 2.6,
      amberDuration = 1.3,
      redDuration = 2.2,
      phaseOffset = 0,
      label = '',
    }) {
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.indicatorY = indicatorY;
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
      this.phaseProgress = 0;
      this.phaseRemaining = 1;

      this._currentRgb = [...PHASE_CONFIG.CYAN.rgb];
      this._pulseTimer = 0;
      this._activationFlash = 0;
      this._syncPhaseState();
      this._prevPhase = this.phase;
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

    get isDangerous() {
      return this.phase === PHASES.RED;
    }

    /**
     * Fair beam hitbox check; only dangerous during RED (LOCK) phase.
     * CYAN and AMBER phases allow the player to pass safely.
     */
    intersectsPlayer(player) {
      if (!this.isDangerous) return false;
      const padX = 3;
      return (
        player.x < this.right - padX &&
        player.x + player.width > this.left + padX &&
        player.y < this.bottom &&
        player.y + player.height > this.top
      );
    }

    reset() {
      this._elapsed = this.phaseOffset % this.cycleDuration;
      if (this._elapsed < 0) this._elapsed += this.cycleDuration;
      this._pulseTimer = 0;
      this._activationFlash = 0;
      this._syncPhaseState();
      this._prevPhase = this.phase;
      this._currentRgb = [...PHASE_CONFIG[this.phase].rgb];
    }

    update(dt) {
      this._elapsed = (this._elapsed + dt) % this.cycleDuration;
      this._pulseTimer += dt;
      if (this._activationFlash > 0) {
        this._activationFlash = Math.max(0, this._activationFlash - dt * 4.2);
      }
      this._syncPhaseState();

      if (this.phase === PHASES.RED && this._prevPhase !== PHASES.RED) {
        this._activationFlash = 1;
      }
      this._prevPhase = this.phase;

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
      const beamTop = this.y + 11;
      const beamBottom = this.bottom - 11;

      const isAmber = this.phase === PHASES.AMBER;
      const flickerFreq = isAmber ? 16 : 4;
      const flicker = isAmber
        ? 0.5 + 0.5 * Math.sin(this._pulseTimer * flickerFreq)
        : 0.88 + 0.12 * Math.sin(this._pulseTimer * flickerFreq);

      ctx.save();

      // Full-height energy field column from ceiling to floor
      const fieldAlpha = this.isSolid ? 0.42 * flicker : isAmber ? 0.24 * flicker : 0.08;
      const fieldGrad = ctx.createLinearGradient(this.x, this.y, this.right, this.y);
      fieldGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.02)`);
      fieldGrad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${fieldAlpha})`);
      fieldGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.02)`);

      ctx.fillStyle = fieldGrad;
      ctx.fillRect(this.x + 2, beamTop, this.width - 4, beamBottom - beamTop);

      // Active laser beam(s)
      ctx.save();
      if (glowQuality !== 'low') {
        ctx.shadowColor = colorStr;
        ctx.shadowBlur = this.isSolid ? 20 : isAmber ? 12 : 6;
      }

      if (this.isSolid) {
        // Activation flash burst when snapping into RED
        if (this._activationFlash > 0) {
          ctx.fillStyle = `rgba(255, 190, 185, ${this._activationFlash * 0.45})`;
          ctx.fillRect(this.x - 4, beamTop, this.width + 8, beamBottom - beamTop);
        }

        // Outer plasma + bright incandescent laser core
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.92)`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(centerX, beamTop);
        ctx.lineTo(centerX, beamBottom);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 235, 235, 0.95)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, beamTop);
        ctx.lineTo(centerX, beamBottom);
        ctx.stroke();

        // Travelling high-voltage energy nodes along the active laser
        const span = beamBottom - beamTop;
        for (let i = 0; i < 3; i++) {
          const nodeY = beamTop + ((this._pulseTimer * 210 + i * (span / 3)) % span);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(centerX, nodeY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isAmber) {
        // Dual converging pre-activation warning beams + travelling scan pulse
        const converge = (1 - this.phaseProgress) * 5;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.55 + 0.4 * flicker})`;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(centerX - converge, beamTop);
        ctx.lineTo(centerX - converge, beamBottom);
        ctx.moveTo(centerX + converge, beamTop);
        ctx.lineTo(centerX + converge, beamBottom);
        ctx.stroke();
        ctx.setLineDash([]);

        // Travelling scan pulse down the column
        const pulseY = beamTop + ((this._pulseTimer * 320) % (beamBottom - beamTop));
        ctx.fillStyle = 'rgba(255, 230, 175, 0.85)';
        ctx.fillRect(this.x + 3, pulseY - 2, this.width - 6, 4);

        // Subtle warning ticks flanking the beam
        ctx.strokeStyle = `rgba(255, 190, 85, ${0.3 + 0.45 * flicker})`;
        ctx.lineWidth = 1.4;
        for (let ty = beamTop + 36; ty < beamBottom - 30; ty += 56) {
          ctx.beginPath();
          ctx.moveTo(this.x - 3, ty - 4);
          ctx.lineTo(this.x + 2, ty);
          ctx.lineTo(this.x - 3, ty + 4);
          ctx.moveTo(this.right + 3, ty - 4);
          ctx.lineTo(this.right - 2, ty);
          ctx.lineTo(this.right + 3, ty + 4);
          ctx.stroke();
        }
      } else {
        // Cyan OPEN state: subtle permeable guide beam
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.32)`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 10]);
        ctx.beginPath();
        ctx.moveTo(centerX, beamTop);
        ctx.lineTo(centerX, beamBottom);
        ctx.stroke();
      }
      ctx.restore();

      // Ceiling & floor emitter caps + reflected light pools
      if (glowQuality !== 'low') {
        const poolAlpha = this.isSolid ? 0.28 : isAmber ? 0.16 * flicker : 0.06;
        for (const py of [beamTop, beamBottom]) {
          const pool = ctx.createRadialGradient(centerX, py, 2, centerX, py, 44);
          pool.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${poolAlpha})`);
          pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = pool;
          ctx.beginPath();
          ctx.ellipse(centerX, py, 44, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      this._drawEmitterCap(ctx, this.x - 3, this.y, this.width + 6, 11, colorStr);
      this._drawEmitterCap(ctx, this.x - 3, this.bottom - 11, this.width + 6, 11, colorStr);

      // Eye-level phase timing indicator module
      this._drawIndicatorModule(ctx, centerX, this.indicatorY, colorStr);

      ctx.restore();
    }

    _drawIndicatorModule(ctx, centerX, cy, colorStr) {
      const boxW = 74;
      const boxH = 22;
      const bx = centerX - boxW * 0.5;
      const by = cy - boxH * 0.5;

      ctx.save();
      if (this.phase === PHASES.AMBER) {
        const warnPulse = 0.5 + 0.5 * Math.sin(this._pulseTimer * 18);
        ctx.strokeStyle = `rgba(255, 168, 46, ${0.35 + warnPulse * 0.55})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx - 3, by - 3, boxW + 6, boxH + 6, 6);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(13, 16, 20, 0.92)';
      ctx.strokeStyle = colorStr;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 4);
      ctx.fill();
      ctx.stroke();

      // Phase label matching HUD naming (e.g. GATE-A · OPEN)
      ctx.fillStyle = colorStr;
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const prefix = this.label ? `${this.label} · ` : '';
      ctx.fillText(`${prefix}${PHASE_CONFIG[this.phase].label}`, centerX, by + 3);

      // Depleting phase progress bar
      const barW = boxW - 10;
      const barH = 3.5;
      const barX = bx + 5;
      const barY = by + boxH - 6.5;

      ctx.fillStyle = '#1b2028';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = colorStr;
      ctx.fillRect(barX, barY, Math.max(0, barW * this.phaseRemaining), barH);
      ctx.restore();
    }

    _drawEmitterCap(ctx, x, y, w, h, accentColor) {
      ctx.fillStyle = '#1b2028';
      ctx.strokeStyle = '#6f5732';
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);

      const ledBlink =
        this.phase === PHASES.AMBER
          ? 0.4 + 0.6 * Math.abs(Math.sin(this._pulseTimer * 10))
          : 1;
      ctx.save();
      ctx.globalAlpha = ledBlink;
      ctx.fillStyle = accentColor;
      ctx.fillRect(x + 4, y + h * 0.5 - 1.5, w - 8, 3);
      ctx.restore();
    }
  }

  FR.BARRIER_PHASES = PHASES;
  FR.PhaseBarrier = PhaseBarrier;
})(window.FR = window.FR || {});
