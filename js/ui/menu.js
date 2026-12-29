(function () {
  window.FilamentApp = window.FilamentApp || {};

  function formatTime(sec) {
    if (sec == null) return "--:--";
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
  }

  class MenuUI {
    constructor() {
      this.menuEl = document.getElementById("mainMenu");
      this.chamberDrawer = document.getElementById("chamberDrawer");
      this.suitBayDrawer = document.getElementById("suitBayDrawer");
      this.suitBayGrid = document.getElementById("suitBayGrid");
      this.skinProgressPill = document.getElementById("skinProgressPill");
      this.controlsDrawer = document.getElementById("controlsDrawer");
      this.chamberGrid = document.getElementById("chamberGrid");
      this.progressPill = document.getElementById("chamberProgressPill");
      this.playSub = document.getElementById("btnPlaySub");
      this.audioIcon = document.getElementById("audioIcon");
      this.overrideToggle = document.getElementById("overrideUnlockToggle");
      this.engine = null;
    }

    init(engine) {
      this.engine = engine;
      this.menuEl = document.getElementById("mainMenu");
      this.chamberDrawer = document.getElementById("chamberDrawer");
      this.suitBayDrawer = document.getElementById("suitBayDrawer");
      this.suitBayGrid = document.getElementById("suitBayGrid");
      this.skinProgressPill = document.getElementById("skinProgressPill");
      this.controlsDrawer = document.getElementById("controlsDrawer");
      this.chamberGrid = document.getElementById("chamberGrid");
      this.progressPill = document.getElementById("chamberProgressPill");
      this.playSub = document.getElementById("btnPlaySub");
      this.audioIcon = document.getElementById("audioIcon");
      this.overrideToggle = document.getElementById("overrideUnlockToggle");
      const { audio } = window.FilamentApp;

      document.getElementById("btnPlay").addEventListener("click", () => {
        audio.unlock();
        audio.click();
        const nextId = this.getSuggestedChamber();
        this.hideDrawers();
        engine.startChamber(nextId);
      });

      document.getElementById("btnChambers").addEventListener("click", () => {
        audio.unlock();
        audio.click();
        this.renderChamberGrid();
        this.controlsDrawer.hidden = true;
        if (this.suitBayDrawer) this.suitBayDrawer.hidden = true;
        this.chamberDrawer.hidden = false;
      });

      const suitBayBtn = document.getElementById("btnSuitBay");
      if (suitBayBtn) {
        suitBayBtn.addEventListener("click", () => {
          audio.unlock();
          audio.click();
          this.renderSuitBay();
          this.controlsDrawer.hidden = true;
          this.chamberDrawer.hidden = true;
          if (this.suitBayDrawer) this.suitBayDrawer.hidden = false;
        });
      }

      const closeSuitBayBtn = document.getElementById("btnCloseSuitBay");
      if (closeSuitBayBtn) {
        closeSuitBayBtn.addEventListener("click", () => {
          audio.click();
          if (this.suitBayDrawer) this.suitBayDrawer.hidden = true;
        });
      }

      document.getElementById("btnCloseChambers").addEventListener("click", () => {
        audio.click();
        this.chamberDrawer.hidden = true;
      });

      document.getElementById("btnControls").addEventListener("click", () => {
        audio.unlock();
        audio.click();
        this.chamberDrawer.hidden = true;
        this.controlsDrawer.hidden = false;
      });

      document.getElementById("btnCloseControls").addEventListener("click", () => {
        audio.click();
        this.controlsDrawer.hidden = true;
      });

      document.getElementById("btnAudio").addEventListener("click", () => {
        audio.unlock();
        const on = audio.toggle();
        this.audioIcon.textContent = on ? "SFX ON" : "SFX OFF";
        if (on) audio.click();
      });

      this.overrideToggle.addEventListener("change", () => {
        audio.click();
        this.renderChamberGrid();
      });

      this.refreshSummary();
    }

    getSuggestedChamber() {
      const save = this.engine.saveData;
      for (const c of window.FilamentApp.CHAMBERS) {
        if (!save.cleared[c.id]) return c.id;
      }
      return 1;
    }

    show(openChambers = false) {
      this.refreshSummary();
      this.menuEl.classList.add("is-active");
      this.controlsDrawer.hidden = true;
      this.chamberDrawer.hidden = !openChambers;
      if (openChambers) this.renderChamberGrid();
    }

    hide() {
      this.menuEl.classList.remove("is-active");
      this.hideDrawers();
    }

    hideDrawers() {
      this.chamberDrawer.hidden = true;
      this.controlsDrawer.hidden = true;
      if (this.suitBayDrawer) this.suitBayDrawer.hidden = true;
    }

    renderSuitBay() {
      if (!this.suitBayGrid || !window.FilamentApp.SKINS) return;
      const save = this.engine.saveData;
      const { isSkinUnlocked, getSkinRarity, RARITY_COLORS } = window.FilamentApp.skins;
      this.suitBayGrid.innerHTML = "";

      window.FilamentApp.SKINS.forEach((skin) => {
        const unlocked = isSkinUnlocked(skin, save);
        const equipped = (save.selectedSkin || "classic") === skin.id;
        const rarity = getSkinRarity(skin);
        const rColor = RARITY_COLORS[rarity] || "#d9a95e";

        const card = document.createElement("button");
        card.type = "button";
        card.className = `chamber-card${equipped ? " is-cleared" : ""}`;
        card.disabled = !unlocked;
        card.style.borderColor = equipped ? skin.glow : unlocked ? "rgba(217,169,94,0.34)" : undefined;

        card.innerHTML = `
          <div class="chamber-card-top">
            <span style="color:${rColor};font-size:0.8em;letter-spacing:0.12em;">${rarity}</span>
            <span style="width:12px;height:12px;border-radius:50%;background:${skin.glow};box-shadow:0 0 8px ${skin.glow};display:inline-block;"></span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="width:18px;height:26px;border-radius:6px 6px 3px 3px;background:${skin.coat};border:2px solid ${skin.helmetStroke};box-shadow:inset 0 -6px 0 ${skin.boot};display:inline-block;flex-shrink:0;"></span>
            <div>
              <div class="chamber-card-title">${skin.name}</div>
              <div class="chamber-card-tag" style="color:${rColor};">${unlocked ? "COSMETIC" : skin.unlockText}</div>
            </div>
          </div>
          <div class="chamber-card-meta">
            <span>${equipped ? "EQUIPPED" : unlocked ? "CLICK TO EQUIP" : "LOCKED"}</span>
          </div>
        `;

        card.addEventListener("click", () => {
          if (!unlocked) return;
          window.FilamentApp.audio.unlock();
          window.FilamentApp.audio.click();
          save.selectedSkin = skin.id;
          try {
            localStorage.setItem(window.FilamentApp.CONSTANTS.STORAGE_KEY, JSON.stringify(save));
          } catch (_) {}
          this.renderSuitBay();
        });

        this.suitBayGrid.appendChild(card);
      });

      if (this.skinProgressPill) {
        const count = window.FilamentApp.SKINS.filter((s) => isSkinUnlocked(s, save)).length;
        this.skinProgressPill.textContent = `${count} / ${window.FilamentApp.SKINS.length}`;
      }
    }

    refreshSummary() {
      const save = this.engine.saveData;
      const clearedCount = Object.keys(save.cleared).length;
      const total = window.FilamentApp.CHAMBERS.length;
      if (this.progressPill) {
        this.progressPill.textContent = `${clearedCount} / ${total}`;
      }
      const next = this.getSuggestedChamber();
      if (this.playSub) {
        this.playSub.textContent =
          clearedCount === total
            ? "REPLAY CHAMBER 01"
            : `ENTER CHAMBER ${String(next).padStart(2, "0")}`;
      }
    }

    renderChamberGrid() {
      const save = this.engine.saveData;
      const override = this.overrideToggle.checked;
      this.chamberGrid.innerHTML = "";

      window.FilamentApp.CHAMBERS.forEach((chamber) => {
        const cleared = !!save.cleared[chamber.id];
        const prevCleared = chamber.id === 1 || !!save.cleared[chamber.id - 1];
        const unlocked = override || cleared || prevCleared;
        const bestCells = save.bestCells[chamber.id] || 0;
        const bestTime = save.bestTimes[chamber.id];

        const card = document.createElement("button");
        card.type = "button";
        card.className = `chamber-card${cleared ? " is-cleared" : ""}`;
        card.disabled = !unlocked;

        card.innerHTML = `
          <div class="chamber-card-top">
            <span>CH ${String(chamber.id).padStart(2, "0")}</span>
            <span class="chamber-status-lamp"></span>
          </div>
          <div>
            <div class="chamber-card-title">${chamber.name}</div>
            <div class="chamber-card-tag">${chamber.tag}</div>
          </div>
          <div class="chamber-card-meta">
            <span>CELLS ${bestCells}/${chamber.cells.length}</span>
            <span>${formatTime(bestTime)}</span>
          </div>
        `;

        card.addEventListener("click", () => {
          window.FilamentApp.audio.unlock();
          window.FilamentApp.audio.click();
          this.hide();
          this.engine.startChamber(chamber.id);
        });

        this.chamberGrid.appendChild(card);
      });
    }
  }

  window.FilamentApp.menuUI = new MenuUI();
  window.FilamentApp.formatTime = formatTime;
})();
