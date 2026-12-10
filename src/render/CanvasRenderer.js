(function (FR) {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  /**
   * Responsive high-DPI 2D Canvas renderer for the vacuum-tube laboratory scene
   * and active chamber stage.
   */
  class CanvasRenderer {
  constructor(canvas, settingsManager) {
    this._canvas = canvas;
    this._ctx = canvas.getContext('2d');
    this._settings = settingsManager;

    this._width = window.innerWidth;
    this._height = window.innerHeight;
    this._dpr = 1;

    this._particles = this._createDustMotes(48);
    this._tubes = [
      { x: 165, y: 410, scale: 1.05, phase: 0.2, voltage: 6.3 },
      { x: 285, y: 445, scale: 0.82, phase: 1.7, voltage: 5.8 },
      { x: 995, y: 445, scale: 0.82, phase: 2.6, voltage: 6.1 },
      { x: 1115, y: 410, scale: 1.05, phase: 4.1, voltage: 6.4 },
    ];

    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
    this.resize();
  }

  destroy() {
    window.removeEventListener('resize', this._onResize);
  }

  resize() {
    this._dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._width = window.innerWidth;
    this._height = window.innerHeight;

    this._canvas.width = Math.floor(this._width * this._dpr);
    this._canvas.height = Math.floor(this._height * this._dpr);
    this._canvas.style.width = `${this._width}px`;
    this._canvas.style.height = `${this._height}px`;
  }

  screenToLogical(clientX, clientY) {
    const rect = this._canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const scale = Math.max(this._width / LOGICAL_WIDTH, this._height / LOGICAL_HEIGHT);
    const offsetX = (this._width - LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (this._height - LOGICAL_HEIGHT * scale) * 0.5;

    return {
      x: (sx - offsetX) / scale,
      y: (sy - offsetY) / scale,
    };
  }

  setCursor(cursor) {
    this._canvas.style.cursor = cursor;
  }

  _createDustMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random() * LOGICAL_WIDTH,
        y: Math.random() * LOGICAL_HEIGHT,
        radius: 0.8 + Math.random() * 1.9,
        speedY: 8 + Math.random() * 18,
        driftPhase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.45,
      });
    }
    return motes;
  }

  update(dt) {
    for (const mote of this._particles) {
      mote.y -= mote.speedY * dt;
      mote.x += Math.sin(mote.driftPhase + mote.y * 0.015) * 8 * dt;
      if (mote.y < -12) {
        mote.y = LOGICAL_HEIGHT + 12;
        mote.x = Math.random() * LOGICAL_WIDTH;
      }
    }
  }

  render(timeSeconds, state, activeChamber, scene = null) {
    const ctx = this._ctx;
    const glowQuality = this._settings.get('glowQuality');

    ctx.save();
    ctx.scale(this._dpr, this._dpr);

    // Clear full viewport
    ctx.fillStyle = '#07090b';
    ctx.fillRect(0, 0, this._width, this._height);

    // Cover-fit logical 1280x720 stage into current viewport
    const scale = Math.max(this._width / LOGICAL_WIDTH, this._height / LOGICAL_HEIGHT);
    const offsetX = (this._width - LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (this._height - LOGICAL_HEIGHT * scale) * 0.5;

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    this._drawLabBackdrop(ctx, timeSeconds, activeChamber);
    this._drawIndustrialBench(ctx);

    for (const tube of this._tubes) {
      this._drawVacuumTube(ctx, tube, timeSeconds, glowQuality);
    }

    if (state === 'PLAYING' && scene) {
      scene.render(ctx, glowQuality);
    } else if (state === 'PLAYING' && activeChamber) {
      this._drawChamberStageStub(ctx, timeSeconds, activeChamber, glowQuality);
    }

    this._drawDustMotes(ctx);
    ctx.restore();
  }

  _drawLabBackdrop(ctx, time, activeChamber) {
    const bgGrad = ctx.createRadialGradient(640, 320, 60, 640, 360, 780);
    bgGrad.addColorStop(0, activeChamber ? '#1a1814' : '#181512');
    bgGrad.addColorStop(0.55, '#0e1115');
    bgGrad.addColorStop(1, '#06080a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle schematic grid
    ctx.strokeStyle = 'rgba(184, 145, 80, 0.045)';
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let x = 0; x <= LOGICAL_WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, LOGICAL_HEIGHT);
    }
    for (let y = 0; y <= LOGICAL_HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(LOGICAL_WIDTH, y);
    }
    ctx.stroke();

    // Overhead conduit pipes
    ctx.fillStyle = '#14181e';
    ctx.fillRect(0, 44, LOGICAL_WIDTH, 14);
    ctx.fillStyle = '#242a34';
    ctx.fillRect(0, 44, LOGICAL_WIDTH, 3);

    // Subtle analog gauge silhouette in upper-center background
    const pulse = Math.sin(time * 1.1) * 0.08;
    ctx.save();
    ctx.translate(640, 220);
    ctx.strokeStyle = 'rgba(184, 145, 80, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 150, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Gauge needle
    const angle = -Math.PI * 0.5 + pulse;
    ctx.strokeStyle = 'rgba(255, 157, 46, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 120, Math.sin(angle) * 120);
    ctx.stroke();
    ctx.restore();
  }

  _drawIndustrialBench(ctx) {
    const benchY = 580;

    const metalGrad = ctx.createLinearGradient(0, benchY, 0, LOGICAL_HEIGHT);
    metalGrad.addColorStop(0, '#222730');
    metalGrad.addColorStop(0.12, '#161a20');
    metalGrad.addColorStop(1, '#090b0e');

    ctx.fillStyle = metalGrad;
    ctx.fillRect(0, benchY, LOGICAL_WIDTH, LOGICAL_HEIGHT - benchY);

    // Brass trim rail
    ctx.fillStyle = '#6f5732';
    ctx.fillRect(0, benchY, LOGICAL_WIDTH, 4);

    // Rivets along the bench rail
    ctx.fillStyle = '#b89150';
    for (let x = 40; x < LOGICAL_WIDTH; x += 80) {
      ctx.beginPath();
      ctx.arc(x, benchY + 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawVacuumTube(ctx, tube, time, glowQuality) {
    const flicker = 0.88 + 0.12 * Math.sin(time * 3.1 + tube.phase) + 0.04 * Math.sin(time * 17 + tube.phase);

    ctx.save();
    ctx.translate(tube.x, tube.y);
    ctx.scale(tube.scale, tube.scale);

    // Volumetric glow behind tube
    if (glowQuality !== 'low') {
      const radius = glowQuality === 'high' ? 190 : 135;
      const halo = ctx.createRadialGradient(0, 20, 8, 0, 20, radius);
      halo.addColorStop(0, `rgba(255, 166, 56, ${0.34 * flicker})`);
      halo.addColorStop(0.45, `rgba(201, 93, 18, ${0.14 * flicker})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 20, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bakelite & brass base socket
    ctx.fillStyle = '#15171c';
    ctx.strokeStyle = '#3b414c';
    ctx.lineWidth = 2;
    this._roundRect(ctx, -44, 115, 88, 42, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#8d6e3f';
    ctx.fillRect(-42, 115, 84, 6);

    // Glass envelope
    const glassGrad = ctx.createLinearGradient(-40, -100, 40, 115);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.13)');
    glassGrad.addColorStop(0.5, 'rgba(25, 30, 38, 0.35)');
    glassGrad.addColorStop(1, 'rgba(10, 12, 16, 0.65)');

    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = 'rgba(200, 215, 235, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-38, 115);
    ctx.lineTo(-38, -55);
    ctx.arc(0, -55, 38, Math.PI, 0, false);
    ctx.lineTo(38, 115);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Internal dark anode plates
    ctx.fillStyle = '#1c2129';
    ctx.fillRect(-20, -45, 40, 130);
    ctx.strokeStyle = '#3a4250';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-20, -45, 40, 130);

    // Glowing tungsten filament coil
    ctx.save();
    ctx.strokeStyle = `rgba(255, 236, 185, ${0.95 * flicker})`;
    ctx.shadowColor = '#ff9d2e';
    ctx.shadowBlur = glowQuality === 'low' ? 6 : 22 * flicker;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let y = -28; y <= 66; y += 6) {
      const xOffset = ((y / 6) % 2 === 0 ? -1 : 1) * 9;
      if (y === -28) ctx.moveTo(0, y);
      else ctx.lineTo(xOffset, y);
    }
    ctx.stroke();
    ctx.restore();

    // Specular glass highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-27, -50);
    ctx.lineTo(-27, 98);
    ctx.stroke();

    ctx.restore();
  }

  _drawChamberStageStub(ctx, time, chamber, glowQuality) {
    // Minimal chamber floor & cathode anchor preview for foundation verification
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 157, 46, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(220, 540);
    ctx.lineTo(1060, 540);
    ctx.stroke();

    const pulse = 0.75 + 0.25 * Math.sin(time * 2.5);
    ctx.fillStyle = `rgba(255, 190, 85, ${pulse})`;
    if (glowQuality !== 'low') {
      ctx.shadowColor = '#ff9d2e';
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.arc(640, 540, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawDustMotes(ctx) {
    for (const mote of this._particles) {
      ctx.fillStyle = `rgba(255, 214, 150, ${mote.alpha})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

  FR.CanvasRenderer = CanvasRenderer;
})(window.FR = window.FR || {});
