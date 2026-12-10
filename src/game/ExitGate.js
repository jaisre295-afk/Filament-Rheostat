(function (FR) {
  /**
   * Vacuum-tube airlock exit gate placed at the end of a chamber.
   * Activates only when the player reaches its entrance zone, plays a smooth
   * door-opening animation, and triggers chamber completion.
   */
  class ExitGate {
    constructor({ x, y, width = 58, height = 76 }) {
      // (x, y) is bottom-center on the target platform
      this.centerX = x;
      this.baseY = y;
      this.x = x - width * 0.5;
      this.y = y - height;
      this.width = width;
      this.height = height;

      this.activated = false;
      this.openProgress = 0; // 0 (closed) -> 1 (fully open)
      this.completedTriggered = false;
      this._postOpenTimer = 0;
      this._pulsePhase = 0;
      this._sparks = [];
    }

    reset() {
      this.activated = false;
      this.openProgress = 0;
      this.completedTriggered = false;
      this._postOpenTimer = 0;
      this._sparks = [];
    }

    intersectsPlayer(player) {
      return (
        player.x < this.x + this.width - 6 &&
        player.x + player.width > this.x + 6 &&
        player.y < this.baseY &&
        player.y + player.height > this.y + 10
      );
    }

    /**
     * Updates gate animation and returns true on the single frame
     * the level-completion transition should fire.
     */
    update(dt, player, audio) {
      this._pulsePhase += dt * (this.activated ? 7 : 2.8);

      if (!this.activated && this.intersectsPlayer(player)) {
        this.activated = true;
        if (audio) audio.playRelayClick(980);
      }

      // Update celebratory portal sparks (O(1) swap-and-pop removal)
      for (let i = this._sparks.length - 1; i >= 0; i--) {
        const s = this._sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this._sparks[i] = this._sparks[this._sparks.length - 1];
          this._sparks.pop();
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      if (this.activated) {
        // Gently center the scientist inside the glowing airlock portal
        const targetX = this.centerX - player.width * 0.5;
        player.x += (targetX - player.x) * Math.min(1, 8 * dt);

        if (this._sparks.length < 18) {
          this._sparks.push({
            x: this.centerX + (Math.random() - 0.5) * 32,
            y: this.baseY - 8 - Math.random() * 20,
            vx: (Math.random() - 0.5) * 30,
            vy: -45 - Math.random() * 45,
            life: 0.45 + Math.random() * 0.25,
            maxLife: 0.7,
            color: Math.random() > 0.4 ? '#5bc8f8' : '#ffbe55',
          });
        }
      }

      if (this.activated && this.openProgress < 1) {
        this.openProgress = Math.min(1, this.openProgress + dt / 0.72);
      } else if (this.activated && !this.completedTriggered) {
        this._postOpenTimer += dt;
        if (this._postOpenTimer >= 0.3) {
          this.completedTriggered = true;
          return true;
        }
      }

      return false;
    }

    render(ctx, glowQuality = 'high') {
      const ease = 1 - Math.pow(1 - this.openProgress, 3);
      const pulse = 0.8 + 0.2 * Math.sin(this._pulsePhase);
      const innerX = this.x + 8;
      const innerY = this.y + 16;
      const innerW = this.width - 16;
      const innerH = this.height - 16;

      ctx.save();

      // Radiant portal halo when idle or opening
      if (glowQuality !== 'low') {
        const radius = 64 + ease * 42;
        const halo = ctx.createRadialGradient(
          this.centerX,
          this.baseY - innerH * 0.5,
          6,
          this.centerX,
          this.baseY - innerH * 0.5,
          radius
        );
        halo.addColorStop(0, `rgba(91, 200, 248, ${(0.22 + ease * 0.38) * pulse})`);
        halo.addColorStop(0.55, `rgba(255, 175, 64, ${0.14 + ease * 0.22})`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(this.centerX, this.baseY - innerH * 0.5, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer brushed-steel airlock frame
      ctx.fillStyle = '#191e26';
      ctx.strokeStyle = '#8d6e3f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, [10, 10, 2, 2]);
      ctx.fill();
      ctx.stroke();

      // Glowing portal interior revealed behind the sliding doors
      const portalGrad = ctx.createLinearGradient(innerX, innerY, innerX, this.baseY);
      portalGrad.addColorStop(0, `rgba(216, 244, 255, ${0.35 + ease * 0.65})`);
      portalGrad.addColorStop(0.55, `rgba(91, 200, 248, ${0.3 + ease * 0.65})`);
      portalGrad.addColorStop(1, `rgba(255, 165, 50, ${0.25 + ease * 0.55})`);
      ctx.fillStyle = portalGrad;
      ctx.fillRect(innerX, innerY, innerW, innerH);

      // Sliding dual blast doors clipped inside doorway
      ctx.save();
      ctx.beginPath();
      ctx.rect(innerX, innerY, innerW, innerH);
      ctx.clip();

      const halfDoorW = innerW * 0.5;
      const slideOffset = ease * (halfDoorW + 2);

      // Left door
      ctx.fillStyle = '#262d38';
      ctx.strokeStyle = '#6f5732';
      ctx.lineWidth = 1.5;
      ctx.fillRect(innerX - slideOffset, innerY, halfDoorW, innerH);
      ctx.strokeRect(innerX - slideOffset, innerY, halfDoorW, innerH);

      // Right door
      ctx.fillRect(innerX + halfDoorW + slideOffset, innerY, halfDoorW, innerH);
      ctx.strokeRect(innerX + halfDoorW + slideOffset, innerY, halfDoorW, innerH);

      // Center seam indicator when closed
      if (ease < 0.15) {
        ctx.strokeStyle = `rgba(91, 200, 248, ${0.65 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(this.centerX, innerY + 4);
        ctx.lineTo(this.centerX, this.baseY - 4);
        ctx.stroke();
      }
      ctx.restore();

      // EXIT header plate & beacon LEDs
      ctx.fillStyle = '#12161c';
      ctx.strokeStyle = this.activated ? '#5bc8f8' : '#b89150';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(this.centerX - 24, this.y - 14, 48, 16, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.activated ? '#d8f4ff' : '#5bc8f8';
      if (glowQuality !== 'low') {
        ctx.shadowColor = '#5bc8f8';
        ctx.shadowBlur = 8 * pulse;
      }
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.activated ? 'OPENING' : 'EXIT', this.centerX, this.y - 6);

      // Portal sparks
      if (this._sparks.length > 0) {
        ctx.shadowBlur = 0;
        for (const s of this._sparks) {
          ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  FR.ExitGate = ExitGate;
})(window.FR = window.FR || {});
