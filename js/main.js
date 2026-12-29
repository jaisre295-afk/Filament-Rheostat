(function () {
  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    const engine = new window.FilamentApp.GameEngine(canvas);
    window.FilamentApp.engine = engine;
    engine.init();

    // Run vacuum-tube warm-up loading sequence, then reveal the main menu
    window.FilamentApp.loadingUI.start(() => {
      engine.openMenu(false);
    });
  });
})();
