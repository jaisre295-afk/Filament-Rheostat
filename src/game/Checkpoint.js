(function (FR) {
  /**
   * Diegetic thermionic checkpoint pylon placed at balanced intervals.
   * Activates when the scientist passes through, saving their respawn position
   * with clear visual and audio feedback.
   */
  class Checkpoint {
    constructor({ x, y }) {
      // (x, y) is bottom-center on the supporting platform
      this.centerX = x;
      this.baseY = y;
      this.x = x - 14;
      this.y = y - 54;
      this.width = 28;
      this.height = 54;

      this.active = false;
      this._pulsePhase = 0;
      this._activateBannerTimer = 0;
      this._ringProgress = 1;
    }

    reset() {
      this.active = false;
      this._pulsePhase = 0;
      this._activateBannerTimer = 0;
      this._ringProgress = 1;
    }

    intersectsPlayer(player) {
      return (
        player.x < this.x + this.width &&
        player.x + player.width > this.x &&
        player.y < this.baseY &&
        player.y + player.height > this.y
      );
    }

    activate(player, audio, silent = false) {
      this.active = true;
      player.setSpawn(this.centerX - player.width * 0.5, this.baseY - player.height - 2);
      if (!silent) {
        this._activateBannerTimer = 1.4;
        this._ringProgress = 0;
        if (audio && typeof audio.playCheckpointChime === 'function') {
          audio.playCheckpointChime();
        } else if (audio) {
          audio.playRelayClick(920);
        }
      }
    }

    update(dt, player, audio) {
      this._pulsePhase += dt * (this.active ? 5 : 2);
      if (this._activateBannerTimer > 0) {
        this._activateBannerTimer = Math.max(0, this._activateBannerTimer - dt);
      }
      if (this._ringProgress < 1) {
        this._ringProgress = Math.min(1, this._ringProgress + dt * 2.2);
      }

      if (!this.active && this.intersectsPlayer(player)) {
        this.activate(player, audio, false);
        return true;
      }
      return false;
    }

    render(ctx, glowQuality = 'high') {
      const pulse = 0.78 + 0.22 * Math.sin(this._pulsePhase);
      const color = this.active ? '#5bc8f8' : '#6f5732';

      ctx.save();

      if (glowQuality !== 'low' && this.active) {
        const halo = ctx.createRadialGradient(
          this.centerX,
          this.y + 14,
          3,
          this.centerX,
          this.y + 14,
          44
        );
        halo.addColorStop(0, `rgba(91, 200, 248, ${0.35 * pulse})`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(this.centerX, this.y + 14, 44, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding activation pulse ring
      if (this._ringProgress < 1) {
        const r = 10 + this._ringProgress * 46;
        ctx.strokeStyle = `rgba(91, 200, 248, ${1 - this._ringProgress})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(this.centerX, this.y + 12, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Base socket
      ctx.fillStyle = '#181c22';
      ctx.strokeStyle = '#3b4350';
      ctx.lineWidth = 1.5;
      ctx.fillRect(this.centerX - 10, this.baseY - 8, 20, 8);
      ctx.strokeRect(this.centerX - 10, this.baseY - 8, 20, 8);

      // Vertical mast
      ctx.fillStyle = '#252b34';
      ctx.fillRect(this.centerX - 3, this.y + 14, 6, 32);

      // Top beacon bulb
      ctx.save();
      ctx.fillStyle = this.active ? '#d8f4ff' : '#3a4250';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      if (glowQuality !== 'low' && this.active) {
        ctx.shadowColor = '#5bc8f8';
        ctx.shadowBlur = 14 * pulse;
      }
      ctx.beginPath();
      ctx.arc(this.centerX, this.y + 12, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = this.active ? '#5bc8f8' : 'rgba(180, 190, 205, 0.55)';
      ctx.font = '700 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(this.active ? 'SAVED' : 'CP', this.centerX, this.y - 2);

      // Floating activation toast
      if (this._activateBannerTimer > 0) {
        const alpha = Math.min(1, this._activateBannerTimer * 1.5);
        const floatY = this.y - 20 - (1 - alpha) * 10;
        ctx.fillStyle = `rgba(91, 200, 248, ${alpha})`;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText('CHECKPOINT SAVED', this.centerX, floatY);
      }

      ctx.restore();
    }
  }

  FR.Checkpoint = Checkpoint;
})(window.FR = window.FR || {});
