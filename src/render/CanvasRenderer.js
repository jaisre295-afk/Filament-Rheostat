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
   * with multi-layer parallax structures, glowing panels, cables, and chamber motifs.
   */
  class CanvasRenderer {
    constructor(canvas, settingsManager) {
      this._canvas = canvas;
      this._ctx = canvas.getContext('2d');
      this._settings = settingsManager;

      this._width = window.innerWidth;
      this._height = window.innerHeight;
      this._dpr = 1;
      this._cachedEnvKey = null;
      this._cachedBgGrad = null;
      this._cachedFogGrad = null;
      this._cachedBenchGrad = null;

      this._particles = this._createDustMotes(48);
      this._tubes = [
        { x: 165, y: 410, scale: 1.0, phase: 0.2 },
        { x: 560, y: 435, scale: 0.82, phase: 1.4 },
        { x: 980, y: 425, scale: 0.9, phase: 2.6 },
        { x: 1420, y: 410, scale: 1.0, phase: 3.7 },
        { x: 1860, y: 435, scale: 0.85, phase: 4.9 },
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
      const scale = Math.min(this._width / LOGICAL_WIDTH, this._height / LOGICAL_HEIGHT);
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
          alpha: 0.14 + Math.random() * 0.34,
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
      const camX = scene ? scene.cameraX : 0;

      ctx.save();
      ctx.scale(this._dpr, this._dpr);

      ctx.fillStyle = '#07090b';
      ctx.fillRect(0, 0, this._width, this._height);

      const scale = Math.min(this._width / LOGICAL_WIDTH, this._height / LOGICAL_HEIGHT);
      const offsetX = (this._width - LOGICAL_WIDTH * scale) * 0.5;
      const offsetY = (this._height - LOGICAL_HEIGHT * scale) * 0.5;

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Clip cleanly to the 1280x720 16:9 stage so letterbox margins remain crisp
      ctx.beginPath();
      ctx.rect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.clip();

      this._drawLabBackdrop(ctx, timeSeconds, env, glowQuality, camX);
      this._drawIndustrialBench(ctx, env);

      // Near-background vacuum tube machinery (0.65x parallax) + floor reflections
      const nearOffset = -(camX * 0.65);
      ctx.save();
      ctx.translate(nearOffset, 0);
      for (const tube of this._tubes) {
        const screenX = tube.x + nearOffset;
        if (screenX > -160 && screenX < LOGICAL_WIDTH + 160) {
          this._drawVacuumTube(ctx, tube, timeSeconds, glowQuality, env);
          if (glowQuality !== 'low') {
            const [ar, ag, ab] = env.accentRgb;
            const refl = ctx.createRadialGradient(tube.x, 588, 4, tube.x, 588, 68 * tube.scale);
            refl.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.14)`);
            refl.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = refl;
            ctx.beginPath();
            ctx.ellipse(tube.x, 588, 68 * tube.scale, 14, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();

      if (state === 'PLAYING' && scene) {
        scene.render(ctx, glowQuality);
      } else if (state === 'PLAYING' && activeChamber) {
        this._drawChamberStageStub(ctx, timeSeconds, activeChamber, glowQuality);
      }

      this._drawAmbientFog(ctx, timeSeconds, env, camX, glowQuality);
      this._drawDustMotes(ctx, env);

      // Subtle 1px brass frame around the 1280x720 viewport when letterboxed
      ctx.strokeStyle = 'rgba(184, 145, 80, 0.18)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, LOGICAL_WIDTH - 1, LOGICAL_HEIGHT - 1);

      ctx.restore();
    }

    _ensureEnvGradients(env) {
      const key = `${env.bgCenter}|${env.accentHex}`;
      if (this._cachedEnvKey === key) return;
      this._cachedEnvKey = key;

      const ctx = this._ctx;
      const bgGrad = ctx.createRadialGradient(640, 320, 60, 640, 360, 780);
      bgGrad.addColorStop(0, env.bgCenter);
      bgGrad.addColorStop(0.55, env.bgMid);
      bgGrad.addColorStop(1, env.bgEdge);
      this._cachedBgGrad = bgGrad;

      const [ar, ag, ab] = env.accentRgb;
      const fogGrad = ctx.createLinearGradient(0, 520, 0, LOGICAL_HEIGHT);
      fogGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      fogGrad.addColorStop(0.55, `rgba(${ar}, ${ag}, ${ab}, 0.035)`);
      fogGrad.addColorStop(1, 'rgba(5, 7, 10, 0.22)');
      this._cachedFogGrad = fogGrad;

      if (!this._cachedBenchGrad) {
        const benchY = 580;
        const metalGrad = ctx.createLinearGradient(0, benchY, 0, LOGICAL_HEIGHT);
        metalGrad.addColorStop(0, '#222730');
        metalGrad.addColorStop(0.12, '#161a20');
        metalGrad.addColorStop(1, '#090b0e');
        this._cachedBenchGrad = metalGrad;
      }
    }

    _drawLabBackdrop(ctx, time, env, glowQuality, camX) {
      this._ensureEnvGradients(env);
      ctx.fillStyle = this._cachedBgGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Far parallax layer (0.18x): blueprint grid + structural laboratory bulkheads
      const farShift = (camX * 0.18) % 320;
      const [ar, ag, ab] = env.accentRgb;

      ctx.strokeStyle = env.gridColor;
      ctx.lineWidth = 1;
      const step = 48;
      const gridShift = (camX * 0.18) % step;
      ctx.beginPath();
      for (let x = -gridShift; x <= LOGICAL_WIDTH; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_HEIGHT);
      }
      for (let y = 0; y <= LOGICAL_HEIGHT; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_WIDTH, y);
      }
      ctx.stroke();

      // Repeating far-wall steel bulkhead pillars & atmospheric light shafts
      for (let bx = -farShift; bx < LOGICAL_WIDTH + 320; bx += 320) {
        ctx.fillStyle = 'rgba(12, 15, 20, 0.55)';
        ctx.fillRect(bx, 58, 34, 522);
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.06)`;
        ctx.fillRect(bx + 34, 58, 2, 522);

        if (glowQuality !== 'low') {
          ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.032)`;
          ctx.beginPath();
          ctx.moveTo(bx + 70, 58);
          ctx.lineTo(bx + 150, 58);
          ctx.lineTo(bx + 230, 580);
          ctx.lineTo(bx + 100, 580);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Mid parallax layer (0.40x): hanging cables, diagnostic panels, warning lights, & chamber motif
      const midShift = (camX * 0.4) % 420;
      for (let cx = -midShift; cx < LOGICAL_WIDTH + 420; cx += 420) {
        // Catenary overhead power cable
        ctx.strokeStyle = 'rgba(20, 24, 30, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx, 58);
        ctx.quadraticCurveTo(cx + 210, 128, cx + 420, 58);
        ctx.stroke();

        // Glowing diagnostic wall panel
        ctx.fillStyle = 'rgba(15, 19, 25, 0.72)';
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.16)`;
        ctx.lineWidth = 1.2;
        ctx.fillRect(cx + 155, 165, 110, 56);
        ctx.strokeRect(cx + 155, 165, 110, 56);

        // Animated telemetry bars inside panel
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.28)`;
        for (let b = 0; b < 4; b++) {
          const barW = 24 + Math.sin(time * 2.2 + b + cx * 0.01) * 18;
          ctx.fillRect(cx + 165, 177 + b * 10, Math.max(8, barW), 4);
        }

        // Blinking ceiling warning beacon LED + occasional junction micro-spark
        const blink = Math.sin(time * 3.5 + cx * 0.02) > 0.25;
        ctx.fillStyle = blink ? `rgba(${ar}, ${ag}, ${ab}, 0.65)` : 'rgba(50, 55, 65, 0.4)';
        ctx.beginPath();
        ctx.arc(cx + 210, 65, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Subtle rotating background exhaust gear mounted beside diagnostic panel
        ctx.save();
        ctx.translate(cx + 95, 192);
        ctx.rotate(time * 0.65 + cx * 0.01);
        ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.14)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        for (let s = 0; s < 3; s++) {
          const a = (s * Math.PI) / 3;
          ctx.moveTo(Math.cos(a) * -18, Math.sin(a) * -18);
          ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
        }
        ctx.stroke();
        ctx.restore();

        // Brief periodic electrical spark at cable junction
        const sparkWindow = (time * 1.3 + cx * 0.007) % 3.2;
        if (sparkWindow < 0.14) {
          ctx.strokeStyle = `rgba(${Math.min(255, ar + 80)}, ${Math.min(255, ag + 80)}, ${Math.min(255, ab + 80)}, 0.7)`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(cx, 62);
          ctx.lineTo(cx + 5, 69);
          ctx.lineTo(cx - 2, 74);
          ctx.stroke();
        }
      }

      // Chamber-specific architectural motif (0.35x parallax)
      ctx.save();
      ctx.translate(-(camX * 0.35) % 640, 0);
      this._drawChamberMotif(ctx, time, env);
      ctx.restore();

      // Overhead conduit pipe
      ctx.fillStyle = '#14181e';
      ctx.fillRect(0, 44, LOGICAL_WIDTH, 14);
      ctx.fillStyle = '#242a34';
      ctx.fillRect(0, 44, LOGICAL_WIDTH, 3);
    }

    _drawChamberMotif(ctx, time, env) {
      const [ar, ag, ab] = env.accentRgb;
      const strokeSoft = `rgba(${ar}, ${ag}, ${ab}, 0.13)`;
      const strokeMid = `rgba(${ar}, ${ag}, ${ab}, 0.22)`;

      ctx.save();
      switch (env.motif) {
        case 'busbars': {
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 3;
          for (const y of [150, 210, 270]) {
            ctx.beginPath();
            ctx.moveTo(80, y);
            ctx.lineTo(1800, y);
            ctx.stroke();

            // Travelling copper energy pulse along each busbar
            const pulseX = 80 + ((time * 160 + y * 2) % 1720);
            ctx.fillStyle = strokeMid;
            ctx.fillRect(pulseX, y - 2, 36, 4);
          }
          ctx.fillStyle = strokeSoft;
          for (let x = 220; x <= 1660; x += 210) {
            ctx.fillRect(x - 6, 138, 12, 144);
          }
          break;
        }
        case 'oscilloscope': {
          for (const ox of [430, 1070]) {
            ctx.strokeStyle = strokeSoft;
            ctx.lineWidth = 2;
            ctx.strokeRect(ox, 120, 360, 150);
            ctx.strokeStyle = strokeMid;
            ctx.beginPath();
            for (let x = ox + 15; x <= ox + 345; x += 6) {
              const y = 195 + Math.sin((x - ox) * 0.04 + time * 2.5) * 38;
              if (x === ox + 15) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Live phosphor scan dot
            const scanX = ox + 15 + ((time * 95) % 330);
            const scanY = 195 + Math.sin((scanX - ox) * 0.04 + time * 2.5) * 38;
            ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.55)`;
            ctx.beginPath();
            ctx.arc(scanX, scanY, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'louvers': {
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          for (let x = 280; x <= 1620; x += 44) {
            ctx.beginPath();
            ctx.moveTo(x, 80);
            ctx.lineTo(x, 420);
            ctx.stroke();
          }
          // Rising thermal convection shimmer lines
          ctx.strokeStyle = strokeMid;
          for (let x = 302; x <= 1598; x += 88) {
            const riseY = 410 - ((time * 55 + x) % 310);
            ctx.beginPath();
            ctx.moveTo(x, riseY);
            ctx.lineTo(x, riseY - 26);
            ctx.stroke();
          }
          break;
        }
        case 'rectifiers': {
          const doms = [380, 640, 900, 1280, 1540];
          for (let i = 0; i < doms.length; i++) {
            const cx = doms[i];
            const arc = 0.5 + 0.5 * Math.sin(time * 3.8 + i * 1.3);
            ctx.strokeStyle = strokeSoft;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, 200, 44, Math.PI, 0);
            ctx.lineTo(cx + 44, 280);
            ctx.lineTo(cx - 44, 280);
            ctx.closePath();
            ctx.stroke();

            // Pulsing mercury-vapor arc inside rectifier dome
            ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${0.05 + arc * 0.14})`;
            ctx.beginPath();
            ctx.arc(cx, 215, 22, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'induction': {
          ctx.lineWidth = 2.5;
          const activeRing = Math.floor((time * 4) % 7);
          for (const cx of [640, 1280]) {
            let idx = 0;
            for (let y = 130; y <= 290; y += 26) {
              ctx.strokeStyle = idx === activeRing ? `rgba(${ar}, ${ag}, ${ab}, 0.36)` : strokeSoft;
              ctx.beginPath();
              ctx.ellipse(cx, y, 150, 14, 0, 0, Math.PI * 2);
              ctx.stroke();
              idx++;
            }
          }
          break;
        }
        case 'faraday': {
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let x = 160; x <= 1680; x += 80) {
            ctx.moveTo(x, 80);
            ctx.lineTo(x + 120, 320);
            ctx.moveTo(x + 120, 80);
            ctx.lineTo(x, 320);
          }
          ctx.stroke();

          // Horizontal field-scan beam
          const scanY = 80 + ((time * 48) % 240);
          ctx.strokeStyle = strokeMid;
          ctx.beginPath();
          ctx.moveTo(160, scanY);
          ctx.lineTo(1800, scanY);
          ctx.stroke();
          break;
        }
        case 'harmonics': {
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 1.8;
          const pulse = Math.sin(time * 1.8) * 6;
          for (const cx of [640, 1280]) {
            for (const r of [65, 110, 155, 200]) {
              ctx.beginPath();
              ctx.arc(cx, 220, r + pulse * 0.4, 0, Math.PI * 2);
              ctx.stroke();
            }
            // Orbiting harmonic phase node
            const a = time * 1.1;
            ctx.fillStyle = strokeMid;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * 110, 220 + Math.sin(a) * 110, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'manometer': {
          ctx.strokeStyle = strokeSoft;
          ctx.lineWidth = 2;
          for (const cx of [640, 1280]) {
            ctx.beginPath();
            ctx.arc(cx, 230, 130, Math.PI, 0);
            ctx.stroke();
            ctx.strokeRect(cx - 260, 120, 22, 200);
            ctx.strokeRect(cx + 238, 120, 22, 200);

            // Oscillating vacuum fluid columns
            const levelL = 80 + Math.sin(time * 1.5) * 35;
            const levelR = 80 - Math.sin(time * 1.5) * 35;
            ctx.fillStyle = strokeMid;
            ctx.fillRect(cx - 257, 320 - levelL, 16, levelL);
            ctx.fillRect(cx + 241, 320 - levelR, 16, levelR);
          }
          break;
        }
        case 'transformer': {
          const activeStep = Math.floor((time * 2.5) % 4);
          ctx.lineWidth = 2;
          for (const cx of [640, 1280]) {
            for (let i = 0; i < 4; i++) {
              const w = 280 - i * 48;
              ctx.strokeStyle = i === activeStep ? `rgba(${ar}, ${ag}, ${ab}, 0.38)` : strokeSoft;
              ctx.strokeRect(cx - w * 0.5, 110 + i * 36, w, 28);
            }
          }
          break;
        }
        case 'voltmeter':
        default: {
          const pulse = Math.sin(time * 1.1) * 0.08;
          for (const cx of [640, 1280]) {
            ctx.save();
            ctx.translate(cx, 220);
            ctx.strokeStyle = strokeSoft;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 145, Math.PI * 1.12, Math.PI * 1.88);
            ctx.stroke();

            const angle = -Math.PI * 0.5 + pulse;
            ctx.strokeStyle = strokeMid;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(angle) * 116, Math.sin(angle) * 116);
            ctx.stroke();
            ctx.restore();
          }
          break;
        }
      }
      ctx.restore();
    }

    _drawIndustrialBench(ctx, env) {
      const benchY = 580;
      this._ensureEnvGradients(env);

      ctx.fillStyle = this._cachedBenchGrad;
      ctx.fillRect(0, benchY, LOGICAL_WIDTH, LOGICAL_HEIGHT - benchY);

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
        const radius = glowQuality === 'high' ? 165 : 120;
        const halo = ctx.createRadialGradient(0, 20, 8, 0, 20, radius);
        halo.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${0.24 * flicker})`);
        halo.addColorStop(0.45, `rgba(${ar}, ${ag}, ${ab}, ${0.08 * flicker})`);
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
      glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.11)');
      glassGrad.addColorStop(0.5, 'rgba(25, 30, 38, 0.32)');
      glassGrad.addColorStop(1, 'rgba(10, 12, 16, 0.6)');

      ctx.fillStyle = glassGrad;
      ctx.strokeStyle = 'rgba(200, 215, 235, 0.22)';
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

      ctx.save();
      ctx.strokeStyle = `rgba(${Math.min(255, ar + 55)}, ${Math.min(255, ag + 55)}, ${Math.min(255, ab + 55)}, ${0.88 * flicker})`;
      if (glowQuality !== 'low') {
        ctx.shadowColor = env.accentHex;
        ctx.shadowBlur = 14 * flicker;
      }
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let y = -28; y <= 66; y += 6) {
        const xOffset = ((y / 6) % 2 === 0 ? -1 : 1) * 9;
        if (y === -28) ctx.moveTo(0, y);
        else ctx.lineTo(xOffset, y);
      }
      ctx.stroke();
      ctx.restore();

      // Rising thermionic energy pulse inside the vacuum tube
      const ionY = 66 - ((time * 38 + tube.phase * 25) % 94);
      ctx.fillStyle = `rgba(${Math.min(255, ar + 80)}, ${Math.min(255, ag + 80)}, ${Math.min(255, ab + 80)}, 0.72)`;
      ctx.beginPath();
      ctx.arc(0, ionY, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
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

    _drawAmbientFog(ctx, time, env, camX, glowQuality) {
      if (glowQuality === 'low') return;
      const [ar, ag, ab] = env.accentRgb;
      this._ensureEnvGradients(env);

      ctx.save();
      ctx.fillStyle = this._cachedFogGrad;
      ctx.fillRect(0, 520, LOGICAL_WIDTH, LOGICAL_HEIGHT - 520);

      // Subtle drifting volumetric mist pockets
      const mistShift = (camX * 0.5 + time * 14) % 480;
      for (let mx = -mistShift; mx < LOGICAL_WIDTH + 480; mx += 480) {
        const mist = ctx.createRadialGradient(mx + 180, 625, 10, mx + 180, 625, 180);
        mist.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.045)`);
        mist.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mist;
        ctx.beginPath();
        ctx.ellipse(mx + 180, 625, 180, 42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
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
