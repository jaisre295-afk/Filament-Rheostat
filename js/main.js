(function () {
  const REQUIRED_MODULES = [
    { key: "CONSTANTS", label: "LOADING LABORATORY CONSTANTS" },
    { key: "audio", label: "INITIALIZING VACUUM-TUBE AUDIO" },
    { key: "input", label: "BINDING OPERATOR CONTROLS" },
    { key: "Renderer", label: "PREPARING 16:9 CANVAS RENDERER" },
    { key: "CHAMBERS", label: "INDEXING 10 TEST CHAMBERS" },
    { key: "cloneChamber", label: "VERIFYING CHAMBER TEMPLATES" },
    { key: "entities", label: "SPAWNING SCIENTIST RIG" },
    { key: "physics", label: "CALIBRATING RHEOSTAT & BELT PHYSICS" },
    { key: "loadingUI", label: "ARMING WARM-UP METER" },
    { key: "menuUI", label: "ASSEMBLING MAIN MENU" },
    { key: "hudUI", label: "MOUNTING DIEGETIC HUD" },
    { key: "GameEngine", label: "SYNCHRONIZING ENGINE LOOP" },
  ];

  function bootstrap() {
    const app = window.FilamentApp || {};
    const reportError = (msg) => {
      console.error("[Filament Rheostat]", msg);
      if (app.loadingUI && typeof app.loadingUI.setError === "function") {
        app.loadingUI.setError(msg);
      } else {
        const status = document.getElementById("loadingStatus");
        if (status) {
          status.textContent = `INIT ERROR: ${msg}`;
          status.style.color = "#ff857a";
        }
      }
    };

    const missing = REQUIRED_MODULES.filter((mod) => !app[mod.key]).map((mod) => mod.key);
    if (missing.length > 0) {
      reportError(`MISSING MODULES (${missing.join(", ")})`);
      return;
    }

    const canvas = document.getElementById("gameCanvas");
    if (!canvas) {
      reportError("GAME CANVAS NOT FOUND");
      return;
    }

    try {
      const engine = new app.GameEngine(canvas);
      app.engine = engine;
      engine.init();

      // Run warm-up meter to 100%, verifying all loaded subsystems, then open the main menu
      app.loadingUI.start(
        () => {
          engine.openMenu(false);
        },
        {
          duration: 1850,
          holdAtFullMs: 320,
          checks: REQUIRED_MODULES,
        }
      );
    } catch (err) {
      reportError(err && err.message ? err.message : "UNKNOWN INITIALIZATION FAILURE");
    }
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
