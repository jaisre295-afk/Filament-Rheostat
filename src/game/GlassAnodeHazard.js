(function (FR) {
  /**
   * Vacuum-tube glass anode hazard mounted on a platform surface.
   * Gradually heats up through SAFE -> WARNING -> OVERHEATED -> COOLING phases.
   * Only dangerous during the OVERHEATED phase, with clear advance visual warnings.
   */
  class GlassAnodeHazard {
    constructor({
      x,
      y, // Bottom-center Y (resting on platform top)
      width = 36,
      height = 50,
      heatDuration = 3.2,
      overheatDuration = 1.8,
      coolDuration = 2.4,
      phaseOffset = 0,
    }) {
      this.x = x - width * 0.5;
      this.y = y - height;
      this.centerX = x;
      this.baseY = y;
      this.width = width;
      this.height = height;

      this.heatDuration = heatDuration;
      this.overheatDuration = overheatDuration;
      this.coolDuration = coolDuration;
      this.cycleDuration = heatDuration + overheatDuration + coolDuration;
      this.phaseOffset = phaseOffset;

      this._elapsed = phaseOffset % this.cycleDuration;
      if (this._elapsed < 0) this._elapsed += this.cycleDuration;

      this.heat = 0; // 0..1
      this.state = 'SAFE'; // 'SAFE' | 'WARNING' | 'OVERHEATED'
      this._pulseTimer = 0;
      this._syncState();
    }

    get isDangerous() {
      return this.state === 'OVERHEATED';
    }

    reset() {
      this._elapsed = this.phaseOffset % this.cycleDuration;
      if (this._elapsed < 0) this._elapsed += this.cycleDuration;
      this._pulseTimer = 0;
      this._syncState();
    }

    update(dt) {
      this._elapsed = (this._elapsed + dt) % this.cycleDuration;
      this._pulseTimer += dt;
      this._syncState();
    }

    _syncState() {
      const t = this._elapsed;
      if (t < this.heatDuration) {
        this.heat = t / this.heatDuration;
        this.state = this.heat >= 0.62 ? 'WARNING' : 'SAFE';
      } else if (t < this.heatDuration + this.overheatDuration) {
        this.heat = 1;
        this.state = 'OVERHEATED';
      } else {
        const coolT = t - this.heatDuration - this.overheatDuration;
        this.heat = Math.max(0, 1 - coolT / this.coolDuration);
        this.state = this.heat >= 0.72 ? 'WARNING' : 'SAFE';
      }
    }

    /**
     * Fair AABB overlap check with slight forgiveness margin inside the glass dome.
     */
    intersectsPlayer(player) {
      if (!this.isDangerous) return false;
      const padX = 5;
      const padY = 6;
      return (
        player.x < this.x + this.width - padX &&
        player.x + player.width > this.x + padX &&
        player.y < this.y + this.height - 2 &&
        player.y + player.height > this.y + padY
      );
    }

    render(ctx, glowQuality = 'high') {
      const h = this.heat;
      const isWarn = this.state === 'WARNING';
      const isHot = this.state === 'OVERHEATED';

      const flicker = isHot
        ? 0.85 + 0.15 * Math.sin(this._pulseTimer * 22)
        : isWarn
          ? 0.72 + 0.28 * Math.sin(this._pulseTimer * 12)
          : 0.94 + 0.06 * Math.sin(this._pulseTimer * 3);

      // Interpolate core color: dim amber -> bright orange -> crimson-white
      const r = Math.round(180 + h * 75);
      const g = Math.round(110 + (isHot ? -35 : h * 65));
      const b = Math.round(45 + (isHot ? 35 : 0));
      const coreColor = `rgb(${r}, ${Math.max(40, g)}, ${b})`;

      ctx.save();

      // Volumetric heat halo
      if (glowQuality !== 'low' && h > 0.15) {
        const radius = (glowQuality === 'high' ? 68 : 48) * (0.45 + h * 0.65);
        const halo = ctx.createRadialGradient(
          this.centerX,
          this.baseY - this.height * 0.52,
          4,
          this.centerX,
          this.baseY - this.height * 0.52,
          radius
        );
        halo.addColorStop(
          0,
          isHot
            ? `rgba(255, 75, 62, ${0.46 * flicker})`
            : `rgba(255, 162, 48, ${0.32 * h * flicker})`
        );
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(this.centerX, this.baseY - this.height * 0.52, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bakelite & brass base socket + warning beacon LED
      ctx.fillStyle = '#181c22';
      ctx.strokeStyle = '#6f5732';
      ctx.lineWidth = 1.5;
      ctx.fillRect(this.x + 2, this.baseY - 10, this.width - 4, 10);
      ctx.strokeRect(this.x + 2, this.baseY - 10, this.width - 4, 10);

      const ledBlink = isHot
        ? Math.sin(this._pulseTimer * 18) > 0
        : isWarn
          ? Math.sin(this._pulseTimer * 8) > 0
          : false;
      ctx.fillStyle = isHot
        ? ledBlink
          ? '#ff4b3e'
          : '#591a16'
        : isWarn
          ? ledBlink
            ? '#ffbe55'
            : '#4a3518'
          : '#3a4250';
      ctx.beginPath();
      ctx.arc(this.centerX, this.baseY - 5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Domed glass envelope
      const glassGrad = ctx.createLinearGradient(this.x, this.y, this.x + this.width, this.baseY - 10);
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
      glassGrad.addColorStop(0.5, 'rgba(24, 28, 35, 0.42)');
      glassGrad.addColorStop(1, 'rgba(10, 12, 16, 0.65)');

      ctx.fillStyle = glassGrad;
      ctx.strokeStyle = isHot
        ? 'rgba(255, 110, 90, 0.78)'
        : isWarn
          ? 'rgba(255, 185, 80, 0.55)'
          : 'rgba(190, 210, 230, 0.28)';
      ctx.lineWidth = 1.8;

      const domeR = (this.width - 8) * 0.5;
      ctx.beginPath();
      ctx.moveTo(this.centerX - domeR, this.baseY - 10);
      ctx.lineTo(this.centerX - domeR, this.y + domeR + 2);
      ctx.arc(this.centerX, this.y + domeR + 2, domeR, Math.PI, 0, false);
      ctx.lineTo(this.centerX + domeR, this.baseY - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Internal glowing anode filament
      ctx.save();
      ctx.strokeStyle = isHot ? '#fff0d6' : coreColor;
      if (glowQuality !== 'low') {
        ctx.shadowColor = isHot ? '#ff4b3e' : '#ff9d2e';
        ctx.shadowBlur = 4 + h * 18 * flicker;
      }
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(this.centerX - 5, this.baseY - 12);
      ctx.lineTo(this.centerX - 5, this.y + 18);
      ctx.lineTo(this.centerX + 5, this.y + 18);
      ctx.lineTo(this.centerX + 5, this.baseY - 12);
      ctx.stroke();
      ctx.restore();

      // Specular glass highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.centerX - domeR + 4, this.y + domeR + 4);
      ctx.lineTo(this.centerX - domeR + 4, this.baseY - 14);
      ctx.stroke();

      // Thermal warning bar & status label above dome
      const barW = 38;
      const barH = 4;
      const barX = this.centerX - barW * 0.5;
      const barY = this.y - 10;

      ctx.fillStyle = '#0d1014';
      ctx.strokeStyle = '#3b4350';
      ctx.lineWidth = 1;
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeRect(barX, barY, barW, barH);

      ctx.fillStyle = isHot ? '#ff4b3e' : isWarn ? '#ff9d2e' : '#8d6e3f';
      ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * h), barH - 2);

      if (isWarn || isHot) {
        // Rising heat distortion shimmer waves above the glass dome
        ctx.save();
        ctx.strokeStyle = isHot
          ? `rgba(255, 110, 90, ${0.32 * flicker})`
          : `rgba(255, 190, 85, ${0.22 * flicker})`;
        ctx.lineWidth = 1.2;
        for (const offset of [-7, 7]) {
          ctx.beginPath();
          for (let wy = 0; wy <= 22; wy += 4) {
            const wx = this.centerX + offset + Math.sin(this._pulseTimer * 9 + wy * 0.35 + offset) * 2.5;
            const py = this.y + 4 - wy;
            if (wy === 0) ctx.moveTo(wx, py);
            else ctx.lineTo(wx, py);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Rising thermal warning / overheat pulse ring around dome
        const ringY = this.baseY - 14 - ((this._pulseTimer * (isHot ? 55 : 32)) % (this.height - 14));
        const ringAlpha = isHot ? 0.75 * flicker : 0.45 * flicker;
        ctx.strokeStyle = isHot ? `rgba(255, 90, 79, ${ringAlpha})` : `rgba(255, 190, 85, ${ringAlpha})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(this.centerX, ringY, domeR + 3, 4, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isHot ? '#ff5a4f' : '#ffbe55';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(isHot ? 'OVERHEAT' : 'HEAT!', this.centerX, barY - 4);
      }

      ctx.restore();
    }
  }

  FR.GlassAnodeHazard = GlassAnodeHazard;
})(window.FR = window.FR || {});
