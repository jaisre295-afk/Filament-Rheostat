(function (FR) {
  const RHEOSTAT_THEMES = Object.freeze({
    amber: {
      rgb: [255, 165, 50],
      hex: '#ff9d2e',
      trim: '#d6b16e',
      coilHousing: '#252b34',
    },
    cyan: {
      rgb: [91, 200, 248],
      hex: '#5bc8f8',
      trim: '#8ecae6',
      coilHousing: '#1d2733',
    },
  });

  /**
   * Tungsten/cathode-glow rheostat controller that regulates electrical current
   * and drives only its linked machinery (such as a ConveyorBelt).
   * Selected via mouse click; adjusted via on-screen + and - buttons.
   */
  class Rheostat {
    constructor({
      x,
      y,
      nodeId = 'A',
      theme = 'amber',
      initialResistance = 50,
      minResistance = 0,
      maxResistance = 100,
      maxSpeed = 260,
      adjustRate = 55,
      clickStep = 5,
    }) {
      this.x = x;
      this.y = y;
      this.width = 96;
      this.height = 54;

      this.nodeId = nodeId;
      this.theme = RHEOSTAT_THEMES[theme] || RHEOSTAT_THEMES.amber;

      this.minResistance = minResistance;
      this.maxResistance = maxResistance;
      this.initialResistance = initialResistance;
      this.resistance = initialResistance;
      this.maxSpeed = maxSpeed;
      this.adjustRate = adjustRate;
      this.clickStep = clickStep;

      this.selected = false;
      this.hovered = false;
      this.hoveredButton = null; // 'minus' | 'plus' | null
      this.activeButton = null; // 'minus' | 'plus' | null

      this._pulsePhase = 0;
    }

    reset() {
      this.resistance = this.initialResistance;
      this.activeButton = null;
    }

    get powerNormalized() {
      const span = this.maxResistance - this.minResistance;
      if (span <= 0) return 1;
      return 1 - (this.resistance - this.minResistance) / span;
    }

    get targetSpeed() {
      return Math.round(this.powerNormalized * this.maxSpeed);
    }

    hitTestBody(lx, ly) {
      return (
        lx >= this.x - 52 &&
        lx <= this.x + 52 &&
        ly >= this.y - 62 &&
        ly <= this.y + 6
      );
    }

    /**
     * Returns 'minus', 'plus', or null if pointer is not over a button.
     * Only active when this rheostat is selected.
     */
    hitTestButton(lx, ly) {
      if (!this.selected) return null;
      const btnSize = 30;
      const half = btnSize * 0.5;
      const btnY = this.y - 28;

      const minusX = this.x - 72;
      if (lx >= minusX - half && lx <= minusX + half && ly >= btnY - half && ly <= btnY + half) {
        return 'minus';
      }

      const plusX = this.x + 72;
      if (lx >= plusX - half && lx <= plusX + half && ly >= btnY - half && ly <= btnY + half) {
        return 'plus';
      }

      return null;
    }

    stepResistance(delta) {
      this.resistance = Math.max(
        this.minResistance,
        Math.min(this.maxResistance, this.resistance + delta)
      );
    }

    update(dt) {
      this._pulsePhase += dt * (2 + this.powerNormalized * 6);

      if (this.selected && this.activeButton) {
        const dir = this.activeButton === 'plus' ? 1 : -1;
        this.stepResistance(dir * this.adjustRate * dt);
      }
    }

    render(ctx, glowQuality = 'high') {
      const power = this.powerNormalized;
      const flicker = 0.92 + 0.08 * Math.sin(this._pulsePhase);
      const glowAlpha = (0.15 + power * 0.85) * flicker;
      const [tr, tg, tb] = this.theme.rgb;

      ctx.save();
      ctx.translate(this.x, this.y);

      // Volumetric aura & bench reflection around the rheostat coil
      if (glowQuality !== 'low' && power > 0.05) {
        const haloRadius = (glowQuality === 'high' ? 88 : 60) * (0.55 + power * 0.65);
        const halo = ctx.createRadialGradient(0, -26, 4, 0, -26, haloRadius);
        halo.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, ${0.38 * glowAlpha})`);
        halo.addColorStop(0.55, `rgba(${tr}, ${tg}, ${tb}, ${0.12 * glowAlpha})`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, -26, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        const floorPool = ctx.createRadialGradient(0, 2, 4, 0, 2, 62);
        floorPool.addColorStop(0, `rgba(${tr}, ${tg}, ${tb}, ${0.18 * glowAlpha})`);
        floorPool.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorPool;
        ctx.beginPath();
        ctx.ellipse(0, 2, 62, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Selection / hover bracket around pedestal
      if (this.selected || this.hovered) {
        ctx.save();
        ctx.strokeStyle = this.selected ? this.theme.hex : `rgba(${tr}, ${tg}, ${tb}, 0.5)`;
        ctx.lineWidth = this.selected ? 2 : 1.5;
        if (this.selected) {
          ctx.setLineDash([6, 4]);
        }
        ctx.beginPath();
        ctx.roundRect(-53, -58, 106, 62, 7);
        ctx.stroke();
        ctx.restore();
      }

      // Cast-iron pedestal base
      ctx.fillStyle = '#181c22';
      ctx.strokeStyle = '#3b4350';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-48, -14, 96, 14);
      ctx.strokeRect(-48, -14, 96, 14);

      // Ceramic & metal coil housing
      ctx.fillStyle = this.theme.coilHousing;
      ctx.fillRect(-40, -40, 80, 26);
      ctx.strokeRect(-40, -40, 80, 26);

      // Glowing resistor windings
      ctx.save();
      const cr = Math.round(tr * (0.45 + power * 0.55) + power * 45);
      const cg = Math.round(tg * (0.45 + power * 0.55) + power * 45);
      const cb = Math.round(tb * (0.45 + power * 0.55) + power * 45);
      ctx.strokeStyle = `rgba(${Math.min(255, cr)}, ${Math.min(255, cg)}, ${Math.min(255, cb)}, ${0.35 + power * 0.65})`;
      if (glowQuality !== 'low') {
        ctx.shadowColor = this.theme.hex;
        ctx.shadowBlur = 4 + power * 18 * flicker;
      }
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let cx = -32; cx <= 32; cx += 4) {
        const cy = cx % 8 === 0 ? -34 : -20;
        if (cx === -32) ctx.moveTo(cx, -27);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.restore();

      // Top slide rail
      ctx.fillStyle = this.theme.trim;
      ctx.fillRect(-38, -45, 76, 4);

      // Sliding wiper knob
      const ratio = (this.resistance - this.minResistance) / (this.maxResistance - this.minResistance);
      const wiperX = -32 + ratio * 64;

      ctx.fillStyle = this.theme.trim;
      ctx.strokeStyle = '#121519';
      ctx.lineWidth = 1.5;
      ctx.fillRect(wiperX - 6, -53, 12, 14);
      ctx.strokeRect(wiperX - 6, -53, 12, 14);

      // Diegetic node badge & resistance readout
      ctx.fillStyle = this.theme.hex;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const statusSuffix = this.selected ? ' · ACTIVE' : '';
      ctx.fillText(`NODE ${this.nodeId} · ${Math.round(this.resistance)}Ω${statusSuffix}`, 0, -64);

      // Render + and - adjustment buttons beside the selected rheostat
      if (this.selected) {
        this._drawControlButton(ctx, -72, -28, '−', 'minus', glowQuality);
        this._drawControlButton(ctx, 72, -28, '+', 'plus', glowQuality);
      }

      ctx.restore();
    }

    _drawControlButton(ctx, bx, by, symbol, id, glowQuality) {
      const size = 28;
      const half = size * 0.5;
      const isHovered = this.hoveredButton === id;
      const isPressed = this.activeButton === id;
      const pressOffset = isPressed ? 1.5 : 0;

      ctx.save();
      ctx.translate(bx, by + pressOffset);

      ctx.fillStyle = isPressed ? '#2d3440' : isHovered ? '#252c36' : '#181c22';
      ctx.strokeStyle = isHovered || isPressed ? this.theme.hex : this.theme.trim;
      ctx.lineWidth = isHovered || isPressed ? 2 : 1.5;

      if (glowQuality !== 'low' && (isHovered || isPressed)) {
        ctx.shadowColor = this.theme.hex;
        ctx.shadowBlur = 10;
      }

      ctx.beginPath();
      ctx.roundRect(-half, -half, size, size, 6);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = isHovered || isPressed ? '#ffffff' : this.theme.hex;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, 0, 1);

      ctx.restore();
    }
  }

  FR.Rheostat = Rheostat;
})(window.FR = window.FR || {});
