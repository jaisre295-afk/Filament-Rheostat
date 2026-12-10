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
    this._animTime = 0;
    this._wasGrounded = false;
    this._particles = [];
    this._emitAccum = 0;

    // Purely visual animation springs (never affect physics/hitboxes)
    this._scaleX = 1;
    this._scaleY = 1;
    this._leanAngle = 0;
    this._airBlend = 0;
    this._preLandVy = 0;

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
      this._wasGrounded = false;
      this._particles = [];
      this._scaleX = 1;
      this._scaleY = 1;
      this._leanAngle = 0;
      this._airBlend = 0;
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

    let justJumped = false;
    if (this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
      this.vy = this.jumpVelocity;
      this.grounded = false;
      this.standingPlatform = null;
      this._coyoteTimer = 0;
      this._jumpBufferTimer = 0;
      justJumped = true;
      if (audio) audio.playJump();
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
    this._preLandVy = this.vy;
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt + carryDy;
    this._resolveVerticalCollisions(platforms, prevBottom);

    const justLanded = !this._wasGrounded && this.grounded;
    this._wasGrounded = this.grounded;

    if (justLanded && audio) {
      audio.playLand();
    }

    // Trigger squash/stretch impulses on jump and land
    if (justJumped) {
      this._scaleX = 0.84;
      this._scaleY = 1.18;
    } else if (justLanded) {
      const impact = Math.min(1, Math.max(0.35, this._preLandVy / 700));
      this._scaleX = 1 + 0.22 * impact;
      this._scaleY = 1 - 0.18 * impact;
    }

    // Smoothly spring squash/stretch back to (1, 1)
    const spring = Math.min(1, 14 * dt);
    this._scaleX += (1 - this._scaleX) * spring;
    this._scaleY += (1 - this._scaleY) * spring;

    // Smooth forward lean when running & airborne pose blending
    const targetLean = this.grounded ? (this.vx / this.maxSpeed) * this.facing * 0.095 : 0;
    this._leanAngle += (targetLean - this._leanAngle) * Math.min(1, 12 * dt);

    const targetAir = this.grounded ? 0 : 1;
    this._airBlend += (targetAir - this._airBlend) * Math.min(1, 14 * dt);

    // Walk animation phase & cosmetic skin particle effects
    this._animTime += dt;
    const isMoving = Math.abs(this.vx) > 20 || !this.grounded;
    if (this.grounded && Math.abs(this.vx) > 12) {
      this._walkCycle += dt * (Math.abs(this.vx) * 0.052);
      if (audio && Math.abs(this.vx) > 45) {
        audio.playFootstep();
      }
    } else {
      this._walkCycle = 0;
    }

    if (
      audio &&
      this.grounded &&
      this.standingPlatform &&
      Math.abs(this.standingPlatform.surfaceVx) > 25
    ) {
      audio.playConveyorHum(Math.min(1, Math.abs(this.standingPlatform.surfaceVx) / 295));
    }

    this._updateSkinParticles(dt, isMoving, justLanded, justJumped);
  }

  _updateSkinParticles(dt, isMoving, justLanded, justJumped) {
    const palette = (this.skin && this.skin.palette) || DEFAULT_PALETTE;
    const style = palette.accentStyle || 'standard';
    const rarity = (this.skin && this.skin.rarity) || 'COMMON';

    // Update existing particles (O(1) swap-and-pop removal)
    for (let i = this._particles.length - 1; i >= 0; i--) {
      const p = this._particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this._particles[i] = this._particles[this._particles.length - 1];
        this._particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Landing or jump burst
    if (justLanded || justJumped) {
      const burstCount = rarity === 'LEGENDARY' ? 5 : rarity === 'EPIC' ? 4 : 3;
      const footY = this.y + this.height - 2;
      const cx = this.x + this.width * 0.5;
      for (let i = 0; i < burstCount && this._particles.length < 18; i++) {
        const spread = (i - (burstCount - 1) * 0.5) * 32;
        this._particles.push({
          x: cx + (Math.random() - 0.5) * 10,
          y: justJumped && style === 'space' ? footY - 8 : footY,
          vx: spread + (Math.random() - 0.5) * 20,
          vy: justJumped ? 25 + Math.random() * 30 : -22 - Math.random() * 25,
          life: 0.28 + Math.random() * 0.16,
          maxLife: 0.44,
          size: rarity === 'LEGENDARY' ? 2.6 : 2.0,
          color: i % 2 === 0 ? palette.visor : palette.filament,
        });
      }
    }

    // Subtle trail / ambient particles based on movement or high-rarity idle
    const emitRate = isMoving
      ? rarity === 'LEGENDARY'
        ? 0.055
        : rarity === 'EPIC'
          ? 0.075
          : 0.11
      : rarity === 'LEGENDARY' || rarity === 'EPIC' || style === 'arctic' || style === 'hazmat'
        ? 0.22
        : 0;

    if (emitRate > 0 && this._particles.length < 18) {
      this._emitAccum += dt;
      if (this._emitAccum >= emitRate) {
        this._emitAccum = 0;
        const cx = this.x + this.width * 0.5;
        const cy = this.y + this.height * 0.5;
        const driftUp = style === 'hazmat' || style === 'plasma' || style === 'prime' || style === 'golden';
        this._particles.push({
          x: cx - this.facing * 6 + (Math.random() - 0.5) * 12,
          y: cy + (Math.random() - 0.5) * 18,
          vx: -this.facing * (isMoving ? 24 : 6) + (Math.random() - 0.5) * 14,
          vy: driftUp ? -28 - Math.random() * 18 : style === 'arctic' ? 14 + Math.random() * 12 : -8,
          life: 0.35 + Math.random() * 0.2,
          maxLife: 0.55,
          size: rarity === 'LEGENDARY' ? 2.5 : 1.9,
          color: Math.random() > 0.4 ? palette.filament : palette.visor,
        });
      }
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
          const liftTolerance = Math.max(12, Math.abs(p.deltaY || 0) + 12);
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
      const bottomY = this.y + this.height;
      const runFactor = this.grounded ? Math.min(1, Math.abs(this.vx) / this.maxSpeed) : 0;
      const stride = Math.sin(this._walkCycle) * 7.5 * runFactor;
      const runBounce = this.grounded && runFactor > 0.08 ? -Math.abs(Math.sin(this._walkCycle)) * 2.2 * runFactor : 0;
      const idleBob = this.grounded && runFactor <= 0.08 ? Math.sin(this._animTime * 2.8) * 1.2 : 0;
      const palette = (this.skin && this.skin.palette) || DEFAULT_PALETTE;

      // Render subtle world-space cosmetic skin particles behind the scientist
      if (this._particles.length > 0) {
        ctx.save();
        for (const p of this._particles) {
          const alpha = Math.max(0, Math.min(0.75, (p.life / p.maxLife) * 0.75));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const pose = {
        stride,
        airBlend: this._airBlend,
        isRising: this.vy < -40,
        armSwing: Math.sin(this._walkCycle) * 5.5 * runFactor,
      };

      // Anchor squash/stretch at feet (bottomY) so feet stay planted on platforms
      ctx.save();
      ctx.translate(cx, bottomY + runBounce + idleBob);
      ctx.scale(this.facing * this._scaleX, this._scaleY);
      ctx.rotate(this._leanAngle);
      ctx.translate(0, -this.height * 0.5);
      Player.drawScientist(ctx, palette, stride, glowQuality, this._animTime, pose);
      ctx.restore();
    }

    static drawScientist(
      ctx,
      palette = DEFAULT_PALETTE,
      stride = 0,
      glowQuality = 'high',
      animTime = 0,
      pose = null
    ) {
      const style = palette.accentStyle || 'standard';
      const pulse = 0.78 + 0.22 * Math.sin(animTime * 4.2);
      const airBlend = pose ? pose.airBlend : 0;
      const isRising = pose ? pose.isRising : false;
      const armSwing = pose ? pose.armSwing : Math.sin(animTime * 2.2) * 1.2;

      // Quantum suit orbiting halo behind scientist
      if (style === 'quantum') {
        ctx.save();
        ctx.strokeStyle = palette.visor;
        ctx.lineWidth = 1.6;
        if (glowQuality !== 'low') {
          ctx.shadowColor = palette.filamentGlow;
          ctx.shadowBlur = 10 * pulse;
        }
        ctx.beginPath();
        ctx.ellipse(0, -2, 18, 7 + Math.sin(animTime * 2.5) * 1.5, -0.35 + Math.sin(animTime * 1.6) * 0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Back arm (behind torso, swinging opposite to front leg)
      ctx.save();
      ctx.strokeStyle = palette.legs;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const backArmEndX = 2 - armSwing - airBlend * (isRising ? -3 : 4);
      const backArmEndY = 7 - airBlend * (isRising ? 7 : 5);
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(backArmEndX, backArmEndY);
      ctx.stroke();
      ctx.restore();

      // Backpack mini vacuum-tube cell (double tank for space, finned for plasma)
      ctx.fillStyle = palette.helmet;
      ctx.strokeStyle = palette.helmetTrim;
      ctx.lineWidth = 1.5;
      const packW = style === 'space' ? 9 : 7;
      ctx.fillRect(-16, -10, packW, 20);
      ctx.strokeRect(-16, -10, packW, 20);

      if (style === 'plasma') {
        ctx.fillStyle = palette.strap;
        ctx.beginPath();
        ctx.moveTo(-16, -10);
        ctx.lineTo(-22, -16);
        ctx.lineTo(-14, -6);
        ctx.closePath();
        ctx.fill();
      }

      // Glowing filament inside backpack (pulses gently)
      ctx.save();
      ctx.fillStyle = palette.filament;
      if (glowQuality !== 'low') {
        ctx.shadowColor = palette.filamentGlow;
        ctx.shadowBlur = 10 * pulse;
      }
      ctx.fillRect(-14, -6, 3, 12);
      if (style === 'prime' || style === 'space' || style === 'elite') {
        ctx.fillRect(-10, -4, 2, 8);
      }
      ctx.restore();

      // Legs (blends smoothly between grounded stride and jump/fall pose)
      ctx.strokeStyle = palette.legs;
      ctx.lineWidth = style === 'industrial' ? 6 : 5;
      ctx.lineCap = 'round';
      const airBackX = isRising ? -7 : -6;
      const airBackY = isRising ? 21 : 23;
      const airFrontX = isRising ? 6 : 6;
      const airFrontY = isRising ? 18 : 23;

      const leftFootX = (-4 - stride) * (1 - airBlend) + airBackX * airBlend;
      const leftFootY = 24 * (1 - airBlend) + airBackY * airBlend;
      const rightFootX = (4 + stride) * (1 - airBlend) + airFrontX * airBlend;
      const rightFootY = 24 * (1 - airBlend) + airFrontY * airBlend;

      ctx.beginPath();
      ctx.moveTo(-4, 12);
      ctx.lineTo(leftFootX, leftFootY);
      ctx.moveTo(4, 12);
      ctx.lineTo(rightFootX, rightFootY);
      ctx.stroke();

      // Futuristic lab coat / exosuit torso
      ctx.fillStyle = palette.torso;
      ctx.strokeStyle = palette.torsoBorder;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-10, -10, 20, 24, 5);
      ctx.fill();
      ctx.stroke();

      // Heavy industrial shoulder pauldrons
      if (style === 'industrial' || style === 'elite') {
        ctx.fillStyle = palette.helmetTrim;
        ctx.fillRect(-12, -11, 5, 7);
        ctx.fillRect(7, -11, 5, 7);
      }

      // Suit-specific glowing chest/shoulder detail
      ctx.fillStyle = palette.strap;
      if (style === 'cyber') {
        ctx.fillRect(-9, -2, 18, 2.5);
        ctx.fillRect(-9, 3, 18, 2.5);
      } else if (style === 'neon') {
        ctx.fillRect(-9, -7, 3, 19);
        ctx.fillRect(6, -7, 3, 19);
      } else if (style === 'hazmat') {
        ctx.fillRect(-9, 0, 18, 5);
        ctx.fillStyle = palette.helmetTrim;
        ctx.fillRect(-8, -8, 16, 3);
      } else if (style === 'arctic') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-10, -11, 20, 4);
        ctx.fillStyle = palette.strap;
        ctx.fillRect(-8, 1, 16, 3);
      } else if (style === 'plasma' || style === 'golden' || style === 'elite') {
        ctx.save();
        if (glowQuality !== 'low') {
          ctx.shadowColor = palette.filamentGlow;
          ctx.shadowBlur = 9;
        }
        ctx.beginPath();
        ctx.arc(0, 1, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (style === 'phosphor') {
        ctx.fillRect(-9, 1, 18, 3);
        ctx.fillRect(-2, -6, 4, 14);
      } else if (style === 'industrial') {
        ctx.fillRect(-9, -1, 18, 5);
        ctx.fillStyle = '#181c22';
        ctx.fillRect(-5, -1, 3, 5);
        ctx.fillRect(2, -1, 3, 5);
      } else if (style === 'shadow') {
        ctx.fillRect(-1, -7, 2, 16);
      } else if (style === 'prime') {
        ctx.fillRect(-9, 0, 18, 4);
        ctx.fillRect(-8, -8, 16, 2.5);
      } else {
        ctx.fillRect(-9, 1, 18, 4);
      }

      // Front arm (swinging opposite to back arm, raised during jump/fall)
      ctx.save();
      ctx.strokeStyle = palette.torsoBorder;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      const frontArmEndX = -2 + armSwing + airBlend * (isRising ? 4 : 5);
      const frontArmEndY = 8 - airBlend * (isRising ? 8 : 4);
      ctx.beginPath();
      ctx.moveTo(-2, -4);
      ctx.lineTo(frontArmEndX, frontArmEndY);
      ctx.stroke();
      ctx.restore();

      // Helmet & accessories
      const helmetR = style === 'space' ? 11.5 : 10;
      ctx.fillStyle = palette.helmet;
      ctx.strokeStyle = palette.helmetTrim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -17, helmetR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Helmet accessories per style
      if (style === 'cyber') {
        ctx.strokeStyle = palette.visor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-6, -24);
        ctx.lineTo(-9, -31);
        ctx.stroke();
        // Blinking comms LED tip
        ctx.fillStyle = Math.sin(animTime * 6) > 0 ? palette.visor : '#1a2639';
        ctx.beginPath();
        ctx.arc(-9, -31, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (style === 'industrial') {
        // Blinking amber hazard beacon on helmet top
        ctx.fillStyle = Math.sin(animTime * 5) > 0 ? '#ffd166' : '#6f5732';
        ctx.fillRect(-3, -29, 6, 3);
      } else if (style === 'elite') {
        ctx.fillStyle = palette.helmetTrim;
        ctx.beginPath();
        ctx.moveTo(-6, -25);
        ctx.lineTo(-10, -33);
        ctx.lineTo(-2, -26);
        ctx.closePath();
        ctx.fill();
      } else if (style === 'prime') {
        ctx.fillStyle = palette.helmetTrim;
        ctx.fillRect(-4, -29, 8, 3);
      } else if (style === 'shadow') {
        ctx.fillStyle = palette.torso;
        ctx.beginPath();
        ctx.moveTo(-10, -17);
        ctx.lineTo(0, -29);
        ctx.lineTo(10, -17);
        ctx.closePath();
        ctx.fill();
      }

      // Visor
      ctx.save();
      ctx.fillStyle = palette.visor;
      if (glowQuality !== 'low') {
        ctx.shadowColor = palette.visor;
        ctx.shadowBlur = 8;
      }
      if (style === 'shadow' || style === 'neon') {
        ctx.fillRect(1, -19, 9, 3);
        if (style === 'neon') ctx.fillRect(2, -15, 7, 2);
      } else if (style === 'space') {
        ctx.beginPath();
        ctx.arc(2, -17, 7.5, -0.8, 0.8);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(1, -21, 9, 7, 3);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  FR.Player = Player;
})(window.FR = window.FR || {});
