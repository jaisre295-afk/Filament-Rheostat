(function (FR) {
  /**
   * Industrial conveyor belt platform driven by a linked Rheostat.
   * Imparts horizontal surface velocity (surfaceVx) to any entity standing on it.
   */
  class ConveyorBelt {
  constructor({ x, y, width, height = 30, rheostat, direction = 1 }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.rheostat = rheostat;
    this.direction = direction; // 1 = right, -1 = left

    this.surfaceVx = 0;
    this._treadOffset = 0;
    this._rollerAngle = 0;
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

  update(dt) {
    const targetVx = this.rheostat.targetSpeed * this.direction;
    // Smooth motor spin-up / spin-down
    const accel = 10 * dt;
    this.surfaceVx += (targetVx - this.surfaceVx) * Math.min(1, accel);

    if (Math.abs(this.surfaceVx) < 0.5 && targetVx === 0) {
      this.surfaceVx = 0;
    }

    this._treadOffset = (this._treadOffset + this.surfaceVx * dt) % 28;
    if (this._treadOffset < 0) this._treadOffset += 28;

    const rollerRadius = this.height * 0.45;
    this._rollerAngle += (this.surfaceVx / rollerRadius) * dt;
  }

  render(ctx, glowQuality = 'high') {
    const power = this.rheostat.powerNormalized;
    const radius = this.height * 0.5;

    ctx.save();

    // Subtle tungsten underglow proportional to belt speed
    if (glowQuality !== 'low' && power > 0.04) {
      ctx.fillStyle = `rgba(255, 157, 46, ${0.06 + power * 0.14})`;
      ctx.fillRect(this.x + 8, this.y + this.height - 2, this.width - 16, 10);
    }

    // Belt housing
    ctx.fillStyle = '#181c22';
    ctx.strokeStyle = '#3f4754';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, radius);
    ctx.fill();
    ctx.stroke();

    // Animated tread chevrons clipped inside the belt track
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(this.x + 4, this.y + 3, this.width - 8, this.height - 6, radius - 3);
    ctx.clip();

    ctx.strokeStyle = `rgba(255, 190, 85, ${0.25 + power * 0.65})`;
    ctx.lineWidth = 2;
    const step = 28;
    const startX = this.x - step + this._treadOffset;

    for (let tx = startX; tx < this.right + step; tx += step) {
      const dir = this.direction >= 0 ? 6 : -6;
      ctx.beginPath();
      ctx.moveTo(tx - dir, this.y + 5);
      ctx.lineTo(tx + dir, this.y + this.height * 0.5);
      ctx.lineTo(tx - dir, this.bottom - 5);
      ctx.stroke();
    }
    ctx.restore();

    // End rollers
    this._drawRoller(ctx, this.x + radius, this.y + radius, radius - 3);
    this._drawRoller(ctx, this.right - radius, this.y + radius, radius - 3);

    // Speed label centered on belt
    ctx.fillStyle = 'rgba(236, 231, 222, 0.8)';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `CONVEYOR · ${Math.round(Math.abs(this.surfaceVx))} px/s`,
      this.x + this.width * 0.5,
      this.y - 8
    );

    ctx.restore();
  }

  _drawRoller(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this._rollerAngle);

    ctx.fillStyle = '#2c333e';
    ctx.strokeStyle = '#b89150';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cross spokes to show rotation clearly
    ctx.strokeStyle = '#8d6e3f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(r * 0.65, 0);
    ctx.moveTo(0, -r * 0.65);
    ctx.lineTo(0, r * 0.65);
    ctx.stroke();

    ctx.restore();
  }
}

  FR.ConveyorBelt = ConveyorBelt;
})(window.FR = window.FR || {});
