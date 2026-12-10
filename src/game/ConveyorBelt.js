(function (FR) {
  /**
   * Industrial conveyor belt platform driven by a linked Rheostat.
   * Supports multiple speed zones along its length with smooth boundary transitions
   * and clear per-zone visual speed indicators.
   */
  class ConveyorBelt {
    constructor({ x, y, width, height = 30, rheostat, direction = 1, zones = null, motion = null }) {
      this.startX = x;
      this.startY = y;
      this.x = x;
      this.y = y;
      this.width = width;
      this.height = height;
      this.rheostat = rheostat;
      this.direction = direction; // 1 = right, -1 = left

      this.zones =
        Array.isArray(zones) && zones.length > 0
          ? zones.map((z) => ({ ...z }))
          : [{ start: 0, end: 1, multiplier: 1.0, label: '1.0×' }];

      this.motion = motion
        ? {
            endX: motion.endX !== undefined ? motion.endX : x,
            endY: motion.endY !== undefined ? motion.endY : y,
            period: motion.period || 5.0,
            phase: motion.phase || 0,
          }
        : null;

      this.surfaceVx = 0;
      this.deltaX = 0;
      this.deltaY = 0;
      this._motionTime = 0;
      this._zoneOffsets = this.zones.map(() => 0);
      this._rollerAngle = 0;

      if (this.motion) {
        this._applyMotionAt(0);
      }
    }

    reset() {
      this._motionTime = 0;
      this.deltaX = 0;
      this.deltaY = 0;
      if (this.motion) {
        this._applyMotionAt(0);
      } else {
        this.x = this.startX;
        this.y = this.startY;
      }
    }

    _applyMotionAt(time) {
      const t = (time / this.motion.period + this.motion.phase) % 1;
      const ease = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
      const nextX = this.startX + (this.motion.endX - this.startX) * ease;
      const nextY = this.startY + (this.motion.endY - this.startY) * ease;
      this.deltaX = nextX - this.x;
      this.deltaY = nextY - this.y;
      this.x = nextX;
      this.y = nextY;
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

    /**
     * Returns local horizontal surface velocity at world X, smoothly feathering
     * across zone boundaries (28px blend window) so transitions feel natural.
     */
    getSurfaceVxAt(worldX) {
      if (this.zones.length === 1) {
        return this.surfaceVx * this.zones[0].multiplier;
      }

      const normX = Math.max(0, Math.min(1, (worldX - this.x) / this.width));
      const feather = 28 / this.width;

      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        if (normX >= z.start && normX <= z.end) {
          // Smoothly blend near boundary with next zone
          if (i < this.zones.length - 1 && normX > z.end - feather) {
            const t = (normX - (z.end - feather)) / (feather * 2);
            const nextMult = this.zones[i + 1].multiplier;
            return this.surfaceVx * (z.multiplier + (nextMult - z.multiplier) * t);
          }
          // Smoothly blend near boundary with previous zone
          if (i > 0 && normX < z.start + feather) {
            const t = (z.start + feather - normX) / (feather * 2);
            const prevMult = this.zones[i - 1].multiplier;
            return this.surfaceVx * (z.multiplier + (prevMult - z.multiplier) * t);
          }
          return this.surfaceVx * z.multiplier;
        }
      }

      return this.surfaceVx;
    }

    update(dt) {
      if (this.motion) {
        this._motionTime += dt;
        this._applyMotionAt(this._motionTime);
      } else {
        this.deltaX = 0;
        this.deltaY = 0;
      }

      const targetVx = this.rheostat.targetSpeed * this.direction;
      const accel = 10 * dt;
      this.surfaceVx += (targetVx - this.surfaceVx) * Math.min(1, accel);

      if (Math.abs(this.surfaceVx) < 0.5 && targetVx === 0) {
        this.surfaceVx = 0;
      }

      for (let i = 0; i < this.zones.length; i++) {
        const mult = this.zones[i].multiplier;
        this._zoneOffsets[i] = (this._zoneOffsets[i] + this.surfaceVx * mult * dt) % 24;
        if (this._zoneOffsets[i] < 0) this._zoneOffsets[i] += 24;
      }

      const rollerRadius = this.height * 0.45;
      this._rollerAngle += (this.surfaceVx / rollerRadius) * dt;
    }

    render(ctx, glowQuality = 'high') {
      const power = this.rheostat.powerNormalized;
      const radius = this.height * 0.5;
      const [tr, tg, tb] = this.rheostat.theme.rgb;
      const accentHex = this.rheostat.theme.hex;
      const trimHex = this.rheostat.theme.trim;

      ctx.save();

      // Guide rail track for moving conveyor platforms so travel path is predictable
      if (this.motion) {
        const startCx = this.startX + this.width * 0.5;
        const startCy = this.startY + this.height * 0.5;
        const endCx = this.motion.endX + this.width * 0.5;
        const endCy = this.motion.endY + this.height * 0.5;

        ctx.save();
        ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, 0.25)`;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(startCx, startCy);
        ctx.lineTo(endCx, endCy);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = trimHex;
        for (const [ex, ey] of [
          [startCx, startCy],
          [endCx, endCy],
        ]) {
          ctx.beginPath();
          ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle underglow proportional to belt speed in node's accent color
      if (glowQuality !== 'low' && power > 0.04) {
        ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${0.06 + power * 0.14})`;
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

      // Zone fills & animated tread chevrons clipped inside the belt track
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(this.x + 4, this.y + 3, this.width - 8, this.height - 6, radius - 3);
      ctx.clip();

      for (let i = 0; i < this.zones.length; i++) {
        const z = this.zones[i];
        const zx = this.x + z.start * this.width;
        const zw = (z.end - z.start) * this.width;
        const mult = z.multiplier;

        // Subtle zone tint & top warning stripe for high-speed surge zones
        if (mult > 1.15) {
          ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${0.12 + power * 0.14})`;
          ctx.fillRect(zx, this.y + 3, zw, this.height - 6);
          ctx.fillStyle = `rgba(255, 190, 85, ${0.35 + power * 0.45})`;
          ctx.fillRect(zx, this.y + 3, zw, 2.5);
        } else if (mult < 0.85) {
          ctx.fillStyle = 'rgba(10, 12, 16, 0.35)';
          ctx.fillRect(zx, this.y + 3, zw, this.height - 6);
        }

        // Clip chevrons to this zone
        ctx.save();
        ctx.beginPath();
        ctx.rect(zx, this.y + 3, zw, this.height - 6);
        ctx.clip();

        const alphaBoost = mult > 1.15 ? 0.92 : mult < 0.85 ? 0.42 : 0.68;
        ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${Math.min(1, (0.25 + power * 0.65) * alphaBoost)})`;
        ctx.lineWidth = mult > 1.15 ? 2.4 : 1.8;

        const step = 24;
        const startX = zx - step + this._zoneOffsets[i];
        const dir = this.direction >= 0 ? 5.5 : -5.5;

        for (let tx = startX; tx < zx + zw + step; tx += step) {
          ctx.beginPath();
          ctx.moveTo(tx - dir, this.y + 5);
          ctx.lineTo(tx + dir, this.y + this.height * 0.5);
          ctx.lineTo(tx - dir, this.bottom - 5);
          ctx.stroke();
        }
        ctx.restore();

        // Divider tick between zones
        if (i > 0) {
          ctx.strokeStyle = trimHex;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(zx, this.y + 3);
          ctx.lineTo(zx, this.bottom - 3);
          ctx.stroke();
        }
      }
      ctx.restore();

      // End rollers
      this._drawRoller(ctx, this.x + radius, this.y + radius, radius - 3, trimHex);
      this._drawRoller(ctx, this.right - radius, this.y + radius, radius - 3, trimHex);

      // Zone multiplier tags along the top edge (skipped if only 1 default zone)
      if (this.zones.length > 1) {
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        for (const z of this.zones) {
          const centerZx = this.x + ((z.start + z.end) * 0.5) * this.width;
          ctx.fillStyle =
            z.multiplier > 1.15
              ? accentHex
              : z.multiplier < 0.85
                ? 'rgba(180, 190, 205, 0.72)'
                : 'rgba(236, 231, 222, 0.85)';
          ctx.fillText(z.label, centerZx, this.y - 4);
        }
      }

      // Overall base speed label below belt (with REV tag on counter-current belts)
      ctx.fillStyle = accentHex;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const arrow = this.direction >= 0 ? '→' : '← REV';
      ctx.fillText(
        `CONV-${this.rheostat.nodeId} ${arrow} ${Math.round(Math.abs(this.surfaceVx))} px/s`,
        this.x + this.width * 0.5,
        this.bottom + 15
      );

      ctx.restore();
    }

    _drawRoller(ctx, cx, cy, r, trimHex = '#b89150') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this._rollerAngle);

      ctx.fillStyle = '#2c333e';
      ctx.strokeStyle = trimHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = trimHex;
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
