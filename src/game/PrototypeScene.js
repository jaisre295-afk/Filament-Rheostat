(function (FR) {
  const VIEWPORT_WIDTH = 1280;

  /**
   * Playable chamber scene that builds a level from FR.LEVEL_DESIGNS,
   * manages smooth horizontal camera scrolling, dual-node rheostat mouse controls,
   * conveyor belts, laser barriers, glass anode hazards, and the exit gate.
   */
  class PrototypeScene {
    constructor(chamberId = 1, skin = null, savedCheckpointIndex = -1, onCheckpointSave = null) {
      this.chamberId = chamberId;
      this.tutorial = new FR.TutorialSystem(chamberId);
      this._onCheckpointSave = onCheckpointSave;

      const design = (FR.LEVEL_DESIGNS && FR.LEVEL_DESIGNS[chamberId]) || FR.LEVEL_DESIGNS[1];
      this.worldWidth = design.width || VIEWPORT_WIDTH;
      this.cameraX = 0;

      // Node A: Tungsten Amber
      this.rheostatA = new FR.Rheostat({
        x: design.rheostatA.x,
        y: design.rheostatA.y,
        nodeId: 'A',
        theme: 'amber',
        initialResistance: design.rheostatA.initialResistance ?? 50,
        minResistance: 0,
        maxResistance: 100,
        maxSpeed: design.rheostatA.maxSpeed ?? 260,
        adjustRate: 55,
      });
      this.rheostatA.selected = true;

      // Node B: Cathode Cyan
      this.rheostatB = new FR.Rheostat({
        x: design.rheostatB.x,
        y: design.rheostatB.y,
        nodeId: 'B',
        theme: 'cyan',
        initialResistance: design.rheostatB.initialResistance ?? 45,
        minResistance: 0,
        maxResistance: 100,
        maxSpeed: design.rheostatB.maxSpeed ?? 260,
        adjustRate: 55,
      });

      this.rheostats = [this.rheostatA, this.rheostatB];

      this.conveyors = design.conveyors.map((cfg) => {
        const linkedRheostat = cfg.node === 'B' ? this.rheostatB : this.rheostatA;
        return new FR.ConveyorBelt({
          ...cfg,
          rheostat: linkedRheostat,
        });
      });

      this.conveyorA = this.conveyors.find((c) => c.rheostat === this.rheostatA) || this.conveyors[0];
      this.conveyorB = this.conveyors.find((c) => c.rheostat === this.rheostatB) || this.conveyors[0];

      const staticPlatforms = design.platforms.map((cfg) => new FR.Platform(cfg));
      this.platforms = [...staticPlatforms, ...this.conveyors];

      this.barriers = design.barriers.map((cfg) => new FR.PhaseBarrier(cfg));
      this.hazards = design.hazards.map((cfg) => new FR.GlassAnodeHazard(cfg));
      this.checkpoints = (design.checkpoints || []).map((cfg) => new FR.Checkpoint(cfg));
      this.exitGate = new FR.ExitGate(design.exitGate);
      this.player = new FR.Player({ ...design.spawn, skin });

      this.completed = false;
      this.elapsedTime = 0;
      this.faultCount = 0;
      this._failureTimer = 0;
      this._failureDuration = 0.58;
      this._failureReason = '';

      if (savedCheckpointIndex >= 0 && this.checkpoints[savedCheckpointIndex]) {
        this.checkpoints[savedCheckpointIndex].activate(this.player, null, true);
        this.player.reset();
      }

      this._snapCamera();
    }

    destroy() {
      this._onCheckpointSave = null;
      this.platforms = [];
      this.conveyors = [];
      this.barriers = [];
      this.hazards = [];
      this.checkpoints = [];
      this.rheostats = [];
      this.player = null;
      this.exitGate = null;
    }

    _snapCamera() {
      const target = this.player.x + this.player.width * 0.5 - VIEWPORT_WIDTH * 0.42;
      this.cameraX = Math.max(0, Math.min(this.worldWidth - VIEWPORT_WIDTH, target));
    }

    _respawnAtCheckpoint() {
      this._failureTimer = 0;
      this._failureReason = '';
      this.player.reset();
      this._snapCamera();
    }

    reset() {
      this.completed = false;
      this._failureTimer = 0;
      this._failureReason = '';
      this.tutorial.reset();
      this.rheostatA.reset();
      this.rheostatB.reset();
      for (const c of this.conveyors) {
        c.reset();
      }
      this.exitGate.reset();
      for (const barrier of this.barriers) {
        barrier.reset();
      }
      for (const hazard of this.hazards) {
        hazard.reset();
      }
      for (const cp of this.checkpoints) {
        cp.reset();
      }
      if (this._onCheckpointSave) {
        this._onCheckpointSave(-1);
      }
      this.player.resetToInitialSpawn();
      this._snapCamera();
    }

    update(dt, input, audio, renderer, onChamberComplete) {
      if (this.completed) return;

      if (this._failureTimer > 0) {
        this._failureTimer -= dt;
        if (this._failureTimer <= 0) {
          this._respawnAtCheckpoint();
        }
        return;
      }

      if (input.wasPressed('KeyR')) {
        this.elapsedTime = 0;
        this.faultCount = 0;
        this.reset();
        if (audio) audio.playRelayClick(520);
      }

      if (!this.exitGate.activated) {
        this.elapsedTime += dt;
      }

      this._handleRheostatPointer(input, audio, renderer);

      for (const r of this.rheostats) {
        r.update(dt);
      }
      for (const c of this.conveyors) {
        c.update(dt);
      }
      for (const barrier of this.barriers) {
        barrier.update(dt);
        if (
          audio &&
          barrier.phase === 'AMBER' &&
          Math.abs(barrier.x - this.player.x) < 340
        ) {
          audio.playLaserWarning();
        }
      }
      for (const hazard of this.hazards) {
        hazard.update(dt);
        if (
          audio &&
          hazard.state === 'WARNING' &&
          Math.abs(hazard.centerX - this.player.x) < 300
        ) {
          audio.playOverheatWarning();
        }
      }

      if (!this.exitGate.activated) {
        this.player.update(dt, input, this.platforms, audio, this.barriers, this.worldWidth);

        for (let i = 0; i < this.checkpoints.length; i++) {
          if (this.checkpoints[i].update(dt, this.player, audio)) {
            if (this._onCheckpointSave) {
              this._onCheckpointSave(i);
            }
          }
        }

        for (const barrier of this.barriers) {
          if (barrier.intersectsPlayer(this.player)) {
            this._triggerFailure('LASER BREACH', audio);
            return;
          }
        }

        for (const hazard of this.hazards) {
          if (hazard.intersectsPlayer(this.player)) {
            this._triggerFailure('THERMAL OVERLOAD', audio);
            return;
          }
        }

        if (this.player.y > 760) {
          this._triggerFailure('CHAMBER FALL', audio);
          return;
        }
      }

      // Smoothly track player horizontally across longer levels
      const targetCam = this.player.x + this.player.width * 0.5 - VIEWPORT_WIDTH * 0.42;
      const clampedCam = Math.max(0, Math.min(this.worldWidth - VIEWPORT_WIDTH, targetCam));
      this.cameraX += (clampedCam - this.cameraX) * Math.min(1, 7.5 * dt);

      this.tutorial.update(this.player, input, this.completed);

      const justCompleted = this.exitGate.update(dt, this.player, audio);
      if (justCompleted) {
        this.completed = true;
        this.tutorial.update(this.player, input, true);
        if (onChamberComplete) {
          onChamberComplete({
            clearTime: this.elapsedTime,
            faults: this.faultCount,
          });
        }
      }
    }

    _handleRheostatPointer(input, audio, renderer) {
      if (!renderer) return;
      const { x: viewX, y: viewY } = renderer.screenToLogical(input.pointerClientX, input.pointerClientY);
      const lx = viewX + this.cameraX;
      const ly = viewY;

      let anyInteractiveHover = false;
      for (const r of this.rheostats) {
        r.hoveredButton = r.hitTestButton(lx, ly);
        r.hovered = !r.hoveredButton && r.hitTestBody(lx, ly);
        if (r.hoveredButton || r.hovered) {
          anyInteractiveHover = true;
        }
      }

      renderer.setCursor(anyInteractiveHover ? 'pointer' : 'default');

      if (!input.isPointerDown) {
        for (const r of this.rheostats) {
          r.activeButton = null;
        }
      }

      if (input.wasPointerPressed()) {
        if (audio) audio.unlock();

        for (const r of this.rheostats) {
          const btn = r.hitTestButton(lx, ly);
          if (btn) {
            r.activeButton = btn;
            const step = btn === 'plus' ? r.clickStep : -r.clickStep;
            r.stepResistance(step);
            this.tutorial.markRheostatAdjusted();
            if (audio) audio.playRheostatAdjust(btn === 'plus');
            return;
          }
        }

        for (const r of this.rheostats) {
          if (r.hitTestBody(lx, ly)) {
            for (const other of this.rheostats) {
              other.selected = other === r;
              other.activeButton = null;
            }
            if (audio) audio.playRelayClick(680);
            return;
          }
        }
      }
    }

    getTelemetry() {
      let nearestBarrier = this.barriers[0] || null;
      if (this.player && this.barriers.length > 1) {
        let bestDist = Infinity;
        const px = this.player.x + this.player.width * 0.5;
        for (const b of this.barriers) {
          const dist = Math.abs(b.x + b.width * 0.5 - px);
          if (dist < bestDist) {
            bestDist = dist;
            nearestBarrier = b;
          }
        }
      }

      let playerStatus = 'ACTIVE';
      if (this._failureTimer > 0) {
        playerStatus = 'FAULT';
      } else if (this.exitGate && this.exitGate.activated) {
        playerStatus = 'CLEAR';
      } else if (
        this.player &&
        this.player.grounded &&
        this.player.standingPlatform &&
        Math.abs(this.player.standingPlatform.surfaceVx || 0) > 10
      ) {
        playerStatus = 'CONVEYOR';
      }

      return {
        nodeA: {
          resistance: Math.round(this.rheostatA.resistance),
          maxResistance: this.rheostatA.maxResistance,
          conveyorSpeed: Math.round(Math.abs(this.conveyorA.surfaceVx)),
          maxSpeed: this.rheostatA.maxSpeed,
        },
        nodeB: {
          resistance: Math.round(this.rheostatB.resistance),
          maxResistance: this.rheostatB.maxResistance,
          conveyorSpeed: Math.round(Math.abs(this.conveyorB.surfaceVx)),
          maxSpeed: this.rheostatB.maxSpeed,
        },
        laserPhase: nearestBarrier
          ? {
              label: nearestBarrier.label || 'GATE',
              phase: nearestBarrier.phase,
              remaining: nearestBarrier.phaseRemaining,
            }
          : null,
        playerStatus,
        tutorialTip: this.tutorial.getCurrentTip(),
        elapsedTime: this.elapsedTime,
        faultCount: this.faultCount,
      };
    }

    render(ctx, glowQuality = 'high') {
      const camX = Math.round(this.cameraX);
      const viewLeft = camX - 180;
      const viewRight = camX + VIEWPORT_WIDTH + 180;

      ctx.save();
      ctx.translate(-camX, 0);

      for (const c of this.conveyors) {
        const r = c.rheostat;
        const cableLeft = Math.min(c.x, r.x - 60);
        const cableRight = Math.max(c.right, r.x + 60);
        if (cableRight < viewLeft || cableLeft > viewRight) continue;

        const startX = c.x >= r.x ? r.x + 42 : r.x - 42;
        const endX = c.x >= r.x ? c.x + 12 : c.right - 12;
        const midX = (startX + endX) * 0.5;
        this._drawConduitCable(
          ctx,
          r,
          { x: startX, y: r.y - 20 },
          { x: midX, y: r.y - 20 },
          { x: midX, y: c.y + 14 },
          { x: endX, y: c.y + 14 },
          glowQuality
        );
      }

      for (const platform of this.platforms) {
        if (platform.right >= viewLeft && platform.left <= viewRight) {
          platform.render(ctx, glowQuality);
        }
      }

      for (const barrier of this.barriers) {
        if (barrier.right >= viewLeft && barrier.left <= viewRight) {
          barrier.render(ctx, glowQuality);
        }
      }

      for (const hazard of this.hazards) {
        if (hazard.x + hazard.width >= viewLeft && hazard.x <= viewRight) {
          hazard.render(ctx, glowQuality);
        }
      }

      for (const cp of this.checkpoints) {
        if (cp.x + cp.width >= viewLeft && cp.x <= viewRight) {
          cp.render(ctx, glowQuality);
        }
      }

      for (const r of this.rheostats) {
        if (r.x + 90 >= viewLeft && r.x - 90 <= viewRight) {
          r.render(ctx, glowQuality);
        }
      }

      if (this.exitGate.x + this.exitGate.width >= viewLeft && this.exitGate.x <= viewRight) {
        this.exitGate.render(ctx, glowQuality);
      }

      this.player.render(ctx, glowQuality);

      if (this._failureTimer > 0) {
        this._drawFailureEffect(ctx);
      }

      ctx.restore();
    }

    _triggerFailure(reason, audio) {
      this.faultCount += 1;
      this._failureTimer = this._failureDuration;
      this._failureReason = reason;
      if (audio) audio.playFailure();
    }

    _drawFailureEffect(ctx) {
      const progress = 1 - Math.max(0, this._failureTimer) / this._failureDuration;
      const px = this.player.x + this.player.width * 0.5;
      const py = this.player.y + this.player.height * 0.5;

      // Brief crimson flash wash across viewport
      const flashAlpha = Math.max(0, (1 - progress) * 0.28);
      ctx.fillStyle = `rgba(255, 65, 60, ${flashAlpha})`;
      ctx.fillRect(this.cameraX, 0, VIEWPORT_WIDTH, 720);

      // Expanding discharge ring around the scientist
      const ringRadius = 18 + progress * 72;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 110, 85, ${Math.max(0, 1 - progress)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Fault banner above player
      const hasCheckpoint = this.checkpoints.some((cp) => cp.active);
      const bannerText = hasCheckpoint
        ? `${this._failureReason} · RESPAWNING AT CHECKPOINT`
        : `${this._failureReason} · RESTARTING`;
      const bannerW = hasCheckpoint ? 270 : 210;
      const bannerY = Math.max(78, this.player.y - 24);
      ctx.fillStyle = 'rgba(18, 12, 14, 0.92)';
      ctx.strokeStyle = '#ff5a4f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(px - bannerW * 0.5, bannerY - 12, bannerW, 22, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd5d0';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bannerText, px, bannerY - 1);
      ctx.restore();
    }

    _drawConduitCable(ctx, rheostat, start, cp1, cp2, end, glowQuality) {
      const power = rheostat.powerNormalized;
      const [tr, tg, tb] = rheostat.theme.rgb;

      ctx.save();
      ctx.strokeStyle = '#232830';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, end.x, end.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${0.2 + power * 0.7})`;
      if (glowQuality !== 'low' && power > 0.1) {
        ctx.shadowColor = rheostat.theme.hex;
        ctx.shadowBlur = 4 + power * 8;
      }
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  FR.PrototypeScene = PrototypeScene;
})(window.FR = window.FR || {});
