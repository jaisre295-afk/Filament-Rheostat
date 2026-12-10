(function (FR) {
  /**
   * Binds DOM overlays (Loading Screen, Main Menu, Settings, 10-Chamber Select, HUD)
   * to the Game instance.
   */
  class UIManager {
  constructor(game) {
    this._game = game;
    this._els = {
      loadingScreen: document.getElementById('loading-screen'),
      loadingBarFill: document.getElementById('loading-bar-fill'),
      loadingStatus: document.getElementById('loading-status'),
      loadingPercent: document.getElementById('loading-percent'),

      mainMenu: document.getElementById('main-menu'),
      btnPlay: document.getElementById('btn-play'),
      menuPlayMeta: document.getElementById('menu-play-meta'),
      menuProgressSummary: document.getElementById('menu-progress-summary'),
      btnChambers: document.getElementById('btn-chambers'),
      btnSkins: document.getElementById('btn-skins'),
      menuSkinMeta: document.getElementById('menu-skin-meta'),
      btnSettings: document.getElementById('btn-settings'),

      chambersModal: document.getElementById('chambers-modal'),
      chambersGrid: document.getElementById('chambers-grid'),
      chambersClearedCount: document.getElementById('chambers-cleared-count'),
      chambersTotalStars: document.getElementById('chambers-total-stars'),
      chambersCurrentTarget: document.getElementById('chambers-current-target'),
      btnCloseChambers: document.getElementById('btn-close-chambers'),

      skinsModal: document.getElementById('skins-modal'),
      skinsUnlockedCount: document.getElementById('skins-unlocked-count'),
      skinsFilterBar: document.getElementById('skins-filter-bar'),
      skinsGrid: document.getElementById('skins-grid'),
      btnCloseSkins: document.getElementById('btn-close-skins'),
      skinPreviewCanvas: document.getElementById('skin-preview-canvas'),
      skinPreviewSubtitle: document.getElementById('skin-preview-subtitle'),
      skinPreviewName: document.getElementById('skin-preview-name'),
      skinPreviewDesc: document.getElementById('skin-preview-desc'),
      skinPreviewReq: document.getElementById('skin-preview-req'),
      btnEquipSkin: document.getElementById('btn-equip-skin'),

      settingsModal: document.getElementById('settings-modal'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      btnResetSettings: document.getElementById('btn-reset-settings'),
      btnSaveSettings: document.getElementById('btn-save-settings'),

      masterVol: document.getElementById('setting-master-vol'),
      valMasterVol: document.getElementById('val-master-vol'),
      ambienceVol: document.getElementById('setting-ambience-vol'),
      valAmbienceVol: document.getElementById('val-ambience-vol'),
      sfxVol: document.getElementById('setting-sfx-vol'),
      valSfxVol: document.getElementById('val-sfx-vol'),
      muteAll: document.getElementById('setting-mute-all'),
      btnHudMute: document.getElementById('btn-hud-mute'),
      glowQuality: document.getElementById('setting-glow-quality'),
      screenShake: document.getElementById('setting-screen-shake'),
      showFps: document.getElementById('setting-show-fps'),
      scanlines: document.getElementById('setting-scanlines'),
      crtVignette: document.querySelector('.crt-vignette'),

      chamberHud: document.getElementById('chamber-hud'),
      hudChamberCode: document.getElementById('hud-chamber-code'),
      hudChamberTitle: document.getElementById('hud-chamber-title'),
      hudStatusDot: document.getElementById('hud-status-dot'),
      hudStatusText: document.getElementById('hud-status-text'),
      hudFaultsText: document.getElementById('hud-faults-text'),
      hudAReadout: document.getElementById('hud-a-readout'),
      hudABar: document.getElementById('hud-a-bar'),
      hudBReadout: document.getElementById('hud-b-readout'),
      hudBBar: document.getElementById('hud-b-bar'),
      hudLaserGauge: document.getElementById('hud-laser-gauge'),
      hudLaserLabel: document.getElementById('hud-laser-label'),
      hudLaserState: document.getElementById('hud-laser-state'),
      hudLaserBar: document.getElementById('hud-laser-bar'),
      hudFps: document.getElementById('hud-fps'),
      hudRunTimer: document.getElementById('hud-run-timer'),
      hudMissionPill: document.getElementById('hud-mission-pill'),
      hudMissionObjective: document.getElementById('hud-mission-objective'),
      hudMissionBriefing: document.getElementById('hud-mission-briefing'),
      hudBriefingTitle: document.getElementById('hud-briefing-title'),
      hudBriefingText: document.getElementById('hud-briefing-text'),
      btnBackMenu: document.getElementById('btn-back-menu'),

      transitionCurtain: document.getElementById('transition-curtain'),
      transitionCard: document.getElementById('transition-card'),
      transitionKicker: document.getElementById('transition-kicker'),
      transitionTitle: document.getElementById('transition-title'),
      transitionMission: document.getElementById('transition-mission'),
      hudTutorial: document.getElementById('hud-tutorial'),
      hudTutorialText: document.getElementById('hud-tutorial-text'),
      btnDismissTutorial: document.getElementById('btn-dismiss-tutorial'),

      completionModal: document.getElementById('completion-modal'),
      completionRatingBadge: document.getElementById('completion-rating-badge'),
      completionTitle: document.getElementById('completion-title'),
      completionStars: document.getElementById('completion-stars'),
      completionTime: document.getElementById('completion-time'),
      completionPar: document.getElementById('completion-par'),
      completionFaults: document.getElementById('completion-faults'),
      completionRewardTitle: document.getElementById('completion-reward-title'),
      completionSkinUnlock: document.getElementById('completion-skin-unlock'),
      completionSkinText: document.getElementById('completion-skin-text'),
      btnCompleteEquip: document.getElementById('btn-complete-equip'),
      completionNextMilestone: document.getElementById('completion-next-milestone'),
      completionDesc: document.getElementById('completion-desc'),
      btnCompleteMenu: document.getElementById('btn-complete-menu'),
      btnCompleteReplay: document.getElementById('btn-complete-replay'),
      btnCompleteNext: document.getElementById('btn-complete-next'),

      victoryModal: document.getElementById('victory-modal'),
      victoryCleared: document.getElementById('victory-cleared'),
      victoryStars: document.getElementById('victory-stars'),
      victorySuits: document.getElementById('victory-suits'),
      victoryRunTime: document.getElementById('victory-run-time'),
      victoryRunFaults: document.getElementById('victory-run-faults'),
      victoryRunStars: document.getElementById('victory-run-stars'),
      victorySkinUnlock: document.getElementById('victory-skin-unlock'),
      victorySkinText: document.getElementById('victory-skin-text'),
      btnVictoryEquip: document.getElementById('btn-victory-equip'),
      victoryRewardsList: document.getElementById('victory-rewards-list'),
      btnVictoryReplay: document.getElementById('btn-victory-replay'),
      btnVictoryMenu: document.getElementById('btn-victory-menu'),
    };

    this._completedChamberId = 1;
    this._activeParTime = 28;
    this._unlockedSkinId = null;
    this._previewSkinId = this._game.skins.getEquippedSkin().id;
    this._skinFilter = 'ALL';
    this._skinPreviewRaf = null;
    this._briefingTimer = null;
    this._transitionTimers = [];

    this._bindEvents();
    this._updateMenuSkinBadge();
    this._syncSettingsUI(this._game.settings.getAll());
    this._game.settings.subscribe((cfg) => this._syncSettingsUI(cfg));
    this._game.setFpsListener((fps) => {
      this._els.hudFps.textContent = `${fps} FPS`;
    });
    this._game.setTelemetryListener((telemetry) => {
      this._updateTelemetryHUD(telemetry);
    });
    this._game.setChamberCompleteListener((chamber, rewardSummary) => {
      this._showCompletionModal(chamber, rewardSummary);
    });
  }

  updateLoadProgress(progress, label) {
    const pct = Math.round(progress * 100);
    const volts = (progress * 6.3).toFixed(1);
    this._els.loadingBarFill.style.width = `${pct}%`;
    this._els.loadingStatus.textContent = label;
    this._els.loadingPercent.textContent = `${pct}% · ${volts}V`;
  }

  showMainMenu() {
    this._clearTransitionTimers();
    if (this._els.transitionCurtain) {
      this._els.transitionCurtain.classList.remove('is-visible');
      this._els.transitionCurtain.hidden = true;
    }
    this._els.loadingScreen.classList.remove('is-active');
    this._els.mainMenu.hidden = false;
    this._els.chamberHud.hidden = true;
    this._els.settingsModal.hidden = true;
    this._els.chambersModal.hidden = true;
    this._els.skinsModal.hidden = true;
    this._els.completionModal.hidden = true;
    if (this._els.victoryModal) this._els.victoryModal.hidden = true;
    this._updateMenuSkinBadge();
  }

  _bindEvents() {
    const unlockAndClick = (pitch = 680) => {
      this._game.audio.unlock();
      this._game.audio.playRelayClick(pitch);
    };

    this._els.btnPlay.addEventListener('click', () => {
      unlockAndClick(760);
      this._launchChamber(this._getCurrentChamberId());
    });

    this._els.btnChambers.addEventListener('click', () => {
      unlockAndClick(640);
      this._renderChambersGrid();
      this._els.chambersModal.hidden = false;
    });

    this._els.btnCloseChambers.addEventListener('click', () => {
      unlockAndClick(520);
      this._els.chambersModal.hidden = true;
    });

    this._els.btnSkins.addEventListener('click', () => {
      unlockAndClick(640);
      this._previewSkinId = this._game.skins.getEquippedSkin().id;
      this._renderSkinsModal();
      this._els.skinsModal.hidden = false;
      this._startSkinPreviewLoop();
    });

    this._els.btnCloseSkins.addEventListener('click', () => {
      unlockAndClick(520);
      this._stopSkinPreviewLoop();
      this._els.skinsModal.hidden = true;
    });

    if (this._els.skinsFilterBar) {
      this._els.skinsFilterBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.skin-filter-btn');
        if (!btn) return;
        unlockAndClick(600);
        this._skinFilter = btn.dataset.rarity || 'ALL';
        this._els.skinsFilterBar.querySelectorAll('.skin-filter-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        this._renderSkinsModal();
      });
    }

    this._els.btnEquipSkin.addEventListener('click', () => {
      if (this._game.skins.equip(this._previewSkinId)) {
        this._game.audio.unlock();
        this._game.audio.playSkinSelect();
        this._renderSkinsModal();
        this._updateMenuSkinBadge();
      }
    });

    this._els.btnSettings.addEventListener('click', () => {
      unlockAndClick(640);
      this._els.settingsModal.hidden = false;
    });

    this._els.btnCloseSettings.addEventListener('click', () => {
      unlockAndClick(520);
      this._els.settingsModal.hidden = true;
    });

    this._els.btnSaveSettings.addEventListener('click', () => {
      unlockAndClick(740);
      this._els.settingsModal.hidden = true;
    });

    this._els.btnResetSettings.addEventListener('click', () => {
      unlockAndClick(480);
      const defaults = this._game.settings.reset();
      this._syncSettingsUI(defaults);
    });

    if (this._els.btnVictoryReplay) {
      this._els.btnVictoryReplay.addEventListener('click', () => {
        unlockAndClick(680);
        this._launchChamber(10);
      });
    }

    if (this._els.btnVictoryMenu) {
      this._els.btnVictoryMenu.addEventListener('click', () => {
        unlockAndClick(520);
        this._game.returnToMenu();
        this.showMainMenu();
      });
    }

    if (this._els.btnVictoryEquip) {
      this._els.btnVictoryEquip.addEventListener('click', () => {
        if (this._unlockedSkinId && this._game.skins.equip(this._unlockedSkinId)) {
          this._game.audio.unlock();
          this._game.audio.playSkinSelect();
          this._els.btnVictoryEquip.textContent = 'EQUIPPED';
          this._els.btnVictoryEquip.disabled = true;
          this._updateMenuSkinBadge();
        }
      });
    }

    this._els.btnBackMenu.addEventListener('click', () => {
      unlockAndClick(520);
      this._game.returnToMenu();
      this.showMainMenu();
    });

    if (this._els.hudMissionBriefing) {
      this._els.hudMissionBriefing.addEventListener('click', () => {
        this._hideMissionBriefing();
      });
    }

    if (this._els.transitionCurtain) {
      this._els.transitionCurtain.addEventListener('click', () => {
        this._dismissTransitionCurtain();
      });
    }

    this._els.btnDismissTutorial.addEventListener('click', () => {
      unlockAndClick(480);
      if (this._game.scene && this._game.scene.tutorial) {
        this._game.scene.tutorial.dismiss();
      }
      this._els.hudTutorial.hidden = true;
    });

    this._els.btnCompleteMenu.addEventListener('click', () => {
      unlockAndClick(520);
      this._game.returnToMenu();
      this.showMainMenu();
    });

    this._els.btnCompleteReplay.addEventListener('click', () => {
      unlockAndClick(680);
      this._launchChamber(this._completedChamberId);
    });

    this._els.btnCompleteEquip.addEventListener('click', () => {
      if (this._unlockedSkinId && this._game.skins.equip(this._unlockedSkinId)) {
        unlockAndClick(820);
        this._els.btnCompleteEquip.textContent = 'EQUIPPED';
        this._els.btnCompleteEquip.disabled = true;
        this._updateMenuSkinBadge();
      }
    });

    this._els.btnCompleteNext.addEventListener('click', () => {
      unlockAndClick(780);
      const nextId = this._completedChamberId + 1;
      if (nextId <= 10) {
        this._launchChamber(nextId);
      } else {
        this._game.returnToMenu();
        this.showMainMenu();
      }
    });

    // Live Settings Bindings
    this._els.masterVol.addEventListener('input', (e) => {
      this._game.settings.update({ masterVolume: Number(e.target.value) });
    });

    this._els.ambienceVol.addEventListener('input', (e) => {
      this._game.settings.update({ ambienceVolume: Number(e.target.value) });
    });

    this._els.sfxVol.addEventListener('input', (e) => {
      this._game.settings.update({ sfxVolume: Number(e.target.value) });
    });

    if (this._els.muteAll) {
      this._els.muteAll.addEventListener('change', (e) => {
        this._game.audio.unlock();
        this._game.settings.update({ muted: e.target.checked });
      });
    }

    if (this._els.btnHudMute) {
      this._els.btnHudMute.addEventListener('click', () => {
        this._game.audio.unlock();
        const nextMuted = !this._game.settings.get('muted');
        this._game.settings.update({ muted: nextMuted });
      });
    }

    this._els.glowQuality.addEventListener('change', (e) => {
      unlockAndClick(600);
      this._game.settings.update({ glowQuality: e.target.value });
    });

    this._els.screenShake.addEventListener('change', (e) => {
      unlockAndClick(600);
      this._game.settings.update({ screenShake: e.target.checked });
    });

    this._els.showFps.addEventListener('change', (e) => {
      unlockAndClick(600);
      this._game.settings.update({ showFps: e.target.checked });
    });

    if (this._els.scanlines) {
      this._els.scanlines.addEventListener('change', (e) => {
        unlockAndClick(600);
        this._game.settings.update({ scanlines: e.target.checked });
      });
    }

    // Global Escape key handling for modals and HUD
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      if (!this._els.settingsModal.hidden) {
        unlockAndClick(520);
        this._els.settingsModal.hidden = true;
      } else if (!this._els.chambersModal.hidden) {
        unlockAndClick(520);
        this._els.chambersModal.hidden = true;
      } else if (!this._els.skinsModal.hidden) {
        unlockAndClick(520);
        this._stopSkinPreviewLoop();
        this._els.skinsModal.hidden = true;
      } else if (!this._els.chamberHud.hidden) {
        unlockAndClick(520);
        this._game.returnToMenu();
        this.showMainMenu();
      }
    });
  }

  _syncSettingsUI(cfg) {
    this._els.masterVol.value = cfg.masterVolume;
    this._els.valMasterVol.textContent = `${cfg.masterVolume}%`;

    this._els.ambienceVol.value = cfg.ambienceVolume;
    this._els.valAmbienceVol.textContent = `${cfg.ambienceVolume}%`;

    this._els.sfxVol.value = cfg.sfxVolume;
    this._els.valSfxVol.textContent = `${cfg.sfxVolume}%`;

    if (this._els.muteAll) {
      this._els.muteAll.checked = !!cfg.muted;
    }
    if (this._els.btnHudMute) {
      this._els.btnHudMute.textContent = cfg.muted ? '🔇 MUTED' : '🔊 ON';
    }

    this._els.glowQuality.value = cfg.glowQuality;
    this._els.screenShake.checked = cfg.screenShake;
    this._els.showFps.checked = cfg.showFps;
    this._els.hudFps.hidden = !cfg.showFps;

    if (this._els.scanlines) {
      this._els.scanlines.checked = cfg.scanlines !== false;
    }
    if (this._els.crtVignette) {
      this._els.crtVignette.hidden = cfg.scanlines === false;
    }
  }

  _renderChambersGrid() {
    const chambers = this._game.levels.getChambers();
    const clearedCount = chambers.filter((c) => c.completed).length;
    const currentChamber =
      chambers.find((c) => c.unlocked && !c.completed) ||
      chambers.filter((c) => c.unlocked).slice(-1)[0] ||
      chambers[0];

    if (this._els.chambersClearedCount) {
      this._els.chambersClearedCount.textContent = `CLEARED: ${clearedCount}/${chambers.length}`;
    }
    if (this._els.chambersTotalStars) {
      this._els.chambersTotalStars.textContent = `★ ${this._game.levels.getTotalStars()}/${chambers.length * 3}`;
    }
    if (this._els.chambersCurrentTarget && currentChamber) {
      this._els.chambersCurrentTarget.textContent = `NEXT: ${currentChamber.code}`;
    }

    this._els.chambersGrid.innerHTML = '';

    for (const chamber of chambers) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chamber-card';
      btn.disabled = !chamber.unlocked;
      btn.setAttribute('role', 'listitem');

      const isCurrent = currentChamber && chamber.id === currentChamber.id && !chamber.completed;
      if (isCurrent) {
        btn.classList.add('is-current');
      }

      let badgeHtml = '';
      if (!chamber.unlocked) {
        badgeHtml = `<span class="chamber-card__badge">🔒 CH-${String(chamber.id - 1).padStart(2, '0')}</span>`;
      } else if (isCurrent) {
        badgeHtml = `<span class="chamber-card__badge chamber-card__badge--current"><span class="status-led status-led--amber"></span> CURRENT</span>`;
      } else if (chamber.completed) {
        badgeHtml = `<span class="chamber-card__badge chamber-card__badge--done">✓ CLEARED</span>`;
      } else {
        badgeHtml = `<span class="chamber-card__badge">READY</span>`;
      }

      const starsHtml = [1, 2, 3]
        .map((n) => `<span class="${n <= chamber.stars ? '' : 'is-dim'}">★</span>`)
        .join('');

      const timeText =
        chamber.bestTime !== null ? `${chamber.bestTime.toFixed(1)}s` : `PAR ${chamber.parTime}s`;

      btn.innerHTML = `
        <div class="chamber-card__top mono" style="color: ${chamber.environment ? chamber.environment.accentHex : 'var(--brass-bright)'}">
          <span>${chamber.code}</span>
          <span>${chamber.voltageTarget}</span>
        </div>
        <div class="chamber-card__title">${chamber.title}</div>
        <div class="chamber-card__meta mono">${chamber.sector}</div>
        <div class="chamber-card__stars" aria-label="${chamber.stars} of 3 stars">${starsHtml}</div>
        <div class="chamber-card__footer mono">
          ${badgeHtml}
          <span class="chamber-card__time">${timeText}</span>
        </div>
      `;
      if (chamber.environment) {
        btn.style.borderTop = `2px solid ${chamber.environment.accentHex}`;
      }

      if (chamber.unlocked) {
        btn.addEventListener('click', () => {
          this._game.audio.unlock();
          this._game.audio.playRelayClick(760);
          btn.classList.add('is-launching');
          setTimeout(() => {
            this._launchChamber(chamber.id);
          }, 120);
        });
      }

      this._els.chambersGrid.appendChild(btn);
    }
  }

  _clearTransitionTimers() {
    for (const id of this._transitionTimers) {
      clearTimeout(id);
    }
    this._transitionTimers = [];
  }

  _dismissTransitionCurtain() {
    this._clearTransitionTimers();
    this._game.setPaused(false);
    if (!this._els.transitionCurtain || this._els.transitionCurtain.hidden) return;
    this._els.transitionCurtain.classList.remove('is-visible');
    const t = setTimeout(() => {
      this._els.transitionCurtain.hidden = true;
    }, 280);
    this._transitionTimers.push(t);
  }

  _launchChamber(chamberId) {
    const previewChamber = this._game.levels.getChamberById(chamberId);
    if (!previewChamber || !previewChamber.unlocked) return;

    this._clearTransitionTimers();
    this._hideMissionBriefing();
    this._els.hudTutorial.hidden = true;
    this._game.setPaused(true);

    // Populate and fade in the smooth chamber entry curtain
    if (this._els.transitionCurtain && previewChamber.environment) {
      this._els.transitionKicker.textContent = `${previewChamber.code} // ${previewChamber.sector.toUpperCase()} · ${previewChamber.voltageTarget}`;
      this._els.transitionTitle.textContent = previewChamber.title.toUpperCase();
      this._els.transitionTitle.style.color = previewChamber.environment.accentHex;
      this._els.transitionCard.style.borderColor = previewChamber.environment.accentHex;
      this._els.transitionMission.textContent = previewChamber.mission
        ? previewChamber.mission.briefing
        : previewChamber.description;

      this._els.transitionCurtain.hidden = false;
      requestAnimationFrame(() => {
        this._els.transitionCurtain.classList.add('is-visible');
      });
    }

    const chamber = this._game.startChamber(chamberId);
    if (!chamber) return;

    this._els.mainMenu.hidden = true;
    this._els.chambersModal.hidden = true;
    this._els.skinsModal.hidden = true;
    this._els.settingsModal.hidden = true;
    this._els.completionModal.hidden = true;
    if (this._els.victoryModal) this._els.victoryModal.hidden = true;
    this._els.chamberHud.hidden = false;

    this._els.hudChamberCode.textContent = chamber.code;
    this._els.hudChamberTitle.textContent = chamber.title.toUpperCase();
    this._activeParTime = chamber.parTime || 40;

    if (chamber.mission) {
      this._els.hudMissionPill.classList.remove('is-complete');
      this._els.hudMissionObjective.textContent = chamber.mission.hudObjective;
    }

    if (this._game.scene) {
      this._updateTelemetryHUD(this._game.scene.getTelemetry());
    }

    // Hold curtain briefly to show level name & mission, then fade smoothly into gameplay
    const fadeOutTimer = setTimeout(() => {
      this._dismissTransitionCurtain();
    }, 1200);
    this._transitionTimers.push(fadeOutTimer);
  }

  _showMissionBriefing(code, mission) {
    if (this._briefingTimer) clearTimeout(this._briefingTimer);
    this._els.hudBriefingTitle.textContent = `${code} · ${mission.title}`;
    this._els.hudBriefingText.textContent = mission.briefing;
    this._els.hudMissionBriefing.hidden = false;
    this._briefingTimer = setTimeout(() => {
      this._hideMissionBriefing();
    }, 4500);
  }

  _hideMissionBriefing() {
    if (this._briefingTimer) {
      clearTimeout(this._briefingTimer);
      this._briefingTimer = null;
    }
    if (this._els.hudMissionBriefing) {
      this._els.hudMissionBriefing.hidden = true;
    }
  }

  _showCompletionModal(chamber, rewardSummary = {}) {
    this._hideMissionBriefing();
    if (this._els.hudTutorial) {
      this._els.hudTutorial.hidden = true;
    }
    if (this._els.hudMissionPill && chamber.mission) {
      this._els.hudMissionPill.classList.add('is-complete');
      this._els.hudMissionObjective.textContent = `✓ ${chamber.mission.title} — COMPLETE`;
    }
    this._completedChamberId = chamber.id;

    if (chamber.id === 10 && this._els.victoryModal) {
      this._showVictoryModal(rewardSummary);
      return;
    }

    const stars = rewardSummary.stars || 1;
    const ratingLabels = {
      3: '★★★ MASTER CALIBRATION · 3/3 STARS',
      2: '★★☆ PRECISION CLEAR · 2/3 STARS (UNDER PAR & 0 FAULTS FOR 3★)',
      1: '★☆☆ CHAMBER CLEARED · 1/3 STARS (BEAT PAR OR 0 FAULTS FOR 2★)',
    };

    this._els.completionRatingBadge.textContent = ratingLabels[stars] || ratingLabels[1];
    this._els.completionTitle.textContent = `${chamber.code} · ${chamber.title.toUpperCase()} COMPLETE`;

    const starNodes = this._els.completionStars.querySelectorAll('.star-icon');
    starNodes.forEach((node, idx) => {
      node.classList.toggle('is-earned', idx < stars);
    });

    this._els.completionTime.textContent = `${(rewardSummary.clearTime ?? 0).toFixed(1)}s`;
    this._els.completionPar.textContent = `${rewardSummary.parTime ?? chamber.parTime ?? 40}s`;
    this._els.completionFaults.textContent = String(rewardSummary.faults ?? 0);
    this._els.completionRewardTitle.textContent =
      rewardSummary.rewardTitle || chamber.rewardTitle || 'Calibration Seal';

    if (rewardSummary.unlockedSkin) {
      this._unlockedSkinId = rewardSummary.unlockedSkin.id;
      this._els.completionSkinUnlock.hidden = false;
      this._els.completionSkinText.textContent = `NEW SUIT UNLOCKED: ${rewardSummary.unlockedSkin.name.toUpperCase()}`;
      this._els.btnCompleteEquip.textContent = 'EQUIP SUIT';
      this._els.btnCompleteEquip.disabled = false;
    } else {
      this._unlockedSkinId = null;
      this._els.completionSkinUnlock.hidden = true;
    }

    if (rewardSummary.nextLockedSkin) {
      const ns = rewardSummary.nextLockedSkin;
      this._els.completionNextMilestone.hidden = false;
      this._els.completionNextMilestone.textContent = `NEXT SUIT MILESTONE: ${ns.name} · ${ns.requirementText}`;
    } else {
      this._els.completionNextMilestone.hidden = true;
    }

    const hasNext = chamber.id < 10;
    this._els.completionDesc.textContent = hasNext
      ? `Chamber ${String(chamber.id + 1).padStart(2, '0')} unlocked and progress saved.`
      : 'Final Master Rheostat chamber stabilized! All 10 chambers completed.';

    const nextLabel = this._els.btnCompleteNext.querySelector('.lab-btn__label');
    if (nextLabel) {
      nextLabel.textContent = hasNext ? 'NEXT CHAMBER' : 'RETURN TO MENU';
    }

    this._els.completionModal.hidden = false;
  }

  _showVictoryModal(rewardSummary = {}) {
    const chambers = this._game.levels.getChambers();
    const cleared = chambers.filter((c) => c.completed).length;
    const totalStars = this._game.levels.getTotalStars();
    const skins = this._game.skins.getSkins();
    const unlockedSuits = skins.filter((s) => s.unlocked).length;
    const rewards = this._game.levels.getEarnedRewards();

    this._els.victoryCleared.textContent = `${cleared} / ${chambers.length}`;
    this._els.victoryStars.textContent = `★ ${totalStars} / ${chambers.length * 3}`;
    this._els.victorySuits.textContent = `${unlockedSuits} / ${skins.length}`;

    const runStars = rewardSummary.stars || 1;
    this._els.victoryRunTime.textContent = `${(rewardSummary.clearTime ?? 0).toFixed(1)}s`;
    this._els.victoryRunFaults.textContent = String(rewardSummary.faults ?? 0);
    this._els.victoryRunStars.textContent = '★'.repeat(runStars) + '☆'.repeat(3 - runStars);

    if (rewardSummary.unlockedSkin) {
      this._unlockedSkinId = rewardSummary.unlockedSkin.id;
      this._els.victorySkinUnlock.hidden = false;
      this._els.victorySkinText.textContent = `NEW SUIT UNLOCKED: ${rewardSummary.unlockedSkin.name.toUpperCase()}`;
      this._els.btnVictoryEquip.textContent = 'EQUIP SUIT';
      this._els.btnVictoryEquip.disabled = false;
    } else {
      this._unlockedSkinId = null;
      this._els.victorySkinUnlock.hidden = true;
    }

    this._els.victoryRewardsList.innerHTML = '';
    for (const r of rewards) {
      const chip = document.createElement('span');
      chip.className = 'victory-reward-chip';
      chip.textContent = `✓ ${r}`;
      this._els.victoryRewardsList.appendChild(chip);
    }

    this._els.victoryModal.hidden = false;
  }

  _updateTelemetryHUD(telemetry) {
    if (!telemetry || !telemetry.nodeA || !telemetry.nodeB) return;

    const { nodeA, nodeB } = telemetry;
    const speedPctA = Math.round((nodeA.conveyorSpeed / nodeA.maxSpeed) * 100);
    const speedPctB = Math.round((nodeB.conveyorSpeed / nodeB.maxSpeed) * 100);

    this._els.hudAReadout.textContent = `${nodeA.resistance}Ω · ${nodeA.conveyorSpeed} px/s`;
    this._els.hudABar.style.width = `${speedPctA}%`;

    this._els.hudBReadout.textContent = `${nodeB.resistance}Ω · ${nodeB.conveyorSpeed} px/s`;
    this._els.hudBBar.style.width = `${speedPctB}%`;

    if (this._els.hudRunTimer && typeof telemetry.elapsedTime === 'number') {
      this._els.hudRunTimer.textContent = `⏱ ${telemetry.elapsedTime.toFixed(1)}s / ${this._activeParTime}s`;
    }

    if (this._els.hudStatusText && telemetry.playerStatus) {
      const statusMap = {
        ACTIVE: { text: 'READY', cls: 'status-dot status-dot--active' },
        CONVEYOR: { text: 'ON BELT', cls: 'status-dot status-dot--conveyor' },
        FAULT: { text: 'FAULT', cls: 'status-dot status-dot--fault' },
        CLEAR: { text: 'EXITING', cls: 'status-dot status-dot--clear' },
      };
      const st = statusMap[telemetry.playerStatus] || statusMap.ACTIVE;
      this._els.hudStatusText.textContent = st.text;
      this._els.hudStatusDot.className = st.cls;
    }

    if (this._els.hudFaultsText && typeof telemetry.faultCount === 'number') {
      this._els.hudFaultsText.textContent = `${telemetry.faultCount} FAULT${telemetry.faultCount === 1 ? '' : 'S'}`;
    }

    if (this._els.hudLaserGauge && telemetry.laserPhase) {
      const lp = telemetry.laserPhase;
      const stateLabel = lp.phase === 'RED' ? 'LOCKED' : lp.phase === 'AMBER' ? 'WARN!' : 'OPEN';
      this._els.hudLaserLabel.textContent = `◉ ${lp.label}`;
      this._els.hudLaserState.textContent = stateLabel;
      this._els.hudLaserBar.style.width = `${Math.round(lp.remaining * 100)}%`;
      this._els.hudLaserGauge.classList.remove('is-cyan', 'is-amber', 'is-red');
      this._els.hudLaserGauge.classList.add(`is-${lp.phase.toLowerCase()}`);
    }

    if (telemetry.tutorialTip && telemetry.tutorialTip.text) {
      this._els.hudTutorial.hidden = false;
      if (this._els.hudTutorialText.textContent !== telemetry.tutorialTip.text) {
        this._els.hudTutorialText.textContent = telemetry.tutorialTip.text;
      }
    } else {
      this._els.hudTutorial.hidden = true;
    }
  }

  _getCurrentChamberId() {
    const chambers = this._game.levels.getChambers();
    const current =
      chambers.find((c) => c.unlocked && !c.completed) ||
      chambers.filter((c) => c.unlocked).slice(-1)[0] ||
      chambers[0];
    return current ? current.id : 1;
  }

  _updateMenuSkinBadge() {
    const equipped = this._game.skins.getEquippedSkin();
    if (this._els.menuSkinMeta && equipped) {
      this._els.menuSkinMeta.textContent = equipped.name.toUpperCase();
    }

    const chambers = this._game.levels.getChambers();
    const cleared = chambers.filter((c) => c.completed).length;
    const totalStars = this._game.levels.getTotalStars();
    const unlockedSuits = this._game.skins.getSkins().filter((s) => s.unlocked).length;
    const totalSuits = this._game.skins.getSkins().length;

    if (this._els.menuPlayMeta) {
      this._els.menuPlayMeta.textContent = `CH-${String(this._getCurrentChamberId()).padStart(2, '0')}`;
    }
    if (this._els.menuProgressSummary) {
      this._els.menuProgressSummary.textContent = `${cleared}/${chambers.length} CLEARED · ★ ${totalStars}/${chambers.length * 3} · ${unlockedSuits}/${totalSuits} SUITS`;
    }
  }

  _renderSkinsModal() {
    const allSkins = this._game.skins.getSkins();
    const unlockedTotal = allSkins.filter((s) => s.unlocked).length;
    if (this._els.skinsUnlockedCount) {
      this._els.skinsUnlockedCount.textContent = `${unlockedTotal}/${allSkins.length} UNLOCKED`;
    }

    const filteredSkins =
      this._skinFilter === 'ALL'
        ? allSkins
        : allSkins.filter((s) => s.rarity === this._skinFilter);

    const previewSkin = allSkins.find((s) => s.id === this._previewSkinId) || allSkins[0];

    this._els.skinsGrid.innerHTML = '';
    for (const skin of filteredSkins) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'skin-card';
      if (skin.id === previewSkin.id) card.classList.add('is-selected');
      if (!skin.unlocked) card.classList.add('is-locked');
      card.setAttribute('role', 'listitem');

      const statusText = skin.equipped
        ? 'EQUIPPED'
        : skin.unlocked
          ? 'UNLOCKED'
          : `LOCKED · ${skin.progressText}`;

      const rarityClass = `skin-card__rarity--${(skin.rarity || 'common').toLowerCase()}`;

      card.innerHTML = `
        <div class="skin-card__swatch">
          <span class="skin-swatch-dot" style="background: ${skin.palette.torso}"></span>
          <span class="skin-swatch-dot" style="background: ${skin.palette.visor}"></span>
          <span class="skin-swatch-dot" style="background: ${skin.palette.filament}"></span>
          <span class="skin-card__rarity ${rarityClass} mono" style="margin-left: auto;">${skin.rarity}</span>
        </div>
        <div class="skin-card__thumb">
          <canvas width="72" height="72" aria-hidden="true"></canvas>
        </div>
        <div class="skin-card__name">${skin.name}</div>
        <div class="skin-card__status mono">${statusText}</div>
      `;

      const thumbCanvas = card.querySelector('canvas');
      if (thumbCanvas) {
        const tCtx = thumbCanvas.getContext('2d');
        tCtx.save();
        tCtx.translate(36, 39);
        tCtx.scale(1.15, 1.15);
        FR.Player.drawScientist(tCtx, skin.palette, 0, 'low');
        tCtx.restore();
      }

      card.addEventListener('click', () => {
        this._game.audio.unlock();
        this._game.audio.playSkinSelect();
        this._previewSkinId = skin.id;
        this._renderSkinsModal();
      });

      this._els.skinsGrid.appendChild(card);
    }

    // Update preview panel
    this._els.skinPreviewSubtitle.textContent = `${previewSkin.rarity} · ${previewSkin.subtitle.toUpperCase()}`;
    this._els.skinPreviewName.textContent = previewSkin.name;
    this._els.skinPreviewDesc.textContent = previewSkin.description;

    if (previewSkin.unlocked) {
      this._els.skinPreviewReq.textContent = previewSkin.equipped
        ? 'STATUS: CURRENTLY EQUIPPED'
        : 'STATUS: UNLOCKED · READY TO EQUIP';
      this._els.btnEquipSkin.disabled = previewSkin.equipped;
      this._els.btnEquipSkin.querySelector('.lab-btn__label').textContent = previewSkin.equipped
        ? 'EQUIPPED'
        : 'EQUIP SUIT';
    } else {
      this._els.skinPreviewReq.textContent = `UNLOCK: ${previewSkin.requirementText}`;
      this._els.btnEquipSkin.disabled = true;
      this._els.btnEquipSkin.querySelector('.lab-btn__label').textContent = 'LOCKED';
    }

    this._drawSkinPreview(previewSkin, 0);
  }

  _startSkinPreviewLoop() {
    this._stopSkinPreviewLoop();
    const tick = (now) => {
      if (this._els.skinsModal.hidden) return;
      const skins = this._game.skins.getSkins();
      const previewSkin = skins.find((s) => s.id === this._previewSkinId) || skins[0];
      this._drawSkinPreview(previewSkin, now * 0.001);
      this._skinPreviewRaf = requestAnimationFrame(tick);
    };
    this._skinPreviewRaf = requestAnimationFrame(tick);
  }

  _stopSkinPreviewLoop() {
    if (this._skinPreviewRaf) {
      cancelAnimationFrame(this._skinPreviewRaf);
      this._skinPreviewRaf = null;
    }
  }

  _drawSkinPreview(skin, timeSec = 0) {
    const canvas = this._els.skinPreviewCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const pulse = 0.8 + 0.2 * Math.sin(timeSec * 3.2);
    const bobY = Math.sin(timeSec * 2.4) * 2.2;

    // Spotlight radial aura
    const halo = ctx.createRadialGradient(cx, cy - 6, 10, cx, cy - 6, 86);
    halo.addColorStop(0, `${skin.palette.filamentGlow}44`);
    halo.addColorStop(0.6, `${skin.palette.visor}18`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Metallic laboratory pedestal
    ctx.fillStyle = '#1b2028';
    ctx.strokeStyle = skin.palette.helmetTrim;
    ctx.lineWidth = 1.6;
    ctx.fillRect(cx - 46, 166, 92, 12);
    ctx.strokeRect(cx - 46, 166, 92, 12);

    ctx.fillStyle = `${skin.palette.visor}${Math.round(90 * pulse).toString(16).padStart(2, '0')}`;
    ctx.fillRect(cx - 38, 164, 76, 2);

    ctx.save();
    ctx.translate(cx, cy + 4 + bobY);
    ctx.scale(2.55, 2.55);
    FR.Player.drawScientist(ctx, skin.palette, 0, this._game.settings.get('glowQuality'), timeSec);
    ctx.restore();
  }
}

  FR.UIManager = UIManager;
})(window.FR = window.FR || {});
