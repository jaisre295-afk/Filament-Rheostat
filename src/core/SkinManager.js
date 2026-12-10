(function (FR) {
  const SKIN_STORAGE_KEY = 'filament_rheostat_skin_v1';

  const SCIENTIST_SKINS = Object.freeze([
    {
      id: 'classic',
      name: 'Classic Lab Scientist',
      rarity: 'STANDARD',
      subtitle: 'Standard Issue',
      requiredCompleted: 0,
      requiredStars: 0,
      description: 'Series IV ivory thermionic lab coat with cathode-cyan visor and tungsten cell.',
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
      name: 'Cyber Engineer',
      rarity: 'STANDARD',
      subtitle: '1 Chamber Cleared',
      requiredCompleted: 1,
      requiredStars: 0,
      description: 'Cobalt-slate exosuit with helmet comms antenna, twin chest arcs, and ionized cell.',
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
        accentStyle: 'cyber',
      },
    },
    {
      id: 'neon',
      name: 'Neon Tech Suit',
      rarity: 'UNCOMMON',
      subtitle: '2 Chambers Cleared',
      requiredCompleted: 2,
      requiredStars: 0,
      description: 'Matte obsidian lab rig with electric magenta piping and dual-slit neon visor.',
      palette: {
        torso: '#171524',
        torsoBorder: '#ff4fd8',
        strap: '#ff4fd8',
        helmet: '#12101c',
        helmetTrim: '#b366ff',
        visor: '#ff5ce1',
        filament: '#ff66e5',
        filamentGlow: '#d926c4',
        legs: '#100e18',
        accentStyle: 'neon',
      },
    },
    {
      id: 'copper',
      name: 'Thermionic Hazmat',
      rarity: 'UNCOMMON',
      subtitle: '3 Chambers Cleared',
      requiredCompleted: 3,
      requiredStars: 0,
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
      id: 'arctic',
      name: 'Arctic Research Suit',
      rarity: 'UNCOMMON',
      subtitle: '4 Chambers Cleared',
      requiredCompleted: 4,
      requiredStars: 0,
      description: 'Cryo-insulated glacier white suit with thermal collar and wide frost-blue goggles.',
      palette: {
        torso: '#dcecf7',
        torsoBorder: '#73b3de',
        strap: '#4a8ec2',
        helmet: '#c3d9ea',
        helmetTrim: '#5c9bc9',
        visor: '#8cf0ff',
        filament: '#b5f8ff',
        filamentGlow: '#5bc8f8',
        legs: '#2b3e50',
        accentStyle: 'arctic',
      },
    },
    {
      id: 'plasma',
      name: 'Plasma Energy Suit',
      rarity: 'RARE',
      subtitle: '5 Chambers Cleared',
      requiredCompleted: 5,
      requiredStars: 0,
      description: 'Containment violet armor housing a chest plasma core and twin stabilizer fins.',
      palette: {
        torso: '#331a47',
        torsoBorder: '#c77dff',
        strap: '#ff70a6',
        helmet: '#241233',
        helmetTrim: '#e0aaff',
        visor: '#ff70a6',
        filament: '#ff85b3',
        filamentGlow: '#c77dff',
        legs: '#1b0f26',
        accentStyle: 'plasma',
      },
    },
    {
      id: 'emerald',
      name: 'Oscilloscope Rig',
      rarity: 'RARE',
      subtitle: '6 Chambers Cleared',
      requiredCompleted: 6,
      requiredStars: 0,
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
      id: 'industrial',
      name: 'Heavy Industrial Suit',
      rarity: 'RARE',
      subtitle: '7 Chambers Cleared',
      requiredCompleted: 7,
      requiredStars: 0,
      description: 'Armored gunmetal and hazard-yellow exo-frame with shoulder pauldrons and floodlight visor.',
      palette: {
        torso: '#3b424d',
        torsoBorder: '#e6a82e',
        strap: '#f0b429',
        helmet: '#2a2f38',
        helmetTrim: '#e6a82e',
        visor: '#ffd166',
        filament: '#ff9d2e',
        filamentGlow: '#e67e22',
        legs: '#20242b',
        accentStyle: 'industrial',
      },
    },
    {
      id: 'shadow',
      name: 'Shadow Lab Suit',
      rarity: 'EPIC',
      subtitle: '8 Chambers Cleared',
      requiredCompleted: 8,
      requiredStars: 0,
      description: 'Matte carbon stealth chassis with angular cowl and narrow crimson tactical visor.',
      palette: {
        torso: '#16181f',
        torsoBorder: '#4a252a',
        strap: '#ff4b4b',
        helmet: '#101116',
        helmetTrim: '#8c2d34',
        visor: '#ff4b4b',
        filament: '#ff5e5e',
        filamentGlow: '#d92626',
        legs: '#0d0e12',
        accentStyle: 'shadow',
      },
    },
    {
      id: 'quantum',
      name: 'Quantum Research Suit',
      rarity: 'EPIC',
      subtitle: '9 Chambers Cleared',
      requiredCompleted: 9,
      requiredStars: 0,
      description: 'Indigo-pearl containment suit with orbiting quantum ring halo and prismatic visor.',
      palette: {
        torso: '#232854',
        torsoBorder: '#7c8cff',
        strap: '#5ce1e6',
        helmet: '#181c3d',
        helmetTrim: '#a6b1ff',
        visor: '#7ef9ff',
        filament: '#b8c1ff',
        filamentGlow: '#7c8cff',
        legs: '#141730',
        accentStyle: 'quantum',
      },
    },
    {
      id: 'space',
      name: 'Advanced Space Scientist',
      rarity: 'RARE',
      subtitle: '12 Total Stars',
      requiredCompleted: 0,
      requiredStars: 12,
      description: 'Aerospace pearl EVA suit with oversized bubble dome, gold-tinted visor, and twin tanks.',
      palette: {
        torso: '#e8eef5',
        torsoBorder: '#7b93ab',
        strap: '#2f6fed',
        helmet: '#dce6f2',
        helmetTrim: '#b89150',
        visor: '#ffd166',
        filament: '#6ef3ff',
        filamentGlow: '#2f6fed',
        legs: '#465466',
        accentStyle: 'space',
      },
    },
    {
      id: 'golden',
      name: 'Golden Reactor Suit',
      rarity: 'EPIC',
      subtitle: '18 Total Stars',
      requiredCompleted: 0,
      requiredStars: 18,
      description: 'Burnished 24k reactor-gold plating with incandescent chest turbine and amber visor.',
      palette: {
        torso: '#b88628',
        torsoBorder: '#ffe28a',
        strap: '#fff3d1',
        helmet: '#8a621a',
        helmetTrim: '#ffe28a',
        visor: '#fff3d1',
        filament: '#fff3d1',
        filamentGlow: '#ffb703',
        legs: '#543c12',
        accentStyle: 'golden',
      },
    },
    {
      id: 'elite',
      name: 'Elite Reactor Suit',
      rarity: 'LEGENDARY',
      subtitle: '24 Total Stars',
      requiredCompleted: 0,
      requiredStars: 24,
      description: 'High-output crimson-titanium reactor armor with swept arc horns and radiant core.',
      palette: {
        torso: '#421622',
        torsoBorder: '#ff4d6d',
        strap: '#ffd166',
        helmet: '#290d15',
        helmetTrim: '#ffbe55',
        visor: '#ffbe55',
        filament: '#fff0c2',
        filamentGlow: '#ff4d6d',
        legs: '#1f0b11',
        accentStyle: 'elite',
      },
    },
    {
      id: 'imperial',
      name: 'Legendary Master Scientist',
      rarity: 'LEGENDARY',
      subtitle: 'All 10 Chambers Cleared',
      requiredCompleted: 10,
      requiredStars: 0,
      description: 'Ceremonial obsidian and imperial-gold prime suit with radiant crown crest and dual coils.',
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
   * Manages cosmetic scientist skins, milestone unlocks (chambers cleared & total stars),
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
      const totalStars = this._levels ? this._levels.getTotalStars() : 0;

      return SCIENTIST_SKINS.map((skin) => {
        const reqChambers = skin.requiredCompleted || 0;
        const reqStars = skin.requiredStars || 0;
        const unlocked = completedCount >= reqChambers && totalStars >= reqStars;

        let requirementText = 'UNLOCKED FROM START';
        let progressText = '';
        if (reqStars > 0) {
          requirementText = `EARN ${reqStars} TOTAL STARS (${Math.min(totalStars, reqStars)}/${reqStars})`;
          progressText = `${Math.min(totalStars, reqStars)}/${reqStars} ★`;
        } else if (reqChambers > 0) {
          requirementText = `CLEAR ${reqChambers} CHAMBERS (${Math.min(completedCount, reqChambers)}/${reqChambers})`;
          progressText = `${Math.min(completedCount, reqChambers)}/${reqChambers}`;
        }

        return {
          ...skin,
          unlocked,
          equipped: skin.id === this._equippedId,
          progressCount: reqStars > 0 ? Math.min(totalStars, reqStars) : Math.min(completedCount, reqChambers),
          requirementText,
          progressText,
        };
      });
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
