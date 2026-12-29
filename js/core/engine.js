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
          bestStars: parsed.bestStars || {},
          selectedSkin: parsed.selectedSkin || "classic",
        };
      }
    } catch (_) {}
    return { cleared: {}, bestTimes: {}, bestCells: {}, bestStars: {}, selectedSkin: "classic" };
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
      this.exitTransition = 0;
      this.failureTimer = 0;
      this.failureReason = "";
      this.saveData = loadSave();

      this.loop = this.loop.bind(this);
    }

    init() {
      this.renderer.resize();
      window.addEventListener("resize", () => this.renderer.resize());
      input.attach(document.getElementById("viewportFrame"));
      this.renderer.canvas.addEventListener("pointerdown", (e) => this.handleCanvasClick(e));
      menuUI.init(this);
      hudUI.init(this);

      this.lastFrame = performance.now();
      requestAnimationFrame(this.loop);
    }

    getRheostatButtonRects(station) {
      const btnW = 28;
      const btnH = 26;
      const topY = station.y - (station.h || 64) + 18;
      return {
        minus: { x: station.x - btnW - 8, y: topY, w: btnW, h: btnH },
        plus: { x: station.x + (station.w || 120) + 8, y: topY, w: btnW, h: btnH },
      };
    }

    handleCanvasClick(e) {
      if (this.scene !== SCENES.PLAYING || !this.currentChamber || !this.player) return;
      const rect = this.renderer.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const lx = ((e.clientX - rect.left) / rect.width) * CONSTANTS.WIDTH;
      const ly = ((e.clientY - rect.top) / rect.height) * CONSTANTS.HEIGHT;

      const list = this.currentChamber.rheostats && this.currentChamber.rheostats.length > 0
        ? this.currentChamber.rheostats
        : this.currentChamber.rheostat
        ? [this.currentChamber.rheostat]
        : [];
      if (list.length === 0) return;

      const hit = (r) => lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h;

      // First check - / + buttons beside the currently selected rheostat
      const selected = list.find((s) => (s.id || "A") === (this.player.selectedRheostatId || "A"));
      if (selected) {
        const btns = this.getRheostatButtonRects(selected);
        const step = 10; // ~11-12 ohms per click
        const isB = selected.id === "B";
        if (hit(btns.minus)) {
          // Decrease resistance -> increase voltage/speed
          if (isB) {
            this.player.savedVoltageB = Math.min(100, this.player.savedVoltageB + step);
          } else {
            this.player.savedVoltage = Math.min(100, this.player.savedVoltage + step);
          }
          audio.unlock();
          audio.click();
          return;
        }
        if (hit(btns.plus)) {
          // Increase resistance -> decrease voltage/speed
          if (isB) {
            this.player.savedVoltageB = Math.max(0, this.player.savedVoltageB - step);
          } else {
            this.player.savedVoltage = Math.max(0, this.player.savedVoltage - step);
          }
          audio.unlock();
          audio.click();
          return;
        }
      }

      // Otherwise check if the player clicked directly on a rheostat station to select it
      for (const station of list) {
        const box = {
          x: station.x - 4,
          y: station.y - (station.h || 64) - 14,
          w: (station.w || 120) + 8,
          h: (station.h || 64) + 18,
        };
        if (hit(box)) {
          this.player.selectedRheostatId = station.id || "A";
          audio.unlock();
          audio.click();
          return;
        }
      }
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
      this.chamberFaults = 0;
      this.exitTransition = 0;
      this.failureTimer = 0;
      this.failureReason = "";
      this.scene = SCENES.PLAYING;

      // Progressive 3-tier soundtrack across chambers
      const tier = id <= 3 ? 1 : id <= 7 ? 2 : 3;
      if (audio.setMusicTier) audio.setMusicTier(tier);

      menuUI.hide();
      hudUI.hidePause();
      hudUI.hideComplete();
      hudUI.showHud(this.currentChamber);
    }

    triggerFailure(reason) {
      if (this.failureTimer > 0 || this.exitTransition > 0) return;
      this.failureTimer = 0.38;
      this.failureReason = reason || "HAZARD FAILURE";
      this.chamberFaults = (this.chamberFaults || 0) + 1;
      audio.zap();
      hudUI.flashMessage(`${this.failureReason} — RESTORING AT CHECKPOINT`, 1.4);
      if (this.player) {
        entities.spawnBurst(
          this.particles,
          this.player.x + this.player.w / 2,
          this.player.y + this.player.h / 2,
          COLORS.CRIMSON,
          24,
          240
        );
      }
    }

    resetChamber(reason) {
      if (!this.currentChamber) return;
      if (reason && this.player && this.player.checkpoint) {
        // Respawn at active checkpoint while preserving cells, relays & saved progress
        this.player.x = this.player.checkpoint.x;
        this.player.y = this.player.checkpoint.y;
        this.player.vx = 0;
        this.player.vy = 0;
        this.player.onGround = false;
        this.player.groundedOnBelt = false;
        this.player.groundedMover = null;
        this.player.trail = [];
        entities.spawnBurst(
          this.particles,
          this.player.x + this.player.w / 2,
          this.player.y + this.player.h / 2,
          COLORS.CYAN_BRIGHT,
          16,
          170
        );
        return;
      }

      if (reason) {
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
      if (this.exitTransition > 0 || this.scene === SCENES.COMPLETE) return;
      this.exitTransition = 0.01;
      audio.valveOpen();
      if (this.currentChamber && this.currentChamber.exit) {
        entities.spawnBurst(
          this.particles,
          this.currentChamber.exit.x,
          this.currentChamber.exit.y - 42,
          COLORS.CYAN_BRIGHT,
          26,
          240
        );
      }
    }

    finalizeChamberComplete() {
      this.scene = SCENES.COMPLETE;
      this.exitTransition = 0;
      const id = this.currentChamber.id;
      const cellsCount = this.currentChamber.cells.filter((c) => c.collected).length;
      const faults = this.chamberFaults || 0;

      // Snapshot previously unlocked skins before saving new milestone
      const skinApi = window.FilamentApp.skins;
      const allSkins = window.FilamentApp.SKINS || [];
      const beforeUnlocked = new Set(
        skinApi ? allSkins.filter((s) => skinApi.isSkinUnlocked(s, this.saveData)).map((s) => s.id) : []
      );

      // Compute 1-3 star rating based on clear time & faults
      let stars = 1;
      if (faults === 0 && this.chamberTime <= 28) {
        stars = 3;
      } else if (faults <= 1 && this.chamberTime <= 55) {
        stars = 2;
      }

      this.saveData.cleared[id] = true;
      if (!this.saveData.bestTimes[id] || this.chamberTime < this.saveData.bestTimes[id]) {
        this.saveData.bestTimes[id] = this.chamberTime;
      }
      if (!this.saveData.bestCells[id] || cellsCount > this.saveData.bestCells[id]) {
        this.saveData.bestCells[id] = cellsCount;
      }
      this.saveData.bestStars = this.saveData.bestStars || {};
      if (!this.saveData.bestStars[id] || stars > this.saveData.bestStars[id]) {
        this.saveData.bestStars[id] = stars;
      }
      persistSave(this.saveData);

      const newSkins = skinApi
        ? allSkins.filter((s) => skinApi.isSkinUnlocked(s, this.saveData) && !beforeUnlocked.has(s.id))
        : [];

      hudUI.showComplete(
        this.currentChamber,
        this.chamberTime,
        cellsCount,
        this.saveData.bestTimes[id],
        {
          stars,
          bestStars: this.saveData.bestStars[id],
          faults,
          newSkins,
        }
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
        if (this.failureTimer > 0) {
          this.failureTimer -= dt;
          entities.updateParticles(this.particles, dt);
          if (this.failureTimer <= 0) {
            this.failureTimer = 0;
            this.resetChamber(this.failureReason);
          }
        } else if (this.exitTransition > 0) {
          this.exitTransition += dt;
          entities.updateParticles(this.particles, dt);
          if (this.exitTransition >= 0.48) {
            this.finalizeChamberComplete();
          }
        } else {
          this.chamberTime += dt;
          physics.stepPlayer(this.player, this.currentChamber, input, dt, this.time, {
            onBurst: (x, y, color, count, speed) =>
              entities.spawnBurst(this.particles, x, y, color, count, speed),
            onCheckpoint: () => hudUI.flashMessage("CHECKPOINT SAVED", 1.4),
            onReset: (reason) => this.triggerFailure(reason),
            onComplete: () => this.completeChamber(),
          });
          entities.updateParticles(this.particles, dt);
          hudUI.update(this.currentChamber, this.player, this.chamberTime, dt);
        }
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
      const ch = this.currentChamber;
      r.drawLabBackground(this.time, {
        menuMode: false,
        voltageGlow: vGlow,
        pointer: input.pointer,
        theme: ch ? ch.theme : null,
      });

      if (!ch) return;

      for (const p of ch.platforms) r.drawPlatform(p);
      const rheostatList = ch.rheostats && ch.rheostats.length > 0
        ? ch.rheostats
        : ch.rheostat
        ? [ch.rheostat]
        : [];
      for (const station of rheostatList) {
        const nodeId = station.id || "A";
        const nodeV = nodeId === "B" ? this.player.voltageB : this.player.voltage;
        const isSelected = nodeId === (this.player.selectedRheostatId || "A");
        const btns = this.getRheostatButtonRects(station);
        r.drawRheostatStation(station, nodeV, this.time, isSelected, btns);
      }
      for (const belt of ch.conveyors || []) {
        const nodeId = belt.nodeId || "A";
        const nodeV = nodeId === "B" ? this.player.voltageB : this.player.voltage;
        const linkedStation = rheostatList.find((s) => (s.id || "A") === nodeId) || null;
        r.drawConveyorBelt(belt, nodeV, this.time, linkedStation);
      }
      for (const mv of ch.movers || []) {
        const nodeId = mv.nodeId || "A";
        const nodeV = nodeId === "B" ? this.player.voltageB : this.player.voltage;
        r.drawMover(mv, nodeV, this.time);
      }
      for (const b of ch.bridges) r.drawBridge(b, this.player.voltage, this.time);
      for (const c of ch.coils) r.drawCoil(c, this.player.voltage, this.time);
      for (const g of ch.coolGates) r.drawCoolGate(g, this.player.voltage, this.time);
      for (const h of ch.hazards) r.drawHazard(h, this.time);
      for (const laser of ch.lasers || []) r.drawLaserBarrier(laser, this.time);
      for (const anode of ch.anodes || []) r.drawAnodeHazard(anode, this.time);
      for (const cp of ch.checkpoints || []) r.drawCheckpoint(cp, this.time);
      for (const rel of ch.relays) r.drawRelay(rel, this.time);
      for (const cell of ch.cells) r.drawCell(cell, this.time);

      const exitUnlocked = ch.relays.every((rel) => rel.activated);
      r.drawExitValve(ch.exit, exitUnlocked, this.time);

      const activeSkin = window.FilamentApp.skins
        ? window.FilamentApp.skins.getSkinById(this.saveData.selectedSkin)
        : null;
      r.drawPlayer(this.player, this.time, activeSkin);
      r.drawParticles(this.particles);

      // Brief crimson flash overlay during failure sequence
      if (this.failureTimer > 0) {
        const a = Math.min(1, this.failureTimer / 0.38) * 0.38;
        r.ctx.save();
        r.ctx.fillStyle = `rgba(224, 83, 72, ${a})`;
        r.ctx.fillRect(0, 0, CONSTANTS.WIDTH, CONSTANTS.HEIGHT);
        r.ctx.restore();
      }

      // Smooth incandescent flash overlay during exit transition
      if (this.exitTransition > 0) {
        const a = Math.min(1, this.exitTransition / 0.48) * 0.42;
        r.ctx.save();
        r.ctx.fillStyle = `rgba(164, 250, 243, ${a})`;
        r.ctx.fillRect(0, 0, CONSTANTS.WIDTH, CONSTANTS.HEIGHT);
        r.ctx.restore();
      }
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
