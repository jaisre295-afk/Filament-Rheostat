(function (FR) {
  const GAME_STATE = Object.freeze({
    LOADING: 'LOADING',
    MENU: 'MENU',
    PLAYING: 'PLAYING',
  });

  const FIXED_DT = 1 / 60;

  /**
   * Core game coordinator: manages the fixed-timestep loop, state transitions,
   * audio, input, settings, and 10-chamber architecture.
   */
  class Game {
    constructor(canvas) {
      this.settings = new FR.SettingsManager();
      this.input = new FR.InputManager();
      this.audio = new FR.AudioManager(this.settings);
      this.loader = new FR.AssetLoader();
      this.levels = new FR.LevelManager();
      this.skins = new FR.SkinManager(this.levels);
      this.renderer = new FR.CanvasRenderer(canvas, this.settings);

      this.state = GAME_STATE.LOADING;
      this.scene = null;
      this._paused = false;
      this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;
    this._elapsed = 0;

    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this._telemetryTimer = 0;
    this.currentFps = 60;
      this._onFpsUpdate = null;
      this._onTelemetryUpdate = null;
      this._onChamberComplete = null;
    }

    setFpsListener(callback) {
      this._onFpsUpdate = callback;
    }

    setTelemetryListener(callback) {
      this._onTelemetryUpdate = callback;
    }

    setChamberCompleteListener(callback) {
      this._onChamberComplete = callback;
    }

  async boot(onLoadProgress) {
    this.input.attach();
    this._startLoop();
    await this.loader.loadAll(onLoadProgress);
    this.state = GAME_STATE.MENU;
  }

    setPaused(paused) {
      this._paused = !!paused;
    }

    startChamber(chamberId = 1) {
      this.audio.unlock();
      this.audio.setMusicTierForChamber(chamberId);
      const chamber = this.levels.loadChamber(chamberId);
      if (!chamber) return null;

      if (this.scene && typeof this.scene.destroy === 'function') {
        this.scene.destroy();
      }
      this.scene = null;
      this._accumulator = 0;
      this.input.resetState();
      this.renderer.setCursor('default');

      const savedCp = this.levels.getSavedCheckpoint(chamberId);
      this.scene = new FR.PrototypeScene(
        chamberId,
        this.skins.getEquippedSkin(),
        savedCp,
        (cpIndex) => this.levels.setSavedCheckpoint(chamberId, cpIndex)
      );
      this.state = GAME_STATE.PLAYING;
      return chamber;
    }

    returnToMenu() {
      if (this.scene && typeof this.scene.destroy === 'function') {
        this.scene.destroy();
      }
      this.levels.unloadChamber();
      this.scene = null;
      this._paused = false;
      this.input.resetState();
      this.audio.setMusicTierForChamber(1);
      this.renderer.setCursor('default');
      this.state = GAME_STATE.MENU;
    }

  _startLoop() {
    this._lastTime = performance.now();
    const tick = (now) => {
      const frameDelta = Math.min((now - this._lastTime) / 1000, 0.1);
      this._lastTime = now;
      this._accumulator += frameDelta;

      while (this._accumulator >= FIXED_DT) {
        this._fixedUpdate(FIXED_DT);
        this._accumulator -= FIXED_DT;
      }

      this._elapsed += frameDelta;
      this.renderer.render(
        this._elapsed,
        this.state,
        this.levels.getActiveChamber(),
        this.scene
      );
      if (this.state === GAME_STATE.PLAYING && this.scene && this._onTelemetryUpdate) {
        this._telemetryTimer += frameDelta;
        if (this._telemetryTimer >= 0.066) {
          this._telemetryTimer = 0;
          this._onTelemetryUpdate(this.scene.getTelemetry());
        }
      }
      this._trackFps(frameDelta);
      this.input.endFrame();

      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }

    _fixedUpdate(dt) {
      this.renderer.update(dt);
      if (this.state === GAME_STATE.PLAYING && this.scene && !this._paused) {
        this.scene.update(dt, this.input, this.audio, this.renderer, (performance) => {
          const active = this.levels.getActiveChamber();
          if (active) {
            if (active.id === 10 && typeof this.audio.playVictoryFanfare === 'function') {
              this.audio.playVictoryFanfare();
            } else {
              this.audio.playLevelComplete();
            }
            const beforeSkins = this.skins.getSkins().filter((s) => s.unlocked).map((s) => s.id);
            const rewardSummary = this.levels.markCompleted(active.id, performance);
            const newlyUnlockedSkin =
              this.skins.getSkins().find((s) => s.unlocked && !beforeSkins.includes(s.id)) || null;

            if (this._onChamberComplete) {
              this._onChamberComplete(active, {
                ...rewardSummary,
                unlockedSkin: newlyUnlockedSkin,
                nextLockedSkin: this.skins.getNextLockedSkin(),
              });
            }
          }
        });
      }
    }

  _trackFps(frameDelta) {
    this._fpsFrames += 1;
    this._fpsTimer += frameDelta;
    if (this._fpsTimer >= 0.5) {
      this.currentFps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
      if (this._onFpsUpdate) {
        this._onFpsUpdate(this.currentFps);
      }
    }
  }

    destroy() {
      if (this._rafId) cancelAnimationFrame(this._rafId);
      if (this.scene && typeof this.scene.destroy === 'function') {
        this.scene.destroy();
      }
      this.input.detach();
      this.renderer.destroy();
      this.audio.destroy();
    }
}

  FR.GAME_STATE = GAME_STATE;
  FR.Game = Game;
})(window.FR = window.FR || {});
