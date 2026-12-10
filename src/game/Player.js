(function (FR) {
  /**
   * Futuristic laboratory scientist character with smooth platformer physics,
   * coyote time, jump buffering, and conveyor surface velocity inheritance.
   */
  class Player {
  constructor({ x, y }) {
    this.initialSpawnX = x;
    this.initialSpawnY = y;
    this.spawnX = x;
    this.spawnY = y;

    this.width = 30;
    this.height = 52;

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

    const activeBarriers = barriers.filter((b) => b.isSolid);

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
    // Only solid active barriers block horizontally so climbing onto elevated platforms never snags
    this._resolveHorizontalCollisions(activeBarriers, moveDx);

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
    this._resolveVerticalCollisions(platforms, activeBarriers, prevBottom);

    // Respawn if fallen below bench
    if (this.y > 760) {
      this.reset();
    }

    // Walk animation phase
    if (this.grounded && Math.abs(this.vx) > 12) {
      this._walkCycle += dt * (Math.abs(this.vx) * 0.045);
    } else {
      this._walkCycle = 0;
    }
  }

  _resolveHorizontalCollisions(colliders, moveDx = 0) {
    for (const p of colliders) {
      if (
        this.x < p.right &&
        this.x + this.width > p.left &&
        this.y < p.bottom &&
        this.y + this.height > p.top
      ) {
        if (moveDx > 0) {
          this.x = p.left - this.width;
          this.vx = 0;
        } else if (moveDx < 0) {
          this.x = p.right;
          this.vx = 0;
        } else {
          // Eject cleanly to nearest edge if a barrier locked while overlapping
          const overlapLeft = this.x + this.width - p.left;
          const overlapRight = p.right - this.x;
          if (overlapLeft <= overlapRight) {
            this.x = p.left - this.width;
          } else {
            this.x = p.right;
          }
          this.vx = 0;
        }
      }
    }
  }

  _resolveVerticalCollisions(platforms, activeBarriers, prevBottom) {
    this.grounded = false;
    this.standingPlatform = null;

    // 1. One-way top-surface landing for platforms & moving conveyors (swept prevBottom check)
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

    // 2. Full solid vertical collision for active RED barriers
    for (const b of activeBarriers) {
      if (
        this.x < b.right &&
        this.x + this.width > b.left &&
        this.y < b.bottom &&
        this.y + this.height > b.top
      ) {
        if (this.vy >= 0) {
          this.y = b.top - this.height;
          this.vy = 0;
          this.grounded = true;
          this.standingPlatform = b;
        } else if (this.vy < 0) {
          this.y = b.bottom;
          this.vy = 0;
        }
      }
    }
  }

  render(ctx, glowQuality = 'high') {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;
    const stride = this.grounded ? Math.sin(this._walkCycle) * 5 : 4;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.facing, 1);

    // Backpack mini vacuum-tube cell
    ctx.fillStyle = '#222730';
    ctx.strokeStyle = '#6f5732';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-16, -10, 7, 20);
    ctx.strokeRect(-16, -10, 7, 20);

    // Glowing tungsten filament inside backpack
    ctx.save();
    ctx.fillStyle = '#ffbe55';
    if (glowQuality !== 'low') {
      ctx.shadowColor = '#ff9d2e';
      ctx.shadowBlur = 10;
    }
    ctx.fillRect(-14, -6, 3, 12);
    ctx.restore();

    // Legs
    ctx.strokeStyle = '#1b2028';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(-4 - stride, 24);
    ctx.moveTo(4, 12);
    ctx.lineTo(4 + stride, 24);
    ctx.stroke();

    // Futuristic lab coat / exosuit torso
    ctx.fillStyle = '#d6d2c9';
    ctx.strokeStyle = '#474f5c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-10, -10, 20, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Brass chest regulator strap
    ctx.fillStyle = '#9c7a44';
    ctx.fillRect(-9, 1, 18, 4);

    // Helmet & cathode-cyan visor
    ctx.fillStyle = '#252b34';
    ctx.strokeStyle = '#8d6e3f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -17, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = '#5bc8f8';
    if (glowQuality !== 'low') {
      ctx.shadowColor = '#5bc8f8';
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    ctx.roundRect(1, -21, 9, 7, 3);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}

  FR.Player = Player;
})(window.FR = window.FR || {});
