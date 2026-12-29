(function () {
  window.FilamentApp = window.FilamentApp || {};

  class HudUI {
    constructor() {
      this.hudEl = document.getElementById("hudOverlay");
      this.pauseModal = document.getElementById("pauseModal");
      this.completeModal = document.getElementById("completeModal");

      this.chamberCode = document.getElementById("hudChamberCode");
      this.chamberName = document.getElementById("hudChamberName");
      this.voltageText = document.getElementById("hudVoltage");
      this.rheostatFill = document.getElementById("hudRheostatFill");
      this.relaysText = document.getElementById("hudRelays");
      this.cellsText = document.getElementById("hudCells");
      this.timerText = document.getElementById("hudTimer");
      this.hintText = document.getElementById("hudHint");

      this.toastTimer = 0;
      this.baseHint = "";
    }

    init(engine) {
      const { audio } = window.FilamentApp;

      document.getElementById("btnHudReset").addEventListener("click", () => {
        audio.click();
        engine.resetChamber();
      });
      document.getElementById("btnHudPause").addEventListener("click", () => {
        audio.click();
        engine.togglePause();
      });

      document.getElementById("btnResume").addEventListener("click", () => {
        audio.click();
        engine.resume();
      });
      document.getElementById("btnPauseRestart").addEventListener("click", () => {
        audio.click();
        engine.resetChamber();
        engine.resume();
      });
      document.getElementById("btnPauseChambers").addEventListener("click", () => {
        audio.click();
        engine.openMenu(true);
      });
      document.getElementById("btnPauseMenu").addEventListener("click", () => {
        audio.click();
        engine.openMenu(false);
      });

      document.getElementById("btnNextChamber").addEventListener("click", () => {
        audio.click();
        const nextId = engine.currentChamber.id < 10 ? engine.currentChamber.id + 1 : 1;
        engine.startChamber(nextId);
      });
      document.getElementById("btnReplayChamber").addEventListener("click", () => {
        audio.click();
        engine.startChamber(engine.currentChamber.id);
      });
      document.getElementById("btnCompleteMenu").addEventListener("click", () => {
        audio.click();
        engine.openMenu(false);
      });
    }

    showHud(chamber) {
      this.chamberCode.textContent = chamber.code;
      this.chamberName.textContent = chamber.name;
      this.baseHint = chamber.hint || "";
      this.hintText.textContent = this.baseHint;
      this.hudEl.classList.add("is-active");
    }

    hideHud() {
      this.hudEl.classList.remove("is-active");
    }

    flashMessage(msg, duration = 1.6) {
      this.hintText.textContent = msg;
      this.toastTimer = duration;
    }

    update(chamber, player, elapsed, dt) {
      if (!chamber || !player) return;

      const v = Math.round(player.voltage);
      const volts = Math.round((v / 100) * 240);
      this.voltageText.textContent = `${v}% · ${volts}V`;
      this.rheostatFill.style.width = `${v}%`;

      const relaysDone = chamber.relays.filter((r) => r.activated).length;
      this.relaysText.textContent = `${relaysDone}/${chamber.relays.length}`;

      const cellsDone = chamber.cells.filter((c) => c.collected).length;
      this.cellsText.textContent = `${cellsDone}/${chamber.cells.length}`;

      const mins = Math.floor(elapsed / 60);
      const secs = Math.floor(elapsed % 60);
      this.timerText.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.hintText.textContent = this.baseHint;
        }
      }
    }

    showPause(chamber) {
      document.getElementById("pauseChamberTag").textContent = `${chamber.code} · ${chamber.name}`;
      this.pauseModal.classList.add("is-active");
    }

    hidePause() {
      this.pauseModal.classList.remove("is-active");
    }

    showComplete(chamber, timeSec, cellsCollected, bestTime) {
      const fmt = window.FilamentApp.formatTime;
      document.getElementById("completeTag").textContent = `${chamber.code} STABILIZED`;
      document.getElementById("completeTitle").textContent =
        chamber.id === 10 ? "LAB CALIBRATED" : "VALVE OPENED";
      document.getElementById("completeTime").textContent = fmt(timeSec);
      document.getElementById("completeCells").textContent = `${cellsCollected} / ${chamber.cells.length}`;
      document.getElementById("completeBest").textContent = fmt(bestTime);
      document.getElementById("btnNextChamber").textContent =
        chamber.id === 10 ? "REPLAY FROM CHAMBER 01" : `NEXT: CHAMBER ${String(chamber.id + 1).padStart(2, "0")}`;
      this.completeModal.classList.add("is-active");
    }

    hideComplete() {
      this.completeModal.classList.remove("is-active");
    }
  }

  window.FilamentApp.hudUI = new HudUI();
})();
