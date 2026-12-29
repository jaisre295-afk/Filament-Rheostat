(function () {
  window.FilamentApp = window.FilamentApp || {};

  const { CONSTANTS, Renderer, input, audio, entities, physics, cloneChamber, menuUI, hudUI } =
    window.FilamentApp;
  const { SCENES, FIXED_DT, MAX_FRAME_DT, STORAGE_KEY, COLORS } = CONSTANTS;

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          cleared: parsed.cleared || {},
          bestTimes: parsed.bestTimes || {},
          bestCells: parsed.bestCells || {},
        };
      }
    } catch (_) {}
    return { cleared: {}, bestTimes: {}, bestCells: {} };
  }

  function persistSave(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  class GameEngine {
    constructor(canvas) {
      this.renderer = new Renderer(canvas);
      this.scene = SCENES.LOADING;
      this.time = 0;
      this.chamberTime = 0;
      this.accumulator = 0;
      this.lastFrame = 0;
      this.currentChamber = null;
      this.player = null;
      this.particles = [];
      this.saveData = loadSave();

      this.loop = this.loop.bind(this);
    }

    init() {
      this.renderer.resize();
      window.addEventListener("resize", () => this.renderer.resize());
      input.attach(document.getElementById("viewportFrame"));
      menuUI.init(this);
      hudUI.init(this);

      this.lastFrame = performance.now();
      requestAnimationFrame(this.loop);
    }

    openMenu(openChambers = false) {
      this.scene = SCENES.MENU;
      hudUI.hideHud();
      hudUI.hidePause();
      hudUI.hideComplete();
      menuUI.show(openChambers);
      audio.setVoltageHum(30);
    }

    startChamber(id) {
      this.currentChamber = cloneChamber(id);
      this.player = entities.createPlayer(
        this.currentChamber.spawn,
        this.currentChamber.startVoltage
      );
      this.particles = [];
      this.chamberTime = 0;
      this.scene = SCENES.PLAYING;

      menuUI.hide();
      hudUI.hidePause();
      hudUI.hideComplete();
      hudUI.showHud(this.currentChamber);
    }

    resetChamber(reason) {
      if (!this.currentChamber) return;
      if (reason) {
        audio.zap();
        hudUI.flashMessage(`${reason} — RE-EVACUATING`);
      }
      const prevId = this.currentChamber.id;
      this.currentChamber = cloneChamber(prevId);
      this.player = entities.createPlayer(
        this.currentChamber.spawn,
        this.currentChamber.startVoltage
      );
      entities.spawnBurst(
        this.particles,
        this.player.x + this.player.w / 2,
        this.player.y + this.player.h / 2,
        COLORS.AMBER_BRIGHT,
        14,
        150
      );
      this.chamberTime = 0;
    }

    togglePause() {
      if (this.scene === SCENES.PLAYING) {
        this.scene = SCENES.PAUSED;
        hudUI.showPause(this.currentChamber);
      } else if (this.scene === SCENES.PAUSED) {
        this.resume();
      }
    }

    resume() {
      if (this.scene === SCENES.PAUSED) {
        this.scene = SCENES.PLAYING;
        hudUI.hidePause();
      }
    }

    completeChamber() {
      this.scene = SCENES.COMPLETE;
      audio.valveOpen();
      const id = this.currentChamber.id;
      const cellsCount = this.currentChamber.cells.filter((c) => c.collected).length;

      this.saveData.cleared[id] = true;
      if (!this.saveData.bestTimes[id] || this.chamberTime < this.saveData.bestTimes[id]) {
        this.saveData.bestTimes[id] = this.chamberTime;
      }
      if (!this.saveData.bestCells[id] || cellsCount > this.saveData.bestCells[id]) {
        this.saveData.bestCells[id] = cellsCount;
      }
      persistSave(this.saveData);

      hudUI.showComplete(
        this.currentChamber,
        this.chamberTime,
        cellsCount,
        this.saveData.bestTimes[id]
      );
    }

    updateFixed(dt) {
      this.time += dt;
      this.renderer.updateMotes(dt);
      input.update(dt);

      if (input.consumePress("Escape") || input.consumePress("KeyP")) {
        if (this.scene === SCENES.PLAYING || this.scene === SCENES.PAUSED) {
          this.togglePause();
        }
      }

      if (input.consumePress("KeyR") && this.scene === SCENES.PLAYING) {
        this.resetChamber();
      }

      if (this.scene === SCENES.PLAYING && this.currentChamber && this.player) {
        this.chamberTime += dt;
        physics.stepPlayer(this.player, this.currentChamber, input, dt, this.time, {
          onBurst: (x, y, color, count, speed) =>
            entities.spawnBurst(this.particles, x, y, color, count, speed),
          onReset: (reason) => this.resetChamber(reason),
          onComplete: () => this.completeChamber(),
        });
        entities.updateParticles(this.particles, dt);
        hudUI.update(this.currentChamber, this.player, this.chamberTime, dt);
      }

      input.clearFrame();
    }

    render() {
      const r = this.renderer;
      if (this.scene === SCENES.LOADING || this.scene === SCENES.MENU) {
        r.drawLabBackground(this.time, {
          menuMode: true,
          voltageGlow: 0.72,
          pointer: input.pointer,
        });
        return;
      }

      const vGlow = this.player ? this.player.voltage / 100 : 0.5;
      r.drawLabBackground(this.time, {
        menuMode: false,
        voltageGlow: vGlow,
        pointer: input.pointer,
      });

      const ch = this.currentChamber;
      if (!ch) return;

      for (const p of ch.platforms) r.drawPlatform(p);
      const rheostatList = ch.rheostats && ch.rheostats.length > 0
        ? ch.rheostats
        : ch.rheostat
        ? [ch.rheostat]
        : [];
      for (const station of rheostatList) {
        const nodeV = station.id === "B" ? this.player.voltageB : this.player.voltage;
        r.drawRheostatStation(station, nodeV, this.time);
      }
      for (const belt of ch.conveyors || []) {
        const nodeId = belt.nodeId || "A";
        const nodeV = nodeId === "B" ? this.player.voltageB : this.player.voltage;
        const linkedStation = rheostatList.find((s) => (s.id || "A") === nodeId) || null;
        r.drawConveyorBelt(belt, nodeV, this.time, linkedStation);
      }
      for (const b of ch.bridges) r.drawBridge(b, this.player.voltage, this.time);
      for (const c of ch.coils) r.drawCoil(c, this.player.voltage, this.time);
      for (const g of ch.coolGates) r.drawCoolGate(g, this.player.voltage, this.time);
      for (const h of ch.hazards) r.drawHazard(h, this.time);
      for (const laser of ch.lasers || []) r.drawLaserBarrier(laser, this.time);
      for (const anode of ch.anodes || []) r.drawAnodeHazard(anode, this.time);
      for (const rel of ch.relays) r.drawRelay(rel, this.time);
      for (const cell of ch.cells) r.drawCell(cell, this.time);

      const exitUnlocked = ch.relays.every((rel) => rel.activated);
      r.drawExitValve(ch.exit, exitUnlocked, this.time);

      r.drawPlayer(this.player, this.time);
      r.drawParticles(this.particles);
    }

    loop(now) {
      const dt = Math.min(MAX_FRAME_DT, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.accumulator += dt;

      while (this.accumulator >= FIXED_DT) {
        this.updateFixed(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      this.render();
      requestAnimationFrame(this.loop);
    }
  }

  window.FilamentApp.GameEngine = GameEngine;
})();
