(function (FR) {
  const DEFAULT_PALETTE = Object.freeze({
    torso: '#d6d2c9',
    torsoBorder: '#474f5c',
    strap: '#9c7a44',
    helmet: '#252b34',
    helmetTrim: '#8d6e3f',
    visor: '#5bc8f8',
    filament: '#ffbe55',
    filamentGlow: '#ff9d2e',
    legs: '#1b2028',
    accentStyle: 'standard',
  });

  /**
   * Futuristic laboratory scientist character with smooth platformer physics,
   * coyote time, jump buffering, and conveyor surface velocity inheritance.
   */
  class Player {
    constructor({ x, y, skin = null }) {
      this.initialSpawnX = x;
      this.initialSpawnY = y;
      this.spawnX = x;
      this.spawnY = y;

      this.width = 30;
      this.height = 52;
      this.skin = skin;

    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    this.facing = 1; // 1 = right, -1 = left
    this.grounded = false;
    this.standingPlatform = null;

    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
    this._walkCycle = 0;
    this._currentSurfaceVx = 0;

      // Tuned platformer constants (1280x720 logical space)
      this.moveAccel = 2200;
      this.airAccel = 1850;
      this.maxSpeed = 275;
      this.groundFriction = 2100;
      this.airDrag = 340;
      this.gravity = 1520;
      this.earlyReleaseGravityMult = 2.5;
      this.maxFallSpeed = 820;
      this.jumpVelocity = -685;
  }

  setSpawn(x, y) {
    this.spawnX = x;
    this.spawnY = y;
  }

  resetToInitialSpawn() {
    this.spawnX = this.initialSpawnX;
    this.spawnY = this.initialSpawnY;
    this.reset();
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.standingPlatform = null;
      this._coyoteTimer = 0;
      this._jumpBufferTimer = 0;
      this._currentSurfaceVx = 0;
    }

  update(dt, input, platforms, audio, barriers = [], worldWidth = 1280) {
      const moveLeft = input.isDown('KeyA') || input.isDown('ArrowLeft');
      const moveRight = input.isDown('KeyD') || input.isDown('ArrowRight');
      const jumpHeld =
        input.isDown('Space') || input.isDown('KeyW') || input.isDown('ArrowUp');
      const jumpPressed =
        input.wasPressed('Space') || input.wasPressed('KeyW') || input.wasPressed('ArrowUp');

    let dir = 0;
    if (moveLeft) dir -= 1;
    if (moveRight) dir += 1;

    if (dir !== 0) {
      this.facing = dir;
      const accel = this.grounded ? this.moveAccel : this.airAccel;
      this.vx += dir * accel * dt;
      if (Math.abs(this.vx) > this.maxSpeed) {
        this.vx = Math.sign(this.vx) * this.maxSpeed;
      }
    } else {
      const decel = this.grounded ? this.groundFriction : this.airDrag;
      if (Math.abs(this.vx) <= decel * dt) {
        this.vx = 0;
      } else {
        this.vx -= Math.sign(this.vx) * decel * dt;
      }
    }

    // Coyote time & jump buffer
    if (this.grounded) {
      this._coyoteTimer = 0.12;
    } else {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
    }

    if (jumpPressed) {
      this._jumpBufferTimer = 0.14;
    } else {
      this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - dt);
    }

    if (this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
      this.vy = this.jumpVelocity;
      this.grounded = false;
      this.standingPlatform = null;
      this._coyoteTimer = 0;
      this._jumpBufferTimer = 0;
      if (audio) audio.playRelayClick(880);
    }

      // Apply gravity (higher gravity when ascending and jump key released early for variable jump height)
      const gravMult = this.vy < 0 && !jumpHeld ? this.earlyReleaseGravityMult : 1;
      this.vy = Math.min(this.maxFallSpeed, this.vy + this.gravity * gravMult * dt);

    // Horizontal movement (own velocity + smoothly interpolated conveyor zone velocity + platform motion delta)
    let targetSurfaceVx = 0;
    let carryDx = 0;
    let carryDy = 0;
    if (this.grounded && this.standingPlatform) {
      const centerX = this.x + this.width * 0.5;
      targetSurfaceVx =
        typeof this.standingPlatform.getSurfaceVxAt === 'function'
          ? this.standingPlatform.getSurfaceVxAt(centerX)
          : this.standingPlatform.surfaceVx;
      carryDx = this.standingPlatform.deltaX || 0;
      carryDy = this.standingPlatform.deltaY || 0;
    }
    this._currentSurfaceVx += (targetSurfaceVx - this._currentSurfaceVx) * Math.min(1, 14 * dt);
    if (!this.grounded) {
      this._currentSurfaceVx = 0;
    }

    const moveDx = (this.vx + this._currentSurfaceVx) * dt + carryDx;
    this.x += moveDx;

    // Clamp to world stage bounds
    if (this.x < 16) {
      this.x = 16;
      this.vx = 0;
    } else if (this.x + this.width > worldWidth - 16) {
      this.x = worldWidth - 16 - this.width;
      this.vx = 0;
    }

    // Vertical movement with swept landing check so player never falls through platforms or moving lifts
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt + carryDy;
    this._resolveVerticalCollisions(platforms, prevBottom);

    // Walk animation phase
    if (this.grounded && Math.abs(this.vx) > 12) {
      this._walkCycle += dt * (Math.abs(this.vx) * 0.045);
    } else {
      this._walkCycle = 0;
    }
  }

  _resolveVerticalCollisions(platforms, prevBottom) {
    this.grounded = false;
    this.standingPlatform = null;

    // One-way top-surface landing for platforms & moving conveyors (swept prevBottom check)
    if (this.vy >= 0) {
      let bestTop = Infinity;
      let bestPlatform = null;

      for (const p of platforms) {
        if (this.x < p.right && this.x + this.width > p.left) {
          const liftTolerance = Math.abs(p.deltaY || 0) + 8;
          const currBottom = this.y + this.height;
          if (prevBottom <= p.top + liftTolerance && currBottom >= p.top) {
            if (p.top < bestTop) {
              bestTop = p.top;
              bestPlatform = p;
            }
          }
        }
      }

      if (bestPlatform) {
        this.y = bestPlatform.top - this.height;
        this.vy = 0;
        this.grounded = true;
        this.standingPlatform = bestPlatform;
      }
    }
  }

    render(ctx, glowQuality = 'high') {
      const cx = this.x + this.width * 0.5;
      const cy = this.y + this.height * 0.5;
      const stride = this.grounded ? Math.sin(this._walkCycle) * 5 : 4;
      const palette = (this.skin && this.skin.palette) || DEFAULT_PALETTE;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(this.facing, 1);
      Player.drawScientist(ctx, palette, stride, glowQuality);
      ctx.restore();
    }

    static drawScientist(ctx, palette = DEFAULT_PALETTE, stride = 0, glowQuality = 'high') {
      // Backpack mini vacuum-tube cell
      ctx.fillStyle = palette.helmet;
      ctx.strokeStyle = palette.helmetTrim;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-16, -10, 7, 20);
      ctx.strokeRect(-16, -10, 7, 20);

      // Glowing filament inside backpack
      ctx.save();
      ctx.fillStyle = palette.filament;
      if (glowQuality !== 'low') {
        ctx.shadowColor = palette.filamentGlow;
        ctx.shadowBlur = 10;
      }
      ctx.fillRect(-14, -6, 3, 12);
      if (palette.accentStyle === 'prime') {
        ctx.fillRect(-10, -4, 2, 8);
      }
      ctx.restore();

      // Legs
      ctx.strokeStyle = palette.legs;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(-4 - stride, 24);
      ctx.moveTo(4, 12);
      ctx.lineTo(4 + stride, 24);
      ctx.stroke();

      // Futuristic lab coat / exosuit torso
      ctx.fillStyle = palette.torso;
      ctx.strokeStyle = palette.torsoBorder;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 24, 5);
      ctx.fill();
      ctx.stroke();

      // Suit-specific glowing chest/shoulder detail
      ctx.fillStyle = palette.strap;
      if (palette.accentStyle === 'twin_arc') {
        ctx.fillRect(-9, -2, 18, 2.5);
        ctx.fillRect(-9, 3, 18, 2.5);
      } else if (palette.accentStyle === 'hazmat') {
        ctx.fillRect(-9, 0, 18, 5);
        ctx.fillStyle = palette.helmetTrim;
        ctx.fillRect(-8, -8, 16, 3);
      } else if (palette.accentStyle === 'phosphor') {
        ctx.fillRect(-9, 1, 18, 3);
        ctx.fillRect(-2, -6, 4, 14);
      } else if (palette.accentStyle === 'prime') {
        ctx.fillRect(-9, 0, 18, 4);
        ctx.fillRect(-8, -8, 16, 2.5);
      } else {
        ctx.fillRect(-9, 1, 18, 4);
      }

      // Helmet & visor
      ctx.fillStyle = palette.helmet;
      ctx.strokeStyle = palette.helmetTrim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -17, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Prime suit crown crest
      if (palette.accentStyle === 'prime') {
        ctx.fillStyle = palette.helmetTrim;
        ctx.fillRect(-4, -29, 8, 3);
      }

      ctx.save();
      ctx.fillStyle = palette.visor;
      if (glowQuality !== 'low') {
        ctx.shadowColor = palette.visor;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.roundRect(1, -21, 9, 7, 3);
      ctx.fill();
      ctx.restore();
    }
  }

  FR.Player = Player;
})(window.FR = window.FR || {});
