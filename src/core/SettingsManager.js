(function (FR) {
  const STORAGE_KEY = 'filament_rheostat_settings_v1';

  const DEFAULT_SETTINGS = Object.freeze({
    masterVolume: 80,
    ambienceVolume: 65,
    sfxVolume: 85,
    muted: false,
    glowQuality: 'high', // 'high' | 'medium' | 'low'
    screenShake: true,
    showFps: false,
    scanlines: true,
  });

  /**
   * Manages persistent laboratory calibration and user preferences.
   */
  class SettingsManager {
  constructor() {
    this._settings = this._load();
    this._listeners = new Set();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._settings));
    } catch {
      // Ignore storage quota or private mode errors cleanly.
    }
  }

  getAll() {
    return { ...this._settings };
  }

  get(key) {
    return this._settings[key];
  }

  update(partial) {
    this._settings = { ...this._settings, ...partial };
    this._save();
    this._notify();
  }

  reset() {
    this._settings = { ...DEFAULT_SETTINGS };
    this._save();
    this._notify();
    return this.getAll();
  }

  subscribe(listener) {
    this._listeners.add(listener);
    listener(this.getAll());
    return () => this._listeners.delete(listener);
  }

  _notify() {
    const snapshot = this.getAll();
    for (const listener of this._listeners) {
      listener(snapshot);
    }
  }
}

  FR.DEFAULT_SETTINGS = DEFAULT_SETTINGS;
  FR.SettingsManager = SettingsManager;
})(window.FR = window.FR || {});
