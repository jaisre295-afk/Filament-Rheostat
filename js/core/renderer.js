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

      // Deep gunmetal-to-walnut gradient
      const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bg.addColorStop(0, "#080a0f");
      bg.addColorStop(0.55, "#110f0e");
      bg.addColorStop(1, "#18120e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Warm overhead lab halo
      const halo = ctx.createRadialGradient(
        WIDTH * (0.45 + (pointer.x - 0.5) * 0.14),
        HEIGHT * 0.32,
        40,
        WIDTH * 0.5,
        HEIGHT * 0.45,
        WIDTH * 0.65
      );
      halo.addColorStop(0, `rgba(240, 141, 46, ${0.09 + voltageGlow * 0.08})`);
      halo.addColorStop(0.55, "rgba(180, 95, 32, 0.035)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle architectural blueprint grid
      ctx.save();
      ctx.strokeStyle = "rgba(217, 169, 94, 0.045)";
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

      // Parallax background copper busbars
      ctx.save();
      ctx.strokeStyle = "rgba(156, 114, 56, 0.12)";
      ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        const y = 130 + i * 210;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(WIDTH, y);
        ctx.stroke();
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
      const w = 58;
      const h = 84;

      // Outer brass arch
      ctx.fillStyle = "#1a1512";
      ctx.strokeStyle = unlocked ? COLORS.CYAN : "rgba(217, 169, 94, 0.45)";
      ctx.lineWidth = unlocked ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h, w, h, [28, 28, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Inner portal glow
      if (unlocked) {
        const g = ctx.createRadialGradient(x, y - h * 0.45, 4, x, y - h * 0.45, 34);
        g.addColorStop(0, "rgba(164, 250, 243, 0.92)");
        g.addColorStop(0.5, "rgba(77, 224, 214, 0.42)");
        g.addColorStop(1, "rgba(77, 224, 214, 0.04)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 6, y - h + 6, w - 12, h - 10, [22, 22, 2, 2]);
        ctx.fill();

        // Spinning valve wheel hint
        ctx.strokeStyle = COLORS.CYAN_BRIGHT;
        ctx.lineWidth = 2;
        ctx.translate(x, y - h * 0.48);
        ctx.rotate(time * 1.8);
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.moveTo(-14, 0);
        ctx.lineTo(14, 0);
        ctx.moveTo(0, -14);
        ctx.lineTo(0, 14);
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(224, 83, 72, 0.16)";
        ctx.beginPath();
        ctx.roundRect(x - w / 2 + 8, y - h + 8, w - 16, h - 12, [20, 20, 2, 2]);
        ctx.fill();
        ctx.strokeStyle = "rgba(217, 169, 94, 0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 12, y - h * 0.56);
        ctx.lineTo(x + 12, y - h * 0.32);
        ctx.moveTo(x + 12, y - h * 0.56);
        ctx.lineTo(x - 12, y - h * 0.32);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawPlayer(player, time) {
      const ctx = this.ctx;
      const cx = player.x + player.w / 2;
      const cy = player.y + player.h / 2;
      const v = player.voltage;

      // Trailing spark ribbon
      if (player.trail.length > 1) {
        ctx.save();
        for (let i = 0; i < player.trail.length; i++) {
          const t = player.trail[i];
          const a = (i / player.trail.length) * 0.42;
          ctx.fillStyle = voltageColor(t.v, a);
          ctx.beginPath();
          ctx.arc(t.x, t.y, 2 + (i / player.trail.length) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, player.y + player.h);
      ctx.scale(player.scaleX, player.scaleY);
      ctx.translate(0, -player.h / 2);

      // Ambient voltage halo around player
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28 + v * 0.25);
      glow.addColorStop(0, voltageColor(v, 0.38));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28 + v * 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Glass bulb head/body
      ctx.fillStyle = "#1c1613";
      ctx.strokeStyle = voltageColor(v, 0.95);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(-player.w / 2, -player.h / 2, player.w, player.h - 6, [14, 14, 6, 6]);
      ctx.fill();
      ctx.stroke();

      // Brass base boots
      ctx.fillStyle = "#c9974d";
      ctx.fillRect(-player.w / 2 + 2, player.h / 2 - 8, player.w - 4, 8);

      // Expressive glowing tungsten filament core / eyes
      const eyeOffset = player.facing * 4;
      const pulse = 0.85 + 0.15 * Math.sin(time * 9);
      ctx.shadowColor = voltageColor(v, 1);
      ctx.shadowBlur = 12;
      ctx.fillStyle = v >= 85 ? "#ffffff" : voltageColor(v, pulse);
      ctx.beginPath();
      ctx.arc(eyeOffset - 4, -5, 3, 0, Math.PI * 2);
      ctx.arc(eyeOffset + 4, -5, 3, 0, Math.PI * 2);
      ctx.fill();

      // Filament arch
      ctx.strokeStyle = voltageColor(v, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 7);
      ctx.lineTo(-3, 2);
      ctx.lineTo(3, 2);
      ctx.lineTo(5, 7);
      ctx.stroke();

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
