(function (FR) {
  /**
   * Playable prototype test bench combining a futuristic scientist,
   * industrial platforms, a tungsten-glow rheostat, and a linked conveyor belt.
   */
  class PrototypeScene {
    constructor() {
      this.rheostat = new FR.Rheostat({
      x: 245,
      y: 580,
      initialResistance: 50,
      minResistance: 0,
      maxResistance: 100,
      maxSpeed: 260,
      adjustRate: 55,
    });

    this.conveyor = new FR.ConveyorBelt({
      x: 490,
      y: 460,
      width: 340,
      height: 30,
      rheostat: this.rheostat,
      direction: 1,
    });

      this.platforms = [
        new FR.Platform({ x: 60, y: 580, width: 320, height: 40, label: 'INTAKE BENCH' }),
        new FR.Platform({ x: 340, y: 505, width: 120, height: 24, label: 'STEP' }),
        this.conveyor,
        new FR.Platform({ x: 865, y: 460, width: 260, height: 34, label: 'CATHODE DECK' }),
        new FR.Platform({ x: 430, y: 604, width: 790, height: 36, label: 'LOWER CATWALK' }),
      ];

      this.barriers = [
        new FR.PhaseBarrier({
          x: 650,
          y: 368,
          width: 22,
          height: 92,
          cyanDuration: 2.6,
          amberDuration: 1.2,
          redDuration: 2.2,
          phaseOffset: 0,
          label: 'GATE-A',
        }),
        new FR.PhaseBarrier({
          x: 885,
          y: 368,
          width: 22,
          height: 92,
          cyanDuration: 2.6,
          amberDuration: 1.2,
          redDuration: 2.2,
          phaseOffset: 3.0,
          label: 'GATE-B',
        }),
      ];

      this.player = new FR.Player({ x: 130, y: 520 });

      this.hazards = [
        new FR.GlassAnodeHazard({
          x: 640,
          y: 604,
          phaseOffset: 0.4,
        }),
        new FR.GlassAnodeHazard({
          x: 1005,
          y: 460,
          phaseOffset: 2.8,
        }),
      ];
    }

    reset() {
      this.rheostat.reset();
      for (const barrier of this.barriers) {
        barrier.reset();
      }
      for (const hazard of this.hazards) {
        hazard.reset();
      }
      this.player.reset();
    }

    update(dt, input, audio) {
      if (input.wasPressed('KeyR')) {
        this.reset();
        if (audio) audio.playRelayClick(520);
      }

      this.rheostat.update(dt, input);
      this.conveyor.update(dt);
      for (const barrier of this.barriers) {
        barrier.update(dt);
      }
      for (const hazard of this.hazards) {
        hazard.update(dt);
      }
      this.player.update(dt, input, this.platforms, audio, this.barriers);

      for (const hazard of this.hazards) {
        if (hazard.intersectsPlayer(this.player)) {
          this.player.reset();
          if (audio) audio.playRelayClick(220);
          break;
        }
      }
    }

  getTelemetry() {
    return {
      resistance: Math.round(this.rheostat.resistance),
      maxResistance: this.rheostat.maxResistance,
      powerNormalized: this.rheostat.powerNormalized,
      conveyorSpeed: Math.round(Math.abs(this.conveyor.surfaceVx)),
      maxSpeed: this.rheostat.maxSpeed,
    };
  }

  render(ctx, glowQuality = 'high') {
    this._drawConduitCable(ctx, glowQuality);

    for (const platform of this.platforms) {
      platform.render(ctx, glowQuality);
    }

    for (const barrier of this.barriers) {
      barrier.render(ctx, glowQuality);
    }

    for (const hazard of this.hazards) {
      hazard.render(ctx, glowQuality);
    }

    this.rheostat.render(ctx, glowQuality);
    this.player.render(ctx, glowQuality);
  }

  _drawConduitCable(ctx, glowQuality) {
    const power = this.rheostat.powerNormalized;
    ctx.save();

    // Outer insulated conduit from rheostat pedestal to conveyor drive roller
    ctx.strokeStyle = '#232830';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.rheostat.x + 42, this.rheostat.y - 20);
    ctx.bezierCurveTo(360, 560, 420, 475, this.conveyor.x + 12, this.conveyor.y + 15);
    ctx.stroke();

    // Inner glowing copper/tungsten core proportional to current
    ctx.strokeStyle = `rgba(255, 165, 50, ${0.2 + power * 0.75})`;
    if (glowQuality !== 'low' && power > 0.1) {
      ctx.shadowColor = '#ff9d2e';
      ctx.shadowBlur = 4 + power * 10;
    }
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.restore();
  }
}

  FR.PrototypeScene = PrototypeScene;
})(window.FR = window.FR || {});
