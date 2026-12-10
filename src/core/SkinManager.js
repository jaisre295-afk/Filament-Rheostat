(function (FR) {
  const SKIN_STORAGE_KEY = 'filament_rheostat_skin_v1';

  const SCIENTIST_SKINS = Object.freeze([
    {
      id: 'classic',
      name: 'Series IV Lab Coat',
      subtitle: 'Standard Issue',
      requiredCompleted: 0,
      description: 'Classic ivory thermionic lab coat with cathode-cyan visor and tungsten cell.',
      palette: {
        torso: '#d6d2c9',
        torsoBorder: '#474f5c',
        strap: '#9c7a44',
        helmet: '#252b34',
        helmetTrim: '#8d6e3f',
        visor: '#5bc8f8',
        filament: '#ffbe55',
        filamentGlow: '#ff9d2e',
        legs: '#1b2028',
        accentStyle: 'standard',
      },
    },
    {
      id: 'cobalt',
      name: 'Arc-Shield Exosuit',
      subtitle: '1 Chamber Cleared',
      requiredCompleted: 1,
      description: 'Reinforced cobalt-slate frame with ionized cyan arc-cell and twin chest coils.',
      palette: {
        torso: '#2b4c7e',
        torsoBorder: '#8fb8de',
        strap: '#6ef3ff',
        helmet: '#1a2639',
        helmetTrim: '#8fb8de',
        visor: '#6ef3ff',
        filament: '#6ef3ff',
        filamentGlow: '#5bc8f8',
        legs: '#162030',
        accentStyle: 'twin_arc',
      },
    },
    {
      id: 'copper',
      name: 'Thermionic Hazmat',
      subtitle: '3 Chambers Cleared',
      requiredCompleted: 3,
      description: 'Heat-shielded oxidized copper plating with molten-gold visor and vent fins.',
      palette: {
        torso: '#b85d2e',
        torsoBorder: '#e69b5c',
        strap: '#ffd166',
        helmet: '#3d2216',
        helmetTrim: '#d69553',
        visor: '#ffd166',
        filament: '#fff0c2',
        filamentGlow: '#ff7b2e',
        legs: '#261813',
        accentStyle: 'hazmat',
      },
    },
    {
      id: 'emerald',
      name: 'Oscilloscope Rig',
      subtitle: '6 Chambers Cleared',
      requiredCompleted: 6,
      description: 'Stealth obsidian-emerald field suit tuned to phosphor resonance frequencies.',
      palette: {
        torso: '#1c4d3e',
        torsoBorder: '#5ccd94',
        strap: '#7ff7b8',
        helmet: '#112620',
        helmetTrim: '#5ccd94',
        visor: '#7ff7b8',
        filament: '#7ff7b8',
        filamentGlow: '#39b87a',
        legs: '#101d19',
        accentStyle: 'phosphor',
      },
    },
    {
      id: 'imperial',
      name: 'Master Rheostat Prime',
      subtitle: 'All 10 Chambers Cleared',
      requiredCompleted: 10,
      description: 'Ceremonial obsidian and imperial-gold prime suit with radiant crest and dual coils.',
      palette: {
        torso: '#1b1c24',
        torsoBorder: '#ffd266',
        strap: '#ffd266',
        helmet: '#14151c',
        helmetTrim: '#ffd266',
        visor: '#fff2b2',
        filament: '#fff3d1',
        filamentGlow: '#ffd266',
        legs: '#13141a',
        accentStyle: 'prime',
      },
    },
  ]);

  /**
   * Manages cosmetic scientist skins, milestone unlocks based on completed chambers,
   * and equipped skin persistence. Purely cosmetic — does not affect physics or gameplay.
   */
  class SkinManager {
    constructor(levelManager) {
      this._levels = levelManager;
      this._equippedId = this._loadEquippedId();
    }

    _loadEquippedId() {
      try {
        const saved = localStorage.getItem(SKIN_STORAGE_KEY);
        if (saved && SCIENTIST_SKINS.some((s) => s.id === saved)) {
          return saved;
        }
      } catch {
        // Ignore storage errors cleanly.
      }
      return 'classic';
    }

    _saveEquippedId() {
      try {
        localStorage.setItem(SKIN_STORAGE_KEY, this._equippedId);
      } catch {
        // Ignore storage errors cleanly.
      }
    }

    getSkins() {
      const completedCount = this._levels ? this._levels.getCompletedCount() : 0;
      return SCIENTIST_SKINS.map((skin) => ({
        ...skin,
        unlocked: completedCount >= skin.requiredCompleted,
        equipped: skin.id === this._equippedId,
        progressCount: Math.min(completedCount, skin.requiredCompleted),
      }));
    }

    getEquippedSkin() {
      const skins = this.getSkins();
      const found = skins.find((s) => s.id === this._equippedId && s.unlocked);
      return found || skins[0];
    }

    getNextLockedSkin() {
      return this.getSkins().find((s) => !s.unlocked) || null;
    }

    equip(skinId) {
      const target = this.getSkins().find((s) => s.id === skinId);
      if (!target || !target.unlocked) return false;
      this._equippedId = target.id;
      this._saveEquippedId();
      return true;
    }
  }

  FR.SCIENTIST_SKINS = SCIENTIST_SKINS;
  FR.SkinManager = SkinManager;
})(window.FR = window.FR || {});
