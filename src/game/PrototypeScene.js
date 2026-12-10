(function (FR) {
  /**
   * Playable prototype test bench combining a futuristic scientist,
   * industrial platforms, two independent rheostat-conveyor nodes (Amber A & Cyan B),
   * phase barriers, and overheating glass anode hazards.
   */
  class PrototypeScene {
    constructor(chamberId = 1) {
      this.chamberId = chamberId;
      this.tutorial = new FR.TutorialSystem(chamberId);
      // Node A: Tungsten Amber -> drives lower-mid Conveyor A (Right)
      this.rheostatA = new FR.Rheostat({
        x: 215,
        y: 580,
        nodeId: 'A',
        theme: 'amber',
        initialResistance: 50,
        minResistance: 0,
        maxResistance: 100,
        maxSpeed: 260,
        adjustRate: 55,
      });
      this.rheostatA.selected = true;

      this.conveyorA_Lift = new FR.ConveyorBelt({
        x: 345,
        y: 530,
        width: 120,
        height: 26,
        rheostat: this.rheostatA,
        direction: 1,
        motion: {
          endX: 345,
          endY: 468,
          period: 4.6,
          phase: 0,
        },
      });

      this.conveyorA = new FR.ConveyorBelt({
        x: 490,
        y: 460,
        width: 340,
        height: 30,
        rheostat: this.rheostatA,
        direction: 1,
        zones: [
          { start: 0, end: 0.35, multiplier: 0.7, label: '0.7×' },
          { start: 0.35, end: 0.68, multiplier: 1.0, label: '1.0×' },
          { start: 0.68, end: 1.0, multiplier: 1.45, label: '1.45×' },
        ],
      });

      // Node B: Cathode Cyan -> drives upper Conveyor B (Left)
      this.rheostatB = new FR.Rheostat({
        x: 1125,
        y: 460,
        nodeId: 'B',
        theme: 'cyan',
        initialResistance: 40,
        minResistance: 0,
        maxResistance: 100,
        maxSpeed: 260,
        adjustRate: 55,
      });

      this.rheostats = [this.rheostatA, this.rheostatB];

      this.conveyorB = new FR.ConveyorBelt({
        x: 505,
        y: 295,
        width: 260,
        height: 28,
        rheostat: this.rheostatB,
        direction: -1,
        zones: [
          { start: 0, end: 0.52, multiplier: 1.35, label: '1.35×' },
          { start: 0.52, end: 1.0, multiplier: 0.75, label: '0.75×' },
        ],
        motion: {
          endX: 615,
          endY: 295,
          period: 5.4,
          phase: 0,
        },
      });

      this.platforms = [
        new FR.Platform({ x: 60, y: 580, width: 320, height: 40, label: 'INTAKE BENCH' }),
        this.conveyorA_Lift,
        this.conveyorA,
        new FR.Platform({ x: 865, y: 460, width: 340, height: 34, label: 'CATHODE DECK' }),
        new FR.Platform({ x: 915, y: 368, width: 110, height: 22, label: 'RELAY STEP' }),
        this.conveyorB,
        new FR.Platform({ x: 240, y: 295, width: 240, height: 30, label: 'UPPER OBSERVATORY' }),
        new FR.Platform({ x: 430, y: 596, width: 790, height: 36, label: 'LOWER CATWALK' }),
      ];

      this.barriers = [
        new FR.PhaseBarrier({
          x: 600,
          y: 58,
          width: 22,
          height: 538,
          indicatorY: 392,
          cyanDuration: 2.6,
          amberDuration: 1.3,
          redDuration: 2.2,
          phaseOffset: 0,
          label: 'GATE-A',
        }),
        new FR.PhaseBarrier({
          x: 880,
          y: 58,
          width: 22,
          height: 538,
          indicatorY: 392,
          cyanDuration: 2.6,
          amberDuration: 1.3,
          redDuration: 2.2,
          phaseOffset: 3.0,
          label: 'GATE-B',
        }),
      ];

      this.player = new FR.Player({ x: 95, y: 520 });

      this.hazards = [
        new FR.GlassAnodeHazard({
          x: 690,
          y: 596,
          phaseOffset: 0.4,
        }),
        new FR.GlassAnodeHazard({
          x: 970,
          y: 460,
          phaseOffset: 2.8,
        }),
      ];

      this.exitGate = new FR.ExitGate({
        x: 300,
        y: 295,
      });

      this.completed = false;
    }

    reset() {
      this.completed = false;
      this.tutorial.reset();
      this.rheostatA.reset();
      this.rheostatB.reset();
      this.conveyorA_Lift.reset();
      this.conveyorA.reset();
      this.conveyorB.reset();
      this.exitGate.reset();
      for (const barrier of this.barriers) {
        barrier.reset();
      }
      for (const hazard of this.hazards) {
        hazard.reset();
      }
      this.player.reset();
    }

    update(dt, input, audio, renderer, onChamberComplete) {
      if (this.completed) return;

      if (input.wasPressed('KeyR')) {
        this.reset();
        if (audio) audio.playRelayClick(520);
      }

      this._handleRheostatPointer(input, audio, renderer);

      for (const r of this.rheostats) {
        r.update(dt);
      }
      this.conveyorA_Lift.update(dt);
      this.conveyorA.update(dt);
      this.conveyorB.update(dt);

      for (const barrier of this.barriers) {
        barrier.update(dt);
      }
      for (const hazard of this.hazards) {
        hazard.update(dt);
      }

      if (!this.exitGate.activated) {
        this.player.update(dt, input, this.platforms, audio, this.barriers);

        for (const hazard of this.hazards) {
          if (hazard.intersectsPlayer(this.player)) {
            this.player.reset();
            if (audio) audio.playRelayClick(220);
            break;
          }
        }
      }

      this.tutorial.update(this.player, input, this.completed);

      const justCompleted = this.exitGate.update(dt, this.player, audio);
      if (justCompleted) {
        this.completed = true;
        this.tutorial.update(this.player, input, true);
        if (onChamberComplete) {
          onChamberComplete();
        }
      }
    }

    _handleRheostatPointer(input, audio, renderer) {
      if (!renderer) return;
      const { x: lx, y: ly } = renderer.screenToLogical(input.pointerClientX, input.pointerClientY);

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

        // 1. Check + / - buttons on the currently selected rheostat
        for (const r of this.rheostats) {
          const btn = r.hitTestButton(lx, ly);
          if (btn) {
            r.activeButton = btn;
            const step = btn === 'plus' ? r.clickStep : -r.clickStep;
            r.stepResistance(step);
            this.tutorial.markRheostatAdjusted();
            if (audio) audio.playRelayClick(btn === 'plus' ? 580 : 740);
            return;
          }
        }

        // 2. Check direct click on a rheostat body to select it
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
        tutorialTip: this.tutorial.getCurrentTip(),
      };
    }

    render(ctx, glowQuality = 'high') {
      this._drawConduitCable(
        ctx,
        this.rheostatA,
        { x: this.rheostatA.x + 42, y: this.rheostatA.y - 20 },
        { x: 360, y: 560 },
        { x: 420, y: 475 },
        { x: this.conveyorA.x + 12, y: this.conveyorA.y + 15 },
        glowQuality
      );

      this._drawConduitCable(
        ctx,
        this.rheostatB,
        { x: this.rheostatB.x - 42, y: this.rheostatB.y - 22 },
        { x: 1055, y: 340 },
        { x: 940, y: 310 },
        { x: this.conveyorB.right - 12, y: this.conveyorB.y + 14 },
        glowQuality
      );

      for (const platform of this.platforms) {
        platform.render(ctx, glowQuality);
      }

      for (const barrier of this.barriers) {
        barrier.render(ctx, glowQuality);
      }

      for (const hazard of this.hazards) {
        hazard.render(ctx, glowQuality);
      }

      this.rheostatA.render(ctx, glowQuality);
      this.rheostatB.render(ctx, glowQuality);
      this.exitGate.render(ctx, glowQuality);
      this.player.render(ctx, glowQuality);
    }

    _drawConduitCable(ctx, rheostat, start, cp1, cp2, end, glowQuality) {
      const power = rheostat.powerNormalized;
      const [tr, tg, tb] = rheostat.theme.rgb;

      ctx.save();
      ctx.strokeStyle = '#232830';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, end.x, end.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${0.22 + power * 0.75})`;
      if (glowQuality !== 'low' && power > 0.1) {
        ctx.shadowColor = rheostat.theme.hex;
        ctx.shadowBlur = 4 + power * 10;
      }
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  FR.PrototypeScene = PrototypeScene;
})(window.FR = window.FR || {});
