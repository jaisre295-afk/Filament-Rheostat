(function (FR) {
  const PROGRESS_KEY = 'filament_rheostat_progress_v1';

  /**
   * Manages the 10-chamber roster, unlock/completion persistence, star ratings,
   * best clear times, and active chamber loading.
   */
  class LevelManager {
    constructor() {
      this._progress = this._loadProgress();
      this._activeChamber = null;
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem(PROGRESS_KEY);
        if (!raw) {
          return {
            unlockedIds: [1, 2],
            completedIds: [],
            bestStars: {},
            bestTimes: {},
            earnedRewards: [],
            savedCheckpoints: {},
          };
        }
        const parsed = JSON.parse(raw);
        return {
          unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [1, 2],
          completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
          bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
          bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
          earnedRewards: Array.isArray(parsed.earnedRewards) ? parsed.earnedRewards : [],
          savedCheckpoints:
            parsed.savedCheckpoints && typeof parsed.savedCheckpoints === 'object'
              ? parsed.savedCheckpoints
              : {},
        };
      } catch {
        return {
          unlockedIds: [1, 2],
          completedIds: [],
          bestStars: {},
          bestTimes: {},
          earnedRewards: [],
          savedCheckpoints: {},
        };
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
        stars: this._progress.bestStars[entry.id] || 0,
        bestTime: this._progress.bestTimes[entry.id] ?? null,
      }));
    }

    getChamberById(id) {
      return this.getChambers().find((c) => c.id === id) || null;
    }

    getCompletedCount() {
      return this._progress.completedIds.length;
    }

    getTotalStars() {
      return Object.values(this._progress.bestStars).reduce((sum, s) => sum + (Number(s) || 0), 0);
    }

    getEarnedRewards() {
      return [...this._progress.earnedRewards];
    }

    getSavedCheckpoint(chamberId) {
      const idx = this._progress.savedCheckpoints[chamberId];
      return typeof idx === 'number' ? idx : -1;
    }

    setSavedCheckpoint(chamberId, cpIndex) {
      if (cpIndex < 0) {
        delete this._progress.savedCheckpoints[chamberId];
      } else {
        this._progress.savedCheckpoints[chamberId] = cpIndex;
      }
      this._saveProgress();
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

    /**
     * Marks a chamber complete, evaluates 1-3 star performance, and persists
     * unlocked chambers, best stars, and best clear times.
     */
    markCompleted(id, performance = { clearTime: 0, faults: 0 }) {
      const chamber = this.getChamberById(id);
      const parTime = chamber && chamber.parTime ? chamber.parTime : 40;
      const clearTime = Math.max(0, performance.clearTime || 0);
      const faults = Math.max(0, performance.faults || 0);

      const underPar = clearTime <= parTime;
      const zeroFaults = faults === 0;

      let stars = 1;
      if (underPar && zeroFaults) {
        stars = 3;
      } else if (underPar || zeroFaults) {
        stars = 2;
      }

      if (!this._progress.completedIds.includes(id)) {
        this._progress.completedIds.push(id);
      }

      const prevStars = this._progress.bestStars[id] || 0;
      const isNewBest = stars > prevStars;
      if (isNewBest) {
        this._progress.bestStars[id] = stars;
      }

      const prevTime = this._progress.bestTimes[id];
      if (prevTime === undefined || prevTime === null || clearTime < prevTime) {
        this._progress.bestTimes[id] = Number(clearTime.toFixed(1));
      }

      const rewardTitle = chamber ? chamber.rewardTitle : '';
      if (rewardTitle && !this._progress.earnedRewards.includes(rewardTitle)) {
        this._progress.earnedRewards.push(rewardTitle);
      }

      const nextId = id + 1;
      let nextChamberUnlocked = false;
      if (nextId <= FR.LEVEL_MANIFEST.length && !this._progress.unlockedIds.includes(nextId)) {
        this._progress.unlockedIds.push(nextId);
        nextChamberUnlocked = true;
      }

      delete this._progress.savedCheckpoints[id];
      this._saveProgress();

      return {
        stars,
        bestStars: this._progress.bestStars[id],
        isNewBest,
        clearTime: Number(clearTime.toFixed(1)),
        faults,
        parTime,
        rewardTitle,
        nextChamberUnlocked,
      };
    }
  }

  FR.LevelManager = LevelManager;
})(window.FR = window.FR || {});
