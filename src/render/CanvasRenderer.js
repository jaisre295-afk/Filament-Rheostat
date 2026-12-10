(function (FR) {
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  const DEFAULT_ENV = Object.freeze({
    bgCenter: '#181512',
    bgMid: '#0e1115',
    bgEdge: '#06080a',
    gridColor: 'rgba(184, 145, 80, 0.045)',
    accentHex: '#ff9d2e',
    accentRgb: [255, 157, 46],
    motif: 'voltmeter',
  });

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
          alpha: 0.16 + Math.random() * 0.4,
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
      const env = (activeChamber && activeChamber.environment) || DEFAULT_ENV;

      ctx.save();
      ctx.scale(this._dpr, this._dpr);

      ctx.fillStyle = '#07090b';
      ctx.fillRect(0, 0, this._width, this._height);

      const scale = Math.max(this._width / LOGICAL_WIDTH, this._height / LOGICAL_HEIGHT);
      const offsetX = (this._width - LOGICAL_WIDTH * scale) * 0.5;
      const offsetY = (this._height - LOGICAL_HEIGHT * scale) * 0.5;

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      this._drawLabBackdrop(ctx, timeSeconds, env, glowQuality);
      this._drawIndustrialBench(ctx, env);

      for (const tube of this._tubes) {
        this._drawVacuumTube(ctx, tube, timeSeconds, glowQuality, env);
      }

      if (state === 'PLAYING' && scene) {
        scene.render(ctx, glowQuality);
      } else if (state === 'PLAYING' && activeChamber) {
        this._drawChamberStageStub(ctx, timeSeconds, activeChamber, glowQuality);
      }

      this._drawDustMotes(ctx, env);
      ctx.restore();
    }

    _drawLabBackdrop(ctx, time, env, glowQuality) {
      const bgGrad = ctx.createRadialGradient(640, 320, 60, 640, 360, 780);
      bgGrad.addColorStop(0, env.bgCenter);
      bgGrad.addColorStop(0.55, env.bgMid);
      bgGrad.addColorStop(1, env.bgEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle schematic grid
      ctx.strokeStyle = env.gridColor;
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

      // Overhead ambient light wash in chamber accent
      if (glowQuality !== 'low') {
        const [ar, ag, ab] = env.accentRgb;
        const wash = ctx.createRadialGradient(640, 90, 20, 640, 220, 520);
        wash.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.08)`);
        wash.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }

      // Chamber-specific architectural motif
      this._drawChamberMotif(ctx, time, env);

      // Overhead conduit pipe
      ctx.fillStyle = '#14181e';
      ctx.fillRect(0, 44, LOGICAL_WIDTH, 14);
      ctx.fillStyle = '#242a34';
      ctx.fillRect(0, 44, LOGICAL_WIDTH, 3);
    }

    _drawChamberMotif(ctx, time, env) {
      const [ar, ag, ab] = env.accentRgb;
      const strokeSoft = `rgba(${ar}, ${ag}, ${ab}, 0.14)`;
      const strokeMid = `rgba(${ar}, ${ag}, ${ab}, 0.22)`;

      ctx.save();
      switch (env.motif) {
        case 'busbars': {
          // CH-02: Parallel copper busbar trusses & ceramic insulators
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 3;
          for (const y of [150, 210, 270]) {
            ctx.beginPath();
            ctx.moveTo(120, y);
            ctx.lineTo(1160, y);
            ctx.stroke();
          }
          ctx.fillStyle = strokeSoft;
          for (let x = 220; x <= 1060; x += 210) {
            ctx.fillRect(x - 6, 138, 12, 144);
          }
          break;
        }
        case 'oscilloscope': {
          // CH-03: Background CRT oscilloscope trace
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          ctx.strokeRect(430, 120, 420, 170);
          ctx.strokeStyle = strokeMid;
          ctx.beginPath();
          for (let x = 445; x <= 835; x += 6) {
            const y = 205 + Math.sin((x - 445) * 0.035 + time * 2.5) * 42;
            if (x === 445) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          break;
        }
        case 'louvers': {
          // CH-04: Vertical convection shaft louvers
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          for (let x = 420; x <= 860; x += 44) {
            ctx.beginPath();
            ctx.moveTo(x, 80);
            ctx.lineTo(x, 420);
            ctx.stroke();
          }
          break;
        }
        case 'rectifiers': {
          // CH-05: Mercury-arc rectifier domes & cooling fins
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          for (const cx of [470, 640, 810]) {
            ctx.beginPath();
            ctx.arc(cx, 200, 48, Math.PI, 0);
            ctx.lineTo(cx + 48, 280);
            ctx.lineTo(cx - 48, 280);
            ctx.closePath();
            ctx.stroke();
          }
          break;
        }
        case 'induction': {
          // CH-06: Heavy induction coil rings
          ctx.strokeStyle = strokeMid;
          ctx.lineWidth = 2.5;
          for (let y = 130; y <= 290; y += 26) {
            ctx.beginPath();
            ctx.ellipse(640, y, 160, 14, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          break;
        }
        case 'faraday': {
          // CH-07: Geometric Faraday diamond mesh
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let x = 240; x <= 1040; x += 80) {
            ctx.moveTo(x, 80);
            ctx.lineTo(x + 120, 320);
            ctx.moveTo(x + 120, 80);
            ctx.lineTo(x, 320);
          }
          ctx.stroke();
          break;
        }
        case 'harmonics': {
          // CH-08: Concentric standing-wave harmonic rings
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 1.8;
          const pulse = Math.sin(time * 1.8) * 6;
          for (const r of [65, 110, 155, 200]) {
            ctx.beginPath();
            ctx.arc(640, 220, r + pulse * 0.4, 0, Math.PI * 2);
            ctx.stroke();
          }
          break;
        }
        case 'manometer': {
          // CH-09: Vacuum bell dome & U-tube manometer columns
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(640, 230, 135, Math.PI, 0);
          ctx.stroke();
          ctx.strokeRect(360, 120, 22, 200);
          ctx.strokeRect(898, 120, 22, 200);
          break;
        }
        case 'transformer': {
          // CH-10: Stepped central master transformer core
          ctx.strokeStyle = strokeMid;
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const w = 280 - i * 48;
            ctx.strokeRect(640 - w * 0.5, 110 + i * 36, w, 28);
          }
          break;
        }
        case 'voltmeter':
        default: {
          // CH-01: Analog voltmeter dial & oscillating needle
          const pulse = Math.sin(time * 1.1) * 0.08;
          ctx.translate(640, 220);
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 150, Math.PI * 1.12, Math.PI * 1.88);
          ctx.stroke();

          const angle = -Math.PI * 0.5 + pulse;
          ctx.strokeStyle = strokeMid;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(angle) * 120, Math.sin(angle) * 120);
          ctx.stroke();
          break;
        }
      }
      ctx.restore();
    }

    _drawIndustrialBench(ctx, env) {
      const benchY = 580;

      const metalGrad = ctx.createLinearGradient(0, benchY, 0, LOGICAL_HEIGHT);
      metalGrad.addColorStop(0, '#222730');
      metalGrad.addColorStop(0.12, '#161a20');
      metalGrad.addColorStop(1, '#090b0e');

      ctx.fillStyle = metalGrad;
      ctx.fillRect(0, benchY, LOGICAL_WIDTH, LOGICAL_HEIGHT - benchY);

      // Trim rail subtly tinted by chamber accent
      const [ar, ag, ab] = env.accentRgb;
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.42)`;
      ctx.fillRect(0, benchY, LOGICAL_WIDTH, 4);

      ctx.fillStyle = '#b89150';
      for (let x = 40; x < LOGICAL_WIDTH; x += 80) {
        ctx.beginPath();
        ctx.arc(x, benchY + 18, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawVacuumTube(ctx, tube, time, glowQuality, env) {
      const flicker =
        0.88 + 0.12 * Math.sin(time * 3.1 + tube.phase) + 0.04 * Math.sin(time * 17 + tube.phase);
      const [ar, ag, ab] = env.accentRgb;

      ctx.save();
      ctx.translate(tube.x, tube.y);
      ctx.scale(tube.scale, tube.scale);

      if (glowQuality !== 'low') {
        const radius = glowQuality === 'high' ? 185 : 130;
        const halo = ctx.createRadialGradient(0, 20, 8, 0, 20, radius);
        halo.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${0.3 * flicker})`);
        halo.addColorStop(0.45, `rgba(${ar}, ${ag}, ${ab}, ${0.1 * flicker})`);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 20, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#15171c';
      ctx.strokeStyle = '#3b414c';
      ctx.lineWidth = 2;
      this._roundRect(ctx, -44, 115, 88, 42, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8d6e3f';
      ctx.fillRect(-42, 115, 84, 6);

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

      ctx.fillStyle = '#1c2129';
      ctx.fillRect(-20, -45, 40, 130);
      ctx.strokeStyle = '#3a4250';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-20, -45, 40, 130);

      // Glowing filament coil tinted toward chamber accent
      ctx.save();
      ctx.strokeStyle = `rgba(${Math.min(255, ar + 55)}, ${Math.min(255, ag + 55)}, ${Math.min(255, ab + 55)}, ${0.95 * flicker})`;
      if (glowQuality !== 'low') {
        ctx.shadowColor = env.accentHex;
        ctx.shadowBlur = 18 * flicker;
      }
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      for (let y = -28; y <= 66; y += 6) {
        const xOffset = ((y / 6) % 2 === 0 ? -1 : 1) * 9;
        if (y === -28) ctx.moveTo(0, y);
        else ctx.lineTo(xOffset, y);
      }
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-27, -50);
      ctx.lineTo(-27, 98);
      ctx.stroke();

      ctx.restore();
    }

    _drawChamberStageStub(ctx, time, chamber, glowQuality) {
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

    _drawDustMotes(ctx, env) {
      const [ar, ag, ab] = env.accentRgb;
      const mr = Math.min(255, ar + 45);
      const mg = Math.min(255, ag + 45);
      const mb = Math.min(255, ab + 45);

      for (const mote of this._particles) {
        ctx.fillStyle = `rgba(${mr}, ${mg}, ${mb}, ${mote.alpha})`;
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
