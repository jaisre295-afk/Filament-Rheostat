(function () {
  window.FilamentApp = window.FilamentApp || {};

  const { PHYSICS, PLAYER, HEIGHT, COLORS } = window.FilamentApp.CONSTANTS;

  function aabbOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getRheostatMetrics(voltage) {
    const norm = Math.max(0, Math.min(1, voltage / 100));
    // Higher voltage setting = lower rheostat resistance (Ohm's-law style: 120 Ω -> 12 Ω)
    const resistanceOhms = Math.round(120 - norm * 108);
    // Belt speed scales cleanly with current (1.0 = full speed)
    const speedFactor = 0.12 + norm * 0.88;
    return { norm, resistanceOhms, speedFactor };
  }

  function lerpChannel(a, b, t) {
    return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
  }

  function getLaserState(laser, time) {
    const openTime = laser.openTime || 2.4;
    const warnTime = laser.warnTime || 1.1;
    const lockTime = laser.lockTime || 1.6;
    const total = openTime + warnTime + lockTime;
    const cycle = ((time + (laser.offset || 0)) % total + total) % total;

    const CYAN = [77, 224, 214];
    const AMBER = [240, 160, 46];
    const RED = [235, 68, 58];
    const blend = 0.25; // smooth transition window in seconds

    let phase = "open";
    let label = "OPEN";
    let remaining = openTime - cycle;
    let progress = cycle / openTime;
    let rgb = CYAN;

    if (cycle < openTime) {
      phase = "open";
      label = "OPEN";
      remaining = openTime - cycle;
      progress = cycle / openTime;
      if (remaining < blend) {
        const t = 1 - remaining / blend;
        rgb = [lerpChannel(CYAN[0], AMBER[0], t), lerpChannel(CYAN[1], AMBER[1], t), lerpChannel(CYAN[2], AMBER[2], t)];
      }
    } else if (cycle < openTime + warnTime) {
      const local = cycle - openTime;
      phase = "warning";
      label = "WARN";
      remaining = warnTime - local;
      progress = local / warnTime;
      rgb = AMBER;
      if (remaining < blend) {
        const t = 1 - remaining / blend;
        rgb = [lerpChannel(AMBER[0], RED[0], t), lerpChannel(AMBER[1], RED[1], t), lerpChannel(AMBER[2], RED[2], t)];
      }
    } else {
      const local = cycle - openTime - warnTime;
      phase = "locked";
      label = "LOCK";
      remaining = lockTime - local;
      progress = local / lockTime;
      rgb = RED;
      if (remaining < blend) {
        const t = 1 - remaining / blend;
        rgb = [lerpChannel(RED[0], CYAN[0], t), lerpChannel(RED[1], CYAN[1], t), lerpChannel(RED[2], CYAN[2], t)];
      }
    }

    return {
      phase,
      label,
      remaining,
      progress: Math.max(0, Math.min(1, progress)),
      rgb,
      locked: phase === "locked",
    };
  }

  function getAnodeState(anode, time) {
    const safeTime = anode.safeTime || 2.0;
    const warnTime = anode.warnTime || 1.4;
    const overheatTime = anode.overheatTime || 1.5;
    const coolTime = anode.coolTime || 1.6;
    const total = safeTime + warnTime + overheatTime + coolTime;
    const cycle = ((time + (anode.offset || 0)) % total + total) % total;

    const SAFE = [116, 178, 168];
    const WARN = [245, 165, 42];
    const HOT = [240, 62, 48];
    const COOL = [96, 182, 245];

    if (cycle < safeTime) {
      const t = cycle / safeTime;
      return {
        phase: "safe",
        label: "SAFE",
        heat: 0.12 + t * 0.16,
        remaining: safeTime - cycle,
        rgb: SAFE,
        lethal: false,
      };
    }

    if (cycle < safeTime + warnTime) {
      const local = cycle - safeTime;
      const t = local / warnTime;
      return {
        phase: "warning",
        label: "HEAT!",
        heat: 0.28 + t * 0.56,
        remaining: warnTime - local,
        rgb: [
          lerpChannel(WARN[0], HOT[0], t * 0.6),
          lerpChannel(WARN[1], HOT[1], t * 0.6),
          lerpChannel(WARN[2], HOT[2], t * 0.6),
        ],
        lethal: false,
      };
    }

    if (cycle < safeTime + warnTime + overheatTime) {
      const local = cycle - safeTime - warnTime;
      return {
        phase: "overheated",
        label: "OVERHEAT",
        heat: 1.0,
        remaining: overheatTime - local,
        rgb: HOT,
        lethal: true,
      };
    }

    const local = cycle - safeTime - warnTime - overheatTime;
    const t = local / coolTime;
    return {
      phase: "cooling",
      label: "COOLING",
      heat: Math.max(0.12, 0.88 - t * 0.76),
      remaining: coolTime - local,
      rgb: [
        lerpChannel(COOL[0], SAFE[0], t),
        lerpChannel(COOL[1], SAFE[1], t),
        lerpChannel(COOL[2], SAFE[2], t),
      ],
      lethal: false,
    };
  }

  function stepPlayer(player, chamber, input, dt, time, callbacks) {
    const { audio, entities } = window.FilamentApp;

    // Rheostat voltage control
    const dialDir = input.getDialDelta();
    if (dialDir !== 0) {
      player.savedVoltage = Math.max(
        PLAYER.MIN_VOLTAGE,
        Math.min(PLAYER.MAX_VOLTAGE, player.savedVoltage + dialDir * PLAYER.DIAL_RATE * dt)
      );
    }

    const wheel = input.consumeWheel();
    if (wheel !== 0) {
      player.savedVoltage = Math.max(
        PLAYER.MIN_VOLTAGE,
        Math.min(PLAYER.MAX_VOLTAGE, player.savedVoltage + wheel)
      );
    }

    if (input.consumePress("Digit1")) {
      player.savedVoltage = PLAYER.LOW_SNAP;
      audio.click();
    } else if (input.consumePress("Digit2")) {
      player.savedVoltage = PLAYER.MID_SNAP;
      audio.click();
    } else if (input.consumePress("Digit3")) {
      player.savedVoltage = PLAYER.HIGH_SNAP;
      audio.click();
    }

    // Independent Node B (Cyan) rheostat control: Z / C or 4 / 5 / 6
    const dialDirB = input.getDialDeltaB ? input.getDialDeltaB() : 0;
    if (dialDirB !== 0) {
      player.savedVoltageB = Math.max(
        PLAYER.MIN_VOLTAGE,
        Math.min(PLAYER.MAX_VOLTAGE, player.savedVoltageB + dialDirB * PLAYER.DIAL_RATE * dt)
      );
    }
    if (input.consumePress("Digit4")) {
      player.savedVoltageB = PLAYER.LOW_SNAP;
      audio.click();
    } else if (input.consumePress("Digit5")) {
      player.savedVoltageB = PLAYER.MID_SNAP;
      audio.click();
    } else if (input.consumePress("Digit6")) {
      player.savedVoltageB = PLAYER.HIGH_SNAP;
      audio.click();
    }

    const targetVoltage = input.isOverdriveHeld() ? 100 : player.savedVoltage;
    player.voltage += (targetVoltage - player.voltage) * Math.min(1, dt * 18);
    player.voltageB += (player.savedVoltageB - player.voltageB) * Math.min(1, dt * 18);
    audio.setVoltageHum(player.voltage);

    const metricsA = getRheostatMetrics(player.voltage);
    const metricsB = getRheostatMetrics(player.voltageB);

    // Update each conveyor belt strictly from its own connected rheostat node
    for (const belt of chamber.conveyors || []) {
      const m = belt.nodeId === "B" ? metricsB : metricsA;
      belt.speed = (belt.maxSpeed || 220) * m.speedFactor * (belt.direction || 1);
      belt.offset = ((belt.offset || 0) + belt.speed * dt) % 28;
    }

    // Update moving conveyor lifts & horizontal shuttles from their connected rheostat
    for (const mv of chamber.movers || []) {
      const m = mv.nodeId === "B" ? metricsB : metricsA;
      const prevX = mv.x;
      const prevY = mv.y;
      const spd = (mv.baseSpeed || 100) * m.speedFactor;
      if (mv.kind === "lift") {
        mv.y += (mv.dir || 1) * spd * dt;
        if (mv.y >= mv.maxY) {
          mv.y = mv.maxY;
          mv.dir = -1;
        } else if (mv.y <= mv.minY) {
          mv.y = mv.minY;
          mv.dir = 1;
        }
      } else {
        mv.x += (mv.dir || 1) * spd * dt;
        if (mv.x >= mv.maxX) {
          mv.x = mv.maxX;
          mv.dir = -1;
        } else if (mv.x <= mv.minX) {
          mv.x = mv.minX;
          mv.dir = 1;
        }
      }
      mv.dx = mv.x - prevX;
      mv.dy = mv.y - prevY;
    }

    // Horizontal movement
    const moveDir = input.getHorizontal();
    const accel = player.onGround ? PHYSICS.MOVE_ACCEL : PHYSICS.AIR_ACCEL;
    const decel = player.onGround ? PHYSICS.MOVE_DECEL : PHYSICS.AIR_DECEL;

    if (moveDir !== 0) {
      player.vx += moveDir * accel * dt;
      player.facing = moveDir;
      if (Math.abs(player.vx) > PHYSICS.MAX_SPEED) {
        player.vx = Math.sign(player.vx) * PHYSICS.MAX_SPEED;
      }
    } else {
      const drop = decel * dt;
      if (Math.abs(player.vx) <= drop) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * drop;
    }

    // Coyote timer
    if (player.onGround) {
      player.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    // Jump execution (buffered + coyote)
    if (input.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = -PHYSICS.JUMP_VELOCITY;
      player.onGround = false;
      player.groundedOnBelt = false;
      player.coyoteTimer = 0;
      input.jumpBufferTimer = 0;
      player.scaleX = 0.8;
      player.scaleY = 1.24;
      audio.jump(player.voltage);
      callbacks.onBurst(player.x + player.w / 2, player.y + player.h, COLORS.AMBER_BRIGHT, 7, 110);
    }

    // Variable jump height cut when releasing jump early
    if (!input.isJumpHeld() && player.vy < -120) {
      player.vy *= Math.pow(PHYSICS.JUMP_CUT_MULTIPLIER, dt * 11);
    }

    // Dynamic gravity: lighter near apex for air control, snappier while falling
    let gravMult = 1;
    if (!player.onGround && Math.abs(player.vy) < (PHYSICS.APEX_HANG_THRESHOLD || 85)) {
      gravMult = PHYSICS.APEX_GRAVITY_MULT || 0.78;
    } else if (player.vy > 0) {
      gravMult = PHYSICS.FALL_GRAVITY_MULT || 1.38;
    }
    player.vy = Math.min(PHYSICS.MAX_FALL_SPEED, player.vy + PHYSICS.GRAVITY * gravMult * dt);

    // Build active solid colliders (platforms + conveyors + movers + energized filament bridges)
    const solids = [...chamber.platforms];
    for (const belt of chamber.conveyors || []) {
      let zoneMult = 1;
      if (belt.zones && belt.zones.length > 0) {
        const pcx = player.x + player.w / 2;
        const normX = Math.max(0, Math.min(1, (pcx - belt.x) / Math.max(1, belt.w)));
        const zone = belt.zones.find((z) => normX >= z.x0 && normX <= z.x1);
        if (zone) zoneMult = zone.mult || 1;
      }
      solids.push({ ...belt, isBelt: true, beltSpeed: belt.speed * zoneMult });
    }
    for (const mv of chamber.movers || []) {
      solids.push({ ...mv, isMover: true, moverDx: mv.dx || 0, moverDy: mv.dy || 0 });
    }
    for (const b of chamber.bridges) {
      if (player.voltage >= b.minVoltage) {
        solids.push(b);
      }
    }

    // Smoothly blend conveyor belt surface carry when crossing speed zones
    const targetCarry = player.groundedOnBelt ? player.currentBeltSpeed || 0 : 0;
    player.smoothBeltCarry =
      (player.smoothBeltCarry || 0) + (targetCarry - (player.smoothBeltCarry || 0)) * Math.min(1, dt * 10);
    const beltCarry = player.groundedOnBelt ? player.smoothBeltCarry : 0;
    const moverCarryX = player.groundedMover ? player.groundedMover.dx || 0 : 0;
    const moverCarryY = player.groundedMover ? player.groundedMover.dy || 0 : 0;
    if (player.groundedMover) {
      player.x += moverCarryX;
      player.y += moverCarryY;
    }

    // X axis move & resolve (ignore tiny corner grazes so jumps never snag)
    const totalVx = player.vx + beltCarry;
    player.x += totalVx * dt;
    for (const s of solids) {
      if (aabbOverlap(player, s)) {
        const overlapY = Math.min(player.y + player.h, s.y + s.h) - Math.max(player.y, s.y);
        if (overlapY <= 2) continue;
        if (totalVx > 0) player.x = s.x - player.w - 0.01;
        else if (totalVx < 0) player.x = s.x + s.w + 0.01;
        player.vx = 0;
      }
    }

    // Y axis move & resolve
    const wasOnGround = player.onGround;
    player.onGround = false;
    player.groundedOnBelt = false;
    player.currentBeltSpeed = 0;
    player.groundedMover = null;
    player.y += player.vy * dt;
    for (const s of solids) {
      if (aabbOverlap(player, s)) {
        if (player.vy >= 0) {
          player.y = s.y - player.h;
          if (!wasOnGround && player.vy > 200) {
            player.scaleX = 1.22;
            player.scaleY = 0.8;
            audio.land(Math.min(1, player.vy / 680));
          }
          player.vy = 0;
          player.onGround = true;
          if (s.isBelt) {
            player.groundedOnBelt = true;
            player.currentBeltSpeed = s.beltSpeed;
          } else if (s.isMover) {
            player.groundedMover = s;
          }
        } else if (player.vy < 0) {
          player.y = s.y + s.h;
          player.vy = 0;
        }
      }
    }

    // Advance scientist stride animation when walking on ground
    if (player.onGround && Math.abs(player.vx) > 12) {
      player.walkPhase += Math.abs(player.vx) * dt * 0.055;
    } else if (!player.onGround) {
      player.walkPhase += dt * 2.5;
    } else {
      player.walkPhase *= 0.82;
    }

    // Smooth squash & stretch recovery
    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 14);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 14);

    // Trail ribbon
    player.trail.push({ x: player.x + player.w / 2, y: player.y + player.h / 2, v: player.voltage });
    if (player.trail.length > 10) player.trail.shift();

    // Surge Coils
    for (const c of chamber.coils) {
      if (c.bounceAnim > 0) c.bounceAnim = Math.max(0, c.bounceAnim - dt * 4);
      const hitbox = { x: c.x, y: c.y - 6, w: c.w, h: c.h + 8 };
      if (aabbOverlap(player, hitbox) && player.vy >= -40) {
        const power = (c.basePower || 1) * (660 + (player.voltage / 100) * 320);
        player.vy = -power;
        player.onGround = false;
        player.coyoteTimer = 0;
        player.scaleX = 0.72;
        player.scaleY = 1.32;
        c.bounceAnim = 1;
        audio.coil(0.85 + player.voltage / 250);
        callbacks.onBurst(c.x + c.w / 2, c.y, COLORS.AMBER_BRIGHT, 16, 220);
      }
    }

    // Cool Gates (hazard when voltage > maxVoltage)
    for (const g of chamber.coolGates) {
      if (player.voltage > g.maxVoltage && aabbOverlap(player, g)) {
        callbacks.onReset("COOL GATE OVERLOAD");
        return;
      }
    }

    // Pulsing Arc Hazards
    for (const h of chamber.hazards) {
      const period = h.period || 2.4;
      const offset = h.offset || 0;
      const phase = ((time + offset) % period) / period;
      const active = h.alwaysOn ? true : phase < (h.duty || 0.52);
      if (active && aabbOverlap(player, { x: h.x + 2, y: h.y + 8, w: h.w - 4, h: h.h - 16 })) {
        callbacks.onReset("ARC DISCHARGE");
        return;
      }
    }

    // Tri-Phase Laser Barriers (cyan open, amber warning, red locked)
    for (const laser of chamber.lasers || []) {
      const state = getLaserState(laser, time);
      if (state.locked) {
        const beamBox = {
          x: laser.x + 3,
          y: laser.y + 10,
          w: Math.max(4, laser.w - 6),
          h: Math.max(8, laser.h - 20),
        };
        if (aabbOverlap(player, beamBox)) {
          callbacks.onReset("LASER BARRIER LOCKED");
          return;
        }
      }
    }

    // Glowing Glass Anode Hazards (safe / warning / overheated / cooling)
    for (const anode of chamber.anodes || []) {
      const state = getAnodeState(anode, time);
      if (state.lethal) {
        const hitBox = {
          x: anode.x + 2,
          y: anode.y + 4,
          w: Math.max(8, anode.w - 4),
          h: Math.max(12, anode.h - 6),
        };
        if (aabbOverlap(player, hitBox)) {
          callbacks.onReset("ANODE OVERHEATED");
          return;
        }
      }
    }

    // Relay Nodes
    for (const r of chamber.relays) {
      if (!r.activated && player.voltage >= r.minVoltage) {
        const box = { x: r.x - 22, y: r.y - 28, w: 44, h: 52 };
        if (aabbOverlap(player, box)) {
          r.activated = true;
          audio.relay();
          callbacks.onBurst(r.x, r.y, COLORS.CYAN_BRIGHT, 18, 210);
        }
      }
    }

    // Checkpoints (save respawn position without losing progress)
    for (const cp of chamber.checkpoints || []) {
      if (!cp.activated) {
        const box = { x: cp.x - 22, y: cp.y - 54, w: 44, h: 56 };
        if (aabbOverlap(player, box)) {
          cp.activated = true;
          player.checkpoint = { x: cp.x - player.w / 2, y: cp.y - player.h - 2 };
          if (audio.checkpoint) audio.checkpoint();
          else audio.relay();
          callbacks.onBurst(cp.x, cp.y - 26, COLORS.CYAN_BRIGHT, 14, 150);
          if (callbacks.onCheckpoint) callbacks.onCheckpoint();
        }
      }
    }

    // Capacitor Cells
    for (const cell of chamber.cells) {
      if (!cell.collected) {
        const dx = player.x + player.w / 2 - cell.x;
        const dy = player.y + player.h / 2 - cell.y;
        if (Math.hypot(dx, dy) < 30) {
          cell.collected = true;
          audio.collect();
          callbacks.onBurst(cell.x, cell.y, COLORS.TUNGSTEN, 12, 160);
        }
      }
    }

    // Void fall reset
    if (player.y > HEIGHT + 60) {
      callbacks.onReset("LOST CONTACT");
      return;
    }

    // Exit Valve check
    const allRelaysOn = chamber.relays.every((r) => r.activated);
    if (allRelaysOn) {
      const ex = chamber.exit;
      const exitBox = { x: ex.x - 26, y: ex.y - 78, w: 52, h: 78 };
      if (aabbOverlap(player, exitBox)) {
        callbacks.onComplete();
      }
    }
  }

  window.FilamentApp.physics = {
    stepPlayer,
    getRheostatMetrics,
    getLaserState,
    getAnodeState,
  };
})();
