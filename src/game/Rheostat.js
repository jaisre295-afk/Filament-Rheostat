(function (FR) {
  /**
   * Tungsten-glow rheostat controller that regulates electrical current
   * and drives linked machinery (such as a ConveyorBelt).
   * Lower resistance = higher current, brighter tungsten glow, faster speed.
   */
  class Rheostat {
  constructor({
    x,
    y,
    initialResistance = 50,
    minResistance = 0,
    maxResistance = 100,
    maxSpeed = 260,
    adjustRate = 55,
  }) {
    this.x = x;
    this.y = y;
    this.width = 96;
    this.height = 54;

    this.minResistance = minResistance;
    this.maxResistance = maxResistance;
    this.initialResistance = initialResistance;
    this.resistance = initialResistance;
    this.maxSpeed = maxSpeed;
    this.adjustRate = adjustRate;

    this._pulsePhase = 0;
  }

  reset() {
    this.resistance = this.initialResistance;
  }

  /**
   * Normalized power output [0..1] inversely proportional to resistance.
   */
  get powerNormalized() {
    const span = this.maxResistance - this.minResistance;
    if (span <= 0) return 1;
    return 1 - (this.resistance - this.minResistance) / span;
  }

  /**
   * Target conveyor speed in px/s.
   */
  get targetSpeed() {
    return Math.round(this.powerNormalized * this.maxSpeed);
  }

  update(dt, input) {
    this._pulsePhase += dt * (2 + this.powerNormalized * 6);

    const increaseResistance =
      input.isDown('KeyQ') || input.isDown('BracketLeft') || input.isDown('Minus');
    const decreaseResistance =
      input.isDown('KeyE') || input.isDown('BracketRight') || input.isDown('Equal');

    let delta = 0;
    if (increaseResistance) delta += this.adjustRate * dt;
    if (decreaseResistance) delta -= this.adjustRate * dt;

    if (delta !== 0) {
      this.resistance = Math.max(
        this.minResistance,
        Math.min(this.maxResistance, this.resistance + delta)
      );
    }
  }

  render(ctx, glowQuality = 'high') {
    const power = this.powerNormalized;
    const flicker = 0.92 + 0.08 * Math.sin(this._pulsePhase);
    const glowAlpha = (0.15 + power * 0.85) * flicker;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Volumetric tungsten aura around the rheostat coil
    if (glowQuality !== 'low' && power > 0.05) {
      const haloRadius = (glowQuality === 'high' ? 88 : 60) * (0.55 + power * 0.65);
      const halo = ctx.createRadialGradient(0, -26, 4, 0, -26, haloRadius);
      halo.addColorStop(0, `rgba(255, 175, 64, ${0.38 * glowAlpha})`);
      halo.addColorStop(0.55, `rgba(201, 93, 18, ${0.14 * glowAlpha})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -26, haloRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cast-iron pedestal base
    ctx.fillStyle = '#181c22';
    ctx.strokeStyle = '#3b4350';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-48, -14, 96, 14);
    ctx.strokeRect(-48, -14, 96, 14);

    // Ceramic & brass coil housing
    ctx.fillStyle = '#252b34';
    ctx.fillRect(-40, -40, 80, 26);
    ctx.strokeRect(-40, -40, 80, 26);

    // Glowing tungsten resistor windings
    ctx.save();
    ctx.strokeStyle = `rgba(255, ${Math.round(145 + power * 95)}, ${Math.round(40 + power * 145)}, ${0.35 + power * 0.65})`;
    if (glowQuality !== 'low') {
      ctx.shadowColor = '#ff9d2e';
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
    ctx.fillStyle = '#8d6e3f';
    ctx.fillRect(-38, -45, 76, 4);

    // Sliding wiper knob (left = 0 Ohm / max speed, right = 100 Ohm / stopped)
    const ratio = (this.resistance - this.minResistance) / (this.maxResistance - this.minResistance);
    const wiperX = -32 + ratio * 64;

    ctx.fillStyle = '#d6b16e';
    ctx.strokeStyle = '#121519';
    ctx.lineWidth = 1.5;
    ctx.fillRect(wiperX - 6, -53, 12, 14);
    ctx.strokeRect(wiperX - 6, -53, 12, 14);

    // Small diegetic readout above rheostat
    ctx.fillStyle = 'rgba(236, 231, 222, 0.85)';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(this.resistance)}Ω`, 0, -60);

    ctx.restore();
  }
}

  FR.Rheostat = Rheostat;
})(window.FR = window.FR || {});
