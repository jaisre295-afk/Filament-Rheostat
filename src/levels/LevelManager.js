(function (FR) {
  const PROGRESS_KEY = 'filament_rheostat_progress_v1';

  /**
   * Manages the 10-chamber roster, unlock/completion persistence, and active chamber loading.
   */
  class LevelManager {
  constructor() {
    this._progress = this._loadProgress();
    this._activeChamber = null;
  }

  _loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return { unlockedIds: [1, 2], completedIds: [] };
      const parsed = JSON.parse(raw);
      return {
        unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [1, 2],
        completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      };
    } catch {
      return { unlockedIds: [1, 2], completedIds: [] };
    }
  }

  _saveProgress() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(this._progress));
    } catch {
      // Ignore storage errors cleanly.
    }
  }

  getChambers() {
    return FR.LEVEL_MANIFEST.map((entry) => ({
      ...entry,
      unlocked: entry.unlockedByDefault || this._progress.unlockedIds.includes(entry.id),
      completed: this._progress.completedIds.includes(entry.id),
    }));
  }

  getChamberById(id) {
    return this.getChambers().find((c) => c.id === id) || null;
  }

  getCompletedCount() {
    return this._progress.completedIds.length;
  }

  loadChamber(id) {
    const chamber = this.getChamberById(id);
    if (!chamber || !chamber.unlocked) {
      return null;
    }
    this._activeChamber = chamber;
    return chamber;
  }

  getActiveChamber() {
    return this._activeChamber;
  }

  unloadChamber() {
    this._activeChamber = null;
  }

  markCompleted(id) {
    if (!this._progress.completedIds.includes(id)) {
      this._progress.completedIds.push(id);
    }
    const nextId = id + 1;
    if (nextId <= FR.LEVEL_MANIFEST.length && !this._progress.unlockedIds.includes(nextId)) {
      this._progress.unlockedIds.push(nextId);
    }
    this._saveProgress();
  }
}

  FR.LevelManager = LevelManager;
})(window.FR = window.FR || {});
