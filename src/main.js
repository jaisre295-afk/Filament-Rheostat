(function (FR) {
  async function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    const game = new FR.Game(canvas);
    const ui = new FR.UIManager(game);

    await game.boot((progress, label) => {
      ui.updateLoadProgress(progress, label);
    });

    ui.showMainMenu();
  }

  bootstrap().catch((err) => {
    console.error('Failed to initialize Filament Rheostat:', err);
    const status = document.getElementById('loading-status');
    if (status) {
      status.textContent = `INIT ERROR: ${err.message || err}`;
    }
  });
})(window.FR = window.FR || {});
