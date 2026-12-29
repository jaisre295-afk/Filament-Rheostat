(function () {
  window.FilamentApp = window.FilamentApp || {};

  const { WIDTH, HEIGHT, COLORS } = window.FilamentApp.CONSTANTS;

  function voltageColor(v, alpha = 1) {
    const t = Math.max(0, Math.min(1, v / 100));
    // Cool amber -> warm gold -> white-hot tungsten
    const r = Math.round(180 + t * 75);
    const g = Math.round(92 + t * 145);
    const b = Math.round(28 + Math.pow(t, 2) * 188);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = 1;
      this.motes = [];
      this.initMotes();
    }

    initMotes() {
      this.motes = Array.from({ length: 46 }, () => ({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        r: 0.8 + Math.random() * 2.1,
        vy: -10 - Math.random() * 22,
        vx: (Math.random() - 0.5) * 10,
        alpha: 0.14 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(WIDTH * this.dpr);
      this.canvas.height = Math.round(HEIGHT * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      return rect;
    }

    updateMotes(dt) {
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.phase += dt * 1.4;
        if (m.y < -12) {
          m.y = HEIGHT + 12;
          m.x = Math.random() * WIDTH;
        }
        if (m.x < -10) m.x = WIDTH + 10;
        if (m.x > WIDTH + 10) m.x = -10;
      }
    }

    drawLabBackground(time, opts = {}) {
      const ctx = this.ctx;
      const voltageGlow = opts.voltageGlow ?? 0.5;
      const pointer = opts.pointer ?? { x: 0.5, y: 0.5 };
      const theme = opts.theme || {
        bgTop: "#080a0f",
        bgMid: "#110f0e",
        bgBot: "#18120e",
        halo: "240, 141, 46",
        accent: "#f08d2e",
        grid: "217, 169, 94",
        deco: "triode",
      };

      // Deep brushed-gunmetal-to-walnut gradient unique per chamber
      const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bg.addColorStop(0, theme.bgTop);
      bg.addColorStop(0.55, theme.bgMid);
      bg.addColorStop(1, theme.bgBot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle brushed gunmetal horizontal grain
      ctx.fillStyle = "rgba(255, 248, 232, 0.015)";
      for (let y = 0; y < HEIGHT; y += 6) {
        ctx.fillRect(0, y, WIDTH, 1);
      }

      // Warm overhead lab halo colored by chamber theme
      const halo = ctx.createRadialGradient(
        WIDTH * (0.45 + (pointer.x - 0.5) * 0.14),
        HEIGHT * 0.32,
        40,
        WIDTH * 0.5,
        HEIGHT * 0.45,
        WIDTH * 0.65
      );
      halo.addColorStop(0, `rgba(${theme.halo}, ${0.09 + voltageGlow * 0.09})`);
      halo.addColorStop(0.55, `rgba(${theme.halo}, 0.03)`);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle architectural blueprint grid
      ctx.save();
      ctx.strokeStyle = `rgba(${theme.grid}, 0.055)`;
      ctx.lineWidth = 1;
      for (let x = 0; x <= WIDTH; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y <= HEIGHT; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
      }
      ctx.restore();

      // Parallax background brass & copper busbars
      ctx.save();
      ctx.strokeStyle = `rgba(${theme.grid}, 0.14)`;
      ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        const y = 130 + i * 210;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
      }
      // Subtle industrial brass rivets along upper busbar
      ctx.fillStyle = `rgba(${theme.grid}, 0.24)`;
      for (let rx = 32; rx < WIDTH; rx += 96) {
        ctx.beginPath();
        ctx.arc(rx, 130, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Background vacuum tube silhouettes
      const tubePositions = opts.menuMode
        ? [
            { x: 840, y: 120, w: 86, h: 420, intensity: 0.95 },
            { x: 955, y: 185, w: 72, h: 355, intensity: 0.72 },
            { x: 1055, y: 92, w: 102, h: 448, intensity: 1.0 },
            { x: 1185, y: 210, w: 68, h: 330, intensity: 0.65 },
            { x: 740, y: 235, w: 64, h: 305, intensity: 0.52 },
          ]
        : [
            { x: 130, y: 110, w: 58, h: 280, intensity: 0.28 + voltageGlow * 0.22 },
            { x: 470, y: 80, w: 74, h: 320, intensity: 0.22 + voltageGlow * 0.25 },
            { x: 860, y: 100, w: 68, h: 300, intensity: 0.24 + voltageGlow * 0.22 },
            { x: 1135, y: 125, w: 58, h: 270, intensity: 0.28 + voltageGlow * 0.22 },
          ];

      for (const t of tubePositions) {
        this.drawVacuumTube(t.x, t.y, t.w, t.h, t.intensity, time, !!opts.menuMode);
      }

      // Live oscilloscope wave for menu backdrop
      if (opts.menuMode) {
        this.drawMenuOscilloscope(time, pointer);
      }

      // Drifting warm dust motes
      for (const m of this.motes) {
        const flicker = 0.65 + 0.35 * Math.sin(m.phase);
        ctx.fillStyle = `rgba(255, 206, 128, ${m.alpha * flicker})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawVacuumTube(x, y, w, h, intensity, time, prominent) {
      const ctx = this.ctx;
      const radius = w * 0.48;
      const pulse = 0.88 + 0.12 * Math.sin(time * 2.2 + x * 0.01);
      const glowAlpha = intensity * pulse * (prominent ? 0.85 : 0.42);

      ctx.save();
      // Outer glass envelope glow
      const glow = ctx.createRadialGradient(x, y + h * 0.48, w * 0.1, x, y + h * 0.48, w * 2.2);
      glow.addColorStop(0, `rgba(255, 174, 66, ${glowAlpha * 0.35})`);
      glow.addColorStop(0.5, `rgba(240, 120, 32, ${glowAlpha * 0.12})`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y + h * 0.48, w * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Glass tube body
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y, w, h, [radius, radius, 12, 12]);
      const glassGrad = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      glassGrad.addColorStop(0, "rgba(255, 238, 205, 0.11)");
      glassGrad.addColorStop(0.25, "rgba(255, 220, 160, 0.03)");
      glassGrad.addColorStop(0.75, "rgba(10, 8, 7, 0.22)");
      glassGrad.addColorStop(1, "rgba(255, 210, 150, 0.08)");
      ctx.fillStyle = glassGrad;
      ctx.fill();
      ctx.lineWidth = prominent ? 2 : 1.2;
      ctx.strokeStyle = `rgba(220, 185, 130, ${prominent ? 0.28 : 0.12})`;
      ctx.stroke();

      // Internal anode plates
      ctx.fillStyle = `rgba(38, 30, 26, ${prominent ? 0.85 : 0.45})`;
      ctx.fillRect(x - w * 0.24, y + h * 0.22, w * 0.48, h * 0.56);

      // Glowing tungsten filament coil
      ctx.save();
      ctx.strokeStyle = `rgba(255, 214, 130, ${glowAlpha})`;
      ctx.shadowColor = "#ff9d2e";
      ctx.shadowBlur = prominent ? 26 : 12;
      ctx.lineWidth = prominent ? 3.5 : 2;
      ctx.beginPath();
      const topY = y + h * 0.26;
      const botY = y + h * 0.74;
      const coils = 7;
      for (let i = 0; i <= coils * 2; i++) {
        const py = topY + ((botY - topY) * i) / (coils * 2);
        const px = x + (i % 2 === 0 ? -w * 0.12 : w * 0.12);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // White-hot core line
      ctx.strokeStyle = `rgba(255, 246, 222, ${glowAlpha * 0.75})`;
      ctx.lineWidth = prominent ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, topY + 6);
      ctx.lineTo(x, botY - 6);
      ctx.stroke();

      // Brass socket base
      const baseH = Math.max(24, h * 0.13);
      const baseGrad = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      baseGrad.addColorStop(0, "#3b2914");
      baseGrad.addColorStop(0.35, "#b88944");
      baseGrad.addColorStop(0.7, "#6b4a20");
      baseGrad.addColorStop(1, "#2a1d0e");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(x - w * 0.52, y + h - baseH, w * 1.04, baseH);
      ctx.strokeStyle = "rgba(244, 211, 141, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - w * 0.52, y + h - baseH, w * 1.04, baseH);

      // Vertical glass highlight
      ctx.strokeStyle = `rgba(255, 250, 238, ${prominent ? 0.18 : 0.08})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.34, y + radius * 0.75);
      ctx.lineTo(x - w * 0.34, y + h - baseH - 12);
      ctx.stroke();
      ctx.restore();
    }

    drawMenuOscilloscope(time, pointer) {
      const ctx = this.ctx;
      const amp = 26 + pointer.y * 42;
      const freq = 0.008 + pointer.x * 0.012;
      const baseY = 585;

      ctx.save();
      // Shelf rail behind menu tubes
      ctx.fillStyle = "#1c1612";
      ctx.fillRect(680, 540, 600, 180);
      ctx.fillStyle = "#6e4d23";
      ctx.fillRect(680, 538, 600, 5);

      // Subtle glowing sine trace across bench
      ctx.strokeStyle = "rgba(77, 224, 214, 0.28)";
      ctx.shadowColor = COLORS.CYAN;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= WIDTH; x += 8) {
        const y =
          baseY +
          Math.sin(x * freq + time * 2.8) * amp * Math.sin((x / WIDTH) * Math.PI) +
          Math.sin(x * 0.024 - time * 1.6) * 8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawPlatform(p) {
      const ctx = this.ctx;
      ctx.save();
      // Chassis body
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, "#2f2620");
      grad.addColorStop(0.22, "#1c1714");
      grad.addColorStop(1, "#0f0d0c");
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Top copper/brass walking rail
      const rail = ctx.createLinearGradient(0, p.y, 0, p.y + 5);
      rail.addColorStop(0, "#f0c878");
      rail.addColorStop(1, "#8c5d26");
      ctx.fillStyle = rail;
      ctx.fillRect(p.x, p.y, p.w, Math.min(5, p.h));

      // Subtle side border & rivets
      ctx.strokeStyle = "rgba(217, 169, 94, 0.28)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);

      ctx.fillStyle = "rgba(224, 179, 102, 0.55)";
      const rivetSpacing = 48;
      if (p.w >= 40 && p.h >= 16) {
        for (let rx = p.x + 12; rx < p.x + p.w - 8; rx += rivetSpacing) {
          ctx.beginPath();
          ctx.arc(rx, p.y + Math.min(12, p.h * 0.6), 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawBridge(b, voltage, time) {
      const ctx = this.ctx;
      const active = voltage >= b.minVoltage;
      const ratio = Math.max(0, Math.min(1, voltage / Math.max(1, b.minVoltage)));

      ctx.save();
      // Bracket ends
      ctx.fillStyle = "#8c622b";
      ctx.fillRect(b.x, b.y - 3, 10, b.h + 6);
      ctx.fillRect(b.x + b.w - 10, b.y - 3, 10, b.h + 6);

      if (active) {
        ctx.shadowColor = COLORS.AMBER_BRIGHT;
        ctx.shadowBlur = 18;
        ctx.fillStyle = voltageColor(voltage, 0.92);
        ctx.fillRect(b.x + 8, b.y + 2, b.w - 16, b.h - 4);
        ctx.fillStyle = "rgba(255, 248, 226, 0.85)";
        ctx.fillRect(b.x + 10, b.y + b.h / 2 - 1.5, b.w - 20, 3);
      } else {
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = `rgba(240, 141, 46, ${0.22 + ratio * 0.35 + Math.sin(time * 8) * 0.06})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 10, b.y + 3, b.w - 20, b.h - 6);
        ctx.setLineDash([]);
      }

      // Threshold label
      ctx.shadowBlur = 0;
      ctx.fillStyle = active ? COLORS.TUNGSTEN : "rgba(217, 169, 94, 0.65)";
      ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(`${b.minVoltage}%`, b.x + b.w / 2, b.y - 6);
      ctx.restore();
    }

    drawCoil(c, voltage, time) {
      const ctx = this.ctx;
      const bounce = c.bounceAnim || 0;
      const glow = 0.45 + (voltage / 100) * 0.55;
      ctx.save();
      ctx.fillStyle = "#5c3f1d";
      ctx.fillRect(c.x, c.y + c.h - 8, c.w, 8);

      // Glowing copper spring coils
      ctx.strokeStyle = voltageColor(Math.max(40, voltage), glow);
      ctx.shadowColor = COLORS.AMBER;
      ctx.shadowBlur = 12 + bounce * 18;
      ctx.lineWidth = 3;
      const topY = c.y - bounce * 10;
      const steps = 4;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const y = topY + ((c.y + c.h - 8 - topY) * i) / steps;
        ctx.moveTo(c.x + 6, y);
        ctx.lineTo(c.x + c.w - 6, y);
      }
      ctx.stroke();

      // Top cap
      ctx.fillStyle = COLORS.AMBER_BRIGHT;
      ctx.fillRect(c.x + 2, topY - 4, c.w - 4, 6);

      // Pulse arrow hint
      const arrowY = topY - 14 - Math.sin(time * 5) * 4;
      ctx.strokeStyle = "rgba(255, 214, 130, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x + c.w / 2 - 6, arrowY + 5);
      ctx.lineTo(c.x + c.w / 2, arrowY);
      ctx.lineTo(c.x + c.w / 2 + 6, arrowY + 5);
      ctx.stroke();
      ctx.restore();
    }

    drawCoolGate(g, voltage, time) {
      const ctx = this.ctx;
      const safe = voltage <= g.maxVoltage;
      ctx.save();
      ctx.fillStyle = safe ? "rgba(108, 184, 255, 0.14)" : "rgba(224, 83, 72, 0.32)";
      ctx.fillRect(g.x, g.y, g.w, g.h);
      ctx.strokeStyle = safe ? COLORS.COOL_BLUE : COLORS.CRIMSON;
      ctx.lineWidth = safe ? 2 : 3;
      ctx.strokeRect(g.x, g.y, g.w, g.h);

      if (!safe) {
        // crackling energy lines
        ctx.beginPath();
        for (let y = g.y + 8; y < g.y + g.h; y += 16) {
          const jitter = Math.sin(time * 28 + y) * 5;
          ctx.moveTo(g.x + g.w / 2 + jitter, y - 8);
          ctx.lineTo(g.x + g.w / 2 - jitter, y + 8);
        }
        ctx.stroke();
      }

      ctx.fillStyle = safe ? COLORS.COOL_BLUE : "#ff9b93";
      ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(`≤${g.maxVoltage}%`, g.x + g.w / 2, g.y - 6);
      ctx.restore();
    }

    drawHazard(h, time) {
      const ctx = this.ctx;
      const period = h.period || 2.4;
      const offset = h.offset || 0;
      const phase = ((time + offset) % period) / period;
      const active = h.alwaysOn ? true : phase < (h.duty || 0.52);

      ctx.save();
      // Emitter caps
      ctx.fillStyle = "#6e4e24";
      ctx.fillRect(h.x - 4, h.y, h.w + 8, 8);
      ctx.fillRect(h.x - 4, h.y + h.h - 8, h.w + 8, 8);

      if (active) {
        ctx.shadowColor = COLORS.CRIMSON;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = "#ff857a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        const cx = h.x + h.w / 2;
        const segments = 6;
        for (let i = 0; i <= segments; i++) {
          const py = h.y + 8 + ((h.h - 16) * i) / segments;
          const jitter = i === 0 || i === segments ? 0 : Math.sin(time * 42 + i * 3.1) * (h.w * 0.42);
          if (i === 0) ctx.moveTo(cx + jitter, py);
          else ctx.lineTo(cx + jitter, py);
        }
        ctx.stroke();

        ctx.strokeStyle = "#fff1ed";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(224, 83, 72, 0.25)";
        ctx.fillRect(h.x + h.w / 2 - 2, h.y + 8, 4, h.h - 16);
      }
      ctx.restore();
    }

    drawLaserBarrier(laser, time) {
      const ctx = this.ctx;
      const state = window.FilamentApp.physics.getLaserState(laser, time);
      const [r, g, b] = state.rgb;
      const color = (a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;
      const cx = laser.x + laser.w / 2;
      const topY = laser.y;
      const botY = laser.y + laser.h;

      ctx.save();

      // Subtle vertical laser beam
      if (state.phase === "locked") {
        // Intense solid red beam
        ctx.shadowColor = color(0.95);
        ctx.shadowBlur = 22;
        ctx.fillStyle = color(0.32);
        ctx.fillRect(laser.x + 1, topY + 12, laser.w - 2, laser.h - 24);
        ctx.fillStyle = color(0.92);
        ctx.fillRect(cx - 3.5, topY + 12, 7, laser.h - 24);
        ctx.fillStyle = "rgba(255, 240, 236, 0.9)";
        ctx.fillRect(cx - 1.2, topY + 12, 2.4, laser.h - 24);
      } else if (state.phase === "warning") {
        // Pulsing amber warning beam
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(time * 14));
        ctx.shadowColor = color(0.7);
        ctx.shadowBlur = 14;
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -time * 95;
        ctx.strokeStyle = color(0.55 + pulse * 0.4);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 12);
        ctx.lineTo(cx, botY - 12);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Soft cyan open guide field
        ctx.strokeStyle = color(0.26);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 12]);
        ctx.lineDashOffset = -time * 30;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 12);
        ctx.lineTo(cx, botY - 12);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.shadowBlur = 0;

      // Top & bottom brass emitter housings
      const drawCap = (cy) => {
        ctx.fillStyle = "#261e18";
        ctx.strokeStyle = color(0.85);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(cx - 16, cy, 32, 14, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color(1);
        ctx.beginPath();
        ctx.arc(cx, cy + 7, 3.2, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCap(topY);
      drawCap(botY - 14);

      // Diegetic timing indicator plate mounted near the lower emitter
      const plateW = 58;
      const plateH = 26;
      const px = cx - plateW / 2;
      const py = botY - 46;

      ctx.fillStyle = "rgba(12, 10, 9, 0.88)";
      ctx.strokeStyle = color(0.7);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(px, py, plateW, plateH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color(1);
      ctx.font = 'bold 9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(`${state.label} ${state.remaining.toFixed(1)}s`, cx, py + 11);

      // Countdown timing bar
      const barX = px + 6;
      const barY = py + 16;
      const barW = plateW - 12;
      const barH = 4;
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = color(0.95);
      ctx.fillRect(barX, barY, barW * (1 - state.progress), barH);

      ctx.restore();
    }

    drawAnodeHazard(anode, time) {
      const ctx = this.ctx;
      const state = window.FilamentApp.physics.getAnodeState(anode, time);
      const [r, g, b] = state.rgb;
      const color = (a = 1) => `rgba(${r}, ${g}, ${b}, ${a})`;
      const x = anode.x;
      const y = anode.y;
      const w = anode.w;
      const h = anode.h;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rad = w * 0.44;

      ctx.save();

      // Outer thermal aura
      const auraR = w * (state.phase === "overheated" ? 1.85 : 1.25);
      const pulse =
        state.phase === "warning"
          ? 0.55 + 0.45 * Math.abs(Math.sin(time * 13))
          : state.phase === "overheated"
          ? 0.8 + 0.2 * Math.sin(time * 22)
          : 0.7;
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
      aura.addColorStop(0, color(state.heat * 0.42 * pulse));
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Glass anode tube envelope
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 6, w - 8, h - 18, [rad, rad, 8, 8]);
      ctx.fillStyle = color(0.08 + state.heat * 0.16);
      ctx.fill();
      ctx.strokeStyle = color(0.55 + state.heat * 0.4);
      ctx.lineWidth = state.phase === "overheated" ? 2.4 : 1.6;
      ctx.stroke();

      // Internal tungsten anode coil
      ctx.save();
      ctx.strokeStyle = state.phase === "overheated" ? "#fff2e0" : color(0.65 + state.heat * 0.35);
      ctx.shadowColor = color(1);
      ctx.shadowBlur = state.phase === "overheated" ? 22 : state.phase === "warning" ? 14 : 6;
      ctx.lineWidth = state.phase === "overheated" ? 3.2 : 2.2;
      ctx.beginPath();
      const topCoil = y + 20;
      const botCoil = y + h - 24;
      const coils = 5;
      for (let i = 0; i <= coils * 2; i++) {
        const py = topCoil + ((botCoil - topCoil) * i) / (coils * 2);
        const px = cx + (i % 2 === 0 ? -w * 0.18 : w * 0.18);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Brass socket base & top cap
      ctx.fillStyle = "#4f3a1e";
      ctx.strokeStyle = "#d9a95e";
      ctx.lineWidth = 1.4;
      ctx.fillRect(x + 2, y + h - 14, w - 4, 14);
      ctx.strokeRect(x + 2, y + h - 14, w - 4, 14);
      ctx.fillRect(cx - 8, y + 1, 16, 6);
      ctx.strokeRect(cx - 8, y + 1, 16, 6);

      // Rising danger warning icon before overheating
      if (state.phase === "warning" || state.phase === "overheated") {
        const wy = y - 28 - (state.phase === "warning" ? Math.abs(Math.sin(time * 9)) * 4 : 0);
        ctx.fillStyle = color(0.95);
        ctx.beginPath();
        ctx.moveTo(cx, wy - 10);
        ctx.lineTo(cx + 10, wy + 7);
        ctx.lineTo(cx - 10, wy + 7);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#160f0c";
        ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillText("!", cx, wy + 5);
      }

      // Diegetic thermal gauge & phase label above tube
      const gaugeW = 60;
      const gaugeH = 18;
      const gx = cx - gaugeW / 2;
      const gy = y - 16;

      ctx.fillStyle = "rgba(12, 10, 9, 0.88)";
      ctx.strokeStyle = color(0.75);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gaugeW, gaugeH, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color(1);
      ctx.font = 'bold 8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(`${state.label}`, cx, gy + 9);

      // Thermal bar inside gauge
      const bx = gx + 5;
      const by = gy + 12;
      const bw = gaugeW - 10;
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(bx, by, bw, 3.5);
      ctx.fillStyle = color(0.95);
      ctx.fillRect(bx, by, bw * Math.max(0.05, state.heat), 3.5);

      ctx.restore();
    }

    drawCheckpoint(cp, time) {
      const ctx = this.ctx;
      const x = cp.x;
      const y = cp.y;
      const active = !!cp.activated;
      const pulse = 0.8 + 0.2 * Math.sin(time * 5);

      ctx.save();
      // Brass floor base
      ctx.fillStyle = "#4f3a1e";
      ctx.strokeStyle = active ? COLORS.CYAN_BRIGHT : "#d9a95e";
      ctx.lineWidth = 1.4;
      ctx.fillRect(x - 14, y - 6, 28, 6);
      ctx.strokeRect(x - 14, y - 6, 28, 6);

      // Pylon mast
      ctx.fillStyle = "#241d17";
      ctx.fillRect(x - 4, y - 40, 8, 34);
      ctx.strokeRect(x - 4, y - 40, 8, 34);

      // Glass indicator lamp
      ctx.shadowColor = active ? COLORS.CYAN : COLORS.AMBER;
      ctx.shadowBlur = active ? 16 * pulse : 5;
      ctx.fillStyle = active ? COLORS.CYAN_BRIGHT : "rgba(217, 169, 94, 0.38)";
      ctx.beginPath();
      ctx.arc(x, y - 44, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = active ? COLORS.CYAN_BRIGHT : "rgba(217, 169, 94, 0.72)";
      ctx.font = 'bold 8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(active ? "SAVED" : "CKPT", x, y - 55);
      ctx.restore();
    }

    drawRelay(r, time) {
      const ctx = this.ctx;
      ctx.save();
      const pulse = 0.8 + 0.2 * Math.sin(time * 4);
      ctx.fillStyle = "#2b221b";
      ctx.strokeStyle = r.activated ? COLORS.CYAN : "rgba(217, 169, 94, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(r.x - 18, r.y - 26, 36, 48, 8);
      ctx.fill();
      ctx.stroke();

      // Bulb core
      ctx.shadowColor = r.activated ? COLORS.CYAN : COLORS.AMBER;
      ctx.shadowBlur = r.activated ? 20 : 8;
      ctx.fillStyle = r.activated ? COLORS.CYAN_BRIGHT : `rgba(240, 141, 46, ${0.35 * pulse})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y - 2, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = r.activated ? COLORS.CYAN_BRIGHT : COLORS.AMBER_BRIGHT;
      ctx.fillText(r.activated ? "ON" : `${r.minVoltage}%`, r.x, r.y - 34);
      ctx.restore();
    }

    drawCell(c, time) {
      if (c.collected) return;
      const ctx = this.ctx;
      const bob = Math.sin(time * 3.5 + c.x * 0.05) * 4;
      const y = c.y + bob;

      ctx.save();
      ctx.shadowColor = COLORS.AMBER_BRIGHT;
      ctx.shadowBlur = 16;
      // Glass bulb
      ctx.fillStyle = "rgba(255, 224, 140, 0.25)";
      ctx.strokeStyle = COLORS.AMBER_BRIGHT;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(c.x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bright core
      ctx.fillStyle = COLORS.TUNGSTEN;
      ctx.beginPath();
      ctx.arc(c.x, y, 4, 0, Math.PI * 2);
      ctx.fill();

      // Brass cap
      ctx.shadowBlur = 0;
      ctx.fillStyle = COLORS.BRASS_LIGHT;
      ctx.fillRect(c.x - 5, y + 8, 10, 5);
      ctx.restore();
    }

    drawExitValve(exit, unlocked, time) {
      const ctx = this.ctx;
      ctx.save();
      const x = exit.x;
      const y = exit.y;
      const w = 64;
      const h = 92;

      // Twin side brass vacuum-tube pillars
      const pillarColor = unlocked ? COLORS.CYAN_BRIGHT : "rgba(217, 169, 94, 0.55)";
      ctx.fillStyle = "#211914";
      ctx.strokeStyle = pillarColor;
      ctx.lineWidth = 1.6;
      ctx.fillRect(x - w / 2 - 10, y - h + 16, 10, h - 16);
      ctx.strokeRect(x - w / 2 - 10, y - h + 16, 10, h - 16);
      ctx.fillRect(x + w / 2, y - h + 16, 10, h - 16);
      ctx.strokeRect(x + w / 2, y - h + 16, 10, h - 16);

      // Outer brass vacuum-tube arch
      ctx.fillStyle = "#181310";
      ctx.strokeStyle = unlocked ? COLORS.CYAN : "rgba(217, 169, 94, 0.5)";
      ctx.lineWidth = unlocked ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h, w, h, [32, 32, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Clear illuminated EXIT sign plaque above gate
      ctx.fillStyle = "rgba(12, 10, 9, 0.9)";
      ctx.strokeStyle = unlocked ? COLORS.CYAN_BRIGHT : "rgba(224, 83, 72, 0.65)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x - 28, y - h - 22, 56, 16, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = unlocked ? COLORS.CYAN_BRIGHT : "#ff9b93";
      ctx.font = 'bold 9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(unlocked ? "EXIT OPEN" : "LOCKED", x, y - h - 11);

      // Inner portal glow
      if (unlocked) {
        const pulse = 0.85 + 0.15 * Math.sin(time * 4.5);
        const g = ctx.createRadialGradient(x, y - h * 0.45, 4, x, y - h * 0.45, 38);
        g.addColorStop(0, `rgba(164, 250, 243, ${0.95 * pulse})`);
        g.addColorStop(0.5, `rgba(77, 224, 214, ${0.46 * pulse})`);
        g.addColorStop(1, "rgba(77, 224, 214, 0.05)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 6, y - h + 6, w - 12, h - 10, [26, 26, 2, 2]);
        ctx.fill();

        // Smooth spinning brass valve wheel inside open gate
        ctx.save();
        ctx.strokeStyle = COLORS.CYAN_BRIGHT;
        ctx.lineWidth = 2;
        ctx.translate(x, y - h * 0.48);
        ctx.rotate(time * 1.9);
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.moveTo(0, -15);
        ctx.lineTo(0, 15);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = "rgba(224, 83, 72, 0.18)";
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 8, y - h + 8, w - 16, h - 12, [24, 24, 2, 2]);
        ctx.fill();
        ctx.strokeStyle = "rgba(217, 169, 94, 0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 13, y - h * 0.56);
        ctx.lineTo(x + 13, y - h * 0.32);
        ctx.moveTo(x + 13, y - h * 0.56);
        ctx.lineTo(x - 13, y - h * 0.32);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawRheostatStation(station, voltage, time, isSelected = false, buttons = null) {
      const ctx = this.ctx;
      const isCyan = station.color === "cyan" || station.id === "B";
      const accent = (a = 1) =>
        isCyan ? `rgba(77, 224, 214, ${a})` : voltageColor(Math.max(40, voltage), a);
      const accentHex = isCyan ? COLORS.CYAN_BRIGHT : COLORS.AMBER_BRIGHT;
      const accentGlow = isCyan ? COLORS.CYAN : COLORS.AMBER_BRIGHT;
      const nodeLabel = station.label || (isCyan ? "NODE B" : "NODE A");

      const norm = Math.max(0, Math.min(1, voltage / 100));
      const resistanceOhms = Math.round(120 - norm * 108);
      const x = station.x;
      const baseY = station.y;
      const w = station.w || 120;
      const h = station.h || 64;
      const topY = baseY - h;
      const wiperX = x + 16 + norm * (w - 32);

      ctx.save();
      // Active selection outline when clicked
      if (isSelected) {
        ctx.strokeStyle = accent(0.72);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.roundRect(x - 5, topY - 15, w + 10, h + 18, 8);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Warm tungsten or cyan glow aura radiating from coil
      const aura = ctx.createRadialGradient(x + w / 2, topY + 22, 10, x + w / 2, topY + 22, 95);
      aura.addColorStop(0, accent(0.16 + norm * 0.24));
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(x + w / 2, topY + 22, 95, 0, Math.PI * 2);
      ctx.fill();

      // Cast-iron pedestal legs
      ctx.fillStyle = "#221b17";
      ctx.strokeStyle = isCyan ? "rgba(77, 224, 214, 0.55)" : "rgba(217, 169, 94, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(x, topY + 14, 14, h - 14);
      ctx.fillRect(x + w - 14, topY + 14, 14, h - 14);
      ctx.strokeRect(x, topY + 14, 14, h - 14);
      ctx.strokeRect(x + w - 14, topY + 14, 14, h - 14);

      // Ceramic insulated core barrel
      ctx.fillStyle = "#3a3029";
      ctx.fillRect(x + 12, topY + 20, w - 24, 24);
      ctx.strokeStyle = "rgba(240, 210, 165, 0.25)";
      ctx.strokeRect(x + 12, topY + 20, w - 24, 24);

      // Wound resistance coil
      const coils = 16;
      const activeCoilEnd = wiperX;
      for (let i = 0; i < coils; i++) {
        const cx = x + 16 + ((w - 32) * i) / (coils - 1);
        const energized = cx <= activeCoilEnd + 2;
        ctx.strokeStyle = energized
          ? accent(0.92 + Math.sin(time * 8 + i) * 0.08)
          : "rgba(110, 86, 62, 0.55)";
        ctx.shadowColor = energized ? accentGlow : "transparent";
        ctx.shadowBlur = energized ? 10 : 0;
        ctx.lineWidth = energized ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 19);
        ctx.lineTo(cx, topY + 45);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Top brass slider rail
      ctx.fillStyle = "#9c7238";
      ctx.fillRect(x + 4, topY + 4, w - 8, 6);
      ctx.fillStyle = "#f4d38d";
      ctx.fillRect(x + 4, topY + 4, w - 8, 2);

      // Sliding brass wiper contact
      ctx.fillStyle = "#e0b366";
      ctx.strokeStyle = "#2b1d0c";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(wiperX - 8, topY - 4, 16, 26, 3);
      ctx.fill();
      ctx.stroke();

      // Ceramic bakelite knob handle
      ctx.fillStyle = "#1b1411";
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(wiperX - 6, topY - 12, 12, 9, 3);
      ctx.fill();
      ctx.stroke();

      // Brass plaque reading node label + live resistance
      ctx.fillStyle = "rgba(14, 12, 10, 0.9)";
      ctx.strokeStyle = isCyan ? "rgba(77, 224, 214, 0.65)" : "rgba(217, 169, 94, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(x + 6, baseY - 19, w - 12, 16, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accentHex;
      ctx.font = 'bold 9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(`${nodeLabel} · ${resistanceOhms}Ω`, x + w / 2, baseY - 8);

      // Interactive - / + resistance buttons beside the selected rheostat
      if (isSelected && buttons) {
        const drawStepBtn = (rect, symbol) => {
          ctx.fillStyle = "rgba(18, 15, 13, 0.94)";
          ctx.strokeStyle = accentHex;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = accentHex;
          ctx.font = 'bold 16px "Cascadia Code", Consolas, monospace';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(symbol, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
          ctx.textBaseline = "alphabetic";
        };
        drawStepBtn(buttons.minus, "−");
        drawStepBtn(buttons.plus, "+");

        // Tiny sub-labels under buttons
        ctx.fillStyle = "rgba(217, 169, 94, 0.78)";
        ctx.font = 'bold 7px "Cascadia Code", Consolas, monospace';
        ctx.fillText("Ω", buttons.minus.x + buttons.minus.w / 2, buttons.minus.y + buttons.minus.h + 9);
        ctx.fillText("Ω", buttons.plus.x + buttons.plus.w / 2, buttons.plus.y + buttons.plus.h + 9);
      }

      ctx.restore();
    }

    drawConveyorBelt(belt, voltage, time, rheostat) {
      const ctx = this.ctx;
      const isCyan = belt.nodeId === "B";
      const nodeLabel = isCyan ? "NODE B" : "NODE A";
      const nodeColor = (a = 1) =>
        isCyan ? `rgba(77, 224, 214, ${a})` : voltageColor(voltage, a);
      const norm = Math.max(0, Math.min(1, voltage / 100));
      const resistanceOhms = Math.round(120 - norm * 108);
      const speedPx = Math.abs(belt.speed || (belt.maxSpeed || 230) * (0.12 + norm * 0.88));
      const speedMs = (speedPx / 50).toFixed(1);
      const x = belt.x;
      const y = belt.y;
      const w = belt.w;
      const h = belt.h;
      const r = h / 2;

      ctx.save();
      // Copper power conduit from rheostat station to conveyor belt
      if (rheostat) {
        const startX = isCyan ? rheostat.x : rheostat.x + rheostat.w;
        const startY = rheostat.y - 26;
        const endX = isCyan ? x + w - 12 : x + 12;
        const endY = y + h / 2;
        const midX = isCyan ? startX - 18 : startX + 18;
        ctx.strokeStyle = isCyan ? "#2c7370" : "#8f5230";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(midX, startY);
        ctx.lineTo(midX, endY);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Subtle glowing current pulse traveling along cable
        ctx.strokeStyle = nodeColor(0.65);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 12]);
        ctx.lineDashOffset = -time * (30 + norm * 90);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Steel support struts underneath belt
      ctx.fillStyle = "#1d1814";
      ctx.strokeStyle = "rgba(217, 169, 94, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(x + 28, y + h, 14, 158);
      ctx.fillRect(x + w - 42, y + h, 14, 158);
      ctx.strokeRect(x + 28, y + h, 14, 158);
      ctx.strokeRect(x + w - 42, y + h, 14, 158);

      // Outer conveyor frame housing
      ctx.fillStyle = "#211b17";
      ctx.strokeStyle = "rgba(224, 179, 102, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      ctx.stroke();

      // Moving belt surface segments (clipped inside rounded belt frame)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 2, w - 8, h - 4, r - 2);
      ctx.clip();

      const offset = ((belt.offset || 0) % 28 + 28) % 28;
      for (let bx = x - 28 + offset; bx < x + w + 28; bx += 28) {
        // Dark ribbed tread
        ctx.fillStyle = "#120f0d";
        ctx.fillRect(bx, y, 14, h);
        // Brass/copper traction cleat highlight on top edge
        ctx.fillStyle = voltageColor(voltage, 0.72);
        ctx.fillRect(bx + 2, y + 2, 10, 4);
        // Directional chevron lamp in center
        ctx.strokeStyle = voltageColor(voltage, 0.48);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const midY = y + h / 2;
        ctx.moveTo(bx + 4, midY - 4);
        ctx.lineTo(bx + 9, midY);
        ctx.lineTo(bx + 4, midY + 4);
        ctx.stroke();
      }
      ctx.restore();

      // Rotating brass sprockets at both ends
      const angle = (belt.offset || 0) * 0.16;
      const drawSprocket = (sx) => {
        ctx.save();
        ctx.translate(sx, y + r);
        ctx.fillStyle = "#3c2b17";
        ctx.strokeStyle = "#d9a95e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.rotate(angle);
        ctx.strokeStyle = "#f4d38d";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-(r - 8), 0);
        ctx.lineTo(r - 8, 0);
        ctx.moveTo(0, -(r - 8));
        ctx.lineTo(0, r - 8);
        ctx.stroke();
        ctx.restore();
      };
      drawSprocket(x + r);
      drawSprocket(x + w - r);

      // Diegetic Resistance & Speed Indicator Panel mounted under the belt
      const panelW = 196;
      const panelH = 34;
      const px = x + w / 2 - panelW / 2;
      const py = y + h + 14;

      ctx.fillStyle = "rgba(15, 13, 11, 0.9)";
      ctx.strokeStyle = "rgba(217, 169, 94, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px, py, panelW, panelH, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 9px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "left";
      ctx.fillStyle = "#9d886c";
      ctx.fillText("RESISTANCE", px + 10, py + 12);
      ctx.fillText("BELT SPEED", px + 108, py + 12);

      ctx.font = 'bold 12px "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = COLORS.AMBER_BRIGHT;
      ctx.fillText(`${resistanceOhms} Ω`, px + 10, py + 27);
      ctx.fillStyle = COLORS.CYAN_BRIGHT;
      ctx.fillText(`${speedMs} m/s`, px + 108, py + 27);

      // Divider line
      ctx.strokeStyle = "rgba(217, 169, 94, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 96, py + 6);
      ctx.lineTo(px + 96, py + panelH - 6);
      ctx.stroke();

      // Visible speed zone overlays & multiplier badges along top of belt
      if (belt.zones && belt.zones.length > 0) {
        for (const z of belt.zones) {
          const zx = x + z.x0 * w;
          const zw = (z.x1 - z.x0) * w;
          const isBoost = z.mult > 1.1;
          const isSlow = z.mult < 0.9;
          ctx.fillStyle = isBoost
            ? nodeColor(0.18)
            : isSlow
            ? "rgba(108, 184, 255, 0.14)"
            : "rgba(255, 255, 255, 0.05)";
          ctx.fillRect(zx, y - 4, zw, 4);

          ctx.strokeStyle = "rgba(217, 169, 94, 0.35)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(zx, y - 4);
          ctx.lineTo(zx, y + h);
          ctx.stroke();

          ctx.fillStyle = isBoost ? "#fff0bf" : isSlow ? "#9ed2ff" : "#e8d8b8";
          ctx.font = 'bold 9px "Cascadia Code", Consolas, monospace';
          ctx.textAlign = "center";
          ctx.fillText(z.label || `${z.mult.toFixed(1)}×`, zx + zw / 2, y - 8);
        }
      }

      ctx.restore();
    }

    drawMover(mv, voltage, time) {
      const ctx = this.ctx;
      const isCyan = mv.nodeId === "B";
      const accent = (a = 1) =>
        isCyan ? `rgba(77, 224, 214, ${a})` : voltageColor(Math.max(45, voltage), a);
      const accentHex = isCyan ? COLORS.CYAN_BRIGHT : COLORS.AMBER_BRIGHT;
      const cx = mv.x + mv.w / 2;
      const cy = mv.y + mv.h / 2;
      const isLift = mv.kind === "lift";

      ctx.save();
      // Guide rail track
      ctx.strokeStyle = accent(0.32);
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      if (isLift) {
        ctx.moveTo(cx, mv.minY);
        ctx.lineTo(cx, mv.maxY + mv.h);
      } else {
        ctx.moveTo(mv.minX, cy);
        ctx.lineTo(mv.maxX + mv.w, cy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving brass platform body
      ctx.fillStyle = "#221c18";
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mv.x, mv.y, mv.w, mv.h, 5);
      ctx.fill();
      ctx.stroke();

      // Top grip strip
      ctx.fillStyle = accent(0.85);
      ctx.fillRect(mv.x + 6, mv.y + 2, mv.w - 12, 4);

      // Node & kind label
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 8px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      const tag = `${isLift ? "LIFT" : "SHUTTLE"} · ${isCyan ? "B" : "A"}`;
      ctx.fillText(tag, cx, mv.y + mv.h - 4);

      ctx.restore();
    }

    drawPlayer(player, time, skin = null) {
      const ctx = this.ctx;
      const cx = player.x + player.w / 2;
      const v = player.voltage;
      const dir = player.facing || 1;
      const walk = player.walkPhase || 0;
      const moving = player.onGround && Math.abs(player.vx) > 12;
      const coatColor = skin ? skin.coat : "#e8dfd0";
      const coatStroke = skin ? skin.coatStroke : "#5c4a39";
      const helmetColor = skin ? skin.helmet : "#f2eadc";
      const helmetStroke = skin ? skin.helmetStroke : "#7a5e3b";
      const beltColor = skin ? skin.belt : "#c79447";
      const lapelColor = skin ? skin.lapel : "#b56439";
      const legColor = skin ? skin.leg : "#3a322d";
      const bootColor = skin ? skin.boot : "#b58540";
      const antennaColor = skin ? skin.antenna : COLORS.CYAN_BRIGHT;

      // Delicate trailing spark ribbon
      if (player.trail.length > 1) {
        ctx.save();
        for (let i = 0; i < player.trail.length; i++) {
          const t = player.trail[i];
          const a = (i / player.trail.length) * 0.28;
          ctx.fillStyle = voltageColor(t.v, a);
          ctx.beginPath();
          ctx.arc(t.x, t.y, 1.5 + (i / player.trail.length) * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, player.y + player.h);
      ctx.scale(player.scaleX * dir, player.scaleY);

      // Soft contact shadow when grounded
      if (player.onGround) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle tungsten aura around scientist
      const aura = ctx.createRadialGradient(0, -22, 4, 0, -22, 34);
      aura.addColorStop(0, voltageColor(v, 0.24));
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -22, 34, 0, Math.PI * 2);
      ctx.fill();

      // Articulated legs & brass industrial boots
      const legSwing = !player.onGround ? 5.5 : moving ? Math.sin(walk) * 6 : 0;
      const drawLeg = (hipX, swing) => {
        ctx.strokeStyle = legColor;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hipX, -13);
        ctx.lineTo(hipX + swing, -4);
        ctx.stroke();

        ctx.fillStyle = bootColor;
        ctx.beginPath();
        ctx.roundRect(hipX + swing - 3.5, -5.5, 8.5, 5.5, 2);
        ctx.fill();
      };
      drawLeg(-3, -legSwing);
      drawLeg(3, legSwing);

      // Back-mounted vacuum-tube capacitor pack
      ctx.fillStyle = "#2b221c";
      ctx.strokeStyle = "#a87e42";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-14, -29, 8, 16, 3);
      ctx.fill();
      ctx.stroke();

      // Glowing tungsten filament inside backpack tube
      ctx.shadowColor = voltageColor(v, 1);
      ctx.shadowBlur = 10;
      ctx.fillStyle = v >= 85 ? "#ffffff" : voltageColor(v, 0.95);
      ctx.fillRect(-11.5, -26, 3, 10);
      ctx.shadowBlur = 0;

      // Futuristic lab coat torso with trim
      ctx.fillStyle = coatColor;
      ctx.strokeStyle = coatStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7, -28);
      ctx.lineTo(7, -28);
      ctx.lineTo(10, -11);
      ctx.lineTo(-9, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Belt & front lapel accent
      ctx.fillStyle = beltColor;
      ctx.fillRect(-8, -16, 16, 3);
      ctx.fillStyle = lapelColor;
      ctx.fillRect(1, -27, 2.5, 11);

      // Articulated front arm
      const armSwing = !player.onGround ? -5 : moving ? -Math.sin(walk) * 5 : Math.sin(time * 2.5) * 1.2;
      ctx.strokeStyle = "#d9cebe";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(2, -25);
      ctx.lineTo(6 + armSwing, -16);
      ctx.stroke();
      ctx.fillStyle = "#47372a";
      ctx.beginPath();
      ctx.arc(6 + armSwing, -16, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Futuristic helmet / head dome
      ctx.fillStyle = helmetColor;
      ctx.strokeStyle = helmetStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -34, 8.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brass visor frame & glowing tungsten-amber ocular visor
      ctx.fillStyle = "#1c1816";
      ctx.beginPath();
      ctx.roundRect(1, -38.5, 8.2, 7.6, 3.2);
      ctx.fill();

      ctx.shadowColor = voltageColor(v, 1);
      ctx.shadowBlur = 10;
      ctx.fillStyle = v >= 85 ? "#ffffff" : voltageColor(v, 0.95);
      ctx.beginPath();
      ctx.roundRect(2.4, -36.8, 5.8, 4.2, 1.8);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Tiny brass antenna sensor on helmet
      ctx.strokeStyle = "#c79447";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-3, -42);
      ctx.lineTo(-5, -47);
      ctx.stroke();
      ctx.fillStyle = antennaColor;
      ctx.beginPath();
      ctx.arc(-5, -47, 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    drawParticles(particles) {
      const ctx = this.ctx;
      ctx.save();
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  window.FilamentApp.Renderer = Renderer;
})();
