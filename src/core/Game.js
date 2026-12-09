import { SettingsManager } from './SettingsManager.js';
import { InputManager } from './InputManager.js';
import { AudioManager } from './AudioManager.js';
import { AssetLoader } from './AssetLoader.js';
import { CanvasRenderer } from '../render/CanvasRenderer.js';
import { LevelManager } from '../levels/LevelManager.js';

export const GAME_STATE = Object.freeze({
  LOADING: 'LOADING',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
});

const FIXED_DT = 1 / 60;

/**
 * Core game coordinator: manages the fixed-timestep loop, state transitions,
 * audio, input, settings, and 10-chamber architecture.
 */
export class Game {
  constructor(canvas) {
    this.settings = new SettingsManager();
    this.input = new InputManager();
    this.audio = new AudioManager(this.settings);
    this.loader = new AssetLoader();
    this.levels = new LevelManager();
    this.renderer = new CanvasRenderer(canvas, this.settings);

    this.state = GAME_STATE.LOADING;
    this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;
    this._elapsed = 0;

    this._fpsFrames = 0;
    this._fpsTimer = 0;
    this.currentFps = 60;
    this._onFpsUpdate = null;
  }

  setFpsListener(callback) {
    this._onFpsUpdate = callback;
  }

  async boot(onLoadProgress) {
    this.input.attach();
    this._startLoop();
    await this.loader.loadAll(onLoadProgress);
    this.state = GAME_STATE.MENU;
  }

  startChamber(chamberId = 1) {
    this.audio.unlock();
    const chamber = this.levels.loadChamber(chamberId);
    if (!chamber) return null;

    this.state = GAME_STATE.PLAYING;
    return chamber;
  }

  returnToMenu() {
    this.levels.unloadChamber();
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
      this.renderer.render(this._elapsed, this.state, this.levels.getActiveChamber());
      this._trackFps(frameDelta);
      this.input.endFrame();

      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }

  _fixedUpdate(dt) {
    this.renderer.update(dt);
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
    this.input.detach();
    this.renderer.destroy();
  }
}
